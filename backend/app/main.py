from __future__ import annotations

import hashlib
import os
from collections import Counter
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .config import (
    get_demo_accounts,
    get_gemini_credentials,
    save_runtime_credentials,
)
from .database import Base, SessionLocal, engine, get_db
from .models import (
    ATRIBUTOS_VALIDOS,
    METODOS_VALIDOS,
    STATUS_CURADORIA_VALIDOS,
    CepaProbiotica,
    Estudo,
    EstudoAtributo,
    Fonte,
    IngredienteFormulacao,
    PrototipoSobremesa,
    PublicoSegmento,
)
from .schemas import (
    ChatRequest,
    EstudoOut,
    FonteOut,
    GeminiCredentialUpdate,
    LoginRequest,
    LoginResponse,
    PrototipoInput,
    UserProfile,
)
from .seed import seed_initial_data
from .services.evaluator import evaluate_prototype_formula
from .services.external_apis import (
    get_external_apis_catalog,
    get_ibge_dairy_context,
    search_europe_pmc,
    search_open_food_facts,
)
from .services.gemini_service import generate_chat_response, test_gemini_connection


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_data(db)
    yield


app = FastAPI(
    title="BioDessert AI — DataHub & Co-Piloto Gemini API",
    description=(
        "API REST para apoio ao desenvolvimento de sobremesas lácteas funcionais "
        "(Frentes A, B e C do Projeto BioDessert DataHub), com avaliação estilo NotCo AI "
        "e integração Google Gemini, Open Food Facts v2, Europe PMC e IBGE SIDRA."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5174,http://127.0.0.1:5174,http://localhost:5173",
    ).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _serialize_estudo(est: Estudo) -> EstudoOut:
    amostra_rotulo = (
        f"{est.tamanho_amostra} participantes"
        if est.tamanho_amostra is not None
        else "Não aplicável"
    )
    aceitacao_rotulo = (
        f"{est.indice_aceitacao_pct:.1f}%"
        if est.indice_aceitacao_pct is not None
        else "Não avaliado"
    )
    return EstudoOut(
        id=est.id,
        eixo=est.eixo,
        titulo_estudo=est.titulo_estudo,
        objetivo=est.objetivo,
        populacao=est.populacao,
        local=est.local,
        periodo=est.periodo,
        produto=est.produto,
        metodo=est.metodo,
        tamanho_amostra=est.tamanho_amostra,
        tamanho_amostra_rotulo=amostra_rotulo,
        tipo_informacao=est.tipo_informacao,
        escala_unidade=est.escala_unidade,
        indice_aceitacao_pct=est.indice_aceitacao_pct,
        indice_aceitacao_rotulo=aceitacao_rotulo,
        resultados=est.resultados,
        limitacoes=est.limitacoes,
        status_curadoria=est.status_curadoria,
        atributos=[a.atributo for a in est.atributos],
        fonte=FonteOut(
            id=est.fonte.id,
            titulo=est.fonte.titulo,
            autoria=est.fonte.autoria,
            ano=est.fonte.ano,
            tipo=est.fonte.tipo,
            doi_ou_url=est.fonte.doi_ou_url,
            data_acesso=est.fonte.data_acesso,
            pais_regiao=est.fonte.pais_regiao,
            licenca=est.fonte.licenca,
        ),
        extras=est.extras or {},
    )


@app.get("/health", tags=["Infraestrutura"])
def healthcheck(db: Session = Depends(get_db)) -> dict[str, Any]:
    total_estudos = db.query(Estudo).count()
    creds = get_gemini_credentials()
    return {
        "status": "healthy",
        "servico": "BioDessert AI Backend",
        "estudos_curados": total_estudos,
        "gemini_configurado": bool(creds["api_key"]),
        "modelo_gemini": creds["model"],
    }


# --- Autenticação e Painel de Credenciais ---
@app.post("/api/v1/auth/login", response_model=LoginResponse, tags=["Autenticação & Credenciais"])
def login(payload: LoginRequest) -> LoginResponse:
    contas = get_demo_accounts()
    email_norm = payload.email.strip().lower()
    for conta in contas:
        if conta["email"].lower() == email_norm and conta["senha"] == payload.senha:
            assinatura = hashlib.sha256(
                f"{conta['email']}:{os.getenv('JWT_SECRET', 'dev')}".encode("utf-8")
            ).hexdigest()
            return LoginResponse(
                access_token=f"biodessert_{assinatura[:32]}",
                user=UserProfile(
                    nome=conta["nome"],
                    curso=conta["curso"],
                    perfil=conta["perfil"],
                    email=conta["email"],
                ),
            )
    raise HTTPException(
        status_code=401,
        detail="E-mail ou senha inválidos. Confira as credenciais locais exibidas no card de acesso.",
    )


@app.get("/api/v1/credentials", tags=["Autenticação & Credenciais"])
def consultar_credenciais_e_apis() -> dict[str, Any]:
    creds = get_gemini_credentials()
    chave = creds["api_key"]
    mascarada = (
        f"{chave[:6]}...{chave[-4:]}" if len(chave) > 10 else ("Configurada" if chave else "Não configurada")
    )
    return {
        "gemini": {
            "configurada": bool(chave),
            "chave_atual": chave,
            "chave_mascarada": mascarada,
            "modelo": creds["model"],
            "origem": creds["source"],
        },
        "usda_api_key": creds["usda_api_key"],
        "contas_acesso_local": get_demo_accounts(),
        "catalogo_apis": get_external_apis_catalog(),
    }


@app.put("/api/v1/credentials/gemini", tags=["Autenticação & Credenciais"])
def atualizar_credencial_gemini(payload: GeminiCredentialUpdate) -> dict[str, Any]:
    updated = save_runtime_credentials(
        gemini_api_key=payload.gemini_api_key,
        gemini_model=payload.gemini_model,
        usda_api_key=payload.usda_api_key,
    )
    teste = test_gemini_connection(api_key=updated["api_key"], model=updated["model"])
    return {
        "mensagem": "Credenciais salvas localmente com sucesso.",
        "gemini": {
            "configurada": bool(updated["api_key"]),
            "modelo": updated["model"],
            "origem": updated["source"],
        },
        "teste_conexao": teste,
    }


@app.post("/api/v1/credentials/gemini/test", tags=["Autenticação & Credenciais"])
def testar_credencial_gemini(payload: GeminiCredentialUpdate | None = None) -> dict[str, Any]:
    if payload is not None and payload.gemini_api_key.strip():
        return test_gemini_connection(
            api_key=payload.gemini_api_key, model=payload.gemini_model
        )
    return test_gemini_connection()


# --- Endpoints sugeridos na Seção 3.7 do Documento Técnico da Frente C ---
@app.get("/api/v1/estudos", response_model=list[EstudoOut], tags=["Frente C — Consumidores"])
def listar_estudos(
    metodo: str | None = Query(default=None),
    eixo: str | None = Query(default=None),
    local: str | None = Query(default=None),
    atributo: str | None = Query(default=None),
    status_curadoria: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[EstudoOut]:
    query = db.query(Estudo)
    if metodo:
        query = query.filter(Estudo.metodo == metodo)
    if eixo:
        query = query.filter(Estudo.eixo == eixo)
    if local:
        query = query.filter(Estudo.local.ilike(f"%{local}%"))
    if status_curadoria:
        query = query.filter(Estudo.status_curadoria == status_curadoria)
    if atributo:
        query = query.join(EstudoAtributo).filter(EstudoAtributo.atributo == atributo)
    return [_serialize_estudo(e) for e in query.all()]


@app.get("/api/v1/estudos/{estudo_id}", response_model=EstudoOut, tags=["Frente C — Consumidores"])
def detalhar_estudo(estudo_id: str, db: Session = Depends(get_db)) -> EstudoOut:
    est = db.query(Estudo).filter(Estudo.id == estudo_id).first()
    if not est:
        raise HTTPException(status_code=404, detail="Estudo não encontrado.")
    return _serialize_estudo(est)


@app.get("/api/v1/fontes", response_model=list[FonteOut], tags=["Frente C — Consumidores"])
def listar_fontes(db: Session = Depends(get_db)) -> list[FonteOut]:
    fontes = db.query(Fonte).all()
    return [
        FonteOut(
            id=f.id,
            titulo=f.titulo,
            autoria=f.autoria,
            ano=f.ano,
            tipo=f.tipo,
            doi_ou_url=f.doi_ou_url,
            data_acesso=f.data_acesso,
            pais_regiao=f.pais_regiao,
            licenca=f.licenca,
        )
        for f in fontes
    ]


@app.get("/api/v1/atributos", tags=["Frente C — Consumidores"])
def listar_vocabulario_atributos() -> dict[str, Any]:
    return {
        "atributos_controlados": list(ATRIBUTOS_VALIDOS),
        "metodos_controlados": list(METODOS_VALIDOS),
        "status_curadoria_controlados": list(STATUS_CURADORIA_VALIDOS),
    }


@app.get("/api/v1/publicos", tags=["Frente C — Consumidores"])
def listar_publicos(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    publicos = db.query(PublicoSegmento).all()
    fontes_map = {f.id: f for f in db.query(Fonte).all()}
    saida = []
    for p in publicos:
        f = fontes_map.get(p.fonte_id)
        saida.append(
            {
                "id": p.id,
                "nome_segmento": p.nome_segmento,
                "faixa_etaria": p.faixa_etaria,
                "contexto_consumo": p.contexto_consumo,
                "interesse_principal": p.interesse_principal,
                "barreiras_compra": p.barreiras_compra,
                "disposicao_preco_brl": p.disposicao_preco_brl,
                "status_curadoria": p.status_curadoria,
                "fonte": f.titulo if f else "Não informado",
            }
        )
    return saida


@app.get("/api/v1/preferencias", tags=["Frente C — Consumidores"])
def agregar_preferencias(db: Session = Depends(get_db)) -> dict[str, Any]:
    estudos = db.query(Estudo).all()
    contagem_atributos: Counter[str] = Counter()
    por_metodo: list[dict[str, Any]] = []

    for est in estudos:
        for a in est.atributos:
            contagem_atributos[a.atributo] += 1
        por_metodo.append(
            {
                "estudo": est.titulo_estudo[:52] + ("..." if len(est.titulo_estudo) > 52 else ""),
                "eixo": est.eixo,
                "metodo": est.metodo,
                "tipo_informacao": est.tipo_informacao,
                "indice_aceitacao_pct": est.indice_aceitacao_pct,
                "amostra": est.tamanho_amostra if est.tamanho_amostra is not None else "Não aplicável",
                "status_curadoria": est.status_curadoria,
            }
        )

    ranking = [
        {"atributo": nome, "frequencia_estudos": qtd}
        for nome, qtd in contagem_atributos.most_common()
    ]
    return {
        "nota_metodologica": "Percentuais de aceitação são vinculados ao público, produto e método de cada estudo individual.",
        "frequencia_atributos": ranking,
        "estudos_comparados": por_metodo,
    }


# --- Catálogo de Formulação (Frentes A e B) e Protótipos (Produto 4) ---
@app.get("/api/v1/catalogo-formulacao", tags=["Frentes A & B — Formulação"])
def obter_catalogo_formulacao(db: Session = Depends(get_db)) -> dict[str, Any]:
    cepas = db.query(CepaProbiotica).all()
    ingredientes = db.query(IngredienteFormulacao).all()
    publicos = db.query(PublicoSegmento).all()

    por_categoria: dict[str, list[dict[str, Any]]] = {}
    for i in ingredientes:
        por_categoria.setdefault(i.categoria, []).append(
            {
                "id": i.id,
                "nome": i.nome,
                "categoria": i.categoria,
                "funcao_tecnica": i.funcao_tecnica,
                "impacto_sensorial": i.impacto_sensorial,
                "tags_restricao": i.tags_restricao,
                "dosagem_tipica_pct": i.dosagem_tipica_pct,
                "custo_kg_brl": i.custo_kg_brl,
            }
        )

    return {
        "publicos_alvo": [p.nome_segmento for p in publicos],
        "texturas_formatos": [
            "Flan Cremoso de Colher",
            "Petit Suisse Funcional Denso",
            "Mousse Aerada Refrigerada",
            "Pudim Lácteo Simbiótico",
            "Creme Lácteo Bicamada com Fruta",
        ],
        "restricoes_opcoes": [
            "Zero Lactose",
            "Reduzido em Açúcares",
            "Clean Label / Ingredientes Naturais",
            "Alto Teor Proteico",
            "Fonte de Fibras",
            "Sem Glúten",
        ],
        "cepas_probioticas": [
            {
                "codigo_cepa": c.codigo_cepa,
                "especie": c.especie,
                "matriz_recomendada": c.matriz_recomendada,
                "faixa_ph_otima": c.faixa_ph_otima,
                "viabilidade_alvo_ufc": c.viabilidade_alvo_ufc,
                "impacto_sensorial": c.impacto_sensorial,
                "nivel_evidencia_frente_a": c.nivel_evidencia_frente_a,
                "custo_dose_porcao_brl": c.custo_dose_porcao_brl,
            }
            for c in cepas
        ],
        "ingredientes_por_categoria": por_categoria,
    }


@app.post("/api/v1/prototipos/avaliar", tags=["Produto 4 — Protótipo & IA"])
def avaliar_prototipo_instantaneo(
    payload: PrototipoInput,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return evaluate_prototype_formula(db, payload)


@app.get("/api/v1/prototipos", tags=["Produto 4 — Protótipo & IA"])
def listar_prototipos(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    itens = (
        db.query(PrototipoSobremesa)
        .order_by(PrototipoSobremesa.criado_em.desc())
        .all()
    )
    return [
        {
            "id": p.id,
            "nome": p.nome,
            "publico_alvo": p.publico_alvo,
            "base_lactea": p.base_lactea,
            "sabor_principal": p.sabor_principal,
            "textura_formato": p.textura_formato,
            "cepa_probiotica": p.cepa_probiotica,
            "ingredientes_funcionais": p.ingredientes_funcionais,
            "restricoes_atendidas": p.restricoes_atendidas,
            "porcao_g": p.porcao_g,
            "preco_alvo_brl": p.preco_alvo_brl,
            "custo_estimado_porcao_brl": p.custo_estimado_porcao_brl,
            "margem_bruta_estimada_pct": p.margem_bruta_estimada_pct,
            "scores": {
                "aderencia_mercado": p.score_aderencia_mercado,
                "aceitacao_sensorial": p.score_aceitacao_sensorial,
                "saudabilidade": p.score_saudabilidade,
                "viabilidade_tecnica": p.score_viabilidade_tecnica,
                "custo_beneficio": p.score_custo_beneficio,
            },
            "resumo_avaliacao": p.resumo_avaliacao,
            "criado_em": p.criado_em.isoformat(),
        }
        for p in itens
    ]


@app.post("/api/v1/prototipos", status_code=201, tags=["Produto 4 — Protótipo & IA"])
def criar_e_salvar_prototipo(
    payload: PrototipoInput,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    aval = evaluate_prototype_formula(db, payload)
    sc = aval["scores"]
    cu = aval["custos"]

    novo = PrototipoSobremesa(
        nome=payload.nome,
        publico_alvo=payload.publico_alvo,
        base_lactea=payload.base_lactea,
        sabor_principal=payload.sabor_principal,
        textura_formato=payload.textura_formato,
        cepa_probiotica=payload.cepa_probiotica,
        ingredientes_funcionais=payload.ingredientes_funcionais,
        restricoes_atendidas=payload.restricoes_atendidas,
        porcao_g=payload.porcao_g,
        preco_alvo_brl=payload.preco_alvo_brl,
        custo_estimado_porcao_brl=cu["custo_estimado_porcao_brl"],
        margem_bruta_estimada_pct=cu["margem_bruta_estimada_pct"],
        score_aderencia_mercado=sc["aderencia_mercado"],
        score_aceitacao_sensorial=sc["aceitacao_sensorial"],
        score_saudabilidade=sc["saudabilidade"],
        score_viabilidade_tecnica=sc["viabilidade_tecnica"],
        score_custo_beneficio=sc["custo_beneficio"],
        resumo_avaliacao=aval,
    )
    db.add(novo)
    db.commit()
    db.refresh(novo)

    return {
        "id": novo.id,
        "nome": novo.nome,
        "avaliacao": aval,
    }


@app.post("/api/v1/chat", tags=["Produto 4 — Protótipo & IA"])
def conversar_com_chatbot(
    payload: ChatRequest,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return generate_chat_response(db, payload)


# --- Conectores Externos em Tempo Real & Resumo Analítico ---
@app.get("/api/v1/mercado/openfoodfacts", tags=["APIs Externas"])
def consultar_produtos_openfoodfacts(
    termo: str = Query(default="dairy dessert yogurt"),
    limite: int = Query(default=5, ge=1, le=12),
) -> dict[str, Any]:
    return search_open_food_facts(termo=termo, limite=limite)


@app.get("/api/v1/literatura/europepmc", tags=["APIs Externas"])
def consultar_artigos_europepmc(
    termo: str = Query(default="probiotic dairy dessert sensory consumer acceptance"),
    limite: int = Query(default=4, ge=1, le=10),
) -> dict[str, Any]:
    return search_europe_pmc(termo=termo, limite=limite)


@app.get("/api/v1/dashboard/resumo", tags=["DataHub Analytics"])
def resumo_dashboard(db: Session = Depends(get_db)) -> dict[str, Any]:
    estudos = db.query(Estudo).all()
    fontes = db.query(Fonte).all()
    prototipos = db.query(PrototipoSobremesa).all()
    cepas = db.query(CepaProbiotica).all()
    ingredientes = db.query(IngredienteFormulacao).all()
    prefs = agregar_preferencias(db)
    ibge = get_ibge_dairy_context()
    creds = get_gemini_credentials()

    aceitacoes = [
        e.indice_aceitacao_pct for e in estudos if e.indice_aceitacao_pct is not None
    ]
    media_aceitacao = round(sum(aceitacoes) / len(aceitacoes), 1) if aceitacoes else 0.0

    custo_medio_proto = (
        round(
            sum(p.custo_estimado_porcao_brl for p in prototipos) / len(prototipos),
            2,
        )
        if prototipos
        else 0.0
    )

    return {
        "kpis": {
            "total_estudos_frente_c": len(estudos),
            "total_fontes_catalogadas": len(fontes),
            "media_aceitacao_sensorial_pct": media_aceitacao,
            "total_cepas_frente_a": len(cepas),
            "total_ingredientes_frente_b": len(ingredientes),
            "prototipos_avaliados": len(prototipos),
            "custo_medio_porcao_brl": custo_medio_proto,
            "gemini_ativo": bool(creds["api_key"]),
            "modelo_gemini": creds["model"],
        },
        "frequencia_atributos": prefs["frequencia_atributos"],
        "estudos_aceitacao": [
            {
                "eixo": e.eixo,
                "estudo_curto": e.eixo + " — " + e.metodo,
                "titulo": e.titulo_estudo,
                "indice_aceitacao_pct": e.indice_aceitacao_pct or 0,
                "possui_medicao": e.indice_aceitacao_pct is not None,
                "amostra": e.tamanho_amostra or 0,
                "status_curadoria": e.status_curadoria,
            }
            for e in estudos
        ],
        "contexto_ibge": ibge,
        "apis_conectadas": get_external_apis_catalog(),
    }
