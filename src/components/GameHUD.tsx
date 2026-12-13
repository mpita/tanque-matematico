import React, { useEffect } from 'react';
import {
  Delete,
  Flame,
  Home,
  Lightbulb,
  MessageSquare,
  Rocket,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ThemeId, WORLD_THEMES, WorldTheme } from '../data/themes';
import { InputMode, MathQuestion } from '../game/mathEngine';

interface GameHUDProps {
  theme: WorldTheme;
  question: MathQuestion;
  inputMode: InputMode;
  missionIndex: number;
  missionTotal: number;
  stars: number;
  streak: number;
  aimedIndex: number | null;
  disabledIndices: number[];
  typedAnswer: string;
  feedback: { type: 'success' | 'retry'; text: string } | null;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  isBusy: boolean;
  onGoHome: () => void;
  onSelectTheme: (id: ThemeId) => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onOpenHint: () => void;
  onHoverChoice: (idx: number | null) => void;
  onFireChoice: (idx: number) => void;
  onTypedDigit: (digit: string) => void;
  onTypedBackspace: () => void;
  onSubmitTyped: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  theme,
  question,
  inputMode,
  missionIndex,
  missionTotal,
  stars,
  streak,
  aimedIndex,
  disabledIndices,
  typedAnswer,
  feedback,
  soundEnabled,
  voiceEnabled,
  isBusy,
  onGoHome,
  onSelectTheme,
  onToggleSound,
  onToggleVoice,
  onOpenHint,
  onHoverChoice,
  onFireChoice,
  onTypedDigit,
  onTypedBackspace,
  onSubmitTyped,
}) => {
  const progressPct = Math.min(100, Math.round((missionIndex / missionTotal) * 100));

  // Keyboard shortcuts for snappy desktop play
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isBusy) return;
      if (inputMode === 'targets') {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < question.choices.length && !disabledIndices.includes(idx)) {
            onFireChoice(idx);
          }
        }
      } else {
        if (/^[0-9]$/.test(e.key)) {
          onTypedDigit(e.key);
        } else if (e.key === 'Backspace') {
          onTypedBackspace();
        } else if (e.key === 'Enter') {
          onSubmitTyped();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isBusy,
    inputMode,
    question.choices.length,
    disabledIndices,
    onFireChoice,
    onTypedDigit,
    onTypedBackspace,
    onSubmitTyped,
  ]);

  return (
    <div className="hud-wrapper">
      {/* Top HUD Bar */}
      <div>
        <div className="hud-top">
          <div className="hud-group pointer-auto">
            <button className="icon-btn" onClick={onGoHome} title="Volver al inicio" aria-label="Inicio">
              <Home size={20} />
            </button>
            <div className="progress-pill">
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.92rem' }}>
                {theme.emoji} {missionIndex}/{missionTotal}
              </span>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <div className="stat-chip">⭐ {stars}</div>
            {streak >= 2 && (
              <div
                className="stat-chip"
                style={{
                  background: 'linear-gradient(135deg, #f97316, #ef4444)',
                  color: '#ffffff',
                  borderColor: '#fef08a',
                }}
              >
                <Flame size={17} fill="#fef08a" /> Racha x{streak}
              </div>
            )}
          </div>

          <div className="hud-group pointer-auto">
            {/* Quick theme switcher pills */}
            <div
              style={{
                display: 'flex',
                gap: 4,
                background: 'rgba(255,255,255,0.88)',
                padding: '4px 6px',
                borderRadius: 14,
                border: '2px solid #ffffff',
              }}
            >
              {WORLD_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSelectTheme(t.id)}
                  title={`Cambiar a ${t.name}`}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    border: t.id === theme.id ? '2px solid #0f172a' : '2px solid transparent',
                    background: t.id === theme.id ? '#fef08a' : 'transparent',
                    cursor: 'pointer',
                    fontSize: '1.05rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {t.emoji}
                </button>
              ))}
            </div>

            <button
              className="toy-btn"
              style={{
                padding: '8px 14px',
                background: '#fef08a',
                color: '#854d0e',
                fontSize: '0.92rem',
              }}
              onClick={onOpenHint}
            >
              <Lightbulb size={18} /> Pista Visual
            </button>

            <button
              className="icon-btn"
              onClick={onToggleSound}
              title={soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
              aria-label="Sonido"
            >
              {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <button
              className="icon-btn"
              onClick={onToggleVoice}
              style={{
                background: voiceEnabled ? '#dbeafe' : 'rgba(255,255,255,0.92)',
                borderColor: voiceEnabled ? '#3b82f6' : '#ffffff',
              }}
              title={voiceEnabled ? 'Desactivar voz' : 'Activar voz en español'}
              aria-label="Voz"
            >
              <MessageSquare size={20} color={voiceEnabled ? '#2563eb' : '#475569'} />
            </button>
          </div>
        </div>

        {/* Question Banner */}
        <div className="question-stage">
          {question.isReview && (
            <div className="review-badge">🔄 ¡Práctica Inteligente! Esta vuelve para hacerte más fuerte</div>
          )}
          <div key={question.id} className="question-banner pointer-auto">
            <div className="question-equation">
              {question.a} <span className="question-op">×</span> {question.b}{' '}
              <span className="question-op">=</span>{' '}
              <span className="question-qmark">
                {inputMode === 'keyboard' && typedAnswer ? typedAnswer : '?'}
              </span>
            </div>
          </div>

          {feedback && (
            <div className={`feedback-toast ${feedback.type}`}>{feedback.text}</div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="hud-bottom">
        {inputMode === 'targets' ? (
          <>
            <div className="choices-bar pointer-auto">
              {question.choices.map((val, idx) => {
                const isDisabled = disabledIndices.includes(idx);
                const isAimed = aimedIndex === idx && !isDisabled;
                return (
                  <button
                    key={`${question.id}-${idx}`}
                    className={`toy-btn choice-btn ${isAimed ? 'aimed' : ''}`}
                    style={{ borderColor: isAimed ? '#f59e0b' : theme.accentHex }}
                    disabled={isDisabled || isBusy}
                    onMouseEnter={() => !isDisabled && onHoverChoice(idx)}
                    onMouseLeave={() => onHoverChoice(null)}
                    onClick={() => onFireChoice(idx)}
                  >
                    <span className="choice-key-hint">{idx + 1}</span>
                    {val}
                  </button>
                );
              })}
            </div>
            <div
              style={{
                fontSize: '0.8rem',
                fontWeight: 800,
                color: '#ffffff',
                background: 'rgba(15, 23, 42, 0.45)',
                padding: '4px 12px',
                borderRadius: 999,
                backdropFilter: 'blur(4px)',
              }}
            >
              🎯 Toca un bloque 3D flotante o un botón (teclas 1-{question.choices.length}) para disparar
            </div>
          </>
        ) : (
          <div className="glass-panel keyboard-dock pointer-auto">
            <div className="keyboard-input-row">
              <div className="answer-display">{typedAnswer || '...'}</div>
              <button
                className="toy-btn"
                style={{
                  padding: '12px 14px',
                  background: '#f1f5f9',
                  color: '#334155',
                }}
                onClick={onTypedBackspace}
                disabled={isBusy || typedAnswer.length === 0}
                aria-label="Borrar"
              >
                <Delete size={22} />
              </button>
              <button
                className="toy-btn"
                style={{
                  padding: '12px 22px',
                  background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                  color: '#ffffff',
                  fontSize: '1.15rem',
                }}
                onClick={onSubmitTyped}
                disabled={isBusy || typedAnswer.length === 0}
              >
                <Rocket size={20} /> ¡Disparar!
              </button>
            </div>
            <div className="numpad-grid">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                <button
                  key={digit}
                  className="toy-btn numpad-key"
                  disabled={isBusy}
                  onClick={() => onTypedDigit(digit)}
                >
                  {digit}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
