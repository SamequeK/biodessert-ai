from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite:///./test_biodessert.db"

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi.testclient import TestClient  # noqa: E402

from app.config import normalize_gemini_model  # noqa: E402
from app.main import app  # noqa: E402


def test_deprecated_model_auto_normalization():
    assert normalize_gemini_model("gemini-2.5-pro") == "gemini-3.8-flash"
    assert normalize_gemini_model("models/gemini-2.5-flash") == "gemini-3.8-flash"
    assert normalize_gemini_model("gemini-4-hydrogen") == "gemini-4-hydrogen"


def test_health_and_curated_frente_c_endpoints():
    with TestClient(app) as client:
        r_health = client.get("/health")
        assert r_health.status_code == 200
        assert r_health.json()["status"] == "healthy"
        assert r_health.json()["estudos_curados"] >= 5

        r_estudos = client.get("/api/v1/estudos")
        assert r_estudos.status_code == 200
        estudos = r_estudos.json()
        assert len(estudos) >= 5
        # Verifica rastreabilidade e tratamento de dados ausentes (Seção 1.5)
        estudo_mercado = next(e for e in estudos if e["eixo"] == "C5")
        assert estudo_mercado["tamanho_amostra"] is None
        assert estudo_mercado["tamanho_amostra_rotulo"] == "Não aplicável"
        assert estudo_mercado["indice_aceitacao_rotulo"] == "Não avaliado"

        r_filtro = client.get("/api/v1/estudos", params={"metodo": "Teste sensorial"})
        assert r_filtro.status_code == 200
        assert all(item["metodo"] == "Teste sensorial" for item in r_filtro.json())

        r_fontes = client.get("/api/v1/fontes")
        assert r_fontes.status_code == 200
        assert len(r_fontes.json()) >= 5

        r_atributos = client.get("/api/v1/atributos")
        assert r_atributos.status_code == 200
        assert "Probióticos e prebióticos" in r_atributos.json()["atributos_controlados"]


def test_login_and_credentials_visibility():
    with TestClient(app) as client:
        r_creds = client.get("/api/v1/credentials")
        assert r_creds.status_code == 200
        contas = r_creds.json()["contas_acesso_local"]
        assert len(contas) >= 2

        r_login = client.post(
            "/api/v1/auth/login",
            json={"email": contas[0]["email"], "senha": contas[0]["senha"]},
        )
        assert r_login.status_code == 200
        assert r_login.json()["access_token"].startswith("biodessert_")

        r_bad = client.post(
            "/api/v1/auth/login",
            json={"email": contas[0]["email"], "senha": "wrong"},
        )
        assert r_bad.status_code == 401


def test_prototype_evaluation_and_chatbot(monkeypatch):
    monkeypatch.setattr(
        "app.services.gemini_service.get_gemini_credentials",
        lambda: {
            "api_key": "",
            "model": "gemini-3.8-flash",
            "source": "teste_unitario",
            "usda_api_key": "DEMO_KEY",
        },
    )
    with TestClient(app) as client:
        proto_payload = {
            "nome": "Pudim Tropical Simbiótico Manga & Coco",
            "publico_alvo": "Consumidores com Intolerância à Lactose / Conforto Digestivo",
            "base_lactea": "Matriz Híbrida Leite Zero Lactose + Creme de Coco",
            "sabor_principal": "Purê de Manga Palmer com Toque de Cúrcuma",
            "textura_formato": "Pudim Lácteo Simbiótico",
            "cepa_probiotica": "LGG (Lacticaseibacillus rhamnosus GG)",
            "ingredientes_funcionais": [
                "Inulina de Chicória (Fibra Prebiótica)",
                "Blend Eritritol + Estévia Reb M",
            ],
            "restricoes_atendidas": ["Zero Lactose", "Reduzido em Açúcares"],
            "porcao_g": 100,
            "preco_alvo_brl": 7.20,
        }
        r_create = client.post("/api/v1/prototipos", json=proto_payload)
        assert r_create.status_code == 201
        aval = r_create.json()["avaliacao"]
        assert aval["scores"]["aderencia_mercado"] > 70
        assert aval["custos"]["custo_estimado_porcao_brl"] > 0

        r_chat = client.post(
            "/api/v1/chat",
            json={
                "mensagem": "Avalie a aderência de mercado, aceitação sensorial e custos deste protótipo.",
                "prototipo_rascunho": proto_payload,
                "incluir_busca_externa": False,
            },
        )
        assert r_chat.status_code == 200
        body = r_chat.json()
        assert "Pudim Tropical Simbiótico Manga & Coco" in body["resposta"]
        assert len(body["fontes_consultadas"]) >= 2
