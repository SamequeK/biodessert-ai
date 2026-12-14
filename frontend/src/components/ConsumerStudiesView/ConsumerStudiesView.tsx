import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api';
import type { EstudoItem } from '../../types';
import './ConsumerStudiesView.css';

export function ConsumerStudiesView() {
  const [resumo, setResumo] = useState<any | null>(null);
  const [estudos, setEstudos] = useState<EstudoItem[]>([]);
  const [eixo, setEixo] = useState('');
  const [metodo, setMetodo] = useState('');

  useEffect(() => {
    api.getDashboardResumo().then(setResumo).catch(console.error);
  }, []);

  useEffect(() => {
    api
      .listarEstudos({
        eixo: eixo || undefined,
        metodo: metodo || undefined,
      })
      .then(setEstudos)
      .catch(console.error);
  }, [eixo, metodo]);

  const kpis = resumo?.kpis;

  return (
    <div className="consumer-studies">
      <dl
        className="consumer-studies__summary"
        aria-label="Indicadores consolidados da base BioDessert"
      >
        <div className="consumer-studies__stat">
          <dt className="consumer-studies__stat-label">
            Estudos curados (Frente C)
          </dt>
          <dd className="consumer-studies__stat-val">
            {kpis?.total_estudos_frente_c ?? '—'}
          </dd>
          <dd className="consumer-studies__stat-note">
            Eixos C1 a C5 com método e fonte vinculada
          </dd>
        </div>

        <div className="consumer-studies__stat">
          <dt className="consumer-studies__stat-label">
            Média de aceitação sensorial
          </dt>
          <dd className="consumer-studies__stat-val">
            {kpis ? `${kpis.media_aceitacao_sensorial_pct}%` : '—'}
          </dd>
          <dd className="consumer-studies__stat-note">
            Calculada apenas sobre estudos empíricos
          </dd>
        </div>

        <div className="consumer-studies__stat">
          <dt className="consumer-studies__stat-label">
            Catálogo técnico (Frentes A e B)
          </dt>
          <dd className="consumer-studies__stat-val">
            {kpis
              ? `${kpis.total_cepas_frente_a} cepas / ${kpis.total_ingredientes_frente_b} itens`
              : '—'}
          </dd>
          <dd className="consumer-studies__stat-note">
            Conectados ao cálculo unitário por porção
          </dd>
        </div>

        <div className="consumer-studies__stat">
          <dt className="consumer-studies__stat-label">
            Variação IPCA laticínios (IBGE)
          </dt>
          <dd className="consumer-studies__stat-val">
            {resumo?.contexto_ibge?.variacao_mensal_pct ?? '0.38'}%
          </dd>
          <dd className="consumer-studies__stat-note">
            Referência para elasticidade de preço no Brasil
          </dd>
        </div>
      </dl>

      <div className="consumer-studies__charts">
        <section
          className="consumer-studies__panel"
          aria-labelledby="chart-attributes-heading"
        >
          <h2
            id="chart-attributes-heading"
            className="consumer-studies__panel-title"
          >
            Atributos investigados nos estudos de consumidores
          </h2>
          <p className="consumer-studies__panel-desc">
            Frequência no vocabulário controlado da tabela estudo_atributos
          </p>
          <div className="consumer-studies__chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={resumo?.frequencia_atributos || []}
                layout="vertical"
                margin={{ left: 16, right: 16 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-chart-grid)"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="atributo"
                  width={150}
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                />
                <Tooltip />
                <Bar
                  dataKey="frequencia_estudos"
                  name="Estudos"
                  fill="var(--color-chart-stroke)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section
          className="consumer-studies__panel"
          aria-labelledby="chart-acceptance-heading"
        >
          <h2
            id="chart-acceptance-heading"
            className="consumer-studies__panel-title"
          >
            Índice de aceitação por eixo e método (%)
          </h2>
          <p className="consumer-studies__panel-desc">
            Levantamentos de gôndola sem medição sensorial permanecem marcados
            como Não avaliado
          </p>
          <div className="consumer-studies__chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(resumo?.estudos_aceitacao || []).filter(
                  (item: any) => item.possui_medicao
                )}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-chart-grid)"
                />
                <XAxis
                  dataKey="estudo_curto"
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }}
                />
                <Tooltip />
                <Bar
                  dataKey="indice_aceitacao_pct"
                  name="Índice (%)"
                  fill="var(--color-chart-secondary)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section
        className="consumer-studies__panel"
        aria-labelledby="studies-ledger-heading"
      >
        <div className="consumer-studies__toolbar">
          <div>
            <h2
              id="studies-ledger-heading"
              className="consumer-studies__panel-title"
            >
              Registro rastreável de estudos com consumidores
            </h2>
            <p className="consumer-studies__panel-desc">
              Separação explícita entre comportamento observado, intenção de
              compra e preferência declarada
            </p>
          </div>

          <div className="consumer-studies__filters">
            <label htmlFor="filter-axis" className="sr-only">
              Filtrar por eixo
            </label>
            <select
              id="filter-axis"
              value={eixo}
              onChange={(e) => setEixo(e.target.value)}
              className="consumer-studies__select"
            >
              <option value="">Todos os eixos (C1 a C5)</option>
              <option value="C1">C1: Perfil e segmentação</option>
              <option value="C2">C2: Preferências sensoriais</option>
              <option value="C3">C3: Necessidades e restrições</option>
              <option value="C4">C4: Hábitos e barreiras</option>
              <option value="C5">C5: Contexto de mercado</option>
            </select>

            <label htmlFor="filter-method" className="sr-only">
              Filtrar por método
            </label>
            <select
              id="filter-method"
              value={metodo}
              onChange={(e) => setMetodo(e.target.value)}
              className="consumer-studies__select"
            >
              <option value="">Todos os métodos</option>
              <option value="Teste sensorial">Teste sensorial</option>
              <option value="Questionário">Questionário</option>
              <option value="Relatório de mercado">Relatório de mercado</option>
            </select>
          </div>
        </div>

        <div className="consumer-studies__table-wrap">
          <table className="consumer-studies__table">
            <thead>
              <tr>
                <th scope="col">Eixo e estudo</th>
                <th scope="col">Método e evidência</th>
                <th scope="col">Amostra e índice</th>
                <th scope="col">Achados e limitações</th>
                <th scope="col">Fonte e curadoria</th>
              </tr>
            </thead>
            <tbody>
              {estudos.map((est) => (
                <tr key={est.id}>
                  <td>
                    <span className="consumer-studies__axis-tag">
                      {est.eixo}
                    </span>
                    <div className="consumer-studies__study-title">
                      {est.titulo_estudo}
                    </div>
                    <div className="consumer-studies__muted">
                      {est.local} ({est.periodo})
                    </div>
                  </td>
                  <td>
                    <div className="consumer-studies__study-title">
                      {est.metodo}
                    </div>
                    <div className="consumer-studies__muted">
                      {est.tipo_informacao}
                    </div>
                  </td>
                  <td>
                    <div>{est.tamanho_amostra_rotulo}</div>
                    <div className="consumer-studies__muted">
                      Aceitação: {est.indice_aceitacao_rotulo}
                    </div>
                  </td>
                  <td>
                    <p>{est.resultados}</p>
                    <p className="consumer-studies__limitation">
                      Limitação: {est.limitacoes}
                    </p>
                  </td>
                  <td>
                    <span
                      className={`consumer-studies__badge ${
                        est.status_curadoria === 'Verificado'
                          ? 'consumer-studies__badge--verified'
                          : 'consumer-studies__badge--review'
                      }`}
                    >
                      {est.status_curadoria}
                    </span>
                    <div>
                      {est.fonte.autoria} ({est.fonte.ano})
                    </div>
                    <a
                      href={est.fonte.doi_ou_url}
                      target="_blank"
                      rel="noreferrer"
                      className="consumer-studies__link"
                    >
                      Consultar referência ({est.fonte.licenca})
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
