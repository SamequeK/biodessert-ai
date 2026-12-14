import React from 'react';
import { Save, Sparkles } from 'lucide-react';
import type { CatalogoFormulacao, PrototipoInput } from '../../types';
import { Button } from '../Button/Button';
import './PrototypeBench.css';

export interface PrototypeBenchProps {
  catalogo: CatalogoFormulacao | null;
  proto: PrototipoInput;
  prototiposSalvos: any[];
  salvando: boolean;
  enviandoChat: boolean;
  avisoFicha: string | null;
  onChangeProto: (next: PrototipoInput) => void;
  onSelectSaved: (id: string) => void;
  onSave: () => void;
  onEvaluateInChat: () => void;
}

export function PrototypeBench({
  catalogo,
  proto,
  prototiposSalvos,
  salvando,
  enviandoChat,
  avisoFicha,
  onChangeProto,
  onSelectSaved,
  onSave,
  onEvaluateInChat,
}: PrototypeBenchProps) {
  const toggleListValue = (list: string[], value: string) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const bases = catalogo?.ingredientes_por_categoria['Base Láctea'] || [];
  const sabores = catalogo?.ingredientes_por_categoria['Sabor/Fruta'] || [];
  const funcionais = [
    ...(catalogo?.ingredientes_por_categoria['Fibra Prebiótica'] || []),
    ...(catalogo?.ingredientes_por_categoria['Edulcorante'] || []),
    ...(catalogo?.ingredientes_por_categoria['Texturizante'] || []),
  ];

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEvaluateInChat();
  };

  return (
    <aside className="prototype-bench" aria-labelledby="bench-heading">
      <header className="prototype-bench__header">
        <h2 id="bench-heading" className="prototype-bench__title">
          Bancada de formulação
        </h2>
        <p className="prototype-bench__subtitle">
          Defina a composição para recalcular custos, viabilidade e aderência.
        </p>
      </header>

      <form className="prototype-bench__form" onSubmit={handleFormSubmit}>
        {prototiposSalvos.length > 0 && (
          <div className="prototype-bench__field">
            <label htmlFor="saved-proto-select" className="prototype-bench__label">
              Fichas gravadas no banco ({prototiposSalvos.length})
            </label>
            <select
              id="saved-proto-select"
              defaultValue=""
              onChange={(e) => onSelectSaved(e.target.value)}
              className="prototype-bench__control"
            >
              <option value="" disabled>
                Carregar uma ficha anterior...
              </option>
              {prototiposSalvos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} (R$ {Number(p.preco_alvo_brl).toFixed(2)})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="prototype-bench__field">
          <label htmlFor="proto-name" className="prototype-bench__label">
            Nome da formulação
          </label>
          <input
            id="proto-name"
            type="text"
            value={proto.nome}
            onChange={(e) => onChangeProto({ ...proto, nome: e.target.value })}
            className="prototype-bench__control"
          />
        </div>

        <div className="prototype-bench__row">
          <div className="prototype-bench__field">
            <label htmlFor="proto-audience" className="prototype-bench__label">
              Público-alvo (Frente C)
            </label>
            <select
              id="proto-audience"
              value={proto.publico_alvo}
              onChange={(e) =>
                onChangeProto({ ...proto, publico_alvo: e.target.value })
              }
              className="prototype-bench__control"
            >
              {(catalogo?.publicos_alvo || [proto.publico_alvo]).map((pub) => (
                <option key={pub} value={pub}>
                  {pub}
                </option>
              ))}
            </select>
          </div>

          <div className="prototype-bench__field">
            <label htmlFor="proto-texture" className="prototype-bench__label">
              Estrutura e textura
            </label>
            <select
              id="proto-texture"
              value={proto.textura_formato}
              onChange={(e) =>
                onChangeProto({ ...proto, textura_formato: e.target.value })
              }
              className="prototype-bench__control"
            >
              {(catalogo?.texturas_formatos || [proto.textura_formato]).map(
                (tex) => (
                  <option key={tex} value={tex}>
                    {tex}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        <div className="prototype-bench__field">
          <label htmlFor="proto-base" className="prototype-bench__label">
            Matriz láctea ou híbrida (Frente B)
          </label>
          <select
            id="proto-base"
            value={proto.base_lactea}
            onChange={(e) =>
              onChangeProto({ ...proto, base_lactea: e.target.value })
            }
            className="prototype-bench__control"
          >
            {(bases.length ? bases.map((b) => b.nome) : [proto.base_lactea]).map(
              (nome) => (
                <option key={nome} value={nome}>
                  {nome}
                </option>
              )
            )}
          </select>
        </div>

        <div className="prototype-bench__field">
          <label htmlFor="proto-flavor" className="prototype-bench__label">
            Sabor e perfil sensorial (Eixo C2)
          </label>
          <select
            id="proto-flavor"
            value={proto.sabor_principal}
            onChange={(e) =>
              onChangeProto({ ...proto, sabor_principal: e.target.value })
            }
            className="prototype-bench__control"
          >
            {(
              sabores.length
                ? sabores.map((s) => s.nome)
                : [proto.sabor_principal]
            ).map((nome) => (
              <option key={nome} value={nome}>
                {nome}
              </option>
            ))}
          </select>
        </div>

        <div className="prototype-bench__field">
          <label htmlFor="proto-strain" className="prototype-bench__label">
            Cepa probiótica candidata (Frente A)
          </label>
          <select
            id="proto-strain"
            value={proto.cepa_probiotica}
            onChange={(e) =>
              onChangeProto({ ...proto, cepa_probiotica: e.target.value })
            }
            className="prototype-bench__control"
          >
            {(
              catalogo?.cepas_probioticas.map((c) => c.codigo_cepa) || [
                proto.cepa_probiotica,
              ]
            ).map((cepa) => (
              <option key={cepa} value={cepa}>
                {cepa}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="prototype-bench__fieldset">
          <legend className="prototype-bench__label">
            Ingredientes funcionais e estabilizantes
          </legend>
          <div className="prototype-bench__chips">
            {funcionais.map((ing) => {
              const selected = proto.ingredientes_funcionais.includes(ing.nome);
              return (
                <button
                  key={ing.nome}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChangeProto({
                      ...proto,
                      ingredientes_funcionais: toggleListValue(
                        proto.ingredientes_funcionais,
                        ing.nome
                      ),
                    })
                  }
                  className={`prototype-bench__chip ${
                    selected ? 'prototype-bench__chip--selected' : ''
                  }`.trim()}
                >
                  {ing.nome}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="prototype-bench__fieldset">
          <legend className="prototype-bench__label">
            Restrições e posicionamento de rótulo (Eixo C3)
          </legend>
          <div className="prototype-bench__chips">
            {(catalogo?.restricoes_opcoes || []).map((rest) => {
              const selected = proto.restricoes_atendidas.includes(rest);
              return (
                <button
                  key={rest}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    onChangeProto({
                      ...proto,
                      restricoes_atendidas: toggleListValue(
                        proto.restricoes_atendidas,
                        rest
                      ),
                    })
                  }
                  className={`prototype-bench__chip ${
                    selected ? 'prototype-bench__chip--selected' : ''
                  }`.trim()}
                >
                  {rest}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="prototype-bench__row">
          <div className="prototype-bench__field">
            <label htmlFor="proto-portion" className="prototype-bench__label">
              Porção unitária (g)
            </label>
            <input
              id="proto-portion"
              type="number"
              min={50}
              max={400}
              step={10}
              value={proto.porcao_g}
              onChange={(e) =>
                onChangeProto({
                  ...proto,
                  porcao_g: Number(e.target.value) || 100,
                })
              }
              className="prototype-bench__control"
            />
          </div>

          <div className="prototype-bench__field">
            <label htmlFor="proto-price" className="prototype-bench__label">
              Preço-alvo de gôndola (R$)
            </label>
            <input
              id="proto-price"
              type="number"
              min={2}
              max={30}
              step={0.1}
              value={proto.preco_alvo_brl}
              onChange={(e) =>
                onChangeProto({
                  ...proto,
                  preco_alvo_brl: Number(e.target.value) || 6.9,
                })
              }
              className="prototype-bench__control"
            />
          </div>
        </div>

        {avisoFicha && (
          <div className="prototype-bench__notice" role="status">
            {avisoFicha}
          </div>
        )}

        <div className="prototype-bench__actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={onSave}
            isLoading={salvando}
            leftIcon={<Save size={14} />}
          >
            {salvando ? 'Salvando...' : 'Salvar ficha no banco'}
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={enviandoChat}
            leftIcon={<Sparkles size={14} />}
          >
            Avaliar no chat
          </Button>
        </div>
      </form>
    </aside>
  );
}
