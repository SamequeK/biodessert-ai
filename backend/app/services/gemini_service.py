from __future__ import annotations

from typing import Any

import httpx
from sqlalchemy.orm import Session

from ..config import get_gemini_credentials
from ..models import CepaProbiotica, Estudo, IngredienteFormulacao, PrototipoSobremesa
from ..schemas import ChatRequest
from .evaluator import evaluate_prototype_formula
from .external_apis import (
    get_ibge_dairy_context,
    search_europe_pmc,
    search_open_food_facts,
)

SYSTEM_PROMPT_BIODESSERT = """Você é o **BioDessert AI (Giuseppe Lácteo)**, co-piloto científico e mercadológico inspirado no NotCo AI para o desenvolvimento de **sobremesas lácteas funcionais** do projeto acadêmico **BioDessert DataHub**.

REGRAS OBRIGATÓRIAS DE ENGENHARIA E RIGOR CIENTÍFICO:
1. Responda sempre em **português brasileiro**, de forma estruturada, clara, objetiva e acionável para P&D.
2. Utilize explicitamente os dados fornecidos no CONTEXTO (Estudos da Frente C com método, amostra e status de curadoria; Cepas da Frente A; Ingredientes e Custos da Frente B; Produtos reais do Open Food Facts v2; Artigos do Europe PMC e contexto IBGE).
3. **GUARDRAIL CRÍTICO**: Jamais trate preferência/interesse do consumidor como comprovação clínica ou alegação terapêutica de saúde. Diferencie preferência declarada, intenção de compra e análise sensorial.
4. Cite as fontes e limitações metodológicas quando mencionar percentuais ou achados de estudos.
5. Ao avaliar um protótipo, comente: (a) Aderência de Mercado & Tendências, (b) Gosto e Aceitação Sensorial dos Consumidores, (c) Sinergia de Ingredientes e Cepa Probiótica, e (d) Viabilidade de Custos vs. Preço-Alvo."""


def test_gemini_connection(api_key: str | None = None, model: str | None = None) -> dict[str, Any]:
    creds = get_gemini_credentials()
    target_key = (api_key if api_key is not None else creds["api_key"]).strip()
    target_model = (model if model is not None else creds["model"]).strip() or "gemini-2.5-flash"

    if not target_key:
        return {
            "conectado": False,
            "modelo": target_model,
            "mensagem": "Nenhuma GEMINI_API_KEY configurada ainda. Insira sua chave no painel ou no arquivo .env.",
        }

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent"
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {
                        "text": "Responda apenas com 'Conexão BioDessert AI + Gemini ativa!' em uma linha."
                    }
                ],
            }
        ],
        "generationConfig": {"maxOutputTokens": 40, "temperature": 0.1},
    }
    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(url, params={"key": target_key}, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                texto = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "OK")
                    .strip()
                )
                return {
                    "conectado": True,
                    "modelo": target_model,
                    "mensagem": f"Credencial validada com sucesso no Google Gemini ({target_model}). Resposta: {texto}",
                }
            erro_msg = resp.json().get("error", {}).get("message", resp.text[:180])
            return {
                "conectado": False,
                "modelo": target_model,
                "mensagem": f"Falha ao autenticar no Gemini (HTTP {resp.status_code}): {erro_msg}",
            }
    except Exception as exc:
        return {
            "conectado": False,
            "modelo": target_model,
            "mensagem": f"Erro de rede ao contatar API do Gemini: {exc}",
        }


