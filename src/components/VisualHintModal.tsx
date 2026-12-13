import React, { useState } from 'react';
import { Lightbulb, Sparkles, X } from 'lucide-react';
import { buildPedagogicalHint } from '../game/mathEngine';

interface VisualHintModalProps {
  a: number;
  b: number;
  accentColor: string;
  onClose: () => void;
}

const ROW_COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
  '#ef4444',
  '#10b981',
  '#f97316',
  '#6366f1',
];

export const VisualHintModal: React.FC<VisualHintModalProps> = ({
  a,
  b,
  accentColor,
  onClose,
}) => {
  const hint = buildPedagogicalHint(a, b);
  const [activeRows, setActiveRows] = useState<number>(1);
  const [revealAnswer, setRevealAnswer] = useState<boolean>(false);

  const countToRow = (rowIndex: number) => {
    setActiveRows(rowIndex + 1);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            <Lightbulb size={28} color="#f59e0b" />
            Ayuda Visual: {a} × {b}
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar ayuda">
            <X size={20} />
          </button>
        </div>

        <p style={{ margin: '0 0 10px', fontWeight: 700, color: '#334155', fontSize: '0.98rem' }}>
          Toca cada fila para contar de <strong>{hint.itemsPerGroup}</strong> en{' '}
          <strong>{hint.itemsPerGroup}</strong>:
        </p>

        <div className="array-grid-wrap">
          {Array.from({ length: hint.groupsCount }).map((_, rowIdx) => {
            const isHighlighted = rowIdx < activeRows;
            const runningTotal = (rowIdx + 1) * hint.itemsPerGroup;
            return (
              <div
                key={rowIdx}
                className={`array-row ${isHighlighted ? 'highlighted' : ''}`}
                onClick={() => countToRow(rowIdx)}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    color: '#64748b',
                    minWidth: 52,
                  }}
                >
                  Fila {rowIdx + 1}
                </span>
                <div className="array-dots">
                  {Array.from({ length: hint.itemsPerGroup }).map((__, colIdx) => (
                    <div
                      key={colIdx}
                      className="array-dot"
                      style={{
                        backgroundColor: isHighlighted
                          ? ROW_COLORS[rowIdx % ROW_COLORS.length]
                          : '#cbd5e1',
                      }}
                    />
                  ))}
                </div>
                <span className="array-row-total">
                  {isHighlighted ? `= ${runningTotal}` : '?'}
                </span>
              </div>
            );
          })}
        </div>

        <div
          style={{
            background: '#eff6ff',
            border: '2px solid #bfdbfe',
            borderRadius: 16,
            padding: '12px 14px',
            marginBottom: 12,
          }}
        >
          <div style={{ fontWeight: 800, color: '#1e40af', marginBottom: 4, fontSize: '0.92rem' }}>
            ➕ Suma repetida ({hint.groupsCount} grupos de {hint.itemsPerGroup}):
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: '#0f172a' }}>
            {hint.repeatedAddition} = {revealAnswer || activeRows === hint.groupsCount ? a * b : '?'}
          </div>
        </div>

        <div
          style={{
            background: '#fefce8',
            border: '2px solid #fde047',
            borderRadius: 16,
            padding: '12px 14px',
            marginBottom: 16,
          }}
        >
          <div style={{ fontWeight: 800, color: '#854d0e', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={18} /> Truco de súper piloto:
          </div>
          <p style={{ margin: '4px 0 2px', fontWeight: 700, color: '#422006', fontSize: '0.94rem' }}>
            {hint.strategyTip}
          </p>
          <p style={{ margin: 0, fontWeight: 700, color: '#713f12', fontSize: '0.84rem' }}>
            {hint.commutativeText}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <button
            className="toy-btn"
            style={{ padding: '10px 16px', background: '#f1f5f9', color: '#1e293b' }}
            onClick={() => {
              setActiveRows(hint.groupsCount);
              setRevealAnswer(true);
            }}
          >
            Mostrar todas las filas
          </button>
          <button
            className="toy-btn"
            style={{ padding: '10px 22px', background: accentColor, color: '#ffffff' }}
            onClick={onClose}
          >
            ¡Entendido, a disparar! 🎯
          </button>
        </div>
      </div>
    </div>
  );
};
