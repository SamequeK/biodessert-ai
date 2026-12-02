import { useEffect, useState } from 'react';
import { ExternalLink, Globe2, Microscope, Search, ShoppingBag } from 'lucide-react';
import { api } from '../api';

export default function MarketRadarTab() {
  const [termoOff, setTermoOff] = useState('probiotic yogurt dessert');
  const [dadosOff, setDadosOff] = useState<any | null>(null);
  const [buscandoOff, setBuscandoOff] = useState(false);

  const [termoPmc, setTermoPmc] = useState(
    'probiotic dairy dessert sensory consumer acceptance'
  );
  const [dadosPmc, setDadosPmc] = useState<any | null>(null);
  const [buscandoPmc, setBuscandoPmc] = useState(false);

  const carregarOff = async (q: string) => {
    setBuscandoOff(true);
    try {
      const res = await api.buscarOpenFoodFacts(q);
      setDadosOff(res);
    } finally {
      setBuscandoOff(false);
    }
  };

  const carregarPmc = async (q: string) => {
    setBuscandoPmc(true);
    try {
      const res = await api.buscarEuropePmc(q);
      setDadosPmc(res);
    } finally {
      setBuscandoPmc(false);
    }
  };

  useEffect(() => {
    carregarOff(termoOff);
    carregarPmc(termoPmc);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Open Food Facts API v2 */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <ShoppingBag size={19} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Open Food Facts API v2 (Eixo C5)
              </h3>
              <p className="text-xs text-slate-500">
                Produtos lácteos reais, Nutri-Score, NOVA e composição por 100g
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
            {dadosOff?.modo === 'online' ? 'API ao Vivo' : 'Cache ODbL'}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            carregarOff(termoOff);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={termoOff}
            onChange={(e) => setTermoOff(e.target.value)}
            placeholder="Ex.: greek yogurt zero lactose, dairy dessert..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={buscandoOff}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Search size={14} />
            {buscandoOff ? 'Buscando...' : 'Consultar'}
          </button>
        </form>

        <div className="space-y-3">
          {(dadosOff?.itens || []).map((item: any, idx: number) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {item.produto}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Marca: {item.marca} · Código: {item.codigo_barras}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">
                  Nutri-Score {item.nutriscore}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="bg-white p-2 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Açúcares/100g</span>
                  <strong className="text-slate-800">{item.acucares_100g}</strong>
                </div>
                <div className="bg-white p-2 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Proteínas/100g</span>
                  <strong className="text-slate-800">{item.proteinas_100g}</strong>
                </div>
                <div className="bg-white p-2 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block">Grupo NOVA</span>
                  <strong className="text-slate-800">{item.nova_group}</strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {(item.alegacoes_rotulo || []).map((al: string, i: number) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-medium"
                  >
                    {al}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-400">
          Atribuição obrigatória: Open Food Facts (ODbL / DbCL). Dados de rótulo não
          equivalem a comprovação de aceitação sensorial.
        </p>
      </div>

      {/* Europe PMC Scientific API */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Microscope size={19} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Europe PMC / PubMed Central API (Recomendada)
              </h3>
              <p className="text-xs text-slate-500">
                Artigos científicos sobre comportamento do consumidor e lácteos probióticos
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 font-semibold flex items-center gap-1">
            <Globe2 size={11} />
            {dadosPmc?.modo === 'online' ? 'Tempo Real' : 'Base Curada'}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            carregarPmc(termoPmc);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={termoPmc}
            onChange={(e) => setTermoPmc(e.target.value)}
            placeholder="Buscar estudos científicos em inglês..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={buscandoPmc}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Search size={14} />
            {buscandoPmc ? 'Buscando...' : 'Pesquisar'}
          </button>
        </form>

        <div className="space-y-3">
          {(dadosPmc?.artigos || []).map((art: any, idx: number) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-semibold">
                  {art.id} · {art.ano}
                </span>
                <a
                  href={art.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  Abrir <ExternalLink size={11} />
                </a>
              </div>
              <h4 className="text-xs font-bold text-slate-900">{art.titulo}</h4>
              <div className="text-[11px] text-slate-500">
                {art.autores} — <em>{art.periodico}</em>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed pt-1">
                {art.resumo_curto}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
