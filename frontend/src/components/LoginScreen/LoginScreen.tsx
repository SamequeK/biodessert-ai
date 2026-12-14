import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { api } from '../../api';
import type { ThemeMode } from '../../hooks/useTheme';
import type { DemoAccount, UserProfile } from '../../types';
import { Button } from '../Button/Button';
import './LoginScreen.css';

export interface LoginScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLoginSuccess: (user: UserProfile, token: string) => void;
}

export function LoginScreen({
  theme,
  onToggleTheme,
  onLoginSuccess,
}: LoginScreenProps) {
  const [email, setEmail] = useState('sameque.kadmiel@biodessert.ai');
  const [senha, setSenha] = useState('BioDessert@2026');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [contas, setContas] = useState<DemoAccount[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [autenticando, setAutenticando] = useState(false);

  useEffect(() => {
    api
      .getCredentials()
      .then((res) => setContas(res.contas_acesso_local || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErro(null);
    setAutenticando(true);
    try {
      const res = await api.login(email, senha);
      onLoginSuccess(res.user, res.access_token);
    } catch (err: any) {
      setErro(
        err.message ||
          'Não foi possível conectar ao servidor local na porta 8000.'
      );
    } finally {
      setAutenticando(false);
    }
  };

  const listaContas =
    contas.length > 0
      ? contas
      : [
          {
            nome: 'Sameque Kadmiel Dias Sousa',
            perfil: 'Administrador P&D',
            curso: 'Computação',
            email: 'sameque.kadmiel@biodessert.ai',
            senha: 'BioDessert@2026',
          },
          {
            nome: 'Equipe Frente C',
            perfil: 'Pesquisador',
            curso: 'Curadoria',
            email: 'pesquisa.frentec@biodessert.ai',
            senha: 'Pesquisa@2026',
          },
        ];

  return (
    <div className="login-screen">
      <header className="login-screen__topbar">
        <span className="login-screen__brand">
          BioDessert DataHub — Laboratório Lácteo Funcional
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleTheme}
          leftIcon={theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
        >
          {theme === 'light' ? 'Modo escuro' : 'Modo claro'}
        </Button>
      </header>

      <main className="login-screen__grid">
        <section aria-labelledby="login-editorial-heading">
          <h1 id="login-editorial-heading" className="login-screen__headline">
            Formulação láctea guiada por evidência sensorial e custo real.
          </h1>
          <p className="login-screen__lead">
            Monte fichas técnicas de sobremesas funcionais cruzando cepas
            probióticas da Frente A, matrizes e fibras da Frente B e estudos
            rastreáveis de consumidores da Frente C junto ao co-piloto Google
            Gemini.
          </p>

          <dl className="login-screen__specimen">
            <div>
              <dt className="login-screen__spec-term">Frentes integradas</dt>
              <dd className="login-screen__spec-val">Cepas, Matriz e Público</dd>
              <dd className="login-screen__spec-note">
                Sem converter preferência em alegação clínica
              </dd>
            </div>
            <div>
              <dt className="login-screen__spec-term">Fontes conectadas</dt>
              <dd className="login-screen__spec-val">5 bases ativas</dd>
              <dd className="login-screen__spec-note">
                Gemini, Open Food Facts, Europe PMC, IBGE e PostgreSQL
              </dd>
            </div>
            <div>
              <dt className="login-screen__spec-term">Rigor metodológico</dt>
              <dd className="login-screen__spec-val">Curadoria C1 a C5</dd>
              <dd className="login-screen__spec-note">
                Amostra, método e limitações preservados
              </dd>
            </div>
          </dl>
        </section>

        <section
          className="login-screen__panel"
          aria-labelledby="login-form-heading"
        >
          <h2 id="login-form-heading" className="login-screen__panel-title">
            Entrar no laboratório
          </h2>
          <p className="login-screen__panel-desc">
            Use sua conta de pesquisador ou preencha um perfil local abaixo.
          </p>

          {erro && (
            <div className="login-screen__error" role="alert">
              {erro}
            </div>
          )}

          <form className="login-screen__form" onSubmit={handleSubmit}>
            <div className="login-screen__field">
              <label htmlFor="login-email" className="login-screen__label">
                E-mail institucional
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="login-screen__input"
              />
            </div>

            <div className="login-screen__field">
              <label htmlFor="login-password" className="login-screen__label">
                Senha
              </label>
              <div className="login-screen__input-wrap">
                <input
                  id="login-password"
                  type={mostrarSenha ? 'text' : 'password'}
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="login-screen__input login-screen__input--password"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  className="login-screen__eye"
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {mostrarSenha ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" fullWidth isLoading={autenticando}>
              {autenticando ? 'Verificando acesso...' : 'Entrar no laboratório'}
            </Button>
          </form>

          <div className="login-screen__accounts">
            <p className="login-screen__accounts-title">
              Perfis locais configurados (selecione para preencher)
            </p>
            <div className="login-screen__account-list">
              {listaContas.map((conta) => (
                <button
                  key={conta.email}
                  type="button"
                  onClick={() => {
                    setEmail(conta.email);
                    setSenha(conta.senha);
                  }}
                  className="login-screen__account-btn"
                >
                  <div className="login-screen__account-head">
                    <span>{conta.nome}</span>
                    <span className="login-screen__account-role">
                      {conta.perfil}
                    </span>
                  </div>
                  <div className="login-screen__account-creds">
                    {conta.email} | senha: {conta.senha}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
