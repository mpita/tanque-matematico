import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getThemeById, TankAccessoryId, ThemeId } from './data/themes';
import {
  DIFFICULTY_CONFIGS,
  DifficultyId,
  InputMode,
  MathQuestion,
  pickNextQuestion,
  SpacedReviewItem,
} from './game/mathEngine';
import { soundManager } from './game/soundEffects';
import {
  loadProgress,
  PlayerProgress,
  recordFactAttempt,
  saveProgress,
} from './game/storage';
import { TankScene3D } from './game/TankScene3D';
import { HomeScreen } from './components/HomeScreen';
import { GameHUD } from './components/GameHUD';
import { VisualHintModal } from './components/VisualHintModal';
import { MasteryMapModal } from './components/MasteryMapModal';
import { VictoryModal } from './components/VictoryModal';

type ScreenState = 'home' | 'playing' | 'victory';

export const App: React.FC = () => {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    soundManager.enabled = loaded.soundEnabled;
    soundManager.voiceEnabled = loaded.voiceEnabled;
    return loaded;
  });

  const [screen, setScreen] = useState<ScreenState>('home');
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(progress.selectedTheme);
  const [difficulty, setDifficulty] = useState<DifficultyId>('explorador');
  const [selectedTables, setSelectedTables] = useState<number[]>([2, 3, 4, 5]);
  const [inputMode, setInputMode] = useState<InputMode>('targets');

  // Active gameplay state
  const [question, setQuestion] = useState<MathQuestion | null>(null);
  const [reviewQueue, setReviewQueue] = useState<SpacedReviewItem[]>([]);
  const [missionIndex, setMissionIndex] = useState(0);
  const [missionStarsEarned, setMissionStarsEarned] = useState(0);
  const [missionMistakes, setMissionMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestMissionStreak, setBestMissionStreak] = useState(0);
  const [missesOnCurrent, setMissesOnCurrent] = useState(0);
  const [disabledIndices, setDisabledIndices] = useState<number[]>([]);
  const [aimedIndex, setAimedIndex] = useState<number | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'retry'; text: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Modals
  const [showHintModal, setShowHintModal] = useState(false);
  const [showMasteryModal, setShowMasteryModal] = useState(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<TankScene3D | null>(null);
  const questionStartTimeRef = useRef<number>(Date.now());

  // Refs for stable callbacks inside Three.js pointer listeners
  const handleFireChoiceRef = useRef<(idx: number) => void>(() => {});
  const screenRef = useRef<ScreenState>(screen);
  screenRef.current = screen;

  const activeTheme = getThemeById(selectedTheme);
  const diffConfig = DIFFICULTY_CONFIGS[difficulty];

  // Mount Three.js scene once
  useEffect(() => {
    if (!canvasHostRef.current) return;
    const tankScene = new TankScene3D(
      canvasHostRef.current,
      selectedTheme,
      progress.selectedAccessory,
      {
        onTargetHover: (idx) => {
          if (screenRef.current === 'playing') {
            setAimedIndex(idx);
            if (idx !== null) soundManager.playAimTick();
          }
        },
        onTargetClick: (idx) => {
          if (screenRef.current === 'playing') {
            handleFireChoiceRef.current(idx);
          }
        },
      }
    );
    sceneRef.current = tankScene;

    return () => {
      tankScene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme changes to 3D scene & storage
  const handleSelectTheme = useCallback((id: ThemeId) => {
    soundManager.playClick();
    setSelectedTheme(id);
    sceneRef.current?.setTheme(id);
    setProgress((prev) => {
      const next = { ...prev, selectedTheme: id };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleSelectAccessory = useCallback((acc: TankAccessoryId) => {
    soundManager.playClick();
    sceneRef.current?.setAccessory(acc);
    setProgress((prev) => {
      const next = { ...prev, selectedAccessory: acc };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      soundManager.enabled = nextEnabled;
      if (nextEnabled) soundManager.playClick();
      const next = { ...prev, soundEnabled: nextEnabled };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleVoice = useCallback(() => {
    soundManager.playClick();
    setProgress((prev) => {
      const nextVoice = !prev.voiceEnabled;
      soundManager.voiceEnabled = nextVoice;
      if (nextVoice) soundManager.speak('¡Voz activada! Vamos a multiplicar.');
      const next = { ...prev, voiceEnabled: nextVoice };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleToggleTable = useCallback((table: number) => {
    soundManager.playClick();
    setSelectedTables((prev) => {
      if (prev.includes(table)) {
        if (prev.length === 1) return prev; // Keep at least one table selected
        return prev.filter((t) => t !== table);
      }
      return [...prev, table].sort((a, b) => a - b);
    });
  }, []);

  const handleSelectAllTables = useCallback(() => {
    soundManager.playClick();
    setSelectedTables([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  }, []);

  const handleSelectDifficulty = useCallback((diff: DifficultyId) => {
    soundManager.playClick();
    setDifficulty(diff);
    setSelectedTables(DIFFICULTY_CONFIGS[diff].defaultTables);
  }, []);

  const syncQuestionToScene = useCallback(
    (q: MathQuestion, mode: InputMode) => {
      if (mode === 'targets') {
        sceneRef.current?.setTargets(q.choices.map((val) => ({ value: val })));
      } else {
        sceneRef.current?.setTargets([{ value: q.answer, label: '?' }]);
      }
      questionStartTimeRef.current = Date.now();
      soundManager.speak(`¿Cuánto es ${q.a} por ${q.b}?`);
    },
    []
  );

  const startMission = useCallback(
    (overrideTables?: number[]) => {
      soundManager.playClick();
      const tablesToUse = overrideTables ?? selectedTables;
      if (overrideTables) {
        setSelectedTables(overrideTables);
      }

      sceneRef.current?.stopVictoryFireworks();
      const { question: firstQ, nextReviewQueue } = pickNextQuestion(
        tablesToUse,
        difficulty,
        progress,
        [],
        null
      );

      setQuestion(firstQ);
      setReviewQueue(nextReviewQueue);
      setMissionIndex(0);
      setMissionStarsEarned(0);
      setMissionMistakes(0);
      setStreak(0);
      setBestMissionStreak(0);
      setMissesOnCurrent(0);
      setDisabledIndices([]);
      setAimedIndex(null);
      setTypedAnswer('');
      setFeedback(null);
      setIsBusy(false);
      setShowHintModal(false);
      setShowMasteryModal(false);
      setScreen('playing');

      syncQuestionToScene(firstQ, inputMode);
    },
    [selectedTables, difficulty, progress, inputMode, syncQuestionToScene]
  );

  const advanceAfterCorrect = useCallback(
    (
      currentQ: MathQuestion,
      nextCompletedCount: number,
      updatedProgress: PlayerProgress,
      currentQueue: SpacedReviewItem[]
    ) => {
      const totalNeeded = DIFFICULTY_CONFIGS[difficulty].questionsPerMission;
      if (nextCompletedCount >= totalNeeded) {
        // Mission Complete!
        soundManager.playVictoryFanfare();
        soundManager.speak('¡Misión completada! ¡Eres un campeón de las multiplicaciones!');
        sceneRef.current?.setTargets([]);
        sceneRef.current?.triggerVictoryFireworks();

        const finalProg: PlayerProgress = {
          ...updatedProgress,
          missionsCompleted: updatedProgress.missionsCompleted + 1,
        };
        saveProgress(finalProg);
        setProgress(finalProg);
        setScreen('victory');
        setIsBusy(false);
        return;
      }

      const { question: nextQ, nextReviewQueue } = pickNextQuestion(
        selectedTables,
        difficulty,
        updatedProgress,
        currentQueue,
        currentQ
      );

      setQuestion(nextQ);
      setReviewQueue(nextReviewQueue);
      setMissesOnCurrent(0);
      setDisabledIndices([]);
      setAimedIndex(null);
      setTypedAnswer('');
      setFeedback(null);
      setIsBusy(false);
      syncQuestionToScene(nextQ, inputMode);
    },
    [difficulty, selectedTables, inputMode, syncQuestionToScene]
  );

  const resolveShot = useCallback(
    (targetIdx: number, isCorrect: boolean) => {
      if (!question || isBusy) return;
      setIsBusy(true);
      soundManager.playCannonFire();

      const responseMs = Date.now() - questionStartTimeRef.current;

      sceneRef.current?.fireAtTarget(targetIdx, isCorrect, () => {
        if (isCorrect) {
          const nextStreak = streak + 1;
          const bonus = nextStreak >= 3 ? 1 : 0;
          const earned = diffConfig.starsPerCorrect + bonus;
          const nextCompleted = missionIndex + 1;

          soundManager.playCorrectHit(nextStreak);
          const cheer = activeTheme.cheers[Math.floor(Math.random() * activeTheme.cheers.length)];
          setFeedback({
            type: 'success',
            text: `${cheer} ${question.a} × ${question.b} = ${question.answer} (+${earned} ⭐)`,
          });
          soundManager.speak(cheer);

          setStreak(nextStreak);
          setBestMissionStreak((b) => Math.max(b, nextStreak));
          setMissionIndex(nextCompleted);
          setMissionStarsEarned((s) => s + earned);

          const recorded = recordFactAttempt(
            progress,
            question.a,
            question.b,
            true,
            responseMs,
            nextStreak
          );
          const updatedProg: PlayerProgress = {
            ...recorded,
            totalStars: recorded.totalStars + earned,
          };
          saveProgress(updatedProg);
          setProgress(updatedProg);

          window.setTimeout(() => {
            advanceAfterCorrect(question, nextCompleted, updatedProg, reviewQueue);
          }, 950);
        } else {
          soundManager.playWrongBounce();
          const nextMisses = missesOnCurrent + 1;
          setMissesOnCurrent(nextMisses);
          setMissionMistakes((m) => m + 1);
          setStreak(0);
          setTypedAnswer('');

          if (inputMode === 'targets') {
            setDisabledIndices((prev) => (prev.includes(targetIdx) ? prev : [...prev, targetIdx]));
          }

          // Schedule this fact for spaced repetition 2 questions later!
          setReviewQueue((prev) => {
            const alreadyQueued = prev.some((i) => i.a === question.a && i.b === question.b);
            if (alreadyQueued) return prev;
            return [...prev, { a: question.a, b: question.b, dueIn: 2 }];
          });

          const recorded = recordFactAttempt(progress, question.a, question.b, false, responseMs, 0);
          setProgress(recorded);

          setFeedback({
            type: 'retry',
            text: '¡Boing! Casi lo logras, inténtalo otra vez o mira la Pista Visual 💡',
          });

          setIsBusy(false);

          // Automatically open helpful Visual Array Hint if needed for this age level
          if (nextMisses >= diffConfig.autoHintAfterMisses) {
            window.setTimeout(() => {
              setShowHintModal(true);
            }, 350);
          }
        }
      });
    },
    [
      question,
      isBusy,
      streak,
      diffConfig,
      missionIndex,
      activeTheme.cheers,
      progress,
      reviewQueue,
      missesOnCurrent,
      inputMode,
      advanceAfterCorrect,
    ]
  );

  const handleFireChoice = useCallback(
    (idx: number) => {
      if (!question || isBusy) return;
      if (inputMode === 'keyboard') return;
      if (disabledIndices.includes(idx)) return;
      const chosenValue = question.choices[idx];
      resolveShot(idx, chosenValue === question.answer);
    },
    [question, isBusy, inputMode, disabledIndices, resolveShot]
  );

  handleFireChoiceRef.current = handleFireChoice;

  const handleSubmitTyped = useCallback(() => {
    if (!question || isBusy || typedAnswer.length === 0) return;
    const numeric = Number(typedAnswer);
    resolveShot(0, numeric === question.answer);
  }, [question, isBusy, typedAnswer, resolveShot]);

  const handleGoHome = useCallback(() => {
    soundManager.playClick();
    sceneRef.current?.stopVictoryFireworks();
    sceneRef.current?.setTargets([]);
    sceneRef.current?.aimAtTarget(null);
    setScreen('home');
    setFeedback(null);
    setShowHintModal(false);
  }, []);

  return (
    <div
      className="app-shell"
      style={{
        background: `linear-gradient(180deg, ${activeTheme.skyTop} 0%, ${activeTheme.skyBottom} 100%)`,
      }}
    >
      {/* Fullscreen Three.js 3D Canvas */}
      <div ref={canvasHostRef} className="canvas-layer" />

      {/* Interactive Overlay UI */}
      <div className="ui-layer">
        {screen === 'home' && (
          <HomeScreen
            progress={progress}
            selectedTheme={selectedTheme}
            selectedTables={selectedTables}
            difficulty={difficulty}
            inputMode={inputMode}
            onSelectTheme={handleSelectTheme}
            onToggleTable={handleToggleTable}
            onSelectAllTables={handleSelectAllTables}
            onSelectDifficulty={handleSelectDifficulty}
            onSelectInputMode={(m) => {
              soundManager.playClick();
              setInputMode(m);
            }}
            onSelectAccessory={handleSelectAccessory}
            onToggleSound={handleToggleSound}
            onToggleVoice={handleToggleVoice}
            onOpenMasteryMap={() => {
              soundManager.playClick();
              setShowMasteryModal(true);
            }}
            onStartGame={() => startMission()}
          />
        )}

        {screen === 'playing' && question && (
          <GameHUD
            theme={activeTheme}
            question={question}
            inputMode={inputMode}
            missionIndex={missionIndex}
            missionTotal={diffConfig.questionsPerMission}
            stars={progress.totalStars}
            streak={streak}
            aimedIndex={aimedIndex}
            disabledIndices={disabledIndices}
            typedAnswer={typedAnswer}
            feedback={feedback}
            soundEnabled={progress.soundEnabled}
            voiceEnabled={progress.voiceEnabled}
            isBusy={isBusy}
            onGoHome={handleGoHome}
            onSelectTheme={handleSelectTheme}
            onToggleSound={handleToggleSound}
            onToggleVoice={handleToggleVoice}
            onOpenHint={() => {
              soundManager.playClick();
              setShowHintModal(true);
            }}
            onHoverChoice={(idx) => {
              setAimedIndex(idx);
              sceneRef.current?.aimAtTarget(idx);
              if (idx !== null) soundManager.playAimTick();
            }}
            onFireChoice={handleFireChoice}
            onTypedDigit={(d) => {
              soundManager.playClick();
              setTypedAnswer((prev) => (prev.length < 3 ? prev + d : prev));
            }}
            onTypedBackspace={() => {
              soundManager.playClick();
              setTypedAnswer((prev) => prev.slice(0, -1));
            }}
            onSubmitTyped={handleSubmitTyped}
          />
        )}
      </div>

      {/* Pedagogical Visual Array Hint Modal */}
      {showHintModal && question && (
        <VisualHintModal
          a={question.a}
          b={question.b}
          accentColor={activeTheme.accentHex}
          onClose={() => {
            soundManager.playClick();
            setShowHintModal(false);
          }}
        />
      )}

      {/* 10x10 Mastery Matrix Modal */}
      {showMasteryModal && (
        <MasteryMapModal
          progress={progress}
          onPracticeTable={(table) => {
            startMission([table]);
          }}
          onClose={() => {
            soundManager.playClick();
            setShowMasteryModal(false);
          }}
        />
      )}

      {/* Mission Complete Victory Modal */}
      {screen === 'victory' && (
        <VictoryModal
          theme={activeTheme}
          starsEarned={missionStarsEarned}
          totalStars={progress.totalStars}
          correctCount={diffConfig.questionsPerMission}
          mistakesCount={missionMistakes}
          bestMissionStreak={bestMissionStreak}
          onPlayAgain={() => startMission()}
          onGoHome={handleGoHome}
        />
      )}
    </div>
  );
};

export default App;
