import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Flag,
  Flame,
  Gamepad2,
  Hand,
  Home,
  Map,
  Music,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Star,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DioramaEngine } from './game/DioramaEngine';
import { LEVELS } from './game/levels';
import { GameSettings, SavedProgress, StageHudSnapshot, TutorialChecklist } from './game/types';

const PROGRESS_STORAGE_KEY = 'lanternbound_progress_v2';
const SETTINGS_STORAGE_KEY = 'lanternbound_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  volume: 0.8,
  muted: false,
  musicEnabled: true,
  cameraSensitivity: 1.0,
  invertOrbit: false,
  showGuidance: true,
  showTouchPad: false,
};

const EMPTY_TUTORIAL: TutorialChecklist = {
  moved: false,
  orbited: false,
  slidBlock: false,
  openedChest: false,
  climbedLadder: false,
  usedLift: false,
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { clearedLevels: {}, totalCoins: 0 };
    const parsed = JSON.parse(raw) as SavedProgress;
    return {
      clearedLevels: parsed.clearedLevels || {},
      totalCoins: typeof parsed.totalCoins === 'number' ? parsed.totalCoins : 0,
    };
  } catch {
    return { clearedLevels: {}, totalCoins: 0 };
  }
}

function saveProgress(progress: SavedProgress) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : DEFAULT_SETTINGS.volume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      cameraSensitivity:
        typeof parsed.cameraSensitivity === 'number'
          ? Math.max(0.4, Math.min(1.8, parsed.cameraSensitivity))
          : DEFAULT_SETTINGS.cameraSensitivity,
      invertOrbit: typeof parsed.invertOrbit === 'boolean' ? parsed.invertOrbit : DEFAULT_SETTINGS.invertOrbit,
      showGuidance: typeof parsed.showGuidance === 'boolean' ? parsed.showGuidance : DEFAULT_SETTINGS.showGuidance,
      showTouchPad: typeof parsed.showTouchPad === 'boolean' ? parsed.showTouchPad : DEFAULT_SETTINGS.showTouchPad,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function formatTime(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const GEM_PALETTE = [
  { fill: '#22c997', light: '#8ef5d4', stroke: '#10664d' },
  { fill: '#22b8ee', light: '#99e9ff', stroke: '#0f5c7a' },
  { fill: '#b35cf0', light: '#e2b8ff', stroke: '#582080' },
];

/** Bespoke Hand-Crafted Faceted Super-Gem SVG */
function SuperGemSvg({ collected, index, size = 20 }: { collected: boolean; index: number; size?: number }) {
  const pal = GEM_PALETTE[index % GEM_PALETTE.length];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`transition-transform duration-200 ${collected ? 'scale-110' : 'scale-100'}`}
      aria-hidden="true"
    >
      <polygon
        points="12,2 20,9 12,22 4,9"
        fill={collected ? pal.fill : '#cbb88f'}
        stroke={collected ? pal.stroke : '#8c7246'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {collected && (
        <>
          <polygon points="12,2 16,9 12,13 8,9" fill={pal.light} opacity="0.85" />
          <line x1="4" y1="9" x2="20" y2="9" stroke={pal.light} strokeWidth="1.1" opacity="0.65" />
        </>
      )}
    </svg>
  );
}

/** Bespoke Embossed Gold Coin SVG */
function GoldCoinSvg({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#f2bc38" stroke="#855612" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="6.6" fill="#ffd966" stroke="#c98c1c" strokeWidth="1.1" />
      <polygon points="12,7.2 13.4,10.5 16.8,10.8 14.2,13 15,16.4 12,14.6 9,16.4 9.8,13 7.2,10.8 10.6,10.5" fill="#c98414" />
    </svg>
  );
}

/** Bespoke Jewel-Studded Lost Crown of the Realm SVG */
function RoyalCrownSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {/* Velvet dome interior */}
      <path d="M5.5 16.5 C6 11.2 9 9.5 12 9.5 C15 9.5 18 11.2 18.5 16.5 Z" fill="#a8202c" />
      {/* Gold crown band & 5 royal spires */}
      <path
        d="M3.5 17 L2.5 8.5 L7.5 12.2 L12 5.2 L16.5 12.2 L21.5 8.5 L20.5 17 Z"
        fill="#f5be3b"
        stroke="#784b0d"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Embossed lower rim */}
      <rect x="3.5" y="16.5" width="17" height="3.2" rx="1.2" fill="#e5a624" stroke="#784b0d" strokeWidth="1.4" />
      {/* Spire pearls */}
      <circle cx="2.6" cy="8" r="1.2" fill="#fff0a6" stroke="#784b0d" strokeWidth="0.9" />
      <circle cx="12" cy="4.4" r="1.4" fill="#fff0a6" stroke="#784b0d" strokeWidth="0.9" />
      <circle cx="21.4" cy="8" r="1.2" fill="#fff0a6" stroke="#784b0d" strokeWidth="0.9" />
      {/* Royal jewels */}
      <circle cx="12" cy="18.1" r="1.1" fill="#d92b3a" />
      <circle cx="7.4" cy="18.1" r="0.95" fill="#2298e8" />
      <circle cx="16.6" cy="18.1" r="0.95" fill="#22b878" />
    </svg>
  );
}

