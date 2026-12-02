from __future__ import annotations

from datetime import date

from sqlalchemy.orm import Session

from .models import (
    CepaProbiotica,
    Estudo,
    EstudoAtributo,
    Fonte,
    IngredienteFormulacao,
    PrototipoSobremesa,
    PublicoSegmento,
)
from .schemas import PrototipoInput
from .services.evaluator import evaluate_prototype_formula


def seed_initial_data(db: Session) -> None:
    if db.query(Fonte).count() > 0:
        return

    # 1. Fontes (Seção 1.5 e 1.12 do documento da Frente C)
    f_pmc = Fonte(
        titulo="Consumer Behavior and Choice for New Functional Dairy Products",
        autoria="Sajdakowska M.; Gębski J.; Gutkowska K.; Żakowska-Biemans S.",
        ano=2019,
        tipo="Artigo científico revisado por pares",
        doi_ou_url="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6835840/",
        data_acesso=date(2026, 12, 2),
        pais_regiao="Polônia / União Europeia",
        licenca="CC BY 4.0",
    )
    f_senso = Fonte(
        titulo="Sensometric Society — Dairy & Functional Desserts Sensory Datasets",
        autoria="Sensometric Society Curated Repository",
        ano=2024,
        tipo="Repositório de dados sensoriais",
        doi_ou_url="https://sensometric.org/datasets",
        data_acesso=date(2026, 12, 2),
        pais_regiao="Multicêntrico Internacional",
        licenca="Uso acadêmico mediante citação obrigatória",
    )
    f_kaggle = Fonte(
        titulo="Food Choices — College Students Preferences and Nutritional Perception",
        autoria="Bora Pajo — Mercyhurst University",
        ano=2017,
        tipo="Base empírica aberta (CSV/XLSX)",
        doi_ou_url="https://www.kaggle.com/borapajo/food-choices",
        data_acesso=date(2026, 12, 2),
        pais_regiao="Estados Unidos (Pensilvânia)",
        licenca="Domínio Público (CC0)",
    )
    f_br_ital = Fonte(
        titulo="Aceitação Sensorial e Intenção de Compra de Sobremesas Lácteas Simbióticas no Brasil",
        autoria="Esmerino E. A.; Cruz A. G.; Bolini H. M. A. (Síntese Literatura Nacional)",
        ano=2023,
        tipo="Artigo científico / Teste sensorial",
        doi_ou_url="https://europepmc.org/",
        data_acesso=date(2026, 12, 2),
        pais_regiao="Brasil (Sudeste e Nordeste)",
        licenca="Citação acadêmica",
    )
    f_off = Fonte(
        titulo="Open Food Facts — Base Colaborativa de Produtos Lácteos e Alegações de Rótulo",
        autoria="Open Food Facts Contributors",
        ano=2026,
        tipo="API REST pública de produtos",
        doi_ou_url="https://world.openfoodfacts.org/api/v2/search",
        data_acesso=date(2026, 12, 2),
        pais_regiao="Global / Recorte Brasil",
        licenca="ODbL (Banco) e DbCL (Conteúdo)",
    )

    db.add_all([f_pmc, f_senso, f_kaggle, f_br_ital, f_off])
    db.flush()

    # 2. Estudos da Frente C (Eixos C1 a C5)
    estudos_seed = [
        (
            Estudo(
                fonte_id=f_br_ital.id,
                eixo="C2",
                titulo_estudo="Impacto da inulina e polpa de frutas vermelhas na textura e doçura percebida de flan lácteo probiótico",
                objetivo="Avaliar aceitação global, cremosidade e intenção de compra de sobremesas lácteas reduzidas em açúcar.",
                populacao="Consumidores regulares de derivados lácteos (18 a 52 anos)",
                local="Brasil (Campinas/SP e Recife/PE)",
                periodo="2023",
                produto="Flan / Petit suisse funcional probiótico",
                metodo="Teste sensorial",
                tamanho_amostra=140,
                tipo_informacao="Comportamento observado",
                escala_unidade="Escala hedônica 9 pontos (convertida em % de aceitação)",
                indice_aceitacao_pct=84.6,
                resultados="Formulações com inulina (3%) mantiveram cremosidade equivalente à versão integral, com 84,6% de aceitação global em frutas vermelhas e cacau.",
                limitacoes="Teste em laboratório sensorial controlado; não avalia recompra em gôndola real.",
                status_curadoria="Verificado",
                extras={"nota_comparabilidade": "Alta aderência ao público urbano brasileiro."},
            ),
            ["Sabor", "Textura", "Fibras e funcionais", "Probióticos e prebióticos", "Aceitação"],
        ),
        (
            Estudo(
                fonte_id=f_pmc.id,
                eixo="C4",
                titulo_estudo="Determinantes de escolha e barreiras frente a novos lácteos enriquecidos",
                objetivo="Identificar motivações, ceticismo de rótulo e sensibilidade a preço em novos produtos lácteos funcionais.",
                populacao="Consumidores adultos responsáveis pelas compras domésticas",
                local="Polônia",
                periodo="2018-2019",
                produto="Sobremesas lácteas fermentadas e iogurtes funcionais",
                metodo="Questionário",
                tamanho_amostra=485,
                tipo_informacao="Intenção de compra",
                escala_unidade="Escala Likert 7 pontos",
                indice_aceitacao_pct=73.2,
                resultados="Consumidores aceitam pagar prêmio moderado quando os ingredientes parecem naturais e familiares; excesso de aditivos reduz confiança no rótulo.",
                limitacoes="Amostra europeia; exige cautela na extrapolação direta para faixas de renda brasileiras.",
                status_curadoria="Verificado",
                extras={"pmcid": "PMC6835840"},
            ),
            ["Ingredientes naturais", "Preço e fatores de compra", "Probióticos e prebióticos", "Aceitação"],
        ),
        (
            Estudo(
                fonte_id=f_kaggle.id,
                eixo="C1",
                titulo_estudo="Hábitos alimentares, busca por indulgência saudável e percepção calórica em jovens universitários",
                objetivo="Mapear escolhas de lanches rápidos, conforto emocional e leitura nutricional em público jovem.",
                populacao="Estudantes universitários de graduação (18 a 24 anos)",
                local="Erie, Pensilvânia (EUA)",
                periodo="2017",
                produto="Snacks e sobremesas prontas para consumo",
                metodo="Questionário",
                tamanho_amostra=126,
                tipo_informacao="Preferência declarada",
                escala_unidade="Frequência e preferência categórica",
                indice_aceitacao_pct=69.5,
                resultados="Praticidade em porção individual (grab-and-go) e equilíbrio entre indulgência (chocolate/frutas) e menor culpa calórica lideram escolhas.",
                limitacoes="Amostra restrita a 126 estudantes de uma única universidade norte-americana; proibido generalizar para população geral.",
                status_curadoria="Verificado",
                extras={"licenca_dataset": "CC0"},
            ),
            ["Sabor", "Aparência", "Preço e fatores de compra"],
        ),
        (
            Estudo(
                fonte_id=f_senso.id,
                eixo="C3",
                titulo_estudo="Mapa de preferência externa e penalidade de residual amargo em matrizes lácteas zero lactose e sem açúcar adicionado",
                objetivo="Quantificar impacto sensorial de edulcorantes e hidrólise da lactose na aceitação sensorial.",
                populacao="Painel de consumidores habituais de lácteos zero lactose",
                local="Multicêntrico",
                periodo="2022-2024",
                produto="Sobremesa láctea cremosa zero lactose",
                metodo="Teste sensorial",
                tamanho_amostra=112,
                tipo_informacao="Comportamento observado",
                escala_unidade="Análise de penalidade + escala 9 pontos",
                indice_aceitacao_pct=81.0,
                resultados="A hidrólise enzimática da lactose aumenta a doçura percebida naturalmente, permitindo reduzir edulcorantes em 25% e evitar residual metálico.",
                limitacoes="Variação conforme teor de gordura da base láctea.",
                status_curadoria="Verificado",
                extras={"destaque_pd": "Sinergia técnica direta com Frente B."},
            ),
            ["Restrições alimentares", "Sabor", "Textura", "Aceitação"],
        ),
        (
            Estudo(
                fonte_id=f_off.id,
                eixo="C5",
                titulo_estudo="Panorama de alegações de rótulo, porções e composição nutricional de sobremesas lácteas no varejo",
                objetivo="Levantar atributos declarados em embalagens de iogurtes especiais, flans proteicos e sobremesas fermentadas.",
                populacao="Não aplicável (levantamento de produtos de gôndola)",
                local="Varejo alimentar / Base global e Brasil",
                periodo="2025-2026",
                produto="Sobremesas lácteas refrigeradas (90g a 140g)",
                metodo="Relatório de mercado",
                tamanho_amostra=None,
                tipo_informacao="Informação de mercado",
                escala_unidade="Contagem e perfil nutricional por 100g",
                indice_aceitacao_pct=None,
                resultados="Crescimento de rótulos combinando 'Zero Lactose' + 'Zero Adição de Açúcares' + 'Fonte de Fibras/Proteínas' em potes de 90g–110g.",
                limitacoes="Dados colaborativos de rótulo; presença no mercado não comprova aceitação sensorial nem eficácia funcional.",
                status_curadoria="Em curadoria",
                extras={"nota_dados_ausentes": "Tamanho amostral e aceitação marcados como Não aplicável."},
            ),
            ["Restrições alimentares", "Fibras e funcionais", "Preço e fatores de compra"],
        ),
    ]

    for est, lista_atrib in estudos_seed:
        db.add(est)
        db.flush()
        for atr in lista_atrib:
            db.add(EstudoAtributo(estudo_id=est.id, atributo=atr))

    # 3. Públicos e Segmentos (Banco C2)
    db.add_all(
        [
            PublicoSegmento(
                nome_segmento="Jovens Adultos Ativos & Universitários",
                faixa_etaria="18 a 29 anos",
                contexto_consumo="Lanche prático entre aulas/trabalho ou sobremesa noturna com menor teor de açúcar.",
                interesse_principal="Praticidade, sabor indulgente (cacau, frutas vermelhas), aporte proteico e digestibilidade.",
                barreiras_compra="Preço unitário acima de R$ 8,00 e textura arenosa.",
                disposicao_preco_brl="R$ 5,50 a R$ 7,90 (pote 100g)",
                fonte_id=f_kaggle.id,
                status_curadoria="Verificado",
            ),
            PublicoSegmento(
                nome_segmento="Consumidores com Intolerância à Lactose / Conforto Digestivo",
                faixa_etaria="25 a 55 anos",
                contexto_consumo="Substituição de sobremesas lácteas tradicionais pós-almoço.",
                interesse_principal="Zero lactose seguro, fibras prebióticas, culturas probióticas e lista limpa de ingredientes.",
                barreiras_compra="Desconfiança em alegações exageradas e residual artificial de adoçantes.",
                disposicao_preco_brl="R$ 6,50 a R$ 9,20 (pote 100g)",
                fonte_id=f_senso.id,
                status_curadoria="Verificado",
            ),
            PublicoSegmento(
                nome_segmento="Famílias & Público Maduro Focado em Redução de Açúcar",
                faixa_etaria="40 a 65 anos",
                contexto_consumo="Consumo domiciliar refrigerado em embalagens multipack ou unitárias.",
                interesse_principal="Baixo índice glicêmico, sabores clássicos suaves (maracujá, coco, ameixa, baunilha) e fibras.",
                barreiras_compra="Rótulos difíceis de ler e acidez excessiva.",
                disposicao_preco_brl="R$ 5,90 a R$ 8,50 (pote 100g)",
                fonte_id=f_pmc.id,
                status_curadoria="Verificado",
            ),
        ]
    )

    # 4. Cepas Probióticas (Frente A)
    db.add_all(
        [
            CepaProbiotica(
                codigo_cepa="BB-12 (Bifidobacterium animalis lactis)",
                especie="Bifidobacterium animalis subsp. lactis",
                matriz_recomendada="Flans fermentados, petit suisse cremoso e pudins lácteos refrigerados (baixa aeração).",
                faixa_ph_otima="4.5 – 5.4",
                viabilidade_alvo_ufc="10^8 a 10^9 UFC/porção até o fim da vida de prateleira",
                impacto_sensorial="Perfil suave, baixa pós-acidificação durante estocagem refrigerada.",
                nivel_evidencia_frente_a="Alta documentação tecnológica em matrizes lácteas",
                custo_dose_porcao_brl=0.36,
            ),
            CepaProbiotica(
                codigo_cepa="LGG (Lacticaseibacillus rhamnosus GG)",
                especie="Lacticaseibacillus rhamnosus",
                matriz_recomendada="Sobremesas lácteas com polpa de frutas, géis lácteos e bases híbridas lácteo-vegetais.",
                faixa_ph_otima="4.2 – 5.6",
                viabilidade_alvo_ufc=">= 10^8 UFC/porção (28 dias a 4°C)",
                impacto_sensorial="Leve nota láctea fresca; excelente estabilidade em matrizes frutadas.",
                nivel_evidencia_frente_a="Alta estabilidade ácida e tecnológica documentada",
                custo_dose_porcao_brl=0.39,
            ),
            CepaProbiotica(
                codigo_cepa="LA-5 (Lactobacillus acidophilus)",
                especie="Lactobacillus acidophilus",
                matriz_recomendada="Cremes lácteos simbióticos com inulina ou FOS em co-cultura suave.",
                faixa_ph_otima="4.6 – 5.5",
                viabilidade_alvo_ufc="10^8 UFC/porção",
                impacto_sensorial="Boa compatibilidade com cacau, baunilha e frutas tropicais.",
                nivel_evidencia_frente_a="Consolidada em lácteos simbióticos refrigerados",
                custo_dose_porcao_brl=0.31,
            ),
            CepaProbiotica(
                codigo_cepa="BGP93 (Lacticaseibacillus casei)",
                especie="Lacticaseibacillus casei",
                matriz_recomendada="Sobremesas lácteas aeradas/mousses e pudins zero lactose.",
                faixa_ph_otima="4.4 – 5.8",
                viabilidade_alvo_ufc="10^8 a 10^9 UFC/porção",
                impacto_sensorial="Alta tolerância ao oxigênio dissolvido, ideal para texturas aeradas.",
                nivel_evidencia_frente_a="Boa robustez tecnológica frente a batimento e envase",
                custo_dose_porcao_brl=0.34,
            ),
        ]
    )

    # 5. Ingredientes de Formulação e Custos (Frente B)
    db.add_all(
        [
            IngredienteFormulacao(
                nome="Leite Desnatado Hidrolisado (Zero Lactose)",
                categoria="Base Láctea",
                funcao_tecnica="Matriz proteica principal com doçura natural ampliada pela quebra da lactose em glicose + galactose.",
                impacto_sensorial="Corpo leve e dulçor limpo inicial, reduzindo necessidade de edulcorantes.",
                tags_restricao=["Zero Lactose", "Reduzido em Gorduras"],
                dosagem_tipica_pct=78.0,
                custo_kg_brl=13.80,
            ),
            IngredienteFormulacao(
                nome="Base Láctea Concentrada + WPC 80 (High Protein)",
                categoria="Base Láctea",
                funcao_tecnica="Eleva teor proteico (>8g/porção) e viscosidade estrutural.",
                impacto_sensorial="Textura densa tipo grego/petit suisse premium.",
                tags_restricao=["Alto Teor Proteico", "Sem Glúten"],
                dosagem_tipica_pct=78.0,
                custo_kg_brl=19.40,
            ),
            IngredienteFormulacao(
                nome="Matriz Híbrida Leite Zero Lactose + Creme de Coco",
                categoria="Base Láctea",
                funcao_tecnica="Combina proteínas lácteas de alta digestibilidade com lipídios cremosos de coco.",
                impacto_sensorial="Alta cremosidade e notas tropicais indulgentes.",
                tags_restricao=["Zero Lactose", "Sem Glúten"],
                dosagem_tipica_pct=78.0,
                custo_kg_brl=17.90,
            ),
            IngredienteFormulacao(
                nome="Polpa Natural de Frutas Vermelhas (Morango, Amora, Framboesa)",
                categoria="Sabor/Fruta",
                funcao_tecnica="Perfil aromático líder em aceitação sensorial e cor natural de antocianinas.",
                impacto_sensorial="Equilíbrio agridoce vibrante que mascara notas funcionais.",
                tags_restricao=["Clean Label / Ingredientes Naturais"],
                dosagem_tipica_pct=12.0,
                custo_kg_brl=28.50,
            ),
            IngredienteFormulacao(
                nome="Cacau Alcalino 70% + Extrato Natural de Baunilha",
                categoria="Sabor/Fruta",
                funcao_tecnica="Indulgência sensorial clássica rica em polifenóis do cacau.",
                impacto_sensorial="Sabor intenso de sobremesa de chocolate com alta aceitação jovem/adulta.",
                tags_restricao=["Clean Label / Ingredientes Naturais"],
                dosagem_tipica_pct=10.0,
                custo_kg_brl=34.00,
            ),
            IngredienteFormulacao(
                nome="Redução Natural de Maracujá com Camomila",
                categoria="Sabor/Fruta",
                funcao_tecnica="Perfil autoral brasileiro voltado a ocasiões de consumo noturno/relaxamento.",
                impacto_sensorial="Acidez tropical aromática equilibrada por notas florais suaves.",
                tags_restricao=["Clean Label / Ingredientes Naturais"],
                dosagem_tipica_pct=12.0,
                custo_kg_brl=26.90,
            ),
            IngredienteFormulacao(
                nome="Purê de Manga Palmer com Toque de Cúrcuma",
                categoria="Sabor/Fruta",
                funcao_tecnica="Dulçor natural elevado da manga madura e cor dourada clean label.",
                impacto_sensorial="Textura aveludada tropical e menor demanda de adoçamento externo.",
                tags_restricao=["Clean Label / Ingredientes Naturais"],
                dosagem_tipica_pct=12.0,
                custo_kg_brl=23.40,
            ),
            IngredienteFormulacao(
                nome="Inulina de Chicória (Fibra Prebiótica)",
                categoria="Fibra Prebiótica",
                funcao_tecnica="Substituto tecnológico de gordura (fat mimetic) e substrato prebiótico seletivo.",
                impacto_sensorial="Aumenta cremosidade e arredonda sensação bucal sem sabor residual.",
                tags_restricao=["Fonte de Fibras", "Clean Label / Ingredientes Naturais"],
                dosagem_tipica_pct=3.5,
                custo_kg_brl=46.00,
            ),
            IngredienteFormulacao(
                nome="Fruto-oligossacarídeos (FOS)",
                categoria="Fibra Prebiótica",
                funcao_tecnica="Fibra solúvel de cadeia curta com leve poder adoçante (~30% da sacarose).",
                impacto_sensorial="Contribui para dulçor inicial limpo e sinergia simbiótica.",
                tags_restricao=["Fonte de Fibras", "Reduzido em Açúcares"],
                dosagem_tipica_pct=3.0,
                custo_kg_brl=49.50,
            ),
            IngredienteFormulacao(
                nome="Blend Eritritol + Estévia Reb M",
                categoria="Edulcorante",
                funcao_tecnica="Sistema edulcorante de alta pureza sem impacto glicêmico.",
                impacto_sensorial="Perfil próximo à sacarose com mínima nota amarga residual (Reb M).",
                tags_restricao=["Reduzido em Açúcares", "Zero Adição de Açúcares"],
                dosagem_tipica_pct=2.2,
                custo_kg_brl=68.00,
            ),
            IngredienteFormulacao(
                nome="Pectina Cítrica Amidada + Amido Nativo",
                categoria="Texturizante",
                funcao_tecnica="Estabilização da rede proteica ácida e prevenção de sinérese (soro aparente).",
                impacto_sensorial="Corte limpo de colher e brilho superficial atraente.",
                tags_restricao=["Clean Label / Ingredientes Naturais", "Sem Glúten"],
                dosagem_tipica_pct=1.2,
                custo_kg_brl=82.00,
            ),
        ]
    )
    db.commit()

    # 6. Protótipos iniciais pré-avaliados (Produto 4)
    exemplos = [
        PrototipoInput(
            nome="BioVelvet Berry Simbiótico Zero Lactose",
            publico_alvo="Consumidores com Intolerância à Lactose / Conforto Digestivo",
            base_lactea="Leite Desnatado Hidrolisado (Zero Lactose)",
            sabor_principal="Polpa Natural de Frutas Vermelhas (Morango, Amora, Framboesa)",
            textura_formato="Flan Cremoso de Colher",
            cepa_probiotica="BB-12 (Bifidobacterium animalis lactis)",
            ingredientes_funcionais=[
                "Inulina de Chicória (Fibra Prebiótica)",
                "Blend Eritritol + Estévia Reb M",
                "Pectina Cítrica Amidada + Amido Nativo",
            ],
            restricoes_atendidas=[
                "Zero Lactose",
                "Reduzido em Açúcares",
                "Clean Label / Ingredientes Naturais",
            ],
            porcao_g=100,
            preco_alvo_brl=7.49,
        ),
        PrototipoInput(
            nome="ChocoPro BioMousse High Protein",
            publico_alvo="Jovens Adultos Ativos & Universitários",
            base_lactea="Base Láctea Concentrada + WPC 80 (High Protein)",
            sabor_principal="Cacau Alcalino 70% + Extrato Natural de Baunilha",
            textura_formato="Mousse Aerada Refrigerada",
            cepa_probiotica="BGP93 (Lacticaseibacillus casei)",
            ingredientes_funcionais=[
                "Fruto-oligossacarídeos (FOS)",
                "Blend Eritritol + Estévia Reb M",
            ],
            restricoes_atendidas=[
                "Reduzido em Açúcares",
                "Alto Teor Proteico",
            ],
            porcao_g=110,
            preco_alvo_brl=7.90,
        ),
    ]

    for ex in exemplos:
        aval = evaluate_prototype_formula(db, ex)
        sc = aval["scores"]
        cu = aval["custos"]
        db.add(
            PrototipoSobremesa(
                nome=ex.nome,
                publico_alvo=ex.publico_alvo,
                base_lactea=ex.base_lactea,
                sabor_principal=ex.sabor_principal,
                textura_formato=ex.textura_formato,
                cepa_probiotica=ex.cepa_probiotica,
                ingredientes_funcionais=ex.ingredientes_funcionais,
                restricoes_atendidas=ex.restricoes_atendidas,
                porcao_g=ex.porcao_g,
                preco_alvo_brl=ex.preco_alvo_brl,
                custo_estimado_porcao_brl=cu["custo_estimado_porcao_brl"],
                margem_bruta_estimada_pct=cu["margem_bruta_estimada_pct"],
                score_aderencia_mercado=sc["aderencia_mercado"],
                score_aceitacao_sensorial=sc["aceitacao_sensorial"],
                score_saudabilidade=sc["saudabilidade"],
                score_viabilidade_tecnica=sc["viabilidade_tecnica"],
                score_custo_beneficio=sc["custo_beneficio"],
                resumo_avaliacao=aval,
            )
        )
    db.commit()
