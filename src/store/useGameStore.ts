import { create } from 'zustand';
import {
  LOBBY_DURATION_SEC,
  MINIGAME_META,
  MINIGAME_SEQUENCE,
  PHOTOBOOTH_DURATION_SEC,
  RANKING_DURATION_SEC,
  SELECTABLE_CHARACTER_IDS,
  TUTORIAL_DURATION_SEC,
} from '../constants/characters';
import {
  GamePhase,
  HeightCalibration,
  LaneId,
  MinigameId,
  PlayerSlot,
} from '../types/game';

export type CameraStatus = 'idle' | 'requesting' | 'loading_model' | 'ready' | 'error';

export const DEFAULT_CALIBRATION: HeightCalibration = {
  shoulderY: 0.44,
  shoulderWidth: 0.11,
  torsoLen: 0.22,
  hipBaseY: 0.66,
};

function createInitialPlayers(): PlayerSlot[] {
  return ([0, 1, 2, 3] as LaneId[]).map((laneId) => ({
    laneId,
    isPresent: false,
    isAI: false,
    characterIndex: laneId % SELECTABLE_CHARACTER_IDS.length,
    characterId: SELECTABLE_CHARACTER_IDS[laneId % SELECTABLE_CHARACTER_IDS.length],
    isLocked: false,
    confirmProgress: 0,
    calibration: { ...DEFAULT_CALIBRATION },
    roundScore: 0,
    totalScore: 0,
    roundStat: 0,
  }));
}

interface GameStoreState {
  phase: GamePhase;
  minigameIndex: number;
  currentMinigame: MinigameId;
  timerSec: number;
  players: PlayerSlot[];
  showSkeletonDebug: boolean;
  mouseSimMode: boolean;
  isMuted: boolean;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  modelProgress: number;
  capturedPhotoUrl: string | null;
  photoFlashTrigger: number;

  // Setup & Toggles
  setCameraStatus: (status: CameraStatus, error?: string | null) => void;
  setModelProgress: (progress: number) => void;
  toggleSkeletonDebug: () => void;
  setMouseSimMode: (enabled: boolean) => void;
  toggleMouseSimMode: () => void;
  toggleMuted: () => void;

  // Game Flow
  enterLobby: (useMouseSim?: boolean) => void;
  setTimerSec: (sec: number) => void;
  tickTimer: (deltaSec: number) => void;
  advancePhase: () => void;
  skipCurrentPhase: () => void;
  setCapturedPhoto: (dataUrl: string) => void;
  resetGameToLobby: () => void;

  // Lobby & Player Actions
  updatePlayerPresence: (laneId: LaneId, isPresent: boolean, confirmProgress?: number) => void;
  cyclePlayerCharacter: (laneId: LaneId) => void;
  lockPlayer: (laneId: LaneId, calibration: HeightCalibration) => void;
  unlockPlayer: (laneId: LaneId) => void;
  fillEmptyLanesWithAI: () => void;

  // Gameplay Scoring
  addRoundScore: (laneId: LaneId, points: number, statDelta?: number) => void;
  commitRoundScoresToTotal: () => void;
  resetRoundScores: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: 'BOOT_CAMERA',
  minigameIndex: 0,
  currentMinigame: MINIGAME_SEQUENCE[0],
  timerSec: LOBBY_DURATION_SEC,
  players: createInitialPlayers(),
  showSkeletonDebug: false,
  mouseSimMode: false,
  isMuted: false,
  cameraStatus: 'idle',
  cameraError: null,
  modelProgress: 0,
  capturedPhotoUrl: null,
  photoFlashTrigger: 0,

  setCameraStatus: (status, error = null) =>
    set({ cameraStatus: status, cameraError: error }),

  setModelProgress: (progress) =>
    set({ modelProgress: Math.max(0, Math.min(100, Math.round(progress))) }),

  toggleSkeletonDebug: () =>
    set((s) => ({ showSkeletonDebug: !s.showSkeletonDebug })),

  setMouseSimMode: (enabled) => set({ mouseSimMode: enabled }),

  toggleMouseSimMode: () =>
    set((s) => ({ mouseSimMode: !s.mouseSimMode })),

  toggleMuted: () => set((s) => ({ isMuted: !s.isMuted })),

  enterLobby: (useMouseSim) =>
    set((s) => ({
      phase: 'LOBBY_ROLE_SELECT',
      minigameIndex: 0,
      currentMinigame: MINIGAME_SEQUENCE[0],
      timerSec: LOBBY_DURATION_SEC,
      players: createInitialPlayers(),
      capturedPhotoUrl: null,
      mouseSimMode: useMouseSim !== undefined ? useMouseSim : s.mouseSimMode,
    })),

  setTimerSec: (sec) => set({ timerSec: Math.max(0, sec) }),

  tickTimer: (deltaSec) => {
    const state = get();
    if (
      state.phase === 'BOOT_CAMERA' ||
      state.phase === 'FINAL_VICTORY'
    ) {
      return;
    }
    const next = Math.max(0, state.timerSec - deltaSec);
    set({ timerSec: next });
    if (next <= 0) {
      get().advancePhase();
    }
  },

