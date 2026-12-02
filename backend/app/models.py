from __future__ import annotations

import uuid
from datetime import date, datetime, timezone
from typing import Any

from sqlalchemy import (
    JSON,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base

METODOS_VALIDOS = (
    "Questionário",
    "Teste sensorial",
    "Entrevista",
    "Grupo focal",
    "Relatório de mercado",
    "Outro",
)

STATUS_CURADORIA_VALIDOS = (
    "Registrado",
    "Em curadoria",
    "Verificado",
)

ATRIBUTOS_VALIDOS = (
    "Sabor",
    "Textura",
    "Aparência",
    "Fibras e funcionais",
    "Probióticos e prebióticos",
    "Ingredientes naturais",
    "Restrições alimentares",
    "Preço e fatores de compra",
    "Aceitação",
    "Outro",
)


def _uuid_str() -> str:
    return str(uuid.uuid4())


class Fonte(Base):
    __tablename__ = "fontes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    titulo: Mapped[str] = mapped_column(Text, nullable=False)
    autoria: Mapped[str] = mapped_column(Text, default="Não informado")
    ano: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tipo: Mapped[str] = mapped_column(String(80), default="Artigo científico")
    doi_ou_url: Mapped[str] = mapped_column(Text, default="Não localizado")
    data_acesso: Mapped[date] = mapped_column(Date, default=date.today)
    pais_regiao: Mapped[str] = mapped_column(String(120), default="Não informado")
    licenca: Mapped[str] = mapped_column(String(120), default="Uso acadêmico com atribuição")

    estudos: Mapped[list["Estudo"]] = relationship(
        "Estudo", back_populates="fonte", cascade="all, delete-orphan"
    )


class Estudo(Base):
    __tablename__ = "estudos"
    __table_args__ = (
        CheckConstraint(
            "metodo IN ('Questionário','Teste sensorial','Entrevista','Grupo focal','Relatório de mercado','Outro')",
            name="ck_estudos_metodo",
        ),
        CheckConstraint(
            "status_curadoria IN ('Registrado','Em curadoria','Verificado')",
            name="ck_estudos_status_curadoria",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    fonte_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("fontes.id", ondelete="CASCADE"), nullable=False
    )
    eixo: Mapped[str] = mapped_column(String(20), default="C2")
    titulo_estudo: Mapped[str] = mapped_column(Text, nullable=False)
    objetivo: Mapped[str] = mapped_column(Text, default="Não informado")
    populacao: Mapped[str] = mapped_column(Text, default="Não informado")
    local: Mapped[str] = mapped_column(String(160), default="Não informado")
    periodo: Mapped[str] = mapped_column(String(80), default="Não informado")
    produto: Mapped[str] = mapped_column(String(180), default="Sobremesa láctea funcional")
    metodo: Mapped[str] = mapped_column(String(50), nullable=False)
    tamanho_amostra: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tipo_informacao: Mapped[str] = mapped_column(
        String(80), default="Preferência declarada"
    )
    escala_unidade: Mapped[str] = mapped_column(
        String(120), default="Escala hedônica 9 pontos"
    )
    indice_aceitacao_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    resultados: Mapped[str] = mapped_column(Text, nullable=False)
    limitacoes: Mapped[str] = mapped_column(Text, default="Não informado")
    status_curadoria: Mapped[str] = mapped_column(
        String(30), default="Verificado", nullable=False
    )
    extras: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)

    fonte: Mapped["Fonte"] = relationship("Fonte", back_populates="estudos")
    atributos: Mapped[list["EstudoAtributo"]] = relationship(
        "EstudoAtributo", back_populates="estudo", cascade="all, delete-orphan"
    )


class EstudoAtributo(Base):
    __tablename__ = "estudo_atributos"
    __table_args__ = (
        CheckConstraint(
            "atributo IN ('Sabor','Textura','Aparência','Fibras e funcionais','Probióticos e prebióticos','Ingredientes naturais','Restrições alimentares','Preço e fatores de compra','Aceitação','Outro')",
            name="ck_estudo_atributos_vocab",
        ),
    )

    estudo_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("estudos.id", ondelete="CASCADE"), primary_key=True
    )
    atributo: Mapped[str] = mapped_column(String(80), primary_key=True)

    estudo: Mapped["Estudo"] = relationship("Estudo", back_populates="atributos")


