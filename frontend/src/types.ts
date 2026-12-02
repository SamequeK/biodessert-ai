export interface UserProfile {
  nome: string;
  curso: string;
  perfil: string;
  email: string;
}

export interface DemoAccount extends UserProfile {
  senha: string;
}

export interface ApiCatalogItem {
  id: string;
  nome: string;
  categoria: string;
  endpoint: string;
  autenticacao: string;
  status: string;
  papel_projeto: string;
}

export interface CredentialsInfo {
  gemini: {
    configurada: boolean;
    chave_atual: string;
    chave_mascarada: string;
    modelo: string;
    origem: string;
  };
  usda_api_key: string;
  contas_acesso_local: DemoAccount[];
  catalogo_apis: ApiCatalogItem[];
}

export interface PrototipoInput {
  nome: string;
  publico_alvo: string;
  base_lactea: string;
  sabor_principal: string;
  textura_formato: string;
  cepa_probiotica: string;
  ingredientes_funcionais: string[];
  restricoes_atendidas: string[];
  porcao_g: number;
  preco_alvo_brl: number;
}

export interface AvaliacaoPrototipo {
  scores: {
    aderencia_mercado: number;
    aceitacao_sensorial: number;
    saudabilidade: number;
    viabilidade_tecnica: number;
    custo_beneficio: number;
  };
  custos: {
    porcao_g: number;
    custo_estimado_porcao_brl: number;
    preco_alvo_brl: number;
    margem_bruta_estimada_pct: number;
    detalhamento: Array<{
      componente: string;
      papel: string;
      custo_porcao_brl: number;
    }>;
  };
  cepa_detalhe: {
    codigo: string;
    especie: string;
    faixa_ph_otima: string;
    viabilidade_alvo_ufc: string;
    nivel_evidencia: string;
  };
  segmento_aderente: {
    nome: string;
    faixa_etaria: string;
    disposicao_preco_brl: string;
    barreiras: string;
  };
  tendencias_mercado: string[];
  alertas_tecnicos_e_eticos: string[];
}

export interface CatalogoFormulacao {
  publicos_alvo: string[];
  texturas_formatos: string[];
  restricoes_opcoes: string[];
  cepas_probioticas: Array<{
    codigo_cepa: string;
    especie: string;
    matriz_recomendada: string;
    faixa_ph_otima: string;
    viabilidade_alvo_ufc: string;
    impacto_sensorial: string;
    nivel_evidencia_frente_a: string;
    custo_dose_porcao_brl: number;
  }>;
  ingredientes_por_categoria: Record<
    string,
    Array<{
      id: string;
      nome: string;
      categoria: string;
      funcao_tecnica: string;
      impacto_sensorial: string;
      tags_restricao: string[];
      dosagem_tipica_pct: number;
      custo_kg_brl: number;
    }>
  >;
}

export interface EstudoItem {
  id: string;
  eixo: string;
  titulo_estudo: string;
  objetivo: string;
  populacao: string;
  local: string;
  periodo: string;
  produto: string;
  metodo: string;
  tamanho_amostra: number | null;
  tamanho_amostra_rotulo: string;
  tipo_informacao: string;
  escala_unidade: string;
  indice_aceitacao_pct: number | null;
  indice_aceitacao_rotulo: string;
  resultados: string;
  limitacoes: string;
  status_curadoria: string;
  atributos: string[];
  fonte: {
    id: string;
    titulo: string;
    autoria: string;
    ano: number | null;
    tipo: string;
    doi_ou_url: string;
    pais_regiao: string;
    licenca: string;
  };
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  motor_ia?: string;
  fontes?: string[];
}
