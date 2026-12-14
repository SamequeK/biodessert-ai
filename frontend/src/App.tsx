import { useState } from 'react';
import { BarChart3, FlaskConical, Globe2, KeyRound } from 'lucide-react';
import { AppHeader, HeaderTabItem } from './components/AppHeader/AppHeader';
import { ChatPanel } from './components/ChatPanel/ChatPanel';
import { ConsumerStudiesView } from './components/ConsumerStudiesView/ConsumerStudiesView';
import { CredentialsView } from './components/CredentialsView/CredentialsView';
import { ExternalRadarView } from './components/ExternalRadarView/ExternalRadarView';
import { FormulationDossier } from './components/FormulationDossier/FormulationDossier';
import { LoginScreen } from './components/LoginScreen/LoginScreen';
import { PrototypeBench } from './components/PrototypeBench/PrototypeBench';
import { SUGGESTED_QUESTIONS, usePrototypeLab } from './hooks/usePrototypeLab';
import { useTheme } from './hooks/useTheme';
import type { UserProfile } from './types';
import './App.css';

type ActiveSection = 'bancada' | 'consumidores' | 'mercado' | 'credenciais';

const SECTIONS: Array<HeaderTabItem<ActiveSection>> = [
  {
    id: 'bancada',
    label: 'Bancada e Co-piloto',
    icon: <FlaskConical size={15} />,
  },
  {
    id: 'consumidores',
    label: 'Estudos Frente C',
    icon: <BarChart3 size={15} />,
  },
  {
    id: 'mercado',
    label: 'Mercado e Literatura',
    icon: <Globe2 size={15} />,
  },
  {
    id: 'credenciais',
    label: 'Credenciais e APIs',
    icon: <KeyRound size={15} />,
  },
];

function BenchWorkspace({
  onOpenCredentials,
}: {
  onOpenCredentials: () => void;
}) {
  const lab = usePrototypeLab();

  return (
    <div className="lab-workbench">
      <PrototypeBench
        catalogo={lab.catalogo}
        proto={lab.proto}
        prototiposSalvos={lab.prototiposSalvos}
        salvando={lab.salvando}
        enviandoChat={lab.enviandoChat}
        avisoFicha={lab.avisoFicha}
        onChangeProto={lab.setProto}
        onSelectSaved={lab.carregarPrototipoSalvo}
        onSave={lab.salvarFichaNoBanco}
        onEvaluateInChat={() => lab.enviarPergunta(SUGGESTED_QUESTIONS[0])}
      />

      <div className="lab-workbench__analysis">
        {lab.avaliacao && (
          <FormulationDossier
            nomePrototipo={lab.proto.nome}
            avaliacao={lab.avaliacao}
          />
        )}

        <ChatPanel
          mensagens={lab.mensagens}
          enviando={lab.enviandoChat}
          geminiAtivo={lab.geminiAtivo}
          onSendMessage={lab.enviarPergunta}
          onOpenCredentials={onOpenCredentials}
        />
      </div>
    </div>
  );
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('biodessert_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [section, setSection] = useState<ActiveSection>('bancada');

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
    return (
      <LoginScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onLoginSuccess={handleLogin}
      />
    );
  }

  return (
    <div className="lab-shell">
      <AppHeader
        user={user}
        tabs={SECTIONS}
        activeTab={section}
        theme={theme}
        onSelectTab={setSection}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
      />

      <main className="lab-shell__main">
        {section === 'bancada' && (
          <BenchWorkspace onOpenCredentials={() => setSection('credenciais')} />
        )}
        {section === 'consumidores' && <ConsumerStudiesView />}
        {section === 'mercado' && <ExternalRadarView />}
        {section === 'credenciais' && <CredentialsView currentUser={user} />}
      </main>
    </div>
  );
}
