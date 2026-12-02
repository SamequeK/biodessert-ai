import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, FlaskConical, KeyRound, Sparkles } from 'lucide-react';
import { api } from '../api';
import type { DemoAccount, UserProfile } from '../types';

interface LoginViewProps {
  onLoginSuccess: (user: UserProfile, token: string) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('sameque.kadmiel@biodessert.ai');
  const [senha, setSenha] = useState('BioDessert@2026');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [contasDemo, setContasDemo] = useState<DemoAccount[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    api
      .getCredentials()
      .then((res) => setContasDemo(res.contas_acesso_local || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      const res = await api.login(email, senha);
      onLoginSuccess(res.user, res.access_token);
    } catch (err: any) {
      setErro(err.message || 'Falha ao autenticar no servidor local.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-teal-950 to-emerald-900 flex items-center justify-center p-6">
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Coluna Institucional */}
        <div className="lg:col-span-6 text-white space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-200 text-xs font-medium">
            <Sparkles size={14} />
            Inspirado no NotCo AI · Projeto BioDessert DataHub
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
            Co-Piloto de P&amp;D para{' '}
            <span className="text-emerald-300">Sobremesas Lácteas Funcionais</span>
          </h1>

          <p className="text-slate-200/90 text-base leading-relaxed max-w-xl">
            Desenvolva protótipos de formulação e avalie aderência de mercado,
            aceitação sensorial dos consumidores (Frente C), cepas probióticas
            (Frente A), ingredientes e custos por porção (Frente B) junto ao
            Chatbot integrado ao <strong>Google Gemini</strong>.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
            <div className="bg-white/10 backdrop-blur rounded-2xl p-3.5 border border-white/10">
              <div className="text-xl font-bold text-emerald-300">Frentes A·B·C</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Cepas, Formulação e Consumidores
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-3.5 border border-white/10">
              <div className="text-xl font-bold text-emerald-300">5 APIs</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Gemini, Open Food Facts, Europe PMC, IBGE &amp; USDA
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-3.5 border border-white/10">
              <div className="text-xl font-bold text-emerald-300">PostgreSQL</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Base rastreável e curada
              </div>
            </div>
          </div>
        </div>

        {/* Card de Login + Credenciais Visíveis */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl w-full max-w-md border border-slate-100">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
                <FlaskConical size={22} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">BioDessert AI</h2>
                <p className="text-xs text-slate-500">
                  Acesse o Laboratório, DataHub e Credenciais Gemini
                </p>
              </div>
            </div>

            {erro && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3 mb-4 font-medium">
                {erro}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-100 border border-transparent rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Senha
                </label>
                <div className="relative">
                  <input
                    type={mostrarSenha ? 'text' : 'password'}
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-100 border border-transparent rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    title={mostrarSenha ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={carregando}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm shadow-md transition cursor-pointer disabled:opacity-60"
              >
                {carregando ? 'Entrando...' : 'Entrar na Plataforma'}
              </button>
            </form>

            {/* Credenciais Locais Visíveis para Facilitar Inspeção */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2.5">
                <KeyRound size={14} className="text-emerald-600" />
                Credenciais Locais de Desenvolvimento (Clique para usar)
              </div>
              <div className="space-y-2">
                {(contasDemo.length > 0
                  ? contasDemo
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
                    ]
                ).map((c) => (
                  <button
                    key={c.email}
                    type="button"
                    onClick={() => {
                      setEmail(c.email);
                      setSenha(c.senha);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition cursor-pointer"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-slate-800">
                        {c.nome}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">
                        {c.perfil}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1 font-mono">
                      {c.email} · Senha: <strong>{c.senha}</strong>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
