import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BgmTrack, soundEngine } from './audio/SoundEngine';
import { BootScreen } from './components/BootScreen';
import { DebugToolbar } from './components/DebugToolbar';
import { FinalVictoryOverlay, PhotoBoothCountdownOverlay } from './components/FinaleOverlays';
import { GameHUD } from './components/GameHUD';
import { LobbyHUD } from './components/LobbyHUD';
import { RoundRankingOverlay } from './components/RoundRankingOverlay';
import { TutorialOverlay } from './components/TutorialOverlay';
import { CHARACTERS, LANE_THEMES } from './constants/characters';
import { CutFruitEngine } from './engine/CutFruitEngine';
import { EatDinnerEngine } from './engine/EatDinnerEngine';
import { FireworksEngine } from './engine/FireworksEngine';
import { JumpMudEngine } from './engine/JumpMudEngine';
import { LobbyCanvasEngine } from './engine/LobbyCanvasEngine';
import { MakePancakeEngine } from './engine/MakePancakeEngine';
import {
  captureCompositePhoto,
  computeDuplicateBowFlags,
  renderPhotoBoothScene,
} from './engine/PhotoBoothExporter';
import { WashDishesEngine } from './engine/WashDishesEngine';
import { drawSkeletonDebug, drawStorybookBackground } from './graphics/CartoonRenderer';
import { useGameStore } from './store/useGameStore';
import { LaneId, LanePoseFrame, MinigameId } from './types/game';
import { ActionDetector, LaneDetectorSnapshot } from './vision/ActionDetector';
import { createEmptyLaneFrame, MouseSimInput, MoveNetService } from './vision/MoveNetService';

const STAGE_W = 1920;
const STAGE_H = 1080;
const MAX_BACKING_W = 3840; // Smooth 60 FPS up to native 4K (scales cleanly to 8K displays)
const MAX_BACKING_H = 2160;