  advancePhase: () => {
    const state = get();
    switch (state.phase) {
      case 'BOOT_CAMERA': {
        get().enterLobby();
        break;
      }
      case 'LOBBY_ROLE_SELECT': {
        get().fillEmptyLanesWithAI();
        get().resetRoundScores();
        set({
          phase: 'MINIGAME_TUTORIAL',
          minigameIndex: 0,
          currentMinigame: MINIGAME_SEQUENCE[0],
          timerSec: TUTORIAL_DURATION_SEC,
        });
        break;
      }
      case 'MINIGAME_TUTORIAL': {
        const meta = MINIGAME_META[state.currentMinigame];
        get().resetRoundScores();
        set({
          phase: 'MINIGAME_PLAYING',
          timerSec: meta.durationSec,
        });
        break;
      }
      case 'MINIGAME_PLAYING': {
        get().commitRoundScoresToTotal();
        set({
          phase: 'ROUND_RANKING',
          timerSec: RANKING_DURATION_SEC,
        });
        break;
      }
      case 'ROUND_RANKING': {
        const nextIdx = state.minigameIndex + 1;
        if (nextIdx < MINIGAME_SEQUENCE.length) {
          get().resetRoundScores();
          set({
            phase: 'MINIGAME_TUTORIAL',
            minigameIndex: nextIdx,
            currentMinigame: MINIGAME_SEQUENCE[nextIdx],
            timerSec: TUTORIAL_DURATION_SEC,
          });
        } else {
          set({
            phase: 'FINALE_PHOTOBOOTH',
            timerSec: PHOTOBOOTH_DURATION_SEC,
            capturedPhotoUrl: null,
          });
        }
        break;
      }
      case 'FINALE_PHOTOBOOTH': {
        set((s) => ({
          phase: 'FINAL_VICTORY',
          timerSec: 0,
          photoFlashTrigger: s.photoFlashTrigger + 1,
        }));
        break;
      }
      case 'FINAL_VICTORY': {
        get().resetGameToLobby();
        break;
      }
    }
  },

  skipCurrentPhase: () => {
    get().advancePhase();
  },

  setCapturedPhoto: (dataUrl) => set({ capturedPhotoUrl: dataUrl }),

  resetGameToLobby: () =>
    set({
      phase: 'LOBBY_ROLE_SELECT',
      minigameIndex: 0,
      currentMinigame: MINIGAME_SEQUENCE[0],
      timerSec: LOBBY_DURATION_SEC,
      players: createInitialPlayers(),
      capturedPhotoUrl: null,
    }),

  updatePlayerPresence: (laneId, isPresent, confirmProgress) =>
    set((s) => {
      const current = s.players[laneId];
      const nextProgress = confirmProgress !== undefined ? confirmProgress : current.confirmProgress;
      if (
        current.isPresent === isPresent &&
        Math.abs(current.confirmProgress - nextProgress) < 0.01
      ) {
        return s;
      }
      const players = [...s.players];
      players[laneId] = {
        ...current,
        isPresent,
        confirmProgress: nextProgress,
      };
      return { players };
    }),

  cyclePlayerCharacter: (laneId) =>
    set((s) => {
      const current = s.players[laneId];
      if (current.isLocked) return s;
      const nextIndex = (current.characterIndex + 1) % SELECTABLE_CHARACTER_IDS.length;
      const players = [...s.players];
      players[laneId] = {
        ...current,
        characterIndex: nextIndex,
        characterId: SELECTABLE_CHARACTER_IDS[nextIndex],
        confirmProgress: 0,
        isAI: false,
      };
      return { players };
    }),

  lockPlayer: (laneId, calibration) =>
    set((s) => {
      const current = s.players[laneId];
      if (current.isLocked) return s;
      const players = [...s.players];
      players[laneId] = {
        ...current,
        isLocked: true,
        isAI: false,
        isPresent: true,
        confirmProgress: 1,
        calibration: { ...calibration },
      };
      return { players };
    }),

  unlockPlayer: (laneId) =>
    set((s) => {
      const current = s.players[laneId];
      if (!current.isLocked) return s;
      const players = [...s.players];
      players[laneId] = {
        ...current,
        isLocked: false,
        confirmProgress: 0,
      };
      return { players };
    }),

  fillEmptyLanesWithAI: () =>
    set((s) => {
      let aiToggle = 0;
      const players = s.players.map((p) => {
        if (p.isLocked) return p;
        // If player was standing in lane but didn't finish locking, keep their chosen character as human
        if (p.isPresent) {
          return {
            ...p,
            isLocked: true,
            isAI: false,
            confirmProgress: 1,
          };
        }
        const aiChar = aiToggle % 2 === 0 ? 'ai_teddy' : 'ai_dino';
        aiToggle += 1;
        return {
          ...p,
          isAI: true,
          isLocked: true,
          isPresent: false,
          characterId: aiChar as PlayerSlot['characterId'],
          confirmProgress: 1,
          calibration: { ...DEFAULT_CALIBRATION },
        };
      });
      return { players };
    }),

  addRoundScore: (laneId, points, statDelta = 0) =>
    set((s) => {
      const players = [...s.players];
      const current = players[laneId];
      players[laneId] = {
        ...current,
        roundScore: Math.max(0, current.roundScore + points),
        roundStat: Math.max(0, current.roundStat + statDelta),
      };
      return { players };
    }),

  commitRoundScoresToTotal: () =>
    set((s) => ({
      players: s.players.map((p) => ({
        ...p,
        totalScore: p.totalScore + p.roundScore,
      })),
    })),

  resetRoundScores: () =>
    set((s) => ({
      players: s.players.map((p) => ({
        ...p,
        roundScore: 0,
        roundStat: 0,
      })),
    })),
}));
