from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_ENV = BASE_DIR.parent / ".env"
LOCAL_ENV = BASE_DIR / ".env"

if ROOT_ENV.exists():
    load_dotenv(ROOT_ENV)
if LOCAL_ENV.exists():
    load_dotenv(LOCAL_ENV, override=True)

RUNTIME_CREDENTIALS_FILE = BASE_DIR / "data" / "runtime_credentials.json"

DEFAULT_GEMINI_MODEL = "gemini-3.8-flash"

DEPRECATED_PREFIXES = ("gemini-2.5", "gemini-2.0", "gemini-1.5", "gemini-3.7", "gemini-3.5-flash")


def normalize_gemini_model(model_name: str | None) -> str:
    clean = (model_name or "").strip().removeprefix("models/")
    if not clean:
        return DEFAULT_GEMINI_MODEL
    if clean == "gemini-3.5-flash-lite":
        return clean
    if any(clean.startswith(prefix) for prefix in DEPRECATED_PREFIXES):
        return DEFAULT_GEMINI_MODEL
    return clean


def _read_runtime_store() -> dict[str, Any]:
    if not RUNTIME_CREDENTIALS_FILE.exists():
        return {}
    try:
        return json.loads(RUNTIME_CREDENTIALS_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _write_runtime_store(payload: dict[str, Any]) -> None:
    RUNTIME_CREDENTIALS_FILE.parent.mkdir(parents=True, exist_ok=True)
    RUNTIME_CREDENTIALS_FILE.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def get_gemini_credentials() -> dict[str, str]:
    store = _read_runtime_store()
    env_key = os.getenv("GEMINI_API_KEY", "").strip()
    if env_key == "coloque_sua_chave_gemini_aqui":
        env_key = ""

    runtime_key = str(store.get("gemini_api_key", "")).strip()
    active_key = runtime_key or env_key
    source = (
        "painel_local"
        if runtime_key
        else ("variavel_ambiente" if env_key else "nao_configurada")
    )

    raw_model = (
        str(store.get("gemini_model", "")).strip()
        or os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip()
        or DEFAULT_GEMINI_MODEL
    )
    model = normalize_gemini_model(raw_model)

    usda_key = (
        str(store.get("usda_api_key", "")).strip()
        or os.getenv("USDA_API_KEY", "DEMO_KEY").strip()
        or "DEMO_KEY"
    )

    return {
        "api_key": active_key,
        "model": model,
        "source": source,
        "usda_api_key": usda_key,
    }


def save_runtime_credentials(
    gemini_api_key: str | None = None,
    gemini_model: str | None = None,
    usda_api_key: str | None = None,
) -> dict[str, str]:
    store = _read_runtime_store()
    if gemini_api_key is not None:
        store["gemini_api_key"] = gemini_api_key.strip()
    if gemini_model is not None and gemini_model.strip():
        store["gemini_model"] = normalize_gemini_model(gemini_model)
    if usda_api_key is not None and usda_api_key.strip():
        store["usda_api_key"] = usda_api_key.strip()
    _write_runtime_store(store)
    return get_gemini_credentials()


def get_demo_accounts() -> list[dict[str, str]]:
    return [
        {
            "nome": "Sameque Kadmiel Dias Sousa",
            "curso": "Computação — Coordenador Técnico",
            "perfil": "Administrador P&D",
            "email": os.getenv("DEMO_ADMIN_EMAIL", "sameque.kadmiel@biodessert.ai"),
            "senha": os.getenv("DEMO_ADMIN_PASSWORD", "BioDessert@2026"),
        },
        {
            "nome": "Equipe Frente C — Consumidores",
            "curso": "Pesquisa & Curadoria",
            "perfil": "Pesquisador",
            "email": os.getenv("DEMO_RESEARCHER_EMAIL", "pesquisa.frentec@biodessert.ai"),
            "senha": os.getenv("DEMO_RESEARCHER_PASSWORD", "Pesquisa@2026"),
        },
    ]
