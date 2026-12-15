import React from 'react';
import { Fact } from '../game/mathEngine';
import { Home, RotateCcw, Star, Trophy } from 'lucide-react';
import { TANK_ACCESSORIES, WorldTheme } from '../data/themes';

interface VictoryModalProps {
  theme: WorldTheme;
  starsEarned: number;
  totalStars: number;
  correctCount: number;
  independent: number;
  toReview: Fact[];
  onPractice: () => void;
  bestMissionStreak: number;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  theme,
  starsEarned,
  totalStars,
  correctCount,
  independent,
  toReview,
  onPractice,
  bestMissionStreak,
  onPlayAgain,
  onGoHome,
}) => {
  const previousStars = Math.max(0, totalStars - starsEarned);
  const newlyUnlocked = TANK_ACCESSORIES.filter(
    (acc) => acc.requiredStars > previousStars && acc.requiredStars <= totalStars
  );

  const starRating = independent === correctCount ? 3 : independent >= correctCount / 2 ? 2 : 1;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 480, textAlign: 'center' }}>
        <div style={{ fontSize: '3.2rem', lineHeight: 1, marginBottom: 6 }}>
          {theme.emoji} 🏆
        </div>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.9rem',
            margin: '0 0 6px',
            color: '#0f172a',
          }}
        >
          ¡Misión Completada!
        </h2>
        <p style={{ margin: '0 0 14px', fontWeight: 700, color: '#475569' }}>
          ¡Increíble trabajo en <strong>{theme.name}</strong>!
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 16 }}>
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              size={44}
              fill={idx <= starRating ? '#facc15' : '#e2e8f0'}
              color={idx <= starRating ? '#d97706' : '#cbd5e1'}
            />
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            marginBottom: 16,
          }}
        >
          <div style={{ background: '#fef9c3', borderRadius: 16, padding: 10 }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#854d0e' }}>Ganaste</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              +{starsEarned} ⭐
            </div>
          </div>
          <div style={{ background: '#dcfce7', borderRadius: 16, padding: 10 }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#166534' }}>Sin ayuda</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              {independent}/{correctCount}
            </div>
          </div>
          <div style={{ background: '#ffedd5', borderRadius: 16, padding: 10 }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#9a3412' }}>Racha</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              x{bestMissionStreak} 🔥
            </div>
          </div>
        </div>

        {toReview.length > 0 && (
          <section className="coach">
            <strong>Lo resolviste con ayuda o en varios intentos</strong>
            <p>{toReview.map(({ a, b }) => `${a} × ${b} = ${a*b}`).join(' · ')}</p>
            <button autoFocus className="toy-btn play-cta" onClick={onPractice}>
              Repasar {toReview.length === 1 ? 'este reto' : `estos ${toReview.length} retos`}
            </button>
          </section>
        )}

        {newlyUnlocked.length > 0 && (
          <div
            style={{
              background: 'linear-gradient(135deg, #fef08a, #fde047)',
              border: '3px solid #f59e0b',
              borderRadius: 18,
              padding: '12px 14px',
              marginBottom: 16,
            }}
          >
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: '#78350f' }}>
              <Trophy size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              ¡Nuevo accesorio desbloqueado para tu tanque!
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 4, color: '#451a03' }}>
              {newlyUnlocked.map((a) => `${a.emoji} ${a.name}`).join(' · ')}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="toy-btn"
            style={{ padding: '12px 18px', background: '#f1f5f9', color: '#1e293b' }}
            onClick={onGoHome}
          >
            <Home size={20} /> Cambiar Mundo
          </button>
          <button
            className="toy-btn"
            style={{
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #22c55e, #16a34a)',
              color: '#ffffff',
            }}
            onClick={onPlayAgain}
          >
            <RotateCcw size={20} /> ¡Jugar Otra Vez!
          </button>
        </div>
      </div>
    </div>
  );
};
