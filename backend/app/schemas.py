from __future__ import annotations

from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    senha: str


class UserProfile(BaseModel):
    nome: str
    curso: str
    perfil: str
    email: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


class GeminiCredentialUpdate(BaseModel):
    gemini_api_key: str = Field(..., description="Chave da API Google Gemini")
    gemini_model: str = Field(default="gemini-4-hydrogen")
    usda_api_key: str | None = Field(default=None)


class FonteOut(BaseModel):
    id: str
    titulo: str
    autoria: str
    ano: int | None
    tipo: str
    doi_ou_url: str
    data_acesso: date
    pais_regiao: str
    licenca: str


class EstudoOut(BaseModel):
    id: str
    eixo: str
    titulo_estudo: str
    objetivo: str
    populacao: str
    local: str
    periodo: str
    produto: str
    metodo: str
    tamanho_amostra: int | None
    tamanho_amostra_rotulo: str
    tipo_informacao: str
    escala_unidade: str
    indice_aceitacao_pct: float | None
    indice_aceitacao_rotulo: str
    resultados: str
    limitacoes: str
    status_curadoria: str
    atributos: list[str]
    fonte: FonteOut
    extras: dict[str, Any]


class PrototipoInput(BaseModel):
    nome: str = Field(..., min_length=3, max_length=160)
    publico_alvo: str
    base_lactea: str
    sabor_principal: str
    textura_formato: str
    cepa_probiotica: str
    ingredientes_funcionais: list[str] = Field(default_factory=list)
    restricoes_atendidas: list[str] = Field(default_factory=list)
    porcao_g: int = Field(default=100, ge=40, le=500)
    preco_alvo_brl: float = Field(default=6.90, ge=1.50, le=45.0)
    usar_gemini: bool = Field(default=True)


class ChatMessageItem(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    mensagem: str = Field(..., min_length=2)
    prototipo_id: str | None = None
    prototipo_rascunho: PrototipoInput | None = None
    historico: list[ChatMessageItem] = Field(default_factory=list)
    incluir_busca_externa: bool = True
