import { useEffect, useState } from 'react';
import { BookOpen, Database, Filter, ShieldCheck, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api';
import type { EstudoItem } from '../types';

export default function DataHubTab() {
  const [resumo, setResumo] = useState<any | null>(null);
  const [estudos, setEstudos] = useState<EstudoItem[]>([]);
  const [filtroEixo, setFiltroEixo] = useState('');
  const [filtroMetodo, setFiltroMetodo] = useState('');

  useEffect(() => {
    api.getDashboardResumo().then(setResumo).catch(console.error);
  }, []);

  useEffect(() => {
    api
      .listarEstudos({
        eixo: filtroEixo || undefined,
        metodo: filtroMetodo || undefined,
      })
      .then(setEstudos)
      .catch(console.error);
  }, [filtroEixo, filtroMetodo]);

  const kpis = resumo?.kpis;

  return (
    <div className="space-y-6">
      {/* KPIs Consolidados */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users size={15} className="text-emerald-600" />
            Estudos Frente C (C1–C5)
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {kpis?.total_estudos_frente_c ?? '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Com fonte, método e limitações explícitas
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <ShieldCheck size={15} className="text-teal-600" />
            Média Aceitação Sensorial
          </div>
          <div className="text-3xl font-bold text-teal-700 mt-1">
            {kpis ? `${kpis.media_aceitacao_sensorial_pct}%` : '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Apenas estudos com medição empírica válida
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Database size={15} className="text-indigo-600" />
            Base Técnica (Frentes A + B)
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-1">
            {kpis
              ? `${kpis.total_cepas_frente_a} cepas · ${kpis.total_ingredientes_frente_b} ing.`
              : '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Integrados ao simulador de custos
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <BookOpen size={15} className="text-amber-600" />
            Contexto Preços Brasil (IBGE)
          </div>
          <div className="text-xl font-bold text-amber-700 mt-1">
            IPCA Lácteos: {resumo?.contexto_ibge?.variacao_mensal_pct ?? '0.38'}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
            {resumo?.contexto_ibge?.fonte ?? 'IBGE SIDRA API'}
          </div>
        </div>
      </div>

      {/* Gráficos Analíticos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            Atributos Mais Avaliados nos Estudos de Consumidores
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Vocabulário controlado da Frente C (`estudo_atributos` no PostgreSQL)
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={resumo?.frequencia_atributos || []}
                layout="vertical"
                margin={{ left: 20, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" allowDecimals={false} fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="atributo"
                  width={150}
                  fontSize={11}
                />
                <Tooltip />
                <Bar
                  dataKey="frequencia_estudos"
                  name="Nº de Estudos"
                  fill="#059669"
                  radius={[0, 8, 8, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            Índice de Aceitação / Favorabilidade por Eixo e Método (%)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Nota: O eixo C5 (Relatório de mercado) marca aceitação como Não avaliado
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(resumo?.estudos_aceitacao || []).filter(
                  (x: any) => x.possui_medicao
                )}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="estudo_curto" fontSize={11} />
                <YAxis domain={[0, 100]} fontSize={11} />
                <Tooltip />
                <Bar
                  dataKey="indice_aceitacao_pct"
                  name="Índice (%)"
                  fill="#0d9488"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabela Curada de Estudos com Filtros */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Base Rastreável de Estudos com Consumidores (Frente C)
            </h3>
            <p className="text-xs text-slate-500">
              Preservação rigorosa de método, tamanho amostral, dados ausentes padronizados e limitações
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <select
              value={filtroEixo}
              onChange={(e) => setFiltroEixo(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs text-slate-800 border border-slate-200"
            >
              <option value="">Todos os Eixos (C1–C5)</option>
              <option value="C1">C1 — Perfil e Segmentação</option>
              <option value="C2">C2 — Preferências Sensoriais</option>
              <option value="C3">C3 — Necessidades e Restrições</option>
              <option value="C4">C4 — Hábitos e Barreiras</option>
              <option value="C5">C5 — Contexto de Mercado</option>
            </select>

            <select
              value={filtroMetodo}
              onChange={(e) => setFiltroMetodo(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs text-slate-800 border border-slate-200"
            >
              <option value="">Todos os Métodos</option>
              <option value="Teste sensorial">Teste sensorial</option>
              <option value="Questionário">Questionário</option>
              <option value="Relatório de mercado">Relatório de mercado</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-3">Eixo / Estudo</th>
                <th className="py-3 px-3">Método &amp; Tipo</th>
                <th className="py-3 px-3">Amostra / Aceitação</th>
                <th className="py-3 px-3">Resultados &amp; Limitações</th>
                <th className="py-3 pl-3">Fonte &amp; Curadoria</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {estudos.map((est) => (
                <tr key={est.id} className="hover:bg-slate-50/80 align-top">
                  <td className="py-3.5 pr-3 max-w-xs">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px] mb-1">
                      {est.eixo}
                    </span>
                    <div className="font-semibold text-slate-900">
                      {est.titulo_estudo}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {est.local} ({est.periodo})
                    </div>
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="font-semibold text-slate-800">{est.metodo}</div>
                    <div className="text-[11px] text-slate-500">
                      {est.tipo_informacao}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="text-slate-800">{est.tamanho_amostra_rotulo}</div>
                    <div className="text-[11px] font-semibold text-teal-700">
                      Índice: {est.indice_aceitacao_rotulo}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 max-w-md">
                    <p className="text-slate-800">{est.resultados}</p>
                    <p className="text-[11px] text-amber-800 mt-1">
                      <strong>Limitação:</strong> {est.limitacoes}
                    </p>
                  </td>
                  <td className="py-3.5 pl-3 max-w-xs">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold mb-1 ${
                        est.status_curadoria === 'Verificado'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {est.status_curadoria}
                    </span>
                    <div className="text-[11px] font-medium text-slate-700">
                      {est.fonte.autoria} ({est.fonte.ano})
                    </div>
                    <a
                      href={est.fonte.doi_ou_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-emerald-600 hover:underline"
                    >
                      Acessar fonte ({est.fonte.licenca})
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
