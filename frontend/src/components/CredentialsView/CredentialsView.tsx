import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, PlugZap, Save, XCircle } from 'lucide-react';
import { api } from '../../api';
import type { CredentialsInfo, UserProfile } from '../../types';
import { Button } from '../Button/Button';
import './CredentialsView.css';

export interface CredentialsViewProps {
  currentUser: UserProfile;
}

export function CredentialsView({ currentUser }: CredentialsViewProps) {
  const [info, setInfo] = useState<CredentialsInfo | null>(null);
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-3.8-flash');
  const [usdaKey, setUsdaKey] = useState('DEMO_KEY');
  const [mostrarGemini, setMostrarGemini] = useState(false);
  const [mostrarSenhas, setMostrarSenhas] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [testando, setTestando] = useState(false);
  const [resultadoTeste, setResultadoTeste] = useState<{
    conectado: boolean;
    mensagem: string;
  } | null>(null);

  const carregar = async () => {
    const res = await api.getCredentials();
    setInfo(res);
    setGeminiKey(res.gemini.chave_atual || '');
    setGeminiModel(res.gemini.modelo || 'gemini-3.8-flash');
    setUsdaKey(res.usda_api_key || 'DEMO_KEY');
  };

  useEffect(() => {
    carregar().catch(console.error);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setResultadoTeste(null);
    try {
      const res = await api.saveGeminiCredentials(
        geminiKey,
        geminiModel,
        usdaKey
      );
      setResultadoTeste({
        conectado: res.teste_conexao.conectado,
        mensagem: res.teste_conexao.mensagem,
      });
      await carregar();
    } catch (err: any) {
      setResultadoTeste({
        conectado: false,
        mensagem: err.message || 'Falha ao gravar a chave localmente.',
      });
    } finally {
      setSalvando(false);
    }
  };

  const handleTest = async () => {
    setTestando(true);
    setResultadoTeste(null);
    try {
      const res = await api.testGeminiCredentials(geminiKey, geminiModel);
      setResultadoTeste({ conectado: res.conectado, mensagem: res.mensagem });
    } catch (err: any) {
      setResultadoTeste({
        conectado: false,
        mensagem: err.message || 'Falha ao contatar a API do Gemini.',
      });
    } finally {
      setTestando(false);
    }
  };

  return (
    <div className="credentials-view">
      <div className="credentials-view__grid">
        <section
          className="credentials-view__panel"
          aria-labelledby="gemini-key-heading"
        >
          <header className="credentials-view__header">
            <div>
              <h2 id="gemini-key-heading" className="credentials-view__title">
                Credenciais da Google Gemini API
              </h2>
              <p className="credentials-view__desc">
                Inspecione, altere e valide sua chave conectada à Interactions
                API v1
              </p>
            </div>
            <span
              className={`credentials-view__pill ${
                info?.gemini.configurada
                  ? 'credentials-view__pill--active'
                  : 'credentials-view__pill--pending'
              }`}
            >
              {info?.gemini.configurada ? 'Chave ativa' : 'Chave pendente'}
            </span>
          </header>

          <form className="credentials-view__form" onSubmit={handleSave}>
            <div className="credentials-view__field">
              <label
                htmlFor="gemini-api-key-input"
                className="credentials-view__label"
              >
                Chave GEMINI_API_KEY
              </label>
              <div className="credentials-view__input-wrap">
                <input
                  id="gemini-api-key-input"
                  type={mostrarGemini ? 'text' : 'password'}
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Cole sua chave Google AI Studio / Gemini..."
                  className="credentials-view__input credentials-view__input--mono"
                />
                <button
                  type="button"
                  onClick={() => setMostrarGemini((v) => !v)}
                  className="credentials-view__eye"
                  aria-label={
                    mostrarGemini ? 'Ocultar chave Gemini' : 'Ver chave Gemini'
                  }
                >
                  {mostrarGemini ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="credentials-view__hint">
                Origem atual: {info?.gemini.origem || 'nao_configurada'}. O
                arquivo local de credenciais é ignorado pelo Git.
              </p>
            </div>

            <div className="credentials-view__row">
              <div className="credentials-view__field">
                <label
                  htmlFor="gemini-model-select"
                  className="credentials-view__label"
                >
                  Modelo prioritário
                </label>
                <select
                  id="gemini-model-select"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="credentials-view__input"
                >
                  <option value="gemini-3.8-flash">
                    gemini-3.8-flash (padrão com failover automático)
                  </option>
                  <option value="gemini-3.5-flash-lite">
                    gemini-3.5-flash-lite (baixa latência)
                  </option>
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                  <option value="gemini-4-argon">
                    gemini-4-argon (tier pago)
                  </option>
                  <option value="gemini-4-carbon">
                    gemini-4-carbon (tier pago)
                  </option>
                </select>
              </div>

              <div className="credentials-view__field">
                <label
                  htmlFor="usda-key-input"
                  className="credentials-view__label"
                >
                  Chave USDA FoodData Central
                </label>
                <input
                  id="usda-key-input"
                  type="text"
                  value={usdaKey}
                  onChange={(e) => setUsdaKey(e.target.value)}
                  className="credentials-view__input credentials-view__input--mono"
                />
              </div>
            </div>

            {resultadoTeste && (
              <div
                role="status"
                className={`credentials-view__feedback ${
                  resultadoTeste.conectado
                    ? 'credentials-view__feedback--ok'
                    : 'credentials-view__feedback--warn'
                }`}
              >
                {resultadoTeste.conectado ? (
                  <CheckCircle2 size={16} aria-hidden="true" />
                ) : (
                  <XCircle size={16} aria-hidden="true" />
                )}
                <span>{resultadoTeste.mensagem}</span>
              </div>
            )}

            <div className="credentials-view__actions">
              <Button
                type="submit"
                size="sm"
                isLoading={salvando}
                leftIcon={<Save size={14} />}
              >
                {salvando ? 'Salvando...' : 'Salvar credenciais'}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleTest}
                isLoading={testando}
                leftIcon={<PlugZap size={14} />}
              >
                {testando ? 'Validando...' : 'Validar chave Gemini'}
              </Button>
            </div>
          </form>
        </section>

        <section
          className="credentials-view__panel"
          aria-labelledby="local-access-heading"
        >
          <header className="credentials-view__header">
            <div>
              <h2 id="local-access-heading" className="credentials-view__title">
                Acessos locais do ambiente
              </h2>
              <p className="credentials-view__desc">
                Sessão ativa: {currentUser.nome} ({currentUser.email})
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMostrarSenhas((v) => !v)}
              leftIcon={mostrarSenhas ? <EyeOff size={14} /> : <Eye size={14} />}
            >
              {mostrarSenhas ? 'Ocultar' : 'Mostrar'}
            </Button>
          </header>

          {(info?.contas_acesso_local || []).map((c) => (
            <div key={c.email} className="credentials-view__account">
              <div className="credentials-view__account-head">
                <span>{c.nome}</span>
                <span>{c.perfil}</span>
              </div>
              <div className="credentials-view__mono">E-mail: {c.email}</div>
              <div className="credentials-view__mono">
                Senha: {mostrarSenhas ? c.senha : '••••••••••••'}
              </div>
            </div>
          ))}

          <div className="credentials-view__account">
            <div className="credentials-view__account-head">
              <span>Portas locais em execução</span>
            </div>
            <div className="credentials-view__mono">
              Front-end: http://localhost:5174
            </div>
            <div className="credentials-view__mono">
              API / Swagger: http://localhost:8000/docs
            </div>
            <div className="credentials-view__mono">
              PostgreSQL 16: 127.0.0.1:5433 (biodessert_datahub)
            </div>
          </div>
        </section>
      </div>

      <section
        className="credentials-view__panel"
        aria-labelledby="apis-ledger-heading"
      >
        <header className="credentials-view__header">
          <div>
            <h2 id="apis-ledger-heading" className="credentials-view__title">
              APIs integradas ao motor BioDessert
            </h2>
            <p className="credentials-view__desc">
              Fontes utilizadas pelo co-piloto para fundamentar respostas e
              comparativos de mercado
            </p>
          </div>
        </header>

        <div className="credentials-view__table-wrap">
          <table className="credentials-view__table">
            <thead>
              <tr>
                <th scope="col">Serviço</th>
                <th scope="col">Domínio</th>
                <th scope="col">Papel na análise</th>
                <th scope="col">Endpoint</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {(info?.catalogo_apis || []).map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.nome}</strong>
                  </td>
                  <td>{item.categoria}</td>
                  <td>{item.papel_projeto}</td>
                  <td className="credentials-view__mono">{item.endpoint}</td>
                  <td>
                    <span
                      className={`credentials-view__pill ${
                        item.status.includes('Aguardando')
                          ? 'credentials-view__pill--pending'
                          : 'credentials-view__pill--active'
                      }`}
                    >
                      {item.status}
                    </span>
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
