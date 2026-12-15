import React, { useRef } from 'react';
import {
  ChevronLeft, ChevronRight, Crosshair, Keyboard, Map, MessageSquare, Play,
  Star, Volume2, VolumeX, X, Palette, Lock, Check, Flag, Flame,
} from 'lucide-react';
import {
  TANK_ACCESSORIES,
  TankAccessoryId,
  ThemeId,
  WORLD_THEMES,
} from '../data/themes';
import { DIFFICULTY_CONFIGS, DifficultyId, InputMode } from '../game/mathEngine';
import { PlayerProgress } from '../game/storage';

interface HomeScreenProps {
  progress: PlayerProgress;
  selectedTheme: ThemeId;
  selectedTables: number[];
  difficulty: DifficultyId;
  inputMode: InputMode;
  onSelectTheme: (id: ThemeId) => void;
  onToggleTable: (table: number) => void;
  onSelectAllTables: () => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onSelectInputMode: (mode: InputMode) => void;
  onSelectAccessory: (acc: TankAccessoryId) => void;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onOpenMasteryMap: () => void;
  onStartGame: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  progress,
  selectedTheme,
  selectedTables,
  difficulty,
  inputMode,
  onSelectTheme,
  onToggleTable,
  onSelectAllTables,
  onSelectDifficulty,
  onSelectInputMode,
  onSelectAccessory,
  onToggleSound,
  onToggleVoice,
  onOpenMasteryMap,
  onStartGame,
}) => {
  const accessories = useRef<HTMLDialogElement>(null);
  const position = WORLD_THEMES.findIndex(theme => theme.id === selectedTheme);
  const world = WORLD_THEMES[position];
  const changeWorld = (step: number) => {
    onSelectTheme(WORLD_THEMES[(position + step + WORLD_THEMES.length) % WORLD_THEMES.length].id);
  };
  const level = DIFFICULTY_CONFIGS[difficulty];

  return (
    <main className="home-scroll">
      <header className="home-top-bar">
        <div className="home-stats-group">
          <span className="stat-chip" title="Estrellas"><Star fill="#ffce31" color="#e18804" /> {progress.totalStars}</span>
          <span className="stat-chip" title="Mejor racha"><Flame fill="#ff9138" color="#e84e29" /> {progress.bestStreak}</span>
          <button className="toy-btn map-btn" onClick={onOpenMasteryMap}>
            <Map size={21} /> Mi mapa
          </button>
        </div>
        <div className="home-stats-group">
          <button className="icon-btn" onClick={onToggleSound} aria-label="Sonido" aria-pressed={progress.soundEnabled}>
            {progress.soundEnabled ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="icon-btn" onClick={onToggleVoice} aria-label="Voz en español" aria-pressed={progress.voiceEnabled}
            title="Lectura en voz alta con una voz local en español">
            <MessageSquare fill={progress.voiceEnabled ? '#81dfff' : 'none'} />
          </button>
        </div>
      </header>

      <section className="world">
        <h1>Tanque <span>Matemático</span></h1>
        <div className="world-controls">
          <button className="icon-btn" onClick={() => changeWorld(-1)} aria-label="Mundo anterior"><ChevronLeft /></button>
          <div className="world-name" aria-live="polite">
            {world.name}
            <div className="world-dots">
              {WORLD_THEMES.map(theme => (
                <button key={theme.id} onClick={() => onSelectTheme(theme.id)}
                  aria-label={theme.name} aria-pressed={theme.id === world.id} />
              ))}
            </div>
          </div>
          <button className="icon-btn" onClick={() => changeWorld(1)} aria-label="Mundo siguiente"><ChevronRight /></button>
          <button className="icon-btn paint" onClick={() => accessories.current?.showModal()}
            aria-label="Accesorios del tanque" title="Personalizar mi tanque"><Palette /></button>
        </div>
      </section>

      <section className="glass-panel home-main-card">
        <div className="mission-heading">
          <h2><Flag fill="#ffbb34" /> Tu misión</h2>
          <span>{level.questionsPerMission} retos</span>
        </div>
        <section>
          <h3 className="section-label">Elige tu nivel</h3>
          <div className="difficulty-row">
            {Object.values(DIFFICULTY_CONFIGS).map(cfg => (
              <button key={cfg.id} className="diff-card" aria-pressed={difficulty === cfg.id}
                onClick={() => onSelectDifficulty(cfg.id)}>
                <span className="diff-title">{cfg.name}</span>
                <span className="diff-age">{cfg.ageLabel}</span>
              </button>
            ))}
          </div>
          <p className="level-info">{level.description}</p>
        </section>
        <section>
          <h3 className="section-label">¿Qué tablas practicamos?</h3>
          <div className="tables-grid">
            {Array.from({ length: 10 }, (_, i) => i + 1).map(num => (
              <button key={num} className="table-pill" aria-pressed={selectedTables.includes(num)}
                onClick={() => onToggleTable(num)}>×{num}</button>
            ))}
            <button className="table-pill all-btn" aria-pressed={selectedTables.length === 10}
              onClick={onSelectAllTables}>Todas</button>
          </div>
        </section>
        <section>
          <h3 className="section-label">¿Cómo respondes?</h3>
          <div className="mode-row">
            <button aria-pressed={inputMode === 'targets'} onClick={() => onSelectInputMode('targets')}>
              <Crosshair size={20} /> Elegir
            </button>
            <button aria-pressed={inputMode === 'keyboard'} onClick={() => onSelectInputMode('keyboard')}>
              <Keyboard size={20} /> Escribir
            </button>
          </div>
        </section>
        <button className="toy-btn play-cta" onClick={onStartGame}>
          <Play fill="currentColor" /> ¡A jugar!
        </button>
      </section>

      <dialog ref={accessories} className="modal-card garage" aria-label="Accesorios">
        <div className="modal-header">
          <h2 className="modal-title">Personaliza tu tanque</h2>
          <button className="icon-btn" aria-label="Cerrar" onClick={() => accessories.current?.close()}><X /></button>
        </div>
        <p>Consigue estrellas en cada misión para desbloquear accesorios.</p>
        <div className="garage-grid">
          {TANK_ACCESSORIES.map(acc => {
            const locked = progress.totalStars < acc.requiredStars;
            const active = progress.selectedAccessory === acc.id;
            return (
              <button key={acc.id} disabled={locked} aria-pressed={active} onClick={() => {
                onSelectAccessory(acc.id);
                accessories.current?.close();
              }}>
                <span>{acc.emoji}</span>{acc.name}
                {locked && <small><Lock size={14} /> {acc.requiredStars} ⭐</small>}
                {active && <Check size={18} />}
              </button>
            );
          })}
        </div>
      </dialog>
    </main>
  );
};