def _build_local_data_driven_reply(
    pergunta: str,
    avaliacao_proto: dict[str, Any] | None,
    nome_proto: str | None,
    estudos: list[Estudo],
    off_data: dict[str, Any],
    epmc_data: dict[str, Any],
    ibge_data: dict[str, Any],
    aviso_gemini: str,
) -> str:
    linhas = []
    if nome_proto and avaliacao_proto:
        sc = avaliacao_proto["scores"]
        cu = avaliacao_proto["custos"]
        cepa = avaliacao_proto["cepa_detalhe"]
        seg = avaliacao_proto["segmento_aderente"]
        linhas.append(f"### 🍨 Parecer Integrado para o Protótipo **{nome_proto}**")
        linhas.append(
            f"- **Aderência Geral ao Mercado:** **{sc['aderencia_mercado']}/100** | "
            f"**Aceitação Sensorial Estimada:** **{sc['aceitacao_sensorial']}/100** | "
            f"**Saudabilidade:** **{sc['saudabilidade']}/100**"
        )
        linhas.append(
            f"- **Custos & Posicionamento (Frente B + Eixo C4):** Custo estimado de **R$ {cu['custo_estimado_porcao_brl']:.2f}** "
            f"por porção de {cu['porcao_g']}g frente ao preço-alvo de **R$ {cu['preco_alvo_brl']:.2f}** "
            f"(margem bruta estimada de **{cu['margem_bruta_estimada_pct']}%**). Faixa de disposição do segmento *{seg['nome']}*: {seg['disposicao_preco_brl']}."
        )
        linhas.append(
            f"- **Sinergia Tecnológica & Probiótica (Frente A/B):** Cepa selecionada **{cepa['codigo']}** (*{cepa['especie']}*), "
            f"pH ótimo {cepa['faixa_ph_otima']}, meta de viabilidade {cepa['viabilidade_alvo_ufc']}."
        )
        linhas.append("\n#### 📈 Tendências & Oportunidades Identificadas")
        for t in avaliacao_proto["tendencias_mercado"]:
            linhas.append(f"- {t}")
    else:
        linhas.append("### 🧬 Análise BioDessert DataHub (Frentes A, B e C)")
        linhas.append(f"Consulta analisada: *\"{pergunta}\"*")

    linhas.append("\n#### 👥 Evidências de Consumidores (Frente C — Estudos Rastreáveis)")
    for est in estudos[:3]:
        amostra_txt = f"n={est.tamanho_amostra}" if est.tamanho_amostra else "amostra não informada"
        linhas.append(
            f"- **[{est.eixo} | {est.metodo} | {amostra_txt} | Status: {est.status_curadoria}]** "
            f"*{est.titulo_estudo}*: {est.resultados} *(Limitação: {est.limitacoes})*"
        )

    if off_data.get("itens"):
        linhas.append("\n#### 🛒 Referências Reais de Mercado (Open Food Facts API v2)")
        for prod in off_data["itens"][:3]:
            linhas.append(
                f"- **{prod['produto']}** ({prod['marca']}) — Nutri-Score: `{prod['nutriscore']}`, "
                f"Açúcares/100g: `{prod['acucares_100g']}g`, Proteínas/100g: `{prod['proteinas_100g']}g`"
            )

    if epmc_data.get("artigos"):
        art = epmc_data["artigos"][0]
        linhas.append(
            f"\n#### 📚 Literatura Científica Conectada (Europe PMC) & Contexto Brasil (IBGE)\n"
            f"- **Artigo:** *{art['titulo']}* ({art['ano']}, {art['id']}) — {art['resumo_curto']}\n"
            f"- **Contexto Econômico Brasil ({ibge_data['fonte']}):** {ibge_data['insight_frente_c']}"
        )

    linhas.append(
        "\n> ⚠️ **Nota de Governança Científica:** Preferências sensoriais e interesse por probióticos refletem percepção do consumidor (Frente C) e não configuram comprovação de eficácia clínica (Frente A)."
    )
    if aviso_gemini:
        linhas.append(f"\n> 💡 *{aviso_gemini}*")

    return "\n".join(linhas)


