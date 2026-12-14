import React from 'react';
import { FlaskConical, LogOut, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { UserProfile } from '../../types';
import { Button } from '../Button/Button';
import './AppHeader.css';

export interface HeaderTabItem<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
}

export interface AppHeaderProps<T extends string> {
  user: UserProfile;
  tabs: Array<HeaderTabItem<T>>;
  activeTab: T;
  theme: ThemeMode;
  onSelectTab: (tab: T) => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function AppHeader<T extends string>({
  user,
  tabs,
  activeTab,
  theme,
  onSelectTab,
  onToggleTheme,
  onLogout,
}: AppHeaderProps<T>) {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="app-header__brand">
          <div className="app-header__mark" aria-hidden="true">
            <FlaskConical size={19} />
          </div>
          <div>
            <h1 className="app-header__title">BioDessert DataHub</h1>
            <p className="app-header__subtitle">
              Bancada de sobremesas lácteas funcionais e co-piloto Gemini
            </p>
          </div>
        </div>

        <nav
          className="app-header__nav"
          aria-label="Seções principais do laboratório"
        >
          <ul className="app-header__nav-list">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <li key={tab.id}>
                  <button
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`app-header__tab ${
                      isActive ? 'app-header__tab--active' : ''
                    }`.trim()}
                  >
                    <span aria-hidden="true">{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="app-header__controls">
          <div className="app-header__user">
            <span className="app-header__user-name">{user.nome}</span>
            <span className="app-header__user-role">{user.perfil}</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleTheme}
            leftIcon={theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            aria-label={
              theme === 'light'
                ? 'Ativar modo escuro de câmara fria'
                : 'Ativar modo claro de bancada'
            }
          >
            {theme === 'light' ? 'Escuro' : 'Claro'}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            leftIcon={<LogOut size={14} />}
            aria-label="Encerrar sessão"
          >
            Sair
          </Button>
        </div>
      </div>
    </header>
  );
}
