import { useEffect, useState } from 'react';
import { api } from '../api';
import type {
  AvaliacaoPrototipo,
  CatalogoFormulacao,
  ChatTurn,
  PrototipoInput,
} from '../types';

const INITIAL_PROTOTYPE: PrototipoInput = {
  nome: 'BioVelvet Berry Simbiótico Zero Lactose',
  publico_alvo: 'Consumidores com Intolerância à Lactose / Conforto Digestivo',
  base_lactea: 'Leite Desnatado Hidrolisado (Zero Lactose)',
  sabor_principal:
    'Polpa Natural de Frutas Vermelhas (Morango, Amora, Framboesa)',
  textura_formato: 'Flan Cremoso de Colher',
  cepa_probiotica: 'BB-12 (Bifidobacterium animalis lactis)',
  ingredientes_funcionais: [
    'Inulina de Chicória (Fibra Prebiótica)',
    'Blend Eritritol + Estévia Reb M',
    'Pectina Cítrica Amidada + Amido Nativo',
  ],
  restricoes_atendidas: [
    'Zero Lactose',
    'Reduzido em Açúcares',
    'Clean Label / Ingredientes Naturais',
  ],
  porcao_g: 100,
  preco_alvo_brl: 7.49,
};

export const SUGGESTED_QUESTIONS = [
  'Avalie aderência de mercado, aceitação sensorial e custos desta ficha.',
  'Como reduzir o custo da porção mantendo cremosidade e dulçor?',
  'Compare açúcares e alegações desta ficha com itens do Open Food Facts.',
  'Explique a compatibilidade entre a cepa escolhida e a matriz láctea.',
];

export function usePrototypeLab() {
  const [catalogo, setCatalogo] = useState<CatalogoFormulacao | null>(null);
  const [proto, setProto] = useState<PrototipoInput>(INITIAL_PROTOTYPE);
  const [avaliacao, setAvaliacao] = useState<AvaliacaoPrototipo | null>(null);
  const [prototiposSalvos, setPrototiposSalvos] = useState<any[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [avisoFicha, setAvisoFicha] = useState<string | null>(null);

  const [mensagens, setMensagens] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      motor_ia: 'Co-piloto de Formulação BioDessert',
      content:
        'A ficha técnica inicial está carregada na bancada. Ajuste matriz láctea, sabor, cepa probiótica, fibras ou preço-alvo e envie uma pergunta para cruzar os estudos sensoriais da Frente C com produtos do Open Food Facts e indicadores de custo.',
      fontes: [
        'PostgreSQL BioDessert (Frentes A, B e C)',
        'Open Food Facts API v2',
        'Europe PMC REST API',
      ],
    },
  ]);
  const [enviandoChat, setEnviandoChat] = useState(false);
  const [geminiAtivo, setGeminiAtivo] = useState(false);

  useEffect(() => {
    api.getCatalogoFormulacao().then(setCatalogo).catch(console.error);
    api.listarPrototipos().then(setPrototiposSalvos).catch(console.error);
    api
      .getCredentials()
      .then((c) => setGeminiAtivo(c.gemini.configurada))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => {
      api.avaliarPrototipo(proto).then(setAvaliacao).catch(console.error);
    }, 200);
    return () => clearTimeout(handle);
  }, [proto]);

  const carregarPrototipoSalvo = (id: string) => {
    const found = prototiposSalvos.find((item) => item.id === id);
    if (!found) return;
    setProto({
      nome: found.nome,
      publico_alvo: found.publico_alvo,
      base_lactea: found.base_lactea,
      sabor_principal: found.sabor_principal,
      textura_formato: found.textura_formato,
      cepa_probiotica: found.cepa_probiotica,
      ingredientes_funcionais: found.ingredientes_funcionais || [],
      restricoes_atendidas: found.restricoes_atendidas || [],
      porcao_g: found.porcao_g,
      preco_alvo_brl: found.preco_alvo_brl,
    });
  };

  const salvarFichaNoBanco = async () => {
    setSalvando(true);
    setAvisoFicha(null);
    try {
      const res = await api.salvarPrototipo(proto);
      setAvaliacao(res.avaliacao);
      const atualizados = await api.listarPrototipos();
      setPrototiposSalvos(atualizados);
      setAvisoFicha(`Ficha "${res.nome}" salva no banco.`);
      setTimeout(() => setAvisoFicha(null), 4000);
    } catch (err: any) {
      setAvisoFicha(`Não foi possível salvar a ficha: ${err.message}`);
    } finally {
      setSalvando(false);
    }
  };

  const enviarPergunta = async (texto: string) => {
    const limpo = texto.trim();
    if (!limpo || enviandoChat) return;

    const historicoAtualizado: ChatTurn[] = [
      ...mensagens,
      { role: 'user', content: limpo },
    ];
    setMensagens(historicoAtualizado);
    setEnviandoChat(true);

    try {
      const res = await api.enviarMensagemChat(
        limpo,
        proto,
        historicoAtualizado
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.content }))
      );
      setGeminiAtivo(res.gemini_ativo);
      if (res.avaliacao_prototipo) {
        setAvaliacao(res.avaliacao_prototipo);
      }
      setMensagens((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.resposta,
          motor_ia: res.motor_ia,
          fontes: res.fontes_consultadas,
        },
      ]);
    } catch (err: any) {
      setMensagens((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `A consulta falhou: ${err.message}. Verifique a conexão com o serviço local na porta 8000.`,
        },
      ]);
    } finally {
      setEnviandoChat(false);
    }
  };

  return {
    catalogo,
    proto,
    setProto,
    avaliacao,
    prototiposSalvos,
    salvando,
    avisoFicha,
    mensagens,
    enviandoChat,
    geminiAtivo,
    carregarPrototipoSalvo,
    salvarFichaNoBanco,
    enviarPergunta,
  };
}