def generate_chat_response(db: Session, req: ChatRequest) -> dict[str, Any]:
    estudos = db.query(Estudo).all()
    cepas = db.query(CepaProbiotica).all()
    ingredientes = db.query(IngredienteFormulacao).all()

    avaliacao_proto: dict[str, Any] | None = None
    nome_proto: str | None = None

    if req.prototipo_rascunho is not None:
        nome_proto = req.prototipo_rascunho.nome
        avaliacao_proto = evaluate_prototype_formula(db, req.prototipo_rascunho)
    elif req.prototipo_id:
        saved = (
            db.query(PrototipoSobremesa)
            .filter(PrototipoSobremesa.id == req.prototipo_id)
            .first()
        )
        if saved:
            nome_proto = saved.nome
            avaliacao_proto = saved.resumo_avaliacao

    termo_off = "probiotic yogurt dessert"
    if req.prototipo_rascunho:
        termo_off = f"yogurt dessert {req.prototipo_rascunho.sabor_principal.split()[0]}"

    off_data = (
        search_open_food_facts(termo=termo_off, limite=3)
        if req.incluir_busca_externa
        else {"itens": []}
    )
    epmc_data = (
        search_europe_pmc(
            termo="probiotic dairy dessert sensory consumer acceptance", limite=2
        )
        if req.incluir_busca_externa
        else {"artigos": []}
    )
    ibge_data = get_ibge_dairy_context()

    creds = get_gemini_credentials()
    api_key = creds["api_key"]
    model = creds["model"]

    resumo_estudos = "\n".join(
        [
            f"- [{e.eixo} | Método: {e.metodo} | Amostra: {e.tamanho_amostra or 'Não informado'} | Curadoria: {e.status_curadoria}] "
            f"{e.titulo_estudo} ({e.fonte.autoria}, {e.fonte.ano}): {e.resultados} | Limitações: {e.limitacoes}"
            for e in estudos
        ]
    )
    resumo_cepas = "\n".join(
        [
            f"- {c.codigo_cepa} ({c.especie}): pH {c.faixa_ph_otima}, dose {c.viabilidade_alvo_ufc}, R$ {c.custo_dose_porcao_brl:.2f}/porção, evidência: {c.nivel_evidencia_frente_a}"
            for c in cepas
        ]
    )
    resumo_ingredientes = "\n".join(
        [
            f"- {i.nome} [{i.categoria}]: {i.funcao_tecnica} | Impacto sensorial: {i.impacto_sensorial} | R$ {i.custo_kg_brl:.2f}/kg"
            for i in ingredientes[:10]
        ]
    )

    contexto_rag = (
        f"=== ESTUDOS FRENTE C (CONSUMIDORES) ===\n{resumo_estudos}\n\n"
        f"=== CEPAS FRENTE A ===\n{resumo_cepas}\n\n"
        f"=== INGREDIENTES E CUSTOS FRENTE B ===\n{resumo_ingredientes}\n\n"
        f"=== PRODUTOS DE MERCADO (OPEN FOOD FACTS v2) ===\n{off_data.get('itens', [])}\n\n"
        f"=== ARTIGOS CIENTÍFICOS (EUROPE PMC) ===\n{epmc_data.get('artigos', [])}\n\n"
        f"=== INDICADOR ECONÔMICO BRASIL (IBGE) ===\n{ibge_data}\n\n"
    )
    if nome_proto and avaliacao_proto:
        contexto_rag += f"=== PROTÓTIPO ATUAL EM AVALIAÇÃO ({nome_proto}) ===\n{avaliacao_proto}\n\n"

    fontes_consultadas = [
        "PostgreSQL BioDessert DataHub (Frentes A, B e C)",
        off_data.get("fonte", "Open Food Facts API v2"),
        epmc_data.get("fonte", "Europe PMC REST API"),
        ibge_data.get("fonte", "IBGE SIDRA API"),
    ]

    if api_key:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        contents = []
        for h in req.historico[-6:]:
            role_gemini = "model" if h.role == "assistant" else "user"
            contents.append({"role": role_gemini, "parts": [{"text": h.content}]})

        contents.append(
            {
                "role": "user",
                "parts": [
                    {
                        "text": f"CONTEXTO DE DADOS DAS APIS E BANCOS:\n{contexto_rag}\n\nSOLICITAÇÃO DO USUÁRIO:\n{req.mensagem}"
                    }
                ],
            }
        )

        payload = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT_BIODESSERT}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.35, "maxOutputTokens": 1400},
        }
        try:
            with httpx.Client(timeout=22.0) as client:
                resp = client.post(url, params={"key": api_key}, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    texto_ia = (
                        data.get("candidates", [{}])[0]
                        .get("content", {})
                        .get("parts", [{}])[0]
                        .get("text", "")
                        .strip()
                    )
                    if texto_ia:
                        return {
                            "resposta": texto_ia,
                            "motor_ia": f"Google Gemini ({model})",
                            "gemini_ativo": True,
                            "fontes_consultadas": fontes_consultadas,
                            "avaliacao_prototipo": avaliacao_proto,
                            "produtos_mercado": off_data.get("itens", []),
                        }
                erro_detalhe = resp.json().get("error", {}).get("message", f"HTTP {resp.status_code}")
                aviso = f"A chave Gemini retornou '{erro_detalhe}'; exibindo análise estruturada direta do motor BioDessert DataHub."
        except Exception as exc:
            aviso = f"Tempo limite/rede ao consultar Gemini ({exc}); exibindo análise estruturada direta do motor BioDessert DataHub."
    else:
        aviso = (
            "Modo Analítico Local ativo: adicione sua GEMINI_API_KEY na aba 'Credenciais & APIs' "
            "para habilitar geração neural ao vivo com o Google Gemini."
        )

    resposta_fallback = _build_local_data_driven_reply(
        pergunta=req.mensagem,
        avaliacao_proto=avaliacao_proto,
        nome_proto=nome_proto,
        estudos=estudos,
        off_data=off_data,
        epmc_data=epmc_data,
        ibge_data=ibge_data,
        aviso_gemini=aviso,
    )
    return {
        "resposta": resposta_fallback,
        "motor_ia": "Motor Analítico BioDessert (Aguardando Chave Gemini)" if not api_key else f"Contingência Analítica ({model})",
        "gemini_ativo": False,
        "fontes_consultadas": fontes_consultadas,
        "avaliacao_prototipo": avaliacao_proto,
        "produtos_mercado": off_data.get("itens", []),
    }