/** Bespoke Heraldic Shield Crest for Sir Bram */
function KnightCrestSvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 4 H19 V12 C19 16.8 15.5 20 12 22 C8.5 20 5 16.8 5 12 Z"
        fill="#244f8f"
        stroke="#e6b64c"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <polygon points="12,7 15,12 12,17 9,12" fill="#f7cb52" />
      <circle cx="12" cy="12" r="1.5" fill="#c9323a" />
    </svg>
  );
}

/** Decorative Corner Brass Rivets */
function BrassRivets() {
  return (
    <>
      <span className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-[#b88630] shadow-inner" />
      <span className="pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#b88630] shadow-inner" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-[#b88630] shadow-inner" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#b88630] shadow-inner" />
    </>
  );
}

/** Tactile Carved Walnut & Brass Virtual Thumbstick for One-Hand / Touch Comfort */
function VirtualThumbstick({
  onChange,
}: {
  onChange: (x: number, z: number) => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const maxRadius = 36;

  useEffect(() => {
    return () => {
      onChange(0, 0);
    };
  }, [onChange]);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    // Screen up (negative dy) corresponds to forward (+z)
    onChange(dx / maxRadius, -dy / maxRadius);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handleRelease = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Virtual movement thumbstick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      className="timber-dock relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 border-[#c7983e] shadow-xl cursor-grab active:cursor-grabbing"
    >
      {/* Subtle carved compass notches */}
      <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-[#c7983e]/70" />
      <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-[#c7983e]/70" />
      <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-[#c7983e]/70" />
      <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-[#c7983e]/70" />

      {/* Brass Knob */}
      <div
        className="royal-gold-btn pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#784b0d] shadow-md"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      >
        <div className="h-4 w-4 rounded-full bg-[#fff2c2]/65" />
      </div>
    </div>
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DioramaEngine | null>(null);

  const [screen, setScreen] = useState<'opening' | 'playing'>('opening');
  const [stageDrawerOpen, setStageDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmResetProgress, setConfirmResetProgress] = useState(false);

  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const [hud, setHud] = useState<StageHudSnapshot>({
    levelId: LEVELS[0].id,
    levelIndex: 0,
    levelName: LEVELS[0].name,
    gemsCollected: [false, false, false],
    coins: 0,
    elapsedSeconds: 0,
    headlampOn: false,
    holdingRunestone: false,
    cameraCloseUp: false,
    photoMode: false,
    checkpointReached: false,
    cleared: false,
    bonusCompleted: false,
    bonusLabel: LEVELS[0].bonusObjective.label,
    interactPrompt: null,
    toastMessage: null,
    hoverHint: null,
    npcSpeech: null,
    tutorial: EMPTY_TUTORIAL,
  });

  const clearTimerRef = useRef<number | null>(null);

  const handleStageClear = useCallback((snapshot: StageHudSnapshot) => {
    const gemCount = snapshot.gemsCollected.filter(Boolean).length;
    setProgress((prev) => {
      const existing = prev.clearedLevels[snapshot.levelId];
      const next: SavedProgress = {
        clearedLevels: {
          ...prev.clearedLevels,
          [snapshot.levelId]: {
            bestGems: Math.max(existing?.bestGems ?? 0, gemCount),
            bestTime: existing ? Math.min(existing.bestTime, snapshot.elapsedSeconds) : snapshot.elapsedSeconds,
            bestCoins: Math.max(existing?.bestCoins ?? 0, snapshot.coins),
            bonusCleared: Boolean(existing?.bonusCleared || snapshot.bonusCompleted),
          },
        },
        totalCoins: prev.totalCoins + snapshot.coins,
      };
      saveProgress(next);
      return next;
    });

    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => {
      setShowClearModal(true);
    }, 1150);
  }, []);

  const callbacksRef = useRef({ handleStageClear });
  callbacksRef.current.handleStageClear = handleStageClear;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new DioramaEngine(mount, {
      onHudUpdate: (snap) => setHud(snap),
      onStageClear: (snap) => callbacksRef.current.handleStageClear(snap),
      onContextLost: (lost) => setContextLost(lost),
    });
    engine.applySettings(loadSettings());
    engineRef.current = engine;

    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.applySettings(settings);
  }, [settings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && !e.repeat && screen === 'playing' && !settingsOpen && !hud.photoMode) {
        setDockOpen((v) => !v);
      } else if (e.code === 'Escape' && !e.repeat) {
        if (settingsOpen) {
          setSettingsOpen(false);
          setConfirmResetProgress(false);
        } else if (hud.photoMode) {
          engineRef.current?.setPhotoMode(false);
        } else if (stageDrawerOpen) {
          setStageDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, settingsOpen, stageDrawerOpen, hud.photoMode]);

  const handleVirtualStick = useCallback((x: number, z: number) => {
    engineRef.current?.setVirtualInput(x, z);
  }, []);

  const handleBeginQuest = (stageIndex?: number) => {
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setShowClearModal(false);
    setStageDrawerOpen(false);
    setScreen('playing');
    engineRef.current?.beginQuest(stageIndex ?? 0);
  };

  const handleReturnToTitle = () => {
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setShowClearModal(false);
    setSettingsOpen(false);
    setScreen('opening');
    engineRef.current?.returnToOpening();
  };

  const handleSelectStage = (index: number) => {
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setShowClearModal(false);
    setStageDrawerOpen(false);
    if (screen === 'opening') {
      setScreen('playing');
      engineRef.current?.beginQuest(index);
    } else {
      engineRef.current?.loadLevel(index, 'playing');
    }
  };

  const handleResetStage = () => {
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setShowClearModal(false);
    engineRef.current?.resetStage();
  };

  const handleToggleMute = () => {
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleConfirmResetProgress = () => {
    const empty: SavedProgress = { clearedLevels: {}, totalCoins: 0 };
    setProgress(empty);
    saveProgress(empty);
    setConfirmResetProgress(false);
  };

  const currentLevel = LEVELS[hud.levelIndex] || LEVELS[0];
  const hasNextStage = hud.levelIndex < LEVELS.length - 1;
  const collectedGemCount = hud.gemsCollected.filter(Boolean).length;
  const totalClearedStages = Object.keys(progress.clearedLevels).length;

  const tutorialItems = [
    { label: 'Move Sir Bram (WASD / Arrows)', done: hud.tutorial.moved },
    { label: 'Orbit Diorama (Drag / Q·E)', done: hud.tutorial.orbited },
    { label: 'Click Amber Block to Slide It', done: hud.tutorial.slidBlock },
    { label: 'Open Treasure Chest (Space / Click)', done: hud.tutorial.openedChest },
    { label: 'Climb the Wooden Ladder', done: hud.tutorial.climbedLadder },
    { label: 'Step on Floor Switch to Call Lift', done: hud.tutorial.usedLift },
    { label: 'Reclaim the Lost Crown', done: hud.cleared },
  ];

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1e2736]">
      {/* Isolated full-viewport 3D WebGL canvas */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful WebGL context lost fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#1c130c]/92 p-6">
          <div className="parchment-panel relative max-w-sm rounded-2xl p-6 text-center">
            <BrassRivets />
            <h2 className="font-[var(--font-display)] text-xl font-bold text-[#2f1d10]">
              Chronicle Interrupted
            </h2>
            <p className="mt-2 text-sm text-[#573c26]">
              The miniature diorama renderer paused. Reload to continue Sir Bram&apos;s quest.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="royal-gold-btn mt-5 rounded-xl px-5 py-2.5 text-sm font-bold text-[#2b1707] cursor-pointer"
            >
              Restore Diorama
            </button>
          </div>
        </div>
      )}

      {/* STORYBOOK OPENING SCREEN — Crisp Left Heraldic Plaque framing the live 3D floating kingdom! */}
      {screen === 'opening' && (
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Top-Right Compact Audio & Settings Controls */}
          <div className="pointer-events-auto absolute top-5 right-5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMute}
              title={settings.muted ? 'Unmute Sound' : 'Mute Sound'}
              aria-label={settings.muted ? 'Unmute Sound' : 'Mute Sound'}
              className="timber-btn flex h-10 w-10 items-center justify-center rounded-xl text-[#fae8c0] cursor-pointer"
            >
              {settings.muted ? <VolumeX className="h-4 w-4 opacity-60" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="timber-btn flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap"
            >
              <Settings className="h-4 w-4 text-[#f5c758]" />
              <span>Settings</span>
            </button>
          </div>

          {/* Left-Side Illuminated Storybook Title Plaque (Leaves 65%+ of viewport completely open!) */}
          <div className="pointer-events-auto absolute top-1/2 left-5 w-[min(372px,calc(100vw-2.5rem))] -translate-y-1/2 sm:left-8">
            <div className="parchment-panel relative rounded-3xl p-6 sm:p-7">
              <BrassRivets />

              {/* Heraldic Crest Medallion Row */}
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#b88630] bg-[#fff5d6] shadow-inner">
                  <KnightCrestSvg size={24} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8f5716]">
                    Sir Bram&apos;s Quest
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6e4e2e]">
                    <RoyalCrownSvg size={15} />
                    <span>Reclaim the Lost Crowns</span>
                  </div>
                </div>
              </div>

              {/* Illuminated Storybook Display Title */}
              <h1
                className="mt-4 font-[var(--font-display)] text-4xl font-black tracking-tight text-[#2b180b] sm:text-5xl"
                style={{ textShadow: '0 2px 0 rgba(255,244,210,0.85)' }}
              >
                Lanternbound
              </h1>

              <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#4f3620]">
                Heavy plate armor keeps Sir Bram grounded—explore sunlit hilltop keeps, botanical gardens, river mills, and twilight peaks to reclaim every Lost Crown.
              </p>

              {/* Primary & Secondary Stamped Actions */}
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => handleBeginQuest(0)}
                  className="royal-gold-btn flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold text-[#2b1707] cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-[#2b1707]" />
                  <span>{totalClearedStages > 0 ? 'Play Tutorial (Stage 1)' : 'Begin Quest'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStageDrawerOpen((v) => !v)}
                  className="timber-btn flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap"
                >
                  <Map className="h-4 w-4 text-[#f5c758]" />
                  <span>{stageDrawerOpen ? 'Hide Kingdom Atlas' : `Kingdom Atlas (${LEVELS.length} Stages)`}</span>
                </button>
              </div>

              {/* Expandable Inline Kingdom Atlas with Live 3D Stage Preview */}
              {stageDrawerOpen && (
                <div className="mt-4 max-h-60 space-y-2 overflow-y-auto border-t border-[#c4a265] pt-3 pr-0.5">
                  <div className="text-[11px] font-bold text-[#7a562c]">
                    Hover a kingdom to preview its 3D diorama live
                  </div>
                  {LEVELS.map((lvl, idx) => {
                    const rec = progress.clearedLevels[lvl.id];
                    const isPreviewed = hud.levelIndex === idx;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => handleSelectStage(idx)}
                        onMouseEnter={() => engineRef.current?.previewStageOnOpening(idx)}
                        onFocus={() => engineRef.current?.previewStageOnOpening(idx)}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left shadow-sm transition-colors active:translate-y-0.5 cursor-pointer ${
                          isPreviewed
                            ? 'border-[#9e6214] bg-[#fff5d6] ring-1 ring-[#e6a825]'
                            : 'border-[#b89254] bg-[#fbf3df] hover:border-[#8c5b19] hover:bg-[#fff9eb]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-[var(--font-display)] text-sm font-bold text-[#2e1c0f] truncate">
                              {idx + 1}. {lvl.name}
                            </span>
                            {lvl.isTutorial && (
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1e6e48]">
                                Tutorial
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-medium text-[#6b4d32] truncate">{lvl.themeLabel}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <div className="flex items-center gap-0.5">
                            {[0, 1, 2].map((g) => (
                              <SuperGemSvg key={g} collected={Boolean(rec && g < rec.bestGems)} index={g} size={15} />
                            ))}
                          </div>
                          {rec?.bonusCleared && (
                            <Star
                              className="h-3.5 w-3.5 fill-[#e6a825] text-[#8a580c]"
                              aria-label="Bonus Challenge Completed"
                            />
                          )}
                          {rec && <RoyalCrownSvg size={17} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Chronicle Progress Strip */}
              <div className="mt-4 flex items-center justify-between border-t border-[#c7a568] pt-3 text-xs font-bold text-[#6e4c2a] tabular-nums">
                <span className="flex items-center gap-1.5">
                  <RoyalCrownSvg size={15} />
                  <span>
                    {totalClearedStages}/{LEVELS.length} Crowns
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <GoldCoinSvg size={14} />
                  <span>{progress.totalCoins} Gold</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COZY PHOTO / DIORAMA INSPECTION MODE — Clean unobstructed view */}
      {screen === 'playing' && hud.photoMode && (
        <div className="pointer-events-auto fixed top-4 right-4 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => engineRef.current?.setPhotoMode(false)}
            className="timber-btn flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold text-[#fae8c0] shadow-lg cursor-pointer whitespace-nowrap"
          >
            <Camera className="h-4 w-4 text-[#f5c758]" />
            <span>Exit Photo Mode (P)</span>
          </button>
        </div>
      )}

      {/* IN-GAME TACTILE PARCHMENT HUD & LIVE SQUIRE'S GUIDE */}
      {screen === 'playing' && !hud.photoMode && (
        <>
          <header className="pointer-events-none absolute top-4 left-4 z-10 flex max-w-[292px] flex-col gap-2.5">
            {/* Illuminated Parchment Stage Banner */}
            <div className="parchment-panel pointer-events-auto relative rounded-2xl px-4 py-3">
              <BrassRivets />
              <div className="flex items-baseline justify-between gap-2">
                <h1 className="font-[var(--font-display)] text-lg font-black tracking-tight text-[#2d1b0e] truncate">
                  {currentLevel.name}
                </h1>
                <span className="shrink-0 font-[var(--font-display)] text-xs font-bold text-[#7d572a] tabular-nums">
                  {hud.levelIndex + 1}/{LEVELS.length}
                </span>
              </div>

              <div className="mt-1.5 flex items-center gap-3 text-sm text-[#382314]">
                {/* 3 Custom Faceted Super-Gem Sockets */}
                <div className="flex items-center gap-1" aria-label={`${collectedGemCount} of 3 Super-Gems collected`}>
                  {hud.gemsCollected.map((got, idx) => (
                    <SuperGemSvg key={idx} collected={got} index={idx} size={19} />
                  ))}
                </div>

                <span className="text-[#a8864d]" aria-hidden="true">·</span>

                {/* Embossed Gold Coin Counter */}
                <div className="flex items-center gap-1 font-extrabold tabular-nums">
                  <GoldCoinSvg size={17} />
                  <span>{hud.coins}</span>
                </div>

                <span className="text-[#a8864d]" aria-hidden="true">·</span>

                <span className="text-xs font-bold text-[#6e4d29] tabular-nums">
                  {formatTime(hud.elapsedSeconds)}
                </span>

                {hud.checkpointReached && (
                  <span
                    title="Royal Checkpoint active — Sir Bram will respawn here if bumped"
                    className="inline-flex items-center"
                  >
                    <Flag className="h-3.5 w-3.5 fill-[#f2be42] text-[#85510a]" />
                  </span>
                )}
              </div>

              {/* Unmistakable Goal Scroll Strip + Cozy Spyglass Hint */}
              {settings.showGuidance && (
                <div className="mt-2.5 space-y-2 border-t border-[#c4a265] pt-2 text-xs font-semibold leading-snug text-[#452c18]">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0">
                      <RoyalCrownSvg size={16} />
                    </span>
                    <span>{currentLevel.goalSummary}</span>
                  </div>
                  {!hud.cleared && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#7a521b] truncate">
                        <Star
                          className={`h-3 w-3 shrink-0 ${
                            hud.bonusCompleted ? 'fill-[#e6a825] text-[#8a580c]' : 'text-[#9e773e]'
                          }`}
                        />
                        <span className="truncate">{hud.bonusLabel}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.showSpyglassHint()}
                        title="Reveal a poetic clue for the next Super-Gem"
                        className="flex shrink-0 items-center gap-1 rounded-md border border-[#b58a42] bg-[#fff5d4] px-2 py-0.5 text-[11px] font-extrabold text-[#5c3911] hover:bg-[#ffefc0] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="h-3 w-3 text-[#996014]" />
                        <span>Spyglass</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Guided Squire's Checklist on Stage 1 Tutorial */}
            {currentLevel.isTutorial && settings.showGuidance && !hud.cleared && (
              <div className="parchment-panel pointer-events-auto relative rounded-2xl px-4 py-3">
                <BrassRivets />
                <div className="flex items-center justify-between border-b border-[#ccb078] pb-1.5">
                  <span className="font-[var(--font-display)] text-xs font-extrabold uppercase tracking-wider text-[#7d4e15]">
                    Squire&apos;s Guide
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[#7a5a32]">
                    {tutorialItems.filter((i) => i.done).length}/{tutorialItems.length}
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {tutorialItems.map((item) => (
                    <li
                      key={item.label}
                      className={`flex items-center gap-2 text-xs font-semibold transition-colors ${
                        item.done ? 'text-[#286b45] line-through opacity-75' : 'text-[#362212]'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          item.done
                            ? 'border-[#1f7545] bg-[#2a9458] text-[#fff8e6]'
                            : 'border-[#a17d45] bg-[#fdf7e7]'
                        }`}
                      >
                        {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </span>
                      <span className="leading-tight">{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Warm Wax-Stamped Toast Banner */}
            {hud.toastMessage && (
              <div className="timber-dock rounded-xl px-3.5 py-2 text-xs font-bold text-[#ffe8a6]">
                {hud.toastMessage}
              </div>
            )}
          </header>

          {/* Crisp Parchment Hover Tooltip over Movable Rune Blocks, Wheels & Chests */}
          {hud.hoverHint && !showClearModal && !settingsOpen && (
            <div
              className="parchment-panel pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full rounded-lg px-3 py-1.5 text-xs font-extrabold text-[#2e1b0e] whitespace-nowrap"
              style={{
                left: `${hud.hoverHint.x}px`,
                top: `${Math.max(44, hud.hoverHint.y - 14)}px`,
              }}
            >
              {hud.hoverHint.label}
            </div>
          )}

          {/* Friendly Storybook NPC Speech Card */}
          {!showClearModal && !settingsOpen && hud.npcSpeech && (
            <div className="parchment-panel pointer-events-none fixed top-4 right-4 z-20 max-w-[300px] rounded-2xl px-4 py-3 shadow-lg">
              <BrassRivets />
              <div className="font-[var(--font-display)] text-xs font-extrabold uppercase tracking-wider text-[#8a5110]">
                {hud.npcSpeech.name}
              </div>
              <p className="mt-1 text-xs font-semibold leading-relaxed text-[#362111]">
                &ldquo;{hud.npcSpeech.line}&rdquo;
              </p>
            </div>
          )}

          {/* Contextual Tactile Action Banner above Timber Dock */}
          {!showClearModal && !settingsOpen && hud.interactPrompt && (
            <div className="pointer-events-none absolute bottom-32 left-1/2 z-10 -translate-x-1/2">
              <button
                type="button"
                onClick={() => engineRef.current?.triggerPrimaryInteraction()}
                className="royal-gold-btn pointer-events-auto rounded-xl px-4 py-2 text-xs font-extrabold text-[#2b1707] cursor-pointer whitespace-nowrap"
              >
                {hud.interactPrompt}
              </button>
            </div>
          )}

          {/* Optional One-Hand / Touch Virtual Thumbstick & Action Button */}
          {settings.showTouchPad && !showClearModal && !settingsOpen && (
            <>
              <div className="pointer-events-auto fixed bottom-28 left-5 z-20">
                <VirtualThumbstick onChange={handleVirtualStick} />
              </div>
              <div className="pointer-events-auto fixed bottom-28 right-5 z-20">
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerPrimaryInteraction()}
                  title="Interact / Throw Runestone"
                  aria-label="Interact"
                  className="royal-gold-btn flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-[#784b0d] text-[#2b1707] shadow-xl active:scale-95 cursor-pointer"
                >
                  <Hand className="h-5 w-5" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wide">
                    {hud.holdingRunestone ? 'Throw' : 'Act'}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* Carved Walnut Timber & Brass Bottom Control Dock */}
          <div
            className={`fixed bottom-4 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center transition-transform duration-200 ease-out ${
              dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
            }`}
            style={{ maxWidth: 'min(1040px, 96vw)' }}
          >
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="mb-1 flex items-center gap-1.5 rounded-t-xl border-2 border-b-0 border-[#c7983e] bg-[#3d2616] px-3.5 py-1 text-xs font-bold text-[#f7e2b2] hover:text-[#fff6dc] cursor-pointer whitespace-nowrap"
              aria-expanded={dockOpen}
            >
              {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              <span>{dockOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}</span>
            </button>

            <div className="timber-dock flex flex-col gap-2 rounded-2xl px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                {/* Title Screen Home */}
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  title="Title Screen"
                  aria-label="Title Screen"
                  className="timber-btn flex h-8 w-8 items-center justify-center rounded-lg text-[#fae8c0] cursor-pointer shrink-0"
                >
                  <Home className="h-3.5 w-3.5" />
                </button>

                {/* 6-Stage Carved Selector */}
                <div className="flex items-center gap-1 rounded-xl border border-[#755128] bg-[#26160c] p-1">
                  {LEVELS.map((lvl, idx) => {
                    const active = hud.levelIndex === idx;
                    const record = progress.clearedLevels[lvl.id];
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => handleSelectStage(idx)}
                        title={`${idx + 1}. ${lvl.name}`}
                        className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#f2be42] text-[#2b1707] shadow-sm'
                            : 'text-[#e8d1a2] hover:bg-[#3d2515] hover:text-[#fff5db]'
                        }`}
                      >
                        <span>
                          {idx + 1}
                          {active ? `. ${lvl.isTutorial ? 'Tutorial' : lvl.name.split(' ')[0]}` : ''}
                        </span>
                        {record && <RoyalCrownSvg size={13} />}
                      </button>
                    );
                  })}
                </div>

                <div className="hidden h-5 w-px bg-[#8f6832]/50 sm:block" aria-hidden="true" />

                {/* Camera Orbit & Cozy Follow Zoom Controls */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.rotateCameraBy(Math.PI / 4)}
                    title="Rotate Camera Left (Q)"
                    className="timber-btn flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.rotateCameraBy(-Math.PI / 4)}
                    title="Rotate Camera Right (E)"
                    className="timber-btn flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">Right</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleCameraZoom()}
                    title="Toggle Close-Up Follow View (Z)"
                    className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      hud.cameraCloseUp
                        ? 'border-[#f5c758] bg-[#784b14] text-[#ffe99e]'
                        : 'timber-btn text-[#fae8c0]'
                    }`}
                  >
                    {hud.cameraCloseUp ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                    <span className="hidden lg:inline">{hud.cameraCloseUp ? 'Wide' : 'Close'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.resetCamera(false)}
                    title="Center Camera"
                    className="timber-btn flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">Center</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.setPhotoMode(true)}
                    title="Cozy Photo / Inspection Mode (P)"
                    aria-label="Cozy Photo Mode"
                    className="timber-btn flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#f5c758]" />
                    <span className="hidden xl:inline">Photo</span>
                  </button>
                </div>

                <div className="hidden h-5 w-px bg-[#8f6832]/50 sm:block" aria-hidden="true" />

                {/* Torch, Reset, Settings & Mute */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleHeadlamp()}
                    title="Toggle Knight's Torch (F · Auto in dark)"
                    className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      hud.headlampOn
                        ? 'border-[#f5c758] bg-[#784b14] text-[#ffe99e]'
                        : 'timber-btn text-[#d9c195]'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>Torch</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetStage}
                    title="Restart Stage (R)"
                    className="timber-btn flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    title="Settings"
                    aria-label="Settings"
                    className="timber-btn flex h-8 w-8 items-center justify-center rounded-lg text-[#fae8c0] cursor-pointer shrink-0"
                  >
                    <Settings className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    title={settings.muted ? 'Unmute Sound' : 'Mute Sound'}
                    aria-label={settings.muted ? 'Unmute Sound' : 'Mute Sound'}
                    className="timber-btn flex h-8 w-8 items-center justify-center rounded-lg text-[#fae8c0] cursor-pointer shrink-0"
                  >
                    {settings.muted ? (
                      <VolumeX className="h-3.5 w-3.5 opacity-60" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="text-center text-[11px] font-medium text-[#e0c794]">
                WASD / Click Ground Walk · Drag or Q/E Orbit · Z Close-Up · P Photo Mode · Click Blocks &amp; Doors · Space Interact · F Torch
              </div>
            </div>
          </div>
        </>
      )}

      {/* ILLUMINATED PARCHMENT SETTINGS CODEX MODAL */}
      {settingsOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#1a1008]/70 p-5">
          <div className="parchment-panel relative w-full max-w-md rounded-3xl p-6">
            <BrassRivets />
            <div className="flex items-center justify-between border-b border-[#c4a265] pb-3">
              <div className="flex items-center gap-2.5">
                <KnightCrestSvg size={24} />
                <h2 className="font-[var(--font-display)] text-2xl font-black text-[#2e1c0e]">
                  Quest Settings
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setConfirmResetProgress(false);
                }}
                aria-label="Close Settings"
                className="timber-btn flex h-8 w-8 items-center justify-center rounded-lg text-[#fae8c0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm text-[#382314]">
              {/* Master Volume */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="volume-slider" className="font-bold">
                    Sound Volume
                  </label>
                  <span className="text-xs font-extrabold text-[#7d521a] tabular-nums">
                    {settings.muted ? 'Muted' : `${Math.round(settings.volume * 100)}%`}
                  </span>
                </div>
                <input
                  id="volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.muted ? 0 : settings.volume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setSettings((prev) => ({ ...prev, volume: v, muted: v === 0 }));
                  }}
                  className="mt-1.5 w-full accent-[#b87314] cursor-pointer"
                />
              </div>

              {/* Camera Sensitivity */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="orbit-slider" className="font-bold">
                    Camera Orbit Speed
                  </label>
                  <span className="text-xs font-extrabold text-[#7d521a] tabular-nums">
                    {settings.cameraSensitivity.toFixed(1)}×
                  </span>
                </div>
                <input
                  id="orbit-slider"
                  type="range"
                  min={0.4}
                  max={1.8}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, cameraSensitivity: parseFloat(e.target.value) }))
                  }
                  className="mt-1.5 w-full accent-[#b87314] cursor-pointer"
                />
              </div>

              {/* Storybook Toggles */}
              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#c7a76c] bg-[#fbf3de] px-3.5 py-2.5 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <Music className="h-4 w-4 text-[#996218]" />
                    <div>
                      <div className="font-bold text-[#2f1d10]">Orchestral Soundtrack</div>
                      <div className="text-xs text-[#6e5033]">Stage themes, gem sting &amp; fanfare</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.musicEnabled}
                    onChange={(e) => setSettings((prev) => ({ ...prev, musicEnabled: e.target.checked }))}
                    className="h-4 w-4 accent-[#b87314] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#c7a76c] bg-[#fbf3de] px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <div className="font-bold text-[#2f1d10]">Invert Camera Orbit</div>
                    <div className="text-xs text-[#6e5033]">Reverse horizontal drag direction</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.invertOrbit}
                    onChange={(e) => setSettings((prev) => ({ ...prev, invertOrbit: e.target.checked }))}
                    className="h-4 w-4 accent-[#b87314] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#c7a76c] bg-[#fbf3de] px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <div className="font-bold text-[#2f1d10]">Guided Objectives &amp; Checklist</div>
                    <div className="text-xs text-[#6e5033]">Show goal banner &amp; Squire&apos;s Guide</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showGuidance}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showGuidance: e.target.checked }))}
                    className="h-4 w-4 accent-[#b87314] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#c7a76c] bg-[#fbf3de] px-3.5 py-2.5 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <Gamepad2 className="h-4 w-4 text-[#996218]" />
                    <div>
                      <div className="font-bold text-[#2f1d10]">On-Screen Thumbstick</div>
                      <div className="text-xs text-[#6e5033]">Virtual pad &amp; action button for touch or one-hand play</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.showTouchPad}
                    onChange={(e) => setSettings((prev) => ({ ...prev, showTouchPad: e.target.checked }))}
                    className="h-4 w-4 accent-[#b87314] cursor-pointer"
                  />
                </label>
              </div>

              {/* Safe Inline Progress Reset */}
              <div className="border-t border-[#c4a265] pt-3.5">
                {!confirmResetProgress ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[#2f1d10]">Saved Chronicle</div>
                      <div className="text-xs font-medium text-[#6e5033] tabular-nums">
                        {totalClearedStages}/{LEVELS.length} kingdoms cleared · {progress.totalCoins} gold
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmResetProgress(true)}
                      className="rounded-lg border border-[#a83838] bg-[#d94a4a]/15 px-3 py-1.5 text-xs font-bold text-[#8a1e1e] hover:bg-[#d94a4a]/25 cursor-pointer whitespace-nowrap"
                    >
                      Reset Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#b84444] bg-[#f7d4ce] px-3.5 py-2.5">
                    <span className="text-xs font-bold text-[#751818]">Erase all gems &amp; stars?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmResetProgress(false)}
                        className="rounded-lg border border-[#9e7c47] bg-[#fbf3df] px-2.5 py-1 text-xs font-bold text-[#3b2514] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmResetProgress}
                        className="rounded-lg bg-[#b32929] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#961f1f] cursor-pointer"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setConfirmResetProgress(false);
                }}
                className="royal-gold-btn rounded-xl px-6 py-2.5 text-sm font-extrabold text-[#2b1707] cursor-pointer"
              >
                Save &amp; Return
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY LOST CROWN PARCHMENT CELEBRATION BANNER */}
      {showClearModal && screen === 'playing' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1a1008]/50 p-6">
          <div className="parchment-panel relative w-full max-w-md rounded-3xl p-7 text-center">
            <BrassRivets />
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#b88630] bg-[#fff5d4] shadow-inner">
              <RoyalCrownSvg size={42} />
            </div>
            <h2 className="mt-3 font-[var(--font-display)] text-3xl font-black text-[#2e1b0e]">
              Crown Reclaimed!
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#6e4c2a]">
              {currentLevel.name} conquered by Sir Bram
            </p>

            <div className="mt-5 flex items-center justify-center gap-5">
              {hud.gemsCollected.map((got, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <SuperGemSvg collected={got} index={idx} size={34} />
                  <span className="text-[11px] font-bold text-[#6e4c2a]">Gem {idx + 1}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-center gap-5 border-y border-[#c4a265] py-3 text-sm font-bold text-[#362212] tabular-nums">
              <div>
                <span className="text-[#785732]">Gems </span>
                <span>{collectedGemCount} / 3</span>
              </div>
              <span className="text-[#b89254]">·</span>
              <div className="flex items-center gap-1">
                <GoldCoinSvg size={16} />
                <span>{hud.coins}</span>
              </div>
              <span className="text-[#b89254]">·</span>
              <div>
                <span className="text-[#785732]">Time </span>
                <span>{formatTime(hud.elapsedSeconds)}</span>
              </div>
            </div>

            {/* Royal Bonus Challenge Ribbon */}
            <div
              className={`mt-4 flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                hud.bonusCompleted
                  ? 'border-[#c48d1e] bg-[#fff3cc] text-[#5e3b09]'
                  : 'border-[#cbb283] bg-[#f7ecd2] text-[#6b4d2b]'
              }`}
            >
              <Star
                className={`h-4 w-4 shrink-0 ${
                  hud.bonusCompleted ? 'fill-[#f0b429] text-[#8a580c]' : 'text-[#9e7d47]'
                }`}
              />
              <span>
                {hud.bonusCompleted ? 'Bonus Earned: ' : 'Bonus Challenge: '}
                {hud.bonusLabel}
              </span>
            </div>

            {collectedGemCount < 3 && (
              <p className="mt-3 text-xs font-semibold text-[#754e20]">
                Tip: Use the Spyglass button or spin the diorama to spot hidden chests, arch tunnels, and rune tracks.
              </p>
            )}

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleResetStage}
                className="timber-btn rounded-xl px-5 py-2.5 text-sm font-bold text-[#fae8c0] cursor-pointer whitespace-nowrap"
              >
                Replay Stage
              </button>
              {hasNextStage ? (
                <button
                  type="button"
                  onClick={() => handleSelectStage(hud.levelIndex + 1)}
                  className="royal-gold-btn rounded-xl px-6 py-2.5 text-sm font-extrabold text-[#2b1707] cursor-pointer whitespace-nowrap"
                >
                  Next Kingdom
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleReturnToTitle}
                  className="royal-gold-btn rounded-xl px-6 py-2.5 text-sm font-extrabold text-[#2b1707] cursor-pointer whitespace-nowrap"
                >
                  Return to Title
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
