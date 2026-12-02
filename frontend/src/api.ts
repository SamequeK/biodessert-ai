import type {
  AvaliacaoPrototipo,
  CatalogoFormulacao,
  CredentialsInfo,
  EstudoItem,
  PrototipoInput,
  UserProfile,
} from './types';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.detail || `Erro HTTP ${resp.status}`);
  }
  return data as T;
}

export const api = {
  login: (email: string, senha: string) =>
    requestJson<{ access_token: string; user: UserProfile }>(
      '/api/v1/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, senha }),
      }
    ),

  getCredentials: () => requestJson<CredentialsInfo>('/api/v1/credentials'),

  saveGeminiCredentials: (
    gemini_api_key: string,
    gemini_model: string,
    usda_api_key?: string
  ) =>
    requestJson<{
      mensagem: string;
      teste_conexao: { conectado: boolean; modelo: string; mensagem: string };
    }>('/api/v1/credentials/gemini', {
      method: 'PUT',
      body: JSON.stringify({ gemini_api_key, gemini_model, usda_api_key }),
    }),

  testGeminiCredentials: (gemini_api_key?: string, gemini_model?: string) =>
    requestJson<{ conectado: boolean; modelo: string; mensagem: string }>(
      '/api/v1/credentials/gemini/test',
      {
        method: 'POST',
        body: JSON.stringify(
          gemini_api_key ? { gemini_api_key, gemini_model: gemini_model || 'gemini-4-hydrogen' } : null
        ),
      }
    ),

  getCatalogoFormulacao: () =>
    requestJson<CatalogoFormulacao>('/api/v1/catalogo-formulacao'),

  avaliarPrototipo: (payload: PrototipoInput) =>
    requestJson<AvaliacaoPrototipo>('/api/v1/prototipos/avaliar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listarPrototipos: () => requestJson<any[]>('/api/v1/prototipos'),

  salvarPrototipo: (payload: PrototipoInput) =>
    requestJson<{ id: string; nome: string; avaliacao: AvaliacaoPrototipo }>(
      '/api/v1/prototipos',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  enviarMensagemChat: (
    mensagem: string,
    prototipo_rascunho: PrototipoInput,
    historico: Array<{ role: string; content: string }>
  ) =>
    requestJson<{
      resposta: string;
      motor_ia: string;
      gemini_ativo: boolean;
      fontes_consultadas: string[];
      avaliacao_prototipo: AvaliacaoPrototipo;
    }>('/api/v1/chat', {
      method: 'POST',
      body: JSON.stringify({
        mensagem,
        prototipo_rascunho,
        historico,
        incluir_busca_externa: true,
      }),
    }),

  getDashboardResumo: () => requestJson<any>('/api/v1/dashboard/resumo'),

  listarEstudos: (params?: { eixo?: string; metodo?: string; atributo?: string }) => {
    const qs = new URLSearchParams();
    if (params?.eixo) qs.set('eixo', params.eixo);
    if (params?.metodo) qs.set('metodo', params.metodo);
    if (params?.atributo) qs.set('atributo', params.atributo);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<EstudoItem[]>(`/api/v1/estudos${suffix}`);
  },

  buscarOpenFoodFacts: (termo: string) =>
    requestJson<any>(
      `/api/v1/mercado/openfoodfacts?termo=${encodeURIComponent(termo)}&limite=6`
    ),

  buscarEuropePmc: (termo: string) =>
    requestJson<any>(
      `/api/v1/literatura/europepmc?termo=${encodeURIComponent(termo)}&limite=4`
    ),
};
