import { AlertTriangle } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { AvaliacaoPrototipo } from '../../types';
import './FormulationDossier.css';

export interface FormulationDossierProps {
  nomePrototipo: string;
  avaliacao: AvaliacaoPrototipo;
}

export function FormulationDossier({
  nomePrototipo,
  avaliacao,
}: FormulationDossierProps) {
  const radarPoints = [
    { eixo: 'Aderência', nota: avaliacao.scores.aderencia_mercado },
    { eixo: 'Sensorial', nota: avaliacao.scores.aceitacao_sensorial },
    { eixo: 'Saudabilidade', nota: avaliacao.scores.saudabilidade },
    { eixo: 'Viabilidade', nota: avaliacao.scores.viabilidade_tecnica },
    { eixo: 'Custo-benefício', nota: avaliacao.scores.custo_beneficio },
  ];

  return (
    <article
      className="formulation-dossier"
      aria-labelledby="dossier-sheet-title"
    >
      <header className="formulation-dossier__header">
        <h2 id="dossier-sheet-title" className="formulation-dossier__title">
          Ficha técnica: {nomePrototipo}
        </h2>
        <p className="formulation-dossier__strain">
          pH alvo {avaliacao.cepa_detalhe.faixa_ph_otima} | meta{' '}
          {avaliacao.cepa_detalhe.viabilidade_alvo_ufc}
        </p>
      </header>

      <dl className="formulation-dossier__metrics">
        <div className="formulation-dossier__metric">
          <dt className="formulation-dossier__metric-term">
            Aderência de mercado
          </dt>
          <dd className="formulation-dossier__metric-val formulation-dossier__metric-val--accent">
            <output>{avaliacao.scores.aderencia_mercado}</output>
            <span className="formulation-dossier__metric-unit">/ 100</span>
          </dd>
        </div>

        <div className="formulation-dossier__metric">
          <dt className="formulation-dossier__metric-term">
            Aceitação sensorial
          </dt>
          <dd className="formulation-dossier__metric-val">
            <output>{avaliacao.scores.aceitacao_sensorial}</output>
            <span className="formulation-dossier__metric-unit">/ 100</span>
          </dd>
        </div>

        <div className="formulation-dossier__metric">
          <dt className="formulation-dossier__metric-term">
            Custo por porção ({avaliacao.custos.porcao_g}g)
          </dt>
          <dd className="formulation-dossier__metric-val">
            <output>
              R$ {avaliacao.custos.custo_estimado_porcao_brl.toFixed(2)}
            </output>
          </dd>
        </div>

        <div className="formulation-dossier__metric">
          <dt className="formulation-dossier__metric-term">
            Margem bruta estimada
          </dt>
          <dd className="formulation-dossier__metric-val">
            <output>{avaliacao.custos.margem_bruta_estimada_pct}%</output>
          </dd>
        </div>
      </dl>

      <div className="formulation-dossier__body">
        <figure
          className="formulation-dossier__chart"
          aria-label="Equilíbrio multidimensional da formulação"
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart
              data={radarPoints}
              outerRadius="66%"
              margin={{ top: 8, right: 28, bottom: 8, left: 28 }}
            >
              <PolarGrid stroke="var(--color-chart-grid)" />
              <PolarAngleAxis
                dataKey="eixo"
                tick={{
                  fill: 'var(--color-text-secondary)',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Pontuação"
                dataKey="nota"
                stroke="var(--color-chart-stroke)"
                fill="var(--color-chart-fill)"
                fillOpacity={1}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </figure>

        <div>
          <h3 className="formulation-dossier__ledger-title">
            Composição de custo unitário
          </h3>
          <table className="formulation-dossier__table">
            <thead>
              <tr>
                <th scope="col">Componente</th>
                <th scope="col">R$ / porção</th>
              </tr>
            </thead>
            <tbody>
              {avaliacao.custos.detalhamento.map((item, idx) => (
                <tr key={idx}>
                  <td>
                    {item.componente}{' '}
                    <span className="formulation-dossier__role">
                      ({item.papel})
                    </span>
                  </td>
                  <td>R$ {item.custo_porcao_brl.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="formulation-dossier__notes">
        {avaliacao.alertas_tecnicos_e_eticos.slice(0, 2).map((nota, idx) => (
          <p key={idx} className="formulation-dossier__note">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>{nota}</span>
          </p>
        ))}
      </div>
    </article>
  );
}
