# Arquitetura, Banco de Dados e Catálogo de APIs — BioDessert AI

## 1. Visão Inspirada no NotCo AI (Giuseppe)

Assim como o **Giuseppe AI da NotCo** cruza bases moleculares, nutricionais, sensoriais e mercadológicas para cocriar formulações alimentícias com pesquisadores de P&D, o **BioDessert AI** atua como um **Co-piloto Inteligente de Formulação e Inteligência de Consumidores** voltado a **sobremesas lácteas funcionais**.

A solução integra os 4 produtos do **Projeto BioDessert DataHub**:
1. **Frente A — Probióticos e Cepas:** Viabilidade tecnológica, matriz láctea ideal, faixa de UFC e nível de evidência científica (separada de alegações clínicas).
2. **Frente B — Ingredientes e Formulações:** Bases lácteas/híbridas, fibras prebióticas, edulcorantes, texturizantes e estimativa de custo por porção (R$).
3. **Frente C — Consumidores e Mercado (Eixos C1 a C5):**
   - **C1:** Perfil e segmentação de público
   - **C2:** Preferências sensoriais e atributos (com método de coleta explícito)
   - **C3:** Necessidades, restrições e interesses alimentares
   - **C4:** Hábitos, motivações e barreiras de compra (diferenciando intenção declarada vs. comportamento observado)
   - **C5:** Contexto de mercado complementar
4. **Produto 4 — Protótipo Interativo + Chatbot Gemini:** O usuário monta um protótipo de sobremesa láctea e o avalia junto ao Chatbot com **Google Gemini**, obtendo aderência de mercado, tendências, aceitação sensorial, sinergia de ingredientes e estimativa de custos com rastreabilidade completa às fontes.

---

## 2. APIs Integradas e Recomendadas para Consumidores e P&D

Além das fontes mapeadas no documento técnico da Frente C, adicionamos APIs públicas abertas de alto valor para enriquecer o contexto de consumidores brasileiros, literatura científica e composição nutricional:

| API / Fonte | Domínio | Autenticação | Uso no BioDessert AI |
| :--- | :--- | :--- | :--- |
| **Google Gemini API** (`generativelanguage.googleapis.com`) | IA Generativa & Co-piloto | `GEMINI_API_KEY` (configurável via `.env` ou painel de credenciais) | Síntese contextualizada (RAG estruturado) avaliando o protótipo com base nos estudos curados e APIs externas. |
| **Open Food Facts API v2** (`world.openfoodfacts.org/api/v2`) | Produtos de Mercado (Eixo C5) | Pública (ODbL / DbCL — com atribuição) | Busca em tempo real de sobremesas lácteas, iogurtes funcionais, pudins e flans reais no mercado, comparando Nutri-Score, NOVA, açúcares, proteínas e rótulos. |
| **Europe PMC REST API** (`ebi.ac.uk/europepmc/webservices/rest`) | Estudos Científicos & Sensoriais (Eixos C1–C4) | Pública (sem chave) | **[Recomendação adicionada]** Consulta artigos científicos revisados por pares (incluindo PubMed Central / `PMC6835840`) sobre aceitação sensorial de sobremesas lácteas probióticas e comportamento do consumidor. |
| **IBGE SIDRA / IPCA API** (`servicodados.ibge.gov.br/api/v3`) | Consumo & Preços no Brasil (Eixos C1 e C5) | Pública (sem chave) | **[Recomendação adicionada]** Indicadores oficiais brasileiros de variação de preços e contexto econômico de leite e derivados (subitem sobremesas/iogurtes e laticínios), apoiando a análise de barreira de preço no Brasil. |
| **USDA FoodData Central API** (`api.nal.usda.gov/fdc/v1`) | Composição de Ingredientes (Frente B) | `DEMO_KEY` ou chave gratuita | **[Recomendação adicionada]** Referência bromatológica internacional para macronutrientes e fibras na simulação da formulação. |
| **Bases Curadas Locais (PostgreSQL)** | Estudos C1–C5, Sensometric & Food Choices | Interna | Armazena os estudos estruturados com `status_curadoria`, `metodo`, `tamanho_amostra`, `limitacoes` e tratamento explícito de dados ausentes (`Não informado`, `Não avaliado`). |

---

## 3. Governança de Dados e Guardrails Éticos

1. **Separação entre Interesse e Eficácia Clínica:** Respostas do Chatbot e relatórios de protótipo nunca convertem interesse do consumidor em alegação terapêutica ou de saúde.
2. **Rastreabilidade Obrigatória:** Cada estudo exibido ou enviado ao prompt do Gemini carrega fonte, autoria, ano, DOI/URL, tamanho amostral, método (`Teste sensorial`, `Questionário`, `Grupo focal`, `Relatório de mercado`) e `status_curadoria`.
3. **Dados Ausentes Padronizados:** Campos sem medição usam `Não informado`, `Não avaliado`, `Não aplicável` ou `Não localizado` (nunca `0` indevido).
4. **Conformidade LGPD:** Apenas dados agregados e anonimizados de pesquisas de consumidores são persistidos.

---

## 4. Fluxo de Engenharia de Software e Branches

- `main`: Versão estável consolidada.
- `homologacao`: Ambiente de validação pré-entrega e homologação integrada.
- `dev`: Branch central de integração contínua do time.
- `backend`: Frente dedicada à evolução da API FastAPI, banco PostgreSQL e conectores externos.
- `frontend`: Frente dedicada à evolução da interface React, Dashboard DataHub, Construtor de Protótipos e Chatbot.
- `feat/<funcionalidade>` e `update/<melhoria>`: Branches de trabalho individual testadas antes de cada merge.
