import React, { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { api } from '../../api';
import { Button } from '../Button/Button';
import './ExternalRadarView.css';

export function ExternalRadarView() {
  const [termoOff, setTermoOff] = useState('probiotic yogurt dessert');
  const [dadosOff, setDadosOff] = useState<any | null>(null);
  const [buscandoOff, setBuscandoOff] = useState(false);

  const [termoPmc, setTermoPmc] = useState(
    'probiotic dairy dessert sensory consumer acceptance'
  );
  const [dadosPmc, setDadosPmc] = useState<any | null>(null);
  const [buscandoPmc, setBuscandoPmc] = useState(false);

  const consultarOff = async (query: string) => {
    setBuscandoOff(true);
    try {
      const res = await api.buscarOpenFoodFacts(query);
      setDadosOff(res);
    } finally {
      setBuscandoOff(false);
    }
  };

  const consultarPmc = async (query: string) => {
    setBuscandoPmc(true);
    try {
      const res = await api.buscarEuropePmc(query);
      setDadosPmc(res);
    } finally {
      setBuscandoPmc(false);
    }
  };

  useEffect(() => {
    consultarOff(termoOff);
    consultarPmc(termoPmc);
  }, []);

  return (
    <div className="external-radar">
      <section
        className="external-radar__panel"
        aria-labelledby="off-radar-heading"
      >
        <header className="external-radar__header">
          <div>
            <h2 id="off-radar-heading" className="external-radar__title">
              Produtos de gôndola (Open Food Facts v2)
            </h2>
            <p className="external-radar__desc">
              Composição nutricional por 100g, grupo NOVA e alegações de rótulo
            </p>
          </div>
          <span className="external-radar__mode">
            {dadosOff?.modo === 'online' ? 'Consulta ao vivo' : 'Cache ODbL'}
          </span>
        </header>

        <form
          className="external-radar__search"
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            consultarOff(termoOff);
          }}
        >
          <label htmlFor="off-search-input" className="sr-only">
            Buscar produtos lácteos no Open Food Facts
          </label>
          <input
            id="off-search-input"
            type="text"
            value={termoOff}
            onChange={(e) => setTermoOff(e.target.value)}
            className="external-radar__input"
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            isLoading={buscandoOff}
            leftIcon={<Search size={14} />}
          >
            {buscandoOff ? 'Buscando...' : 'Consultar produtos'}
          </Button>
        </form>

        <ul className="external-radar__list">
          {(dadosOff?.itens || []).map((item: any, idx: number) => (
            <li key={idx} className="external-radar__item">
              <div className="external-radar__item-head">
                <h3 className="external-radar__item-title">{item.produto}</h3>
                <span className="external-radar__nutriscore">
                  Nutri-Score {item.nutriscore}
                </span>
              </div>
              <p className="external-radar__meta">
                Marca: {item.marca} | Código: {item.codigo_barras}
              </p>

              <div className="external-radar__nutrients">
                <div className="external-radar__nutrient-cell">
                  <span className="external-radar__nutrient-label">
                    Açúcares / 100g
                  </span>
                  <strong>{item.acucares_100g}</strong>
                </div>
                <div className="external-radar__nutrient-cell">
                  <span className="external-radar__nutrient-label">
                    Proteínas / 100g
                  </span>
                  <strong>{item.proteinas_100g}</strong>
                </div>
                <div className="external-radar__nutrient-cell">
                  <span className="external-radar__nutrient-label">
                    Grupo NOVA
                  </span>
                  <strong>{item.nova_group}</strong>
                </div>
              </div>

              <div className="external-radar__tags">
                {(item.alegacoes_rotulo || []).map((al: string, i: number) => (
                  <span key={i} className="external-radar__tag">
                    {al}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <p className="external-radar__footnote">
          Licença ODbL / DbCL (Open Food Facts). Dados declarados em embalagem
          não substituem análise sensorial com consumidores.
        </p>
      </section>

      <section
        className="external-radar__panel"
        aria-labelledby="pmc-radar-heading"
      >
        <header className="external-radar__header">
          <div>
            <h2 id="pmc-radar-heading" className="external-radar__title">
              Literatura científica (Europe PMC)
            </h2>
            <p className="external-radar__desc">
              Artigos revisados por pares sobre matrizes lácteas probióticas e
              aceitação sensorial
            </p>
          </div>
          <span className="external-radar__mode">
            {dadosPmc?.modo === 'online' ? 'Consulta ao vivo' : 'Acervo curado'}
          </span>
        </header>

        <form
          className="external-radar__search"
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            consultarPmc(termoPmc);
          }}
        >
          <label htmlFor="pmc-search-input" className="sr-only">
            Pesquisar artigos no Europe PMC
          </label>
          <input
            id="pmc-search-input"
            type="text"
            value={termoPmc}
            onChange={(e) => setTermoPmc(e.target.value)}
            className="external-radar__input"
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            isLoading={buscandoPmc}
            leftIcon={<Search size={14} />}
          >
            {buscandoPmc ? 'Pesquisando...' : 'Pesquisar artigos'}
          </Button>
        </form>

        <ul className="external-radar__list">
          {(dadosPmc?.artigos || []).map((art: any, idx: number) => (
            <li key={idx} className="external-radar__item">
              <div className="external-radar__item-head">
                <span className="external-radar__nutriscore">
                  {art.id} ({art.ano})
                </span>
                <a
                  href={art.url}
                  target="_blank"
                  rel="noreferrer"
                  className="external-radar__link"
                >
                  Abrir publicação <ExternalLink size={12} />
                </a>
              </div>
              <h3 className="external-radar__item-title">{art.titulo}</h3>
              <p className="external-radar__meta">
                {art.autores} | {art.periodico}
              </p>
              <p className="external-radar__excerpt">{art.resumo_curto}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
