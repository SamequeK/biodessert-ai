import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Coins,
  FlaskConical,
  Save,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { api } from '../api';
import type {
  AvaliacaoPrototipo,
  CatalogoFormulacao,
  ChatTurn,
  PrototipoInput,
} from '../types';

interface PrototypeLabTabProps {
  onOpenCredentials: () => void;
}

const DEFAULT_PROTO: PrototipoInput = {
  nome: 'BioVelvet Berry Simbiótico Zero Lactose',
  publico_alvo: 'Consumidores com Intolerância à Lactose / Conforto Digestivo',
  base_lactea: 'Leite Desnatado Hidrolisado (Zero Lactose)',
  sabor_principal: 'Polpa Natural de Frutas Vermelhas (Morango, Amora, Framboesa)',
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

const QUICK_PROMPTS = [
  'Avalie a aderência de mercado, tendências, gosto dos consumidores e custos deste protótipo.',
  'Como reduzir o custo por porção deste protótipo sem perder aceitação sensorial?',
  'Compare este protótipo com produtos reais do Open Food Facts e aponte diferenciais.',
  'Qual a sinergia entre a cepa escolhida, as fibras prebióticas e as restrições do público?',
];

export default function PrototypeLabTab({ onOpenCredentials }: PrototypeLabTabProps) {
  const [catalogo, setCatalogo] = useState<CatalogoFormulacao | null>(null);
  const [proto, setProto] = useState<PrototipoInput>(DEFAULT_PROTO);
  const [avaliacao, setAvaliacao] = useState<AvaliacaoPrototipo | null>(null);
  const [prototiposSalvos, setPrototiposSalvos] = useState<any[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [feedbackSalvo, setFeedbackSalvo] = useState<string | null>(null);

  const [mensagens, setMensagens] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      motor_ia: 'Co-Piloto BioDessert AI',
      content:
        'Olá! Sou o **Co-Piloto BioDessert AI** (inspirado no Giuseppe da NotCo). Configure seu protótipo de sobremesa láctea ao lado — escolhendo matriz, sabor, textura, cepa probiótica, ingredientes funcionais e preço-alvo — e pergunte-me qualquer análise sobre **aderência de mercado, tendências, gosto dos consumidores, ingredientes e custos**!',
      fontes: [
        'PostgreSQL BioDessert (Frentes A, B e C)',
        'Open Food Facts API v2',
        'Europe PMC API',
      ],
    },
  ]);
  const [pergunta, setPergunta] = useState('');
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
    const timer = setTimeout(() => {
      api
        .avaliarPrototipo(proto)
        .then(setAvaliacao)
        .catch(console.error);
    }, 220);
    return () => clearTimeout(timer);
  }, [proto]);

  const toggleItem = (lista: string[], item: string): string[] =>
    lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item];

  const handleSalvarPrototipo = async () => {
    setSalvando(true);
    setFeedbackSalvo(null);
    try {
      const res = await api.salvarPrototipo(proto);
      setAvaliacao(res.avaliacao);
      const lista = await api.listarPrototipos();
      setPrototiposSalvos(lista);
      setFeedbackSalvo(`Protótipo "${res.nome}" salvo no PostgreSQL!`);
      setTimeout(() => setFeedbackSalvo(null), 4000);
    } catch (err: any) {
      setFeedbackSalvo(`Erro ao salvar: ${err.message}`);
    } finally {
      setSalvando(false);
    }
  };

  const enviarPergunta = async (textoCustom?: string) => {
    const texto = (textoCustom ?? pergunta).trim();
    if (!texto || enviandoChat) return;

    const novoHistorico: ChatTurn[] = [
      ...mensagens,
      { role: 'user', content: texto },
    ];
    setMensagens(novoHistorico);
    if (!textoCustom) setPergunta('');
    setEnviandoChat(true);

    try {
      const res = await api.enviarMensagemChat(
        texto,
        proto,
        novoHistorico.slice(-6).map((m) => ({ role: m.role, content: m.content }))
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
          content: `Não foi possível processar a análise no momento: ${err.message}`,
        },
      ]);
    } finally {
      setEnviandoChat(false);
    }
  };

  const radarData = avaliacao
    ? [
        { criterio: 'Aderência', valor: avaliacao.scores.aderencia_mercado },
        { criterio: 'Sensorial', valor: avaliacao.scores.aceitacao_sensorial },
        { criterio: 'Saudabilidade', valor: avaliacao.scores.saudabilidade },
        { criterio: 'Viabilidade', valor: avaliacao.scores.viabilidade_tecnica },
        { criterio: 'Custo-Benefício', valor: avaliacao.scores.custo_beneficio },
      ]
    : [];

  const bases = catalogo?.ingredientes_por_categoria['Base Láctea'] || [];
  const sabores = catalogo?.ingredientes_por_categoria['Sabor/Fruta'] || [];
  const funcionais = [
    ...(catalogo?.ingredientes_por_categoria['Fibra Prebiótica'] || []),
    ...(catalogo?.ingredientes_por_categoria['Edulcorante'] || []),
    ...(catalogo?.ingredientes_por_categoria['Texturizante'] || []),
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* COLUNA ESQUERDA: CONSTRUTOR DO PROTÓTIPO */}
      <div className="xl:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <FlaskConical size={19} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Construtor de Protótipo Lácteo
              </h2>
              <p className="text-xs text-slate-500">
                Altere os parâmetros e veja os scores e custos em tempo real
              </p>
            </div>
          </div>
        </div>

        {prototiposSalvos.length > 0 && (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Carregar Protótipo do Banco
            </label>
            <select
              onChange={(e) => {
                const found = prototiposSalvos.find((p) => p.id === e.target.value);
                if (found) {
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
                }
              }}
              defaultValue=""
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
            >
              <option value="" disabled>
                Selecionar protótipo salvo ({prototiposSalvos.length} disponíveis)...
              </option>
              {prototiposSalvos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} — R$ {Number(p.preco_alvo_brl).toFixed(2)} (Score{' '}
                  {p.scores?.aderencia_mercado})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Nome do Protótipo
          </label>
          <input
            type="text"
            value={proto.nome}
            onChange={(e) => setProto({ ...proto, nome: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Público-Alvo (Frente C)
            </label>
            <select
              value={proto.publico_alvo}
              onChange={(e) => setProto({ ...proto, publico_alvo: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              {(catalogo?.publicos_alvo || [proto.publico_alvo]).map((pub) => (
                <option key={pub} value={pub}>
                  {pub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Textura &amp; Formato
            </label>
            <select
              value={proto.textura_formato}
              onChange={(e) =>
                setProto({ ...proto, textura_formato: e.target.value })
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              {(catalogo?.texturas_formatos || [proto.textura_formato]).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Matriz Base Láctea / Híbrida (Frente B)
          </label>
          <select
            value={proto.base_lactea}
            onChange={(e) => setProto({ ...proto, base_lactea: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          >
            {(bases.length > 0 ? bases.map((b) => b.nome) : [proto.base_lactea]).map(
              (nome) => (
                <option key={nome} value={nome}>
                  {nome}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Sabor &amp; Perfil Sensorial (Eixo C2)
          </label>
          <select
            value={proto.sabor_principal}
            onChange={(e) =>
              setProto({ ...proto, sabor_principal: e.target.value })
            }
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          >
            {(
              sabores.length > 0
                ? sabores.map((s) => s.nome)
                : [proto.sabor_principal]
            ).map((nome) => (
              <option key={nome} value={nome}>
                {nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Cepa Probiótica Candidata (Frente A)
          </label>
          <select
            value={proto.cepa_probiotica}
            onChange={(e) =>
              setProto({ ...proto, cepa_probiotica: e.target.value })
            }
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          >
            {(
              catalogo?.cepas_probioticas.map((c) => c.codigo_cepa) || [
                proto.cepa_probiotica,
              ]
            ).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Ingredientes Funcionais &amp; Tecnológicos (Frente B)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {funcionais.map((ing) => {
              const ativo = proto.ingredientes_funcionais.includes(ing.nome);
              return (
                <button
                  key={ing.nome}
                  type="button"
                  onClick={() =>
                    setProto({
                      ...proto,
                      ingredientes_funcionais: toggleItem(
                        proto.ingredientes_funcionais,
                        ing.nome
                      ),
                    })
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    ativo
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {ing.nome}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Restrições &amp; Atributos de Rótulo (Eixo C3)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {(catalogo?.restricoes_opcoes || []).map((rest) => {
              const ativo = proto.restricoes_atendidas.includes(rest);
              return (
                <button
                  key={rest}
                  type="button"
                  onClick={() =>
                    setProto({
                      ...proto,
                      restricoes_atendidas: toggleItem(
                        proto.restricoes_atendidas,
                        rest
                      ),
                    })
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    ativo
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {rest}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Porção Individual (g)
            </label>
            <input
              type="number"
              min={50}
              max={400}
              step={10}
              value={proto.porcao_g}
              onChange={(e) =>
                setProto({ ...proto, porcao_g: Number(e.target.value) || 100 })
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preço-Alvo Gôndola (R$)
            </label>
            <input
              type="number"
              min={2}
              max={30}
              step={0.1}
              value={proto.preco_alvo_brl}
              onChange={(e) =>
                setProto({
                  ...proto,
                  preco_alvo_brl: Number(e.target.value) || 6.9,
                })
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
            />
          </div>
        </div>

        {feedbackSalvo && (
          <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-xl font-medium">
            {feedbackSalvo}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleSalvarPrototipo}
            disabled={salvando}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition cursor-pointer"
          >
            <Save size={15} />
            {salvando ? 'Salvando...' : 'Salvar Protótipo'}
          </button>

          <button
            type="button"
            onClick={() => enviarPergunta(QUICK_PROMPTS[0])}
            disabled={enviandoChat}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            <Sparkles size={15} />
            Avaliar no Chatbot IA
          </button>
        </div>
      </div>

      {/* COLUNA DIREITA: AVALIAÇÃO DE DADOS + CHATBOT GEMINI */}
      <div className="xl:col-span-7 space-y-6">
        {/* Painel Superior de Scores, Radar e Custos */}
        {avaliacao && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                <div className="text-[11px] font-semibold text-emerald-800">
                  Aderência de Mercado
                </div>
                <div className="text-2xl font-bold text-emerald-700 mt-0.5">
                  {avaliacao.scores.aderencia_mercado}
                  <span className="text-xs font-normal text-emerald-600">/100</span>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-100">
                <div className="text-[11px] font-semibold text-teal-800">
                  Aceitação Sensorial
                </div>
                <div className="text-2xl font-bold text-teal-700 mt-0.5">
                  {avaliacao.scores.aceitacao_sensorial}
                  <span className="text-xs font-normal text-teal-600">/100</span>
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-100">
                <div className="text-[11px] font-semibold text-amber-800 flex items-center gap-1">
                  <Coins size={12} /> Custo / Porção
                </div>
                <div className="text-2xl font-bold text-amber-700 mt-0.5">
                  R$ {avaliacao.custos.custo_estimado_porcao_brl.toFixed(2)}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-100">
                <div className="text-[11px] font-semibold text-indigo-800 flex items-center gap-1">
                  <TrendingUp size={12} /> Margem Estimada
                </div>
                <div className="text-2xl font-bold text-indigo-700 mt-0.5">
                  {avaliacao.custos.margem_bruta_estimada_pct}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis
                      dataKey="criterio"
                      tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                    />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="Score Protótipo"
                      dataKey="valor"
                      stroke="#059669"
                      fill="#10b981"
                      fillOpacity={0.35}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="md:col-span-7 space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  Decomposição de Custos da Porção ({avaliacao.custos.porcao_g}g)
                </div>
                <div className="max-h-36 overflow-y-auto pr-1 space-y-1">
                  {avaliacao.custos.detalhamento.map((d, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-slate-50"
                    >
                      <div className="truncate pr-2">
                        <span className="font-medium text-slate-800">
                          {d.componente}
                        </span>{' '}
                        <span className="text-[10px] text-slate-500">
                          ({d.papel})
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-slate-900 shrink-0">
                        R$ {d.custo_porcao_brl.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {avaliacao.alertas_tecnicos_e_eticos.slice(0, 2).map((alerta, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-[11px] text-amber-900 bg-amber-50/80 border border-amber-200 rounded-xl p-2"
                  >
                    <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                    <span>{alerta}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CHATBOT GEMINI INTEGRADO */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-[520px]">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-emerald-300 flex items-center justify-center">
                <Bot size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Chatbot BioDessert AI · Avaliador Customizado
                </h3>
                <p className="text-[11px] text-slate-500">
                  Respostas baseadas nas bases curadas + Open Food Facts + Europe PMC + IBGE
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenCredentials}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                geminiAtivo
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
              }`}
            >
              <CheckCircle2 size={13} />
              {geminiAtivo
                ? 'Google Gemini Conectado'
                : 'Configurar Chave Gemini API →'}
            </button>
          </div>

          {/* Prompts rápidos */}
          <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-100 flex gap-2 overflow-x-auto">
            {QUICK_PROMPTS.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => enviarPergunta(qp)}
                disabled={enviandoChat}
                className="shrink-0 text-[11px] px-3 py-1.5 rounded-full bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 transition cursor-pointer"
              >
                {qp.length > 56 ? qp.slice(0, 56) + '...' : qp}
              </button>
            ))}
          </div>

          {/* Lista de mensagens */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {mensagens.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm border border-slate-200'
                  }`}
                >
                  {m.motor_ia && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                      {m.motor_ia}
                    </div>
                  )}
                  <div>{m.content}</div>
                  {m.fontes && m.fontes.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex flex-wrap gap-1">
                      {m.fontes.map((f, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {enviandoChat && (
              <div className="text-xs text-slate-500 italic">
                Consultando APIs externas, estudos da Frente C e sintetizando parecer...
              </div>
            )}
          </div>

          {/* Input de envio */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              enviarPergunta();
            }}
            className="p-4 border-t border-slate-100 flex gap-2"
          >
            <input
              type="text"
              value={pergunta}
              onChange={(e) => setPergunta(e.target.value)}
              placeholder="Pergunte sobre tendências, gosto dos consumidores, ingredientes, cepas ou custos..."
              className="flex-1 px-4 py-2.5 bg-slate-100 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={enviandoChat || !pergunta.trim()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              Enviar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