function bgmForMinigame(id: MinigameId): BgmTrack {
  switch (id) {
    case 'MG1_WASH_DISHES':
      return 'wash';
    case 'MG2_MAKE_PANCAKE':
      return 'pancake';
    case 'MG3_CUT_FRUIT':
      return 'fruit';
    case 'MG4_EAT_DINNER':
      return 'dinner';
    case 'MG5_JUMP_MUD':
      return 'mud';
    case 'MG6_FIREWORKS':
    default:
      return 'fireworks';
  }
}

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const currentMinigame = useGameStore((s) => s.currentMinigame);
  const mouseSimMode = useGameStore((s) => s.mouseSimMode);
  const cameraStatus = useGameStore((s) => s.cameraStatus);

  // Proportional stage scale for 720p, 1080p, 4K (3840x2160), and 8K (7680x4320) screens
  const [stageScale, setStageScale] = useState<number>(() =>
    typeof window !== 'undefined'
      ? Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H)
      : 1
  );
  const [canvasBacking, setCanvasBacking] = useState<{ w: number; h: number }>({
    w: STAGE_W,
    h: STAGE_H,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const moveNetRef = useRef<MoveNetService>(new MoveNetService());
  const detectorRef = useRef<ActionDetector>(new ActionDetector());
  const lobbyEngineRef = useRef<LobbyCanvasEngine>(new LobbyCanvasEngine());
  const washEngineRef = useRef<WashDishesEngine>(new WashDishesEngine());
  const pancakeEngineRef = useRef<MakePancakeEngine>(new MakePancakeEngine());
  const fruitEngineRef = useRef<CutFruitEngine>(new CutFruitEngine());
  const eatEngineRef = useRef<EatDinnerEngine>(new EatDinnerEngine());
  const mudEngineRef = useRef<JumpMudEngine>(new JumpMudEngine());
  const fireworksEngineRef = useRef<FireworksEngine>(new FireworksEngine());

  const latestFramesRef = useRef<LanePoseFrame[]>([
    createEmptyLaneFrame(0),
    createEmptyLaneFrame(1),
    createEmptyLaneFrame(2),
    createEmptyLaneFrame(3),
  ]);
  const inferenceBusyRef = useRef(false);
  const lastBeepSecRef = useRef<number>(-1);
  const allLockedDelayRef = useRef<number | null>(null);
  const photoCapturedForSessionRef = useRef(false);

  const mouseInputRef = useRef<MouseSimInput>({
    active: false,
    normX: 0.125,
    normY: 0.55,
    isLeftDown: false,
    isRightDown: false,
    isSpaceDown: false,
  });

  // Dynamic 1080p / 4K / 8K responsive scaling + native HiDPI Canvas backing store
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const nextScale = Math.min(vw / STAGE_W, vh / STAGE_H);
      setStageScale(nextScale);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const physicalW = Math.round(STAGE_W * nextScale * dpr);
      const physicalH = Math.round(STAGE_H * nextScale * dpr);

      // Keep crisp 1080p-4K backing store while maintaining smooth 60 FPS on Retina/4K/8K screens
      const targetW = Math.min(MAX_BACKING_W, Math.max(STAGE_W, physicalW));
      const targetH = Math.min(MAX_BACKING_H, Math.max(STAGE_H, physicalH));
      setCanvasBacking((prev) =>
        Math.abs(prev.w - targetW) > 16 || Math.abs(prev.h - targetH) > 16
          ? { w: targetW, h: targetH }
          : prev
      );
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Start camera + initialize MoveNet MultiPose Lightning
  const startCameraAndMoveNet = useCallback(async () => {
    const store = useGameStore.getState();
    if (store.cameraStatus === 'ready' && streamRef.current) {
      store.setMouseSimMode(false);
      if (store.phase === 'BOOT_CAMERA') {
        store.enterLobby(false);
      }
      return;
    }

    store.setCameraStatus('requesting', null);
    store.setModelProgress(8);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持摄像头访问，请使用模拟鼠标模式体验。');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      store.setCameraStatus('loading_model', null);
      await moveNetRef.current.init((pct) => {
        useGameStore.getState().setModelProgress(pct);
      });

      store.setCameraStatus('ready', null);
      store.setMouseSimMode(false);
      if (useGameStore.getState().phase === 'BOOT_CAMERA') {
        useGameStore.getState().enterLobby(false);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? `无法启用摄像头（${err.message}），可直接点击右侧“模拟鼠标模式体验”！`
          : '未检测到可用摄像头或权限被拒绝，可直接点击“模拟鼠标模式体验”！';
      useGameStore.getState().setCameraStatus('error', msg);
    }
  }, []);

  const startWithMouseSim = useCallback(() => {
    soundEngine.unlock();
    useGameStore.getState().enterLobby(true);
  }, []);

  const captureFinalPhotoNow = useCallback((nowSec: number) => {
    if (photoCapturedForSessionRef.current) return;
    photoCapturedForSessionRef.current = true;

    const state = useGameStore.getState();
    const hasLiveVideo = !state.mouseSimMode && state.cameraStatus === 'ready';
    const dataUrl = captureCompositePhoto(
      videoRef.current,
      hasLiveVideo,
      latestFramesRef.current,
      state.players,
      nowSec
    );
    if (dataUrl) {
      state.setCapturedPhoto(dataUrl);
    }
    soundEngine.playCameraShutter();
  }, []);

  // Phase side effects: reset engines, switch scene-matched BGM tracks, play fanfare
  useEffect(() => {
    lastBeepSecRef.current = -1;
    allLockedDelayRef.current = null;

    if (phase === 'LOBBY_ROLE_SELECT') {
      detectorRef.current.resetAll();
      lobbyEngineRef.current.reset();
      photoCapturedForSessionRef.current = false;
      soundEngine.startBgm('lobby');
    } else if (phase === 'MINIGAME_TUTORIAL') {
      detectorRef.current.resetAll();
      if (currentMinigame === 'MG1_WASH_DISHES') washEngineRef.current.reset();
      if (currentMinigame === 'MG2_MAKE_PANCAKE') pancakeEngineRef.current.reset();
      if (currentMinigame === 'MG3_CUT_FRUIT') fruitEngineRef.current.reset();
      if (currentMinigame === 'MG4_EAT_DINNER') eatEngineRef.current.reset();
      if (currentMinigame === 'MG5_JUMP_MUD') mudEngineRef.current.reset();
      if (currentMinigame === 'MG6_FIREWORKS') fireworksEngineRef.current.reset();
      soundEngine.startBgm(bgmForMinigame(currentMinigame));
    } else if (phase === 'MINIGAME_PLAYING') {
      soundEngine.playCountdownBeep(true);
      soundEngine.startBgm(bgmForMinigame(currentMinigame));
    } else if (phase === 'ROUND_RANKING') {
      soundEngine.playVictoryFanfare();
      soundEngine.startBgm('victory');
    } else if (phase === 'FINALE_PHOTOBOOTH') {
      photoCapturedForSessionRef.current = false;
      soundEngine.startBgm('victory');
    } else if (phase === 'FINAL_VICTORY') {
      captureFinalPhotoNow(performance.now() / 1000);
      soundEngine.playVictoryFanfare();
      soundEngine.startBgm('victory');
    } else if (phase === 'BOOT_CAMERA') {
      soundEngine.stopBgm();
    }
  }, [phase, currentMinigame, captureFinalPhotoNow]);

  useEffect(() => {
    const moveNet = moveNetRef.current;
    return () => {
      soundEngine.stopBgm();
      moveNet.dispose();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Mouse pointer handlers normalized accurately to the scaled 16:9 stage
  useEffect(() => {
    const updateFromClient = (clientX: number, clientY: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      mouseInputRef.current.active = true;
      mouseInputRef.current.normX = nx;
      mouseInputRef.current.normY = ny;
    };

    const onPointerMove = (e: PointerEvent) => {
      updateFromClient(e.clientX, e.clientY);
    };
    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      updateFromClient(e.clientX, e.clientY);
      if (e.button === 0) mouseInputRef.current.isLeftDown = true;
      if (e.button === 2) mouseInputRef.current.isRightDown = true;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) mouseInputRef.current.isLeftDown = false;
      if (e.button === 2) mouseInputRef.current.isRightDown = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        mouseInputRef.current.isSpaceDown = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        mouseInputRef.current.isSpaceDown = false;
      }
    };
    const onBlur = () => {
      mouseInputRef.current.isLeftDown = false;
      mouseInputRef.current.isRightDown = false;
      mouseInputRef.current.isSpaceDown = false;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Unified 60 FPS Vision + Action + HiDPI (1080p/4K/8K) Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTimeMs = performance.now();

    const tick = (nowMs: number) => {
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      const nowSec = nowMs / 1000;

      const store = useGameStore.getState();
      const hasLiveVideo = !store.mouseSimMode && store.cameraStatus === 'ready';

      if (store.mouseSimMode) {
        const lockedFlags = store.players.map((p) => p.isLocked);
        latestFramesRef.current = moveNetRef.current.simulateFromMouse(
          mouseInputRef.current,
          store.phase,
          lockedFlags,
          store.currentMinigame
        );
      } else if (
        hasLiveVideo &&
        videoRef.current &&
        moveNetRef.current.isReady() &&
        !inferenceBusyRef.current
      ) {
        inferenceBusyRef.current = true;
        moveNetRef.current
          .estimateLaneFrames(videoRef.current, nowSec)
          .then((frames) => {
            latestFramesRef.current = frames;
          })
          .catch(() => {})
          .finally(() => {
            inferenceBusyRef.current = false;
          });
      }

      const frames = latestFramesRef.current;

      const inLobby = store.phase === 'LOBBY_ROLE_SELECT';
      const inFireworks =
        store.phase === 'MINIGAME_PLAYING' && store.currentMinigame === 'MG6_FIREWORKS';

      const snapshots: LaneDetectorSnapshot[] = frames.map((frame) => {
        const player = store.players[frame.laneId];
        return detectorRef.current.updateLane(frame, dt, nowSec, {
          isLocked: player.isLocked,
          inLobby,
          fuseBox: inFireworks
            ? fireworksEngineRef.current.getFuseBoxNormalized(frame.laneId)
            : undefined,
        });
      });

      if (store.phase === 'LOBBY_ROLE_SELECT') {
        snapshots.forEach((snap, idx) => {
          const laneId = idx as LaneId;
          const frame = frames[laneId];
          const player = store.players[laneId];

          store.updatePlayerPresence(
            laneId,
            frame.isPresent,
            player.isLocked ? 1 : snap.confirmProgress
          );

          if (snap.faceSwipeTriggered && !player.isLocked) {
            store.cyclePlayerCharacter(laneId);
            const updated = useGameStore.getState().players[laneId];
            const charDef = CHARACTERS[updated.characterId];
            lobbyEngineRef.current.spawnFaceChangePoof(
              frame.faceCenter.x * STAGE_W,
              frame.faceCenter.y * STAGE_H,
              charDef.name,
              LANE_THEMES[laneId].color
            );
            soundEngine.playFaceChange();
          }

          if (snap.confirmTriggered && !player.isLocked) {
            store.lockPlayer(laneId, snap.calibration);
            const charDef = CHARACTERS[player.characterId];
            lobbyEngineRef.current.spawnConfirmBurst(
              frame.faceCenter.x * STAGE_W,
              frame.faceCenter.y * STAGE_H,
              charDef.name
            );
            soundEngine.playOinkConfirm();
          }

          if (snap.autoUnlockTriggered && player.isLocked) {
            store.unlockPlayer(laneId);
            detectorRef.current.resetLaneConfirm(laneId);
          }
        });

        lobbyEngineRef.current.update(dt);

        const freshPlayers = useGameStore.getState().players;
        if (freshPlayers.every((p) => p.isLocked)) {
          if (allLockedDelayRef.current === null) {
            allLockedDelayRef.current = 0.75;
          } else {
            allLockedDelayRef.current -= dt;
            if (allLockedDelayRef.current <= 0) {
              allLockedDelayRef.current = null;
              useGameStore.getState().advancePhase();
            }
          }
        } else {
          allLockedDelayRef.current = null;
          store.tickTimer(dt);
        }
      } else if (store.phase === 'MINIGAME_TUTORIAL') {
        const secCeil = Math.ceil(store.timerSec);
        if (secCeil >= 1 && secCeil <= 3 && secCeil !== lastBeepSecRef.current) {
          lastBeepSecRef.current = secCeil;
          soundEngine.playCountdownBeep(false);
        }
        store.tickTimer(dt);
      } else if (store.phase === 'MINIGAME_PLAYING') {
        const onScore = (laneId: LaneId, pts: number, statDelta: number) => {
          useGameStore.getState().addRoundScore(laneId, pts, statDelta);
        };

        if (store.currentMinigame === 'MG1_WASH_DISHES') {
          washEngineRef.current.update(
            dt,
            STAGE_W,
            STAGE_H,
            frames,
            snapshots,
            store.players,
            onScore
          );
        } else if (store.currentMinigame === 'MG2_MAKE_PANCAKE') {
          pancakeEngineRef.current.update(
            dt,
            store.timerSec,
            STAGE_W,
            STAGE_H,
            frames,
            snapshots,
            store.players,
            onScore
          );
        } else if (store.currentMinigame === 'MG3_CUT_FRUIT') {
          fruitEngineRef.current.update(
            dt,
            nowSec,
            STAGE_W,
            STAGE_H,
            frames,
            snapshots,
            store.players,
            onScore
          );
        } else if (store.currentMinigame === 'MG4_EAT_DINNER') {
          eatEngineRef.current.update(
            dt,
            STAGE_W,
            STAGE_H,
            frames,
            snapshots,
            store.players,
            onScore
          );
        } else if (store.currentMinigame === 'MG5_JUMP_MUD') {
          mudEngineRef.current.update(
            dt,
            STAGE_W,
            STAGE_H,
            frames,
            snapshots,
            store.players,
            onScore
          );
        } else if (store.currentMinigame === 'MG6_FIREWORKS') {
          fireworksEngineRef.current.update(
            dt,
            STAGE_W,
            STAGE_H,
            snapshots,
            store.players,
            onScore
          );
        }

        const secCeil = Math.ceil(store.timerSec);
        if (secCeil >= 1 && secCeil <= 3 && secCeil !== lastBeepSecRef.current) {
          lastBeepSecRef.current = secCeil;
          soundEngine.playCountdownBeep(false);
        }

        store.tickTimer(dt);
      } else if (store.phase === 'ROUND_RANKING') {
        store.tickTimer(dt);
      } else if (store.phase === 'FINALE_PHOTOBOOTH') {
        const secCeil = Math.ceil(store.timerSec);
        if (secCeil >= 1 && secCeil <= 5 && secCeil !== lastBeepSecRef.current) {
          lastBeepSecRef.current = secCeil;
          soundEngine.playCountdownBeep(false);
        }
        if (store.timerSec - dt <= 0) {
          captureFinalPhotoNow(nowSec);
        }
        store.tickTimer(dt);
      }

      // 4. Render crisp HiDPI (1080p / 4K / 8K) Canvas Layer
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      const scaleX = canvas.width / STAGE_W;
      const scaleY = canvas.height / STAGE_H;
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      const latestState = useGameStore.getState();

      if (latestState.phase === 'BOOT_CAMERA') {
        drawStorybookBackground(ctx, STAGE_W, STAGE_H, 'lobby', nowSec, false);
      } else if (latestState.phase === 'LOBBY_ROLE_SELECT') {
        const dupBows = computeDuplicateBowFlags(latestState.players);
        lobbyEngineRef.current.render(
          ctx,
          STAGE_W,
          STAGE_H,
          nowSec,
          hasLiveVideo,
          frames,
          snapshots,
          latestState.players,
          dupBows
        );
      } else if (
        latestState.phase === 'MINIGAME_TUTORIAL' ||
        latestState.phase === 'MINIGAME_PLAYING'
      ) {
        if (latestState.currentMinigame === 'MG1_WASH_DISHES') {
          washEngineRef.current.render(
            ctx,
            STAGE_W,
            STAGE_H,
            nowSec,
            hasLiveVideo,
            frames,
            latestState.players
          );
        } else if (latestState.currentMinigame === 'MG2_MAKE_PANCAKE') {
          pancakeEngineRef.current.render(
            ctx,
            STAGE_W,
            STAGE_H,
            nowSec,
            latestState.phase === 'MINIGAME_TUTORIAL' ? 30 : latestState.timerSec,
            hasLiveVideo,
            frames,
            latestState.players
          );
        } else if (latestState.currentMinigame === 'MG3_CUT_FRUIT') {
          fruitEngineRef.current.render(
            ctx,
            STAGE_W,
            STAGE_H,
            nowSec,
            hasLiveVideo,
            frames,
            latestState.players
          );
        } else if (latestState.currentMinigame === 'MG4_EAT_DINNER') {
          const dupBows = computeDuplicateBowFlags(latestState.players);
          eatEngineRef.current.render(
            ctx,
            STAGE_W,
            STAGE_H,
            nowSec,
            hasLiveVideo,
            frames,
            snapshots,
            latestState.players,
            dupBows
          );
        } else if (latestState.currentMinigame === 'MG5_JUMP_MUD') {
          const dupBows = computeDuplicateBowFlags(latestState.players);
          mudEngineRef.current.render(
            ctx,
            STAGE_W,
            STAGE_H,
            nowSec,
            hasLiveVideo,
            latestState.mouseSimMode,
            snapshots,
            latestState.players,
            dupBows
          );
        } else if (latestState.currentMinigame === 'MG6_FIREWORKS') {
          fireworksEngineRef.current.render(
            ctx,
            STAGE_W,
            STAGE_H,
            nowSec,
            hasLiveVideo,
            frames,
            snapshots,
            latestState.players
          );
        }
      } else if (latestState.phase === 'FINALE_PHOTOBOOTH') {
        renderPhotoBoothScene(
          ctx,
          STAGE_W,
          STAGE_H,
          nowSec,
          hasLiveVideo,
          frames,
          latestState.players,
          videoRef.current,
          false
        );
      } else {
        drawStorybookBackground(ctx, STAGE_W, STAGE_H, 'podium', nowSec, false);
      }

      if (latestState.showSkeletonDebug) {
        drawSkeletonDebug(ctx, STAGE_W, STAGE_H, frames, snapshots);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [captureFinalPhotoNow]);

  const showLiveVideo = !mouseSimMode && cameraStatus === 'ready';
  const isEatDinnerCamera =
    (phase === 'MINIGAME_PLAYING' || phase === 'MINIGAME_TUTORIAL') &&
    currentMinigame === 'MG4_EAT_DINNER';
  const videoOpacityClass =
    !showLiveVideo
      ? 'opacity-0'
      : phase === 'LOBBY_ROLE_SELECT' || phase === 'FINALE_PHOTOBOOTH' || isEatDinnerCamera
      ? 'opacity-100'
      : phase === 'MINIGAME_PLAYING' || phase === 'MINIGAME_TUTORIAL'
      ? 'opacity-15'
      : 'opacity-0';

  return (
    <div className="w-screen h-screen bg-[#0D1A2D] flex items-center justify-center overflow-hidden relative">
      {/* 1920x1080 Logical Stage with exact viewport scaling (works cleanly across 720p, 1080p, 4K, 8K) */}
      <div
        ref={stageRef}
        className="relative overflow-hidden bg-[#72C8FA] shadow-2xl shrink-0"
        style={{
          width: `${STAGE_W}px`,
          height: `${STAGE_H}px`,
          transform: `scale(${stageScale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Top-Left Debug & Mouse Simulation Switcher (scales proportionally at 4K/8K) */}
        <DebugToolbar onRequestCamera={startCameraAndMoveNet} />

        {/* z-0: Mirrored Live Camera Video Layer (CSS scaleX(-1)) */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 z-0 w-full h-full object-cover transition-opacity duration-300 ${videoOpacityClass}`}
          style={{ transform: 'scaleX(-1)' }}
        />

        {/* z-10: 60 FPS Native HiDPI (up to 4K / 8K) Game & AR Canvas */}
        <canvas
          ref={canvasRef}
          width={canvasBacking.w}
          height={canvasBacking.h}
          className="absolute inset-0 z-10 w-full h-full pointer-events-none"
        />

        {/* z-20 / z-30: React UI Overlays */}
        {phase === 'BOOT_CAMERA' && (
          <BootScreen
            onStartWithCamera={startCameraAndMoveNet}
            onStartWithMouseSim={startWithMouseSim}
          />
        )}

        {phase === 'LOBBY_ROLE_SELECT' && <LobbyHUD />}

        {(phase === 'MINIGAME_TUTORIAL' || phase === 'MINIGAME_PLAYING') && <GameHUD />}

        {phase === 'MINIGAME_TUTORIAL' && <TutorialOverlay />}

        {phase === 'ROUND_RANKING' && <RoundRankingOverlay />}

        {phase === 'FINALE_PHOTOBOOTH' && <PhotoBoothCountdownOverlay />}

        {phase === 'FINAL_VICTORY' && <FinalVictoryOverlay />}
      </div>
    </div>
  );
}
