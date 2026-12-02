from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from ..models import CepaProbiotica, Estudo, IngredienteFormulacao, PublicoSegmento
from ..schemas import PrototipoInput


def evaluate_prototype_formula(
    db: Session,
    proto: PrototipoInput,
) -> dict[str, Any]:
    """
    Motor determinístico inspirado no Giuseppe (NotCo AI) que cruza:
    - Frente A (cepa probiótica, pH e custo da dose)
    - Frente B (ingredientes funcionais, sinergia de textura/doçura e custo por porção)
    - Frente C (estudos de consumidores, preferências sensoriais, restrições e faixa de preço)
    """
    cepa = (
        db.query(CepaProbiotica)
        .filter(CepaProbiotica.codigo_cepa == proto.cepa_probiotica)
        .first()
    )
    if not cepa:
        cepa = db.query(CepaProbiotica).first()

    todos_ing = {i.nome: i for i in db.query(IngredienteFormulacao).all()}
    estudos = db.query(Estudo).all()
    publicos = db.query(PublicoSegmento).all()

    porcao_kg = proto.porcao_g / 1000.0

    # Custo da matriz base (~78% da formulação) + embalagem/processamento estimado
    base_ing = todos_ing.get(proto.base_lactea)
    custo_base_kg = base_ing.custo_kg_brl if base_ing else 14.50
    custo_matriz = porcao_kg * 0.78 * custo_base_kg

    detalhamento_custos = [
        {
            "componente": proto.base_lactea,
            "papel": "Matriz Principal (78%)",
            "custo_porcao_brl": round(custo_matriz, 2),
        }
    ]

    # Sabor/fruta (~12% da porção)
    sabor_ing = todos_ing.get(proto.sabor_principal)
    custo_sabor_kg = sabor_ing.custo_kg_brl if sabor_ing else 26.00
    custo_sabor = porcao_kg * 0.12 * custo_sabor_kg
    detalhamento_custos.append(
        {
            "componente": proto.sabor_principal,
            "papel": "Perfil Sensorial (12%)",
            "custo_porcao_brl": round(custo_sabor, 2),
        }
    )

    # Ingredientes funcionais selecionados (Frente B)
    custo_funcionais = 0.0
    possui_fibra_prebiotica = False
    possui_edulcorante_natural = False
    possui_texturizante = False

    for nome_ing in proto.ingredientes_funcionais:
        ing = todos_ing.get(nome_ing)
        dosagem = (ing.dosagem_tipica_pct / 100.0) if ing else 0.03
        custo_kg = ing.custo_kg_brl if ing else 48.0
        custo_item = porcao_kg * dosagem * custo_kg
        custo_funcionais += custo_item
        if ing:
            if "Fibra" in ing.categoria:
                possui_fibra_prebiotica = True
            if "Edulcorante" in ing.categoria:
                possui_edulcorante_natural = True
            if "Texturizante" in ing.categoria:
                possui_texturizante = True
        detalhamento_custos.append(
            {
                "componente": nome_ing,
                "papel": ing.categoria if ing else "Ingrediente Funcional",
                "custo_porcao_brl": round(custo_item, 2),
            }
        )

    custo_cepa = cepa.custo_dose_porcao_brl if cepa else 0.34
    detalhamento_custos.append(
        {
            "componente": cepa.codigo_cepa if cepa else proto.cepa_probiotica,
            "papel": "Cultura Probiótica (Frente A)",
            "custo_porcao_brl": round(custo_cepa, 2),
        }
    )

    custo_embalagem = 0.58
    detalhamento_custos.append(
        {
            "componente": f"Pote termosselado {proto.porcao_g}g + cadeia fria",
            "papel": "Embalagem & Envase",
            "custo_porcao_brl": custo_embalagem,
        }
    )

    custo_total_porcao = round(
        custo_matriz + custo_sabor + custo_funcionais + custo_cepa + custo_embalagem,
        2,
    )
    margem_bruta_pct = round(
        max(0.0, ((proto.preco_alvo_brl - custo_total_porcao) / proto.preco_alvo_brl) * 100.0),
        1,
    )

    # Cálculo dos 5 scores (0 a 100)
    score_sensorial = 76.0
    if possui_fibra_prebiotica:
        score_sensorial += 7.5  # Inulina/FOS melhora corpo e mouthfeel em lácteos reduzidos em gordura/açúcar
    if possui_texturizante:
        score_sensorial += 4.0
    if any(k in proto.sabor_principal.lower() for k in ["frutas vermelhas", "cacau", "maracujá", "manga", "baunilha"]):
        score_sensorial += 6.5
    score_sensorial = min(96.0, round(score_sensorial, 1))

    score_saudabilidade = 74.0
    if "Zero Lactose" in proto.restricoes_atendidas or "Zero Lactose" in proto.base_lactea:
        score_saudabilidade += 6.5
    if "Reduzido em Açúcares" in proto.restricoes_atendidas or possui_edulcorante_natural:
        score_saudabilidade += 7.5
    if possui_fibra_prebiotica:
        score_saudabilidade += 6.0
    if "Clean Label / Ingredientes Naturais" in proto.restricoes_atendidas:
        score_saudabilidade += 4.0
    score_saudabilidade = min(98.0, round(score_saudabilidade, 1))

    score_viabilidade = 80.0
    if possui_fibra_prebiotica and cepa:
        score_viabilidade += 8.0  # Efeito simbiótico protetor da viabilidade probiótica na matriz
    if "Aerada" in proto.textura_formato or "Mousse" in proto.textura_formato:
        score_viabilidade -= 4.5  # Incorporação de oxigênio exige atenção para Bifidobacterium anaeróbias
    score_viabilidade = min(96.0, max(62.0, round(score_viabilidade, 1)))

    if 5.50 <= proto.preco_alvo_brl <= 8.90 and margem_bruta_pct >= 45.0:
        score_custo_beneficio = 88.0
    elif proto.preco_alvo_brl > 10.50:
        score_custo_beneficio = 66.0  # Barreira de preço apontada no Eixo C4
    elif margem_bruta_pct < 32.0:
        score_custo_beneficio = 63.0  # Margem industrial apertada
    else:
        score_custo_beneficio = 79.0

    score_aderencia = round(
        (
            score_sensorial * 0.30
            + score_saudabilidade * 0.25
            + score_custo_beneficio * 0.25
            + score_viabilidade * 0.20
        ),
        1,
    )

    tendencias_identificadas = []
    if possui_fibra_prebiotica:
        tendencias_identificadas.append(
            "Formulação Simbiótica (Probiótico + Fibra Prebiótica): alta tração em sobremesas lácteas indulgentes funcionais."
        )
    if "Zero Lactose" in proto.restricoes_atendidas or "Zero Lactose" in proto.base_lactea:
        tendencias_identificadas.append(
            "Inclusão Digestiva Zero Lactose: amplia o público endereçável em mais de 30% segundo recortes de restrições (Eixo C3)."
        )
    if "Reduzido em Açúcares" in proto.restricoes_atendidas or possui_edulcorante_natural:
        tendencias_identificadas.append(
            "Indulgência com Redução de Açúcares: principal driver de migração de sobremesas convencionais para funcionais."
        )
    if not tendencias_identificadas:
        tendencias_identificadas.append(
            "Indulgência Láctea Funcional em Porção Controlada: conveniência para consumo pós-almoço ou lanche da tarde."
        )

    alertas_tecnicos_eticos = [
        "Guardrail BioDessert (Frentes A/C): o interesse do consumidor por probióticos e bem-estar digestivo NÃO autoriza alegações terapêuticas ou de eficácia clínica no rótulo sem dossiê específico.",
    ]
    if cepa and "Bifidobacterium" in cepa.especie and ("Mousse" in proto.textura_formato or "Aerada" in proto.textura_formato):
        alertas_tecnicos_eticos.append(
            f"Atenção Tecnológica (Frente A/B): {cepa.codigo_cepa} ({cepa.especie}) é sensível ao oxigênio incorporado em texturas aeradas; recomenda-se envase com nitrogênio ou co-cultura protetora."
        )
    if proto.preco_alvo_brl > 9.50:
        alertas_tecnicos_eticos.append(
            f"Barreira de Preço (Eixo C4): preço-alvo de R$ {proto.preco_alvo_brl:.2f} supera a faixa ótima de experimentação recorrente (R$ 5,90–R$ 8,50)."
        )
    if margem_bruta_pct < 35.0:
        alertas_tecnicos_eticos.append(
            f"Alerta de Custo Industrial: custo estimado de R$ {custo_total_porcao:.2f}/porção deixa margem bruta de {margem_bruta_pct}%, abaixo do ideal para cadeia refrigerada."
        )

    estudos_relacionados = [
        {
            "titulo": e.titulo_estudo,
            "eixo": e.eixo,
            "metodo": e.metodo,
            "amostra": e.tamanho_amostra if e.tamanho_amostra is not None else "Não informado",
            "status_curadoria": e.status_curadoria,
        }
        for e in estudos[:4]
    ]

    segmento_match = next(
        (p for p in publicos if p.nome_segmento.lower() in proto.publico_alvo.lower()),
        publicos[0] if publicos else None,
    )

    return {
        "scores": {
            "aderencia_mercado": score_aderencia,
            "aceitacao_sensorial": score_sensorial,
            "saudabilidade": score_saudabilidade,
            "viabilidade_tecnica": score_viabilidade,
            "custo_beneficio": score_custo_beneficio,
        },
        "custos": {
            "porcao_g": proto.porcao_g,
            "custo_estimado_porcao_brl": custo_total_porcao,
            "preco_alvo_brl": proto.preco_alvo_brl,
            "margem_bruta_estimada_pct": margem_bruta_pct,
            "detalhamento": detalhamento_custos,
        },
        "cepa_detalhe": {
            "codigo": cepa.codigo_cepa if cepa else proto.cepa_probiotica,
            "especie": cepa.especie if cepa else "Não informado",
            "faixa_ph_otima": cepa.faixa_ph_otima if cepa else "4.5 - 5.2",
            "viabilidade_alvo_ufc": cepa.viabilidade_alvo_ufc if cepa else "10^8 a 10^9 UFC/porção",
            "nivel_evidencia": cepa.nivel_evidencia_frente_a if cepa else "Em revisão pela Frente A",
        },
        "segmento_aderente": {
            "nome": segmento_match.nome_segmento if segmento_match else proto.publico_alvo,
            "faixa_etaria": segmento_match.faixa_etaria if segmento_match else "Adultos 20–45 anos",
            "disposicao_preco_brl": segmento_match.disposicao_preco_brl if segmento_match else "R$ 6,00 a R$ 8,50",
            "barreiras": segmento_match.barreiras_compra if segmento_match else "Preço elevado e sabor residual de edulcorante",
        },
        "tendencias_mercado": tendencias_identificadas,
        "alertas_tecnicos_e_eticos": alertas_tecnicos_eticos,
        "estudos_base_utilizados": estudos_relacionados,
    }
