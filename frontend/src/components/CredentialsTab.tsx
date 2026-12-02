import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  PlugZap,
  Save,
  Server,
  XCircle,
} from 'lucide-react';
import { api } from '../api';
import type { CredentialsInfo, UserProfile } from '../types';

interface CredentialsTabProps {
  currentUser: UserProfile;
}

export default function CredentialsTab({ currentUser }: CredentialsTabProps) {
  const [info, setInfo] = useState<CredentialsInfo | null>(null);
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-4-hydrogen');
  const [usdaKey, setUsdaKey] = useState('DEMO_KEY');
  const [mostrarChaveGemini, setMostrarChaveGemini] = useState(false);
  const [mostrarSenhasLocais, setMostrarSenhasLocais] = useState(true);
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
    setGeminiModel(res.gemini.modelo || 'gemini-4-hydrogen');
    setUsdaKey(res.usda_api_key || 'DEMO_KEY');
  };

  useEffect(() => {
    carregar().catch(console.error);
  }, []);

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setResultadoTeste(null);
    try {
      const res = await api.saveGeminiCredentials(geminiKey, geminiModel, usdaKey);
      setResultadoTeste({
        conectado: res.teste_conexao.conectado,
        mensagem: res.teste_conexao.mensagem,
      });
      await carregar();
    } catch (err: any) {
      setResultadoTeste({
        conectado: false,
        mensagem: err.message || 'Erro ao salvar credenciais.',
      });
    } finally {
      setSalvando(false);
    }
  };

  const handleTestar = async () => {
    setTestando(true);
    setResultadoTeste(null);
    try {
      const res = await api.testGeminiCredentials(geminiKey, geminiModel);
      setResultadoTeste({ conectado: res.conectado, mensagem: res.mensagem });
    } catch (err: any) {
      setResultadoTeste({
        conectado: false,
        mensagem: err.message || 'Falha ao testar conexão.',
      });
    } finally {
      setTestando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Configuração e Visualização da Credencial Gemini */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <KeyRound size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Minhas Credenciais Google Gemini API
                </h3>
                <p className="text-xs text-slate-500">
                  Visualize, atualize e valide sua chave do Google AI Studio / Gemini
                </p>
              </div>
            </div>
            <span
              className={`text-xs px-3 py-1 rounded-full font-semibold ${
                info?.gemini.configurada
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {info?.gemini.configurada ? 'Chave Ativa' : 'Chave Pendente'}
            </span>
          </div>

          <form onSubmit={handleSalvar} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chave de API do Gemini (`GEMINI_API_KEY`)
              </label>
              <div className="relative">
                <input
                  type={mostrarChaveGemini ? 'text' : 'password'}
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Cole aqui sua chave AIzaSy... do Google Gemini"
                  className="w-full px-4 py-2.5 pr-11 rounded-xl bg-slate-100 border border-slate-200 text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setMostrarChaveGemini(!mostrarChaveGemini)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  title={mostrarChaveGemini ? 'Ocultar chave' : 'Visualizar chave'}
                >
                  {mostrarChaveGemini ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Origem atual:{' '}
                <strong>{info?.gemini.origem || 'nao_configurada'}</strong> · A
                chave fica salva localmente em arquivo ignorado pelo Git (`.gitignore`).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Modelo Gemini
                </label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-900"
                >
                  <option value="gemini-3.8-flash">gemini-3.8-flash (Recomendado — Rápido + Failover Automático)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Ultra Rápido — Alta Disponibilidade)</option>
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen (Gemini 4 Hydrogen)</option>
                  <option value="gemini-4-argon">gemini-4-argon (Gemini 4 Argon — Tier Pago)</option>
                  <option value="gemini-4-carbon">gemini-4-carbon (Gemini 4 Carbon — Tier Pago)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chave USDA FoodData Central (Opcional)
                </label>
                <input
                  type="text"
                  value={usdaKey}
                  onChange={(e) => setUsdaKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            {resultadoTeste && (
              <div
                className={`p-3.5 rounded-2xl text-xs flex items-start gap-2 border ${
                  resultadoTeste.conectado
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {resultadoTeste.conectado ? (
                  <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <XCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                )}
                <span>{resultadoTeste.mensagem}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                disabled={salvando}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
              >
                <Save size={15} />
                {salvando ? 'Salvando e Validando...' : 'Salvar Credenciais'}
              </button>

              <button
                type="button"
                onClick={handleTestar}
                disabled={testando}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
              >
                <PlugZap size={15} />
                {testando ? 'Testando API...' : 'Testar Conexão Gemini'}
              </button>
            </div>
          </form>
        </div>

        {/* Credenciais de Sessão e Acesso Local */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Suas Credenciais de Acesso Local
            </h3>
            <button
              type="button"
              onClick={() => setMostrarSenhasLocais(!mostrarSenhasLocais)}
              className="text-xs text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              {mostrarSenhasLocais ? <EyeOff size={14} /> : <Eye size={14} />}
              {mostrarSenhasLocais ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
            <div className="font-bold text-emerald-950">
              Sessão Atual: {currentUser.nome}
            </div>
            <div className="text-emerald-800">
              {currentUser.perfil} · {currentUser.curso}
            </div>
            <div className="font-mono text-emerald-900">{currentUser.email}</div>
          </div>

          <div className="space-y-2.5">
            {(info?.contas_acesso_local || []).map((c) => (
              <div
                key={c.email}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1"
              >
                <div className="flex justify-between font-semibold text-slate-800">
                  <span>{c.nome}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {c.perfil}
                  </span>
                </div>
                <div className="font-mono text-slate-700">E-mail: {c.email}</div>
                <div className="font-mono text-slate-700">
                  Senha:{' '}
                  <strong>{mostrarSenhasLocais ? c.senha : '••••••••••••'}</strong>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-200 text-[11px] font-mono space-y-1">
            <div className="text-emerald-300 font-sans font-bold text-xs mb-1">
              Endpoints &amp; Banco Local (Docker)
            </div>
            <div>Web App: http://localhost:5174</div>
            <div>API REST: http://localhost:8000</div>
            <div>Swagger: http://localhost:8000/docs</div>
            <div>PostgreSQL: 127.0.0.1:5433 (biodessert_datahub)</div>
          </div>
        </div>
      </div>

      {/* Catálogo de APIs Integradas e Recomendadas */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Server size={18} className="text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">
            Catálogo de APIs Conectadas e Recomendadas para o Projeto
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(info?.catalogo_apis || []).map((apiItem) => (
            <div
              key={apiItem.id}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  {apiItem.nome}
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                    apiItem.status.includes('Aguardando')
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {apiItem.status}
                </span>
              </div>
              <div className="text-[11px] font-medium text-teal-700">
                {apiItem.categoria}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {apiItem.papel_projeto}
              </p>
              <div className="text-[10px] font-mono text-slate-500 break-all pt-1">
                {apiItem.endpoint}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
