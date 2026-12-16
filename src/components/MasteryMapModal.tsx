import React from 'react';
import { Award, X } from 'lucide-react';
import { getFactMasteryLevel, getTableMasteryPercent, PlayerProgress } from '../game/storage';

interface MasteryMapModalProps {
  progress: PlayerProgress;
  onPracticeTable: (table: number) => void;
  onClose: () => void;
}

export const MasteryMapModal: React.FC<MasteryMapModalProps> = ({
  progress,
  onPracticeTable,
  onClose,
}) => {
  const accuracy =
    progress.totalAttempts > 0
      ? Math.round((progress.totalCorrect / progress.totalAttempts) * 100)
      : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Mapa de tablas" className="modal-card" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Award size={28} color="#eab308" />
            Mapa de Dominio de Tablas
          </h2>
          <button autoFocus className="icon-btn" onClick={onClose} aria-label="Cerrar mapa">
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ background: '#fef9c3', padding: '10px 12px', borderRadius: 14, textAlign: 'center' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#854d0e' }}>Estrellas</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              ⭐ {progress.totalStars}
            </div>
          </div>
          <div style={{ background: '#dcfce7', padding: '10px 12px', borderRadius: 14, textAlign: 'center' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#166534' }}>Precisión</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              🎯 {accuracy}%
            </div>
          </div>
          <div style={{ background: '#ffedd5', padding: '10px 12px', borderRadius: 14, textAlign: 'center' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#9a3412' }}>Mejor Racha</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              🔥 {progress.bestStreak}
            </div>
          </div>
          <div style={{ background: '#e0e7ff', padding: '10px 12px', borderRadius: 14, textAlign: 'center' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#3730a3' }}>Misiones</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
              🏆 {progress.missionsCompleted}
            </div>
          </div>
        </div>

        <p style={{ margin: '0 0 10px', fontSize: '0.88rem', fontWeight: 700, color: '#475569' }}>
          Toca cualquier número de tabla a la izquierda para practicarla ahora mismo:
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table className="matrix-table">
            <thead>
              <tr>
                <th>Tabla</th>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <th key={n} style={{ color: '#475569' }}>
                    ×{n}
                  </th>
                ))}
                <th style={{ color: '#475569' }}>%</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((table) => {
                const pct = getTableMasteryPercent(progress, table);
                return (
                  <tr key={table}>
                    <td>
                      <button
                        className="matrix-row-btn"
                        onClick={() => onPracticeTable(table)}
                        title={`Practicar tabla del ${table}`}
                      >
                        Del {table}
                      </button>
                    </td>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((factor) => {
                      const level = getFactMasteryLevel(progress, table, factor);
                      return (
                        <td
                          key={factor}
                          className={`m-cell-${level}`}
                          title={`${table} × ${factor} = ${table * factor}`}
                        >
                          {table * factor}
                        </td>
                      );
                    })}
                    <td style={{ fontSize: '0.78rem', color: pct >= 80 ? '#15803d' : '#475569' }}>
                      {pct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 12,
            flexWrap: 'wrap',
            marginTop: 12,
            fontSize: '0.8rem',
            fontWeight: 800,
            color: '#475569',
          }}
        >
          <span>
            <span className="m-cell-0" style={{ padding: '2px 8px', borderRadius: 6 }}>
              Gris
            </span>{' '}
            Sin practicar
          </span>
          <span>
            <span className="m-cell-1" style={{ padding: '2px 8px', borderRadius: 6 }}>
              Naranja
            </span>{' '}
            Practicando
          </span>
          <span>
            <span className="m-cell-2" style={{ padding: '2px 8px', borderRadius: 6 }}>
              Azul
            </span>{' '}
            ¡Muy bien!
          </span>
          <span>
            <span className="m-cell-3" style={{ padding: '2px 8px', borderRadius: 6 }}>
              Verde
            </span>{' '}
            ¡Dominada!
          </span>
        </div>
      </div>
    </div>
  );
};