class PublicoSegmento(Base):
    __tablename__ = "publicos_segmentos"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    nome_segmento: Mapped[str] = mapped_column(String(140), nullable=False)
    faixa_etaria: Mapped[str] = mapped_column(String(80), nullable=False)
    contexto_consumo: Mapped[str] = mapped_column(Text, nullable=False)
    interesse_principal: Mapped[str] = mapped_column(Text, nullable=False)
    barreiras_compra: Mapped[str] = mapped_column(Text, nullable=False)
    disposicao_preco_brl: Mapped[str] = mapped_column(String(60), nullable=False)
    fonte_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("fontes.id", ondelete="SET NULL"), nullable=True
    )
    status_curadoria: Mapped[str] = mapped_column(String(30), default="Verificado")


class CepaProbiotica(Base):
    __tablename__ = "cepas_probioticas"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    codigo_cepa: Mapped[str] = mapped_column(String(80), nullable=False, unique=True)
    especie: Mapped[str] = mapped_column(String(160), nullable=False)
    matriz_recomendada: Mapped[str] = mapped_column(Text, nullable=False)
    faixa_ph_otima: Mapped[str] = mapped_column(String(40), nullable=False)
    viabilidade_alvo_ufc: Mapped[str] = mapped_column(String(60), nullable=False)
    impacto_sensorial: Mapped[str] = mapped_column(Text, nullable=False)
    nivel_evidencia_frente_a: Mapped[str] = mapped_column(String(120), nullable=False)
    custo_dose_porcao_brl: Mapped[float] = mapped_column(Float, nullable=False)


class IngredienteFormulacao(Base):
    __tablename__ = "ingredientes_formulacao"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    nome: Mapped[str] = mapped_column(String(140), nullable=False, unique=True)
    categoria: Mapped[str] = mapped_column(String(60), nullable=False)
    funcao_tecnica: Mapped[str] = mapped_column(Text, nullable=False)
    impacto_sensorial: Mapped[str] = mapped_column(Text, nullable=False)
    tags_restricao: Mapped[list[str]] = mapped_column(JSON, default=list)
    dosagem_tipica_pct: Mapped[float] = mapped_column(Float, nullable=False)
    custo_kg_brl: Mapped[float] = mapped_column(Float, nullable=False)


class PrototipoSobremesa(Base):
    __tablename__ = "prototipos_sobremesa"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    nome: Mapped[str] = mapped_column(String(160), nullable=False)
    publico_alvo: Mapped[str] = mapped_column(String(140), nullable=False)
    base_lactea: Mapped[str] = mapped_column(String(140), nullable=False)
    sabor_principal: Mapped[str] = mapped_column(String(140), nullable=False)
    textura_formato: Mapped[str] = mapped_column(String(120), nullable=False)
    cepa_probiotica: Mapped[str] = mapped_column(String(120), nullable=False)
    ingredientes_funcionais: Mapped[list[str]] = mapped_column(JSON, default=list)
    restricoes_atendidas: Mapped[list[str]] = mapped_column(JSON, default=list)
    porcao_g: Mapped[int] = mapped_column(Integer, default=100)
    preco_alvo_brl: Mapped[float] = mapped_column(Float, default=6.90)
    custo_estimado_porcao_brl: Mapped[float] = mapped_column(Float, default=0.0)
    margem_bruta_estimada_pct: Mapped[float] = mapped_column(Float, default=0.0)
    score_aderencia_mercado: Mapped[float] = mapped_column(Float, default=0.0)
    score_aceitacao_sensorial: Mapped[float] = mapped_column(Float, default=0.0)
    score_saudabilidade: Mapped[float] = mapped_column(Float, default=0.0)
    score_viabilidade_tecnica: Mapped[float] = mapped_column(Float, default=0.0)
    score_custo_beneficio: Mapped[float] = mapped_column(Float, default=0.0)
    resumo_avaliacao: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
