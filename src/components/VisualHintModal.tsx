import { useState } from 'react';
import { ArrowLeftRight, Lightbulb, X } from 'lucide-react';
import { buildPedagogicalHint, Fact, sumRows } from '../game/mathEngine';

interface VisualHintModalProps extends Fact {
  feedback?: string;
  onClose: () => void;
}

export function VisualHintModal({ a, b, feedback, onClose }: VisualHintModalProps) {
  const [swapped, setSwapped] = useState(false);
  const [rows, setRows] = useState(0);
  const { groupsCount: count, itemsPerGroup: size, strategyTip } =
    swapped ? buildPedagogicalHint(b, a) : buildPedagogicalHint(a, b);
  const complete = rows === count;
  const sum = sumRows(rows, size);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="hint-title"
        className="modal-card hint-card" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title" id="hint-title">
            <Lightbulb color="#c47b0b" /> {count} × {size} paso a paso
          </h2>
          <button autoFocus className="icon-btn" onClick={onClose} aria-label="Cerrar ayuda"><X /></button>
        </div>
        {feedback && !swapped && <p className="coach">{feedback}</p>}
        <p>Forma <strong>{count} {count === 1 ? 'fila' : 'filas'} de {size}</strong>. Toca una fila para contar hasta ella.</p>
        <div className="array-grid-wrap" key={String(swapped)}>
          {Array.from({ length: count }, (_, i) => (
            <button key={i} className={`array-row ${i < rows ? 'highlighted' : ''}`}
              aria-label={`Contar hasta la fila ${i + 1}`} aria-pressed={i < rows}
              onClick={() => setRows(i + 1)}>
              <span>{i + 1}</span>
              <span className="array-dots">
                {Array.from({ length: size }, (_, j) => <span className="array-dot" key={j} />)}
              </span>
              <span className="array-row-total">{i < rows ? (i + 1) * size : '?'}</span>
            </button>
          ))}
        </div>
        <div className="sum" aria-live="polite">
          {rows ? sum + ' = ' + rows * size : 'Empieza por la primera fila'}
          {complete && <strong>{a} × {b}{a !== b && ` = ${b} × ${a}`} = {a*b}</strong>}
        </div>
        <div className="hint-actions">
          <button className="toy-btn" onClick={() => setRows(complete ? 0 : rows + 1)}>
            {complete ? 'Volver a contar' : `+ ${size} · Otra fila`}
          </button>
          {a !== b && (
            <button className="toy-btn" onClick={() => {
              setSwapped(!swapped);
              setRows(complete ? size : 0);
            }}>
              <ArrowLeftRight size={17} /> Ver {size} × {count}
            </button>
          )}
        </div>
        <p className="coach">{strategyTip}</p>
        <button className="toy-btn play-cta" onClick={onClose}>¡Ya puedo responder!</button>
      </section>
    </div>
  );
}
