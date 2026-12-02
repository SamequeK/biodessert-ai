import React, { useState } from 'react';
import {
  BarChart3,
  FlaskConical,
  Globe2,
  KeyRound,
  LogOut,
  Sparkles,
} from 'lucide-react';
import CredentialsTab from './components/CredentialsTab';
import DataHubTab from './components/DataHubTab';
import LoginView from './components/LoginView';
import MarketRadarTab from './components/MarketRadarTab';
import PrototypeLabTab from './components/PrototypeLabTab';
import type { UserProfile } from './types';

type ActiveTab = 'prototipo' | 'datahub' | 'mercado' | 'credenciais';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('biodessert_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [abaAtiva, setAbaAtiva] = useState<ActiveTab>('prototipo');

  const handleLogin = (loggedUser: UserProfile, token: string) => {
    localStorage.setItem('biodessert_user', JSON.stringify(loggedUser));
    localStorage.setItem('biodessert_token', token);
    setUser(loggedUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('biodessert_user');
    localStorage.removeItem('biodessert_token');
    setUser(null);
  };

  if (!user) {
    return <LoginView onLoginSuccess={handleLogin} />;
  }

  const abas: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'prototipo',
      label: 'Protótipo & Chatbot IA',
      icon: <Sparkles size={16} />,
    },
    {
      id: 'datahub',
      label: 'DataHub Consumidores (Frente C)',
      icon: <BarChart3 size={16} />,
    },
    {
      id: 'mercado',
      label: 'APIs Externas (Mercado & Ciência)',
      icon: <Globe2 size={16} />,
    },
    {
      id: 'credenciais',
      label: 'Credenciais & Gemini API',
      icon: <KeyRound size={16} />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header Principal */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm">
              <FlaskConical size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  BioDessert AI
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                  NotCo-Inspired Lab
                </span>
              </div>
              <p className="text-xs text-slate-500">
                P&amp;D de Sobremesas Lácteas Funcionais · Frentes A, B e C
              </p>
            </div>
          </div>

          {/* Navegação entre abas */}
          <nav className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl">
            {abas.map((aba) => {
              const ativa = abaAtiva === aba.id;
              return (
                <button
                  key={aba.id}
                  type="button"
                  onClick={() => setAbaAtiva(aba.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    ativa
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {aba.icon}
                  {aba.label}
                </button>
              );
            })}
          </nav>

          {/* Usuário & Logout */}
          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <div className="text-xs font-bold text-slate-800">{user.nome}</div>
              <div className="text-[11px] text-slate-500">{user.perfil}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {abaAtiva === 'prototipo' && (
          <PrototypeLabTab onOpenCredentials={() => setAbaAtiva('credenciais')} />
        )}
        {abaAtiva === 'datahub' && <DataHubTab />}
        {abaAtiva === 'mercado' && <MarketRadarTab />}
        {abaAtiva === 'credenciais' && <CredentialsTab currentUser={user} />}
      </main>
    </div>
  );
}
