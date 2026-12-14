import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Send } from 'lucide-react';
import { SUGGESTED_QUESTIONS } from '../../hooks/usePrototypeLab';
import type { ChatTurn } from '../../types';
import { Button } from '../Button/Button';
import './ChatPanel.css';

export interface ChatPanelProps {
  mensagens: ChatTurn[];
  enviando: boolean;
  geminiAtivo: boolean;
  onSendMessage: (message: string) => void;
  onOpenCredentials: () => void;
}

export function ChatPanel({
  mensagens,
  enviando,
  geminiAtivo,
  onSendMessage,
  onOpenCredentials,
}: ChatPanelProps) {
  const [rascunho, setRascunho] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = rascunho.trim();
    if (!clean || enviando) return;
    onSendMessage(clean);
    setRascunho('');
  };

  return (
    <section className="chat-panel" aria-labelledby="copilot-chat-title">
      <header className="chat-panel__header">
        <div>
          <h2 id="copilot-chat-title" className="chat-panel__title">
            Co-piloto de avaliação sensorial e mercado
          </h2>
          <p className="chat-panel__subtitle">
            Cruza a ficha da bancada com estudos da Frente C, Open Food Facts e
            Europe PMC
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCredentials}
          className={`chat-panel__status ${
            geminiAtivo
              ? 'chat-panel__status--online'
              : 'chat-panel__status--offline'
          }`}
        >
          {geminiAtivo ? <CheckCircle2 size={14} /> : <KeyRound size={14} />}
          <span>
            {geminiAtivo
              ? 'Google Gemini conectado'
              : 'Configurar chave Gemini'}
          </span>
        </button>
      </header>

      <div
        className="chat-panel__prompts"
        role="group"
        aria-label="Perguntas rápidas para avaliar a ficha"
      >
        {SUGGESTED_QUESTIONS.map((q, idx) => (
          <button
            key={idx}
            type="button"
            disabled={enviando}
            onClick={() => onSendMessage(q)}
            className="chat-panel__prompt-btn"
          >
            {q}
          </button>
        ))}
      </div>

      <ol
        className="chat-panel__feed"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {mensagens.map((m, idx) => (
          <li
            key={idx}
            className={`chat-panel__item chat-panel__item--${m.role}`}
          >
            <div className={`chat-panel__bubble chat-panel__bubble--${m.role}`}>
              {m.motor_ia && (
                <span className="chat-panel__engine">{m.motor_ia}</span>
              )}
              <div>{m.content}</div>
              {m.fontes && m.fontes.length > 0 && (
                <div className="chat-panel__sources">
                  {m.fontes.map((fonte, i) => (
                    <span key={i} className="chat-panel__source-tag">
                      {fonte}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
        {enviando && (
          <li className="chat-panel__pending">
            Consultando bases curadas e sintetizando análise no Gemini...
          </li>
        )}
      </ol>

      <form className="chat-panel__form" onSubmit={handleSubmit}>
        <label htmlFor="copilot-input" className="sr-only">
          Escreva sua pergunta sobre a formulação
        </label>
        <input
          id="copilot-input"
          type="text"
          value={rascunho}
          onChange={(e) => setRascunho(e.target.value)}
          placeholder="Pergunte sobre gosto do público, tendências, cepas ou custos..."
          className="chat-panel__input"
        />
        <Button
          type="submit"
          disabled={enviando || !rascunho.trim()}
          leftIcon={<Send size={14} />}
        >
          Enviar
        </Button>
      </form>
    </section>
  );
}
