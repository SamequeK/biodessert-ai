# 🧪 BioDessert AI — DataHub, Prototipagem & Co-piloto Gemini

Plataforma full-stack inspirada no **NotCo AI (Giuseppe)** para apoio à Pesquisa & Desenvolvimento (P&D) de **sobremesas lácteas funcionais**, integrando **Consumidores (Frente C)**, **Ingredientes e Formulações (Frente B)** e **Cepas Probióticas (Frente A)** do **Projeto BioDessert DataHub**.

---

## ✨ Principais Funcionalidades

- **🤖 Chatbot Co-piloto com Google Gemini API:** Responde perguntas estratégicas e avalia formulações cruzando os estudos curados no PostgreSQL com APIs externas em tempo real (Open Food Facts v2, Europe PMC / PubMed Central, IBGE Laticínios e USDA FoodData).
- **🍨 Laboratório de Protótipos de Sobremesa Láctea:** Monte protótipos escolhendo matriz láctea, sabor, textura, cepa probiótica, fibras/edulcorantes, restrições alimentares, porção e preço-alvo — recebendo nota de **Aderência de Mercado**, **Aceitação Sensorial**, **Tendências**, **Sinergia de Ingredientes** e **Custo Estimado por Porção**.
- **📊 DataHub & Analytics:** Gráficos interativos dos eixos C1 a C5, comparativo de produtos reais de mercado via **Open Food Facts v2**, busca científica ao vivo via **Europe PMC**, e composição detalhada de custos.
- **🔐 Painel de Credenciais & Integrações:** Tela de login com acesso rápido de demonstração e painel dedicado onde você pode **visualizar (mostrar/ocultar), testar e atualizar sua chave da API do Gemini (`GEMINI_API_KEY`)** e acompanhar o status de cada API conectada.

---

## 🏗️ Tecnologias Utilizadas

| Camada | Tecnologias |
| :--- | :--- |
| **Back-end** | Python 3.12+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Google GenAI SDK (`Interactions API`) |
| **Banco de Dados** | PostgreSQL 16 (produção/Docker) e suporte a SQLite em testes automatizados (`pytest`) |
| **Front-end** | React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons |
| **Infra & Qualidade** | Docker, Docker Compose, Pytest, GitHub Actions CI, Conventional Commits |

---

## 🌿 Estrutura de Branches (Engenharia de Software)

O repositório segue separação clara de ambientes e frentes:

- `main` — Produção / baseline estável
- `homologacao` — Ambiente de homologação e validação integrada
- `dev` — Integração de desenvolvimento contínuo
- `backend` — Frente de API, banco de dados PostgreSQL, conectores externos e IA
- `frontend` — Frente de interface web, gráficos, laboratório de protótipos e chat
- `feat/*` e `update/*` — Branches de funcionalidades e melhorias

---

## 🚀 Acessos Locais e Credenciais

Suba todo o ambiente com Docker Compose:

```bash
docker compose up -d --build
```

| Serviço | Endereço Local | Observação |
| :--- | :--- | :--- |
| **Front-end (Web App)** | `http://localhost:5174` | Interface completa (Login, Dashboard, Protótipo, Chat e Credenciais) |
| **Back-end (API REST)** | `http://localhost:8000` | Endpoints `/api/v1/*` |
| **Swagger / OpenAPI** | `http://localhost:8000/docs` | Documentação interativa e teste dos endpoints |
| **PostgreSQL 16** | `127.0.0.1:5433` | Banco `biodessert_datahub` (`biodessert` / `biodessert_dev_2026`) |

### 🔑 Credenciais de Acesso Local (Plataforma)

| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| **Coordenador / Admin** | `sameque.kadmiel@biodessert.ai` | `BioDessert@2026` |
| **Pesquisador Frente C** | `pesquisa.frentec@biodessert.ai` | `Pesquisa@2026` |

### 🤖 Configurando suas Credenciais do Google Gemini

Você pode configurar e visualizar sua chave do Gemini de **duas formas**:
1. **Direto pela Interface Web:** Faça login em `http://localhost:5174`, abra a aba **"Credenciais & APIs"**, cole sua `GEMINI_API_KEY`, use o ícone de olho (`👁️`) para inspecionar sua chave e clique em **Salvar e Testar Conexão**.
2. **Pelo arquivo `.env`:** Edite a variável `GEMINI_API_KEY=` no arquivo `.env` na raiz do projeto e reinicie o container `biodessert-backend`.

---

## 🧪 Executando Testes Automatizados

```bash
# Back-end (Pytest)
cd backend
pytest -v

# Front-end (TypeScript + Build Vite)
cd frontend
npm run build
```

---

## 📚 Documentação Adicional

- [Arquitetura, Modelo de Dados e Catálogo de APIs](docs/ARQUITETURA_E_APIS.md)
