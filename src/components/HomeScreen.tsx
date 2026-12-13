import React from 'react';
import {
  Award,
  Crosshair,
  Keyboard,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  MessageSquare,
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
  const allSelected = selectedTables.length >= 10;

  return (
    <div className="home-scroll">
      {/* Top Header Bar */}
      <div className="home-top-bar pointer-auto">
        <div className="brand-pill">
          <span style={{ fontSize: '2rem', lineHeight: 1 }}>🛡️</span>
          <div>
            <div className="brand-title">Tanque Matemático 3D</div>
            <div className="brand-sub">¡Elige tu mundo y domina las tablas!</div>
          </div>
        </div>

        <div className="home-stats-group">
          <div className="stat-chip">⭐ {progress.totalStars}</div>
          <div className="stat-chip">🔥 Racha: {progress.bestStreak}</div>
          <button
            className="toy-btn"
            style={{
              padding: '8px 14px',
              background: '#fef08a',
              color: '#854d0e',
              fontSize: '0.92rem',
            }}
            onClick={onOpenMasteryMap}
          >
            <Award size={18} /> Mapa de Tablas
          </button>
          <button
            className="icon-btn"
            onClick={onToggleSound}
            title={progress.soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
            aria-label="Alternar sonido"
          >
            {progress.soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <button
            className="icon-btn"
            onClick={onToggleVoice}
            style={{
              background: progress.voiceEnabled ? '#dbeafe' : 'rgba(255,255,255,0.92)',
              borderColor: progress.voiceEnabled ? '#3b82f6' : '#ffffff',
            }}
            title={progress.voiceEnabled ? 'Voz en español activada' : 'Activar voz en español'}
            aria-label="Alternar voz"
          >
            <MessageSquare size={20} color={progress.voiceEnabled ? '#2563eb' : '#475569'} />
          </button>
        </div>
      </div>

      {/* Transparent spacer so the child sees their live 3D tank in the arena */}
      <div style={{ flex: '1 1 110px', minHeight: 90 }} />

      {/* Main Selection Dock */}
      <div className="glass-panel home-main-card pointer-auto">
        {/* Left Column: Worlds + Tank Accessories */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 className="section-label">
              <Sparkles size={18} color="#f59e0b" /> 1. Elige tu Mundo y Personaje 3D
            </h2>
            <div className="themes-grid">
              {WORLD_THEMES.map((theme) => {
                const isSelected = theme.id === selectedTheme;
                return (
                  <button
                    key={theme.id}
                    className={`theme-card ${isSelected ? 'selected' : ''}`}
                    style={{ background: theme.cardBg }}
                    onClick={() => onSelectTheme(theme.id)}
                  >
                    <div className="theme-emoji">{theme.emoji}</div>
                    <div className="theme-name">{theme.name}</div>
                    <div className="theme-tag">{theme.inspirationTag}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="section-label" style={{ marginBottom: 8 }}>
              🎨 Accesorios para tu Tanque (desbloquea con ⭐)
            </h2>
            <div className="accessories-row">
              {TANK_ACCESSORIES.map((acc) => {
                const unlocked = progress.totalStars >= acc.requiredStars;
                const isEquipped = progress.selectedAccessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    className={`acc-btn ${isEquipped ? 'active' : ''} ${!unlocked ? 'locked' : ''}`}
                    onClick={() => unlocked && onSelectAccessory(acc.id)}
                    title={
                      unlocked
                        ? `Equipar ${acc.name}`
                        : `Necesitas ${acc.requiredStars} estrellas para desbloquear`
                    }
                  >
                    <span>{acc.emoji}</span>
                    <span>{acc.name}</span>
                    {!unlocked && <span style={{ color: '#b45309' }}>({acc.requiredStars}⭐)</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Difficulty, Tables, Input Mode & Start CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 className="section-label">2. Elige tu Nivel</h2>
            <div className="difficulty-row">
              {(['explorador', 'aventurero', 'maestro'] as DifficultyId[]).map((diffId) => {
                const cfg = DIFFICULTY_CONFIGS[diffId];
                return (
                  <button
                    key={diffId}
                    className={`diff-card ${difficulty === diffId ? 'active' : ''}`}
                    onClick={() => onSelectDifficulty(diffId)}
                  >
                    <div className="diff-title">{cfg.name}</div>
                    <div className="diff-age">{cfg.ageLabel}</div>
                  </button>
                );
              })}
            </div>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#475569',
              }}
            >
              {DIFFICULTY_CONFIGS[difficulty].description}
            </p>
          </div>

          <div>
            <h2 className="section-label">3. ¿Qué tablas quieres practicar?</h2>
            <div className="tables-grid">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                const active = selectedTables.includes(num);
                return (
                  <button
                    key={num}
                    className={`table-pill ${active ? 'active' : ''}`}
                    onClick={() => onToggleTable(num)}
                  >
                    ×{num}
                  </button>
                );
              })}
              <button
                className={`table-pill all-btn ${allSelected ? 'active' : ''}`}
                onClick={onSelectAllTables}
              >
                {allSelected ? '✓ Todas' : 'Todas (1-10)'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="toy-btn"
              style={{
                flex: 1,
                padding: '9px 10px',
                fontSize: '0.88rem',
                background: inputMode === 'targets' ? '#dbeafe' : '#ffffff',
                borderColor: inputMode === 'targets' ? '#2563eb' : '#cbd5e1',
                color: '#0f172a',
              }}
              onClick={() => onSelectInputMode('targets')}
            >
              <Crosshair size={17} color="#2563eb" /> Objetivos 3D
            </button>
            <button
              className="toy-btn"
              style={{
                flex: 1,
                padding: '9px 10px',
                fontSize: '0.88rem',
                background: inputMode === 'keyboard' ? '#fae8ff' : '#ffffff',
                borderColor: inputMode === 'keyboard' ? '#a855f7' : '#cbd5e1',
                color: '#0f172a',
              }}
              onClick={() => onSelectInputMode('keyboard')}
            >
              <Keyboard size={17} color="#9333ea" /> Modo Teclado
            </button>
          </div>

          <button className="toy-btn play-cta" onClick={onStartGame}>
            <Play size={24} fill="#ffffff" /> ¡A JUGAR!
          </button>
        </div>
      </div>
    </div>
  );
};
