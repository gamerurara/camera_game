import { HeightCalibration, Keypoint2D, LaneId, LanePoseFrame } from '../types/game';

export interface WristMotion {
  prevX: number;
  prevY: number;
  currX: number;
  currY: number;
  vx: number;
  vy: number;
  speed: number;
  active: boolean;
}

export interface LaneDetectorSnapshot {
  laneId: LaneId;
  // Face box geometry (for debug overlay & anti-conflict checks)
  faceBox: {
    cx: number;
    cy: number;
    radiusX: number;
    radiusY: number;
  };
  // Lobby state
  faceSwipeTriggered: boolean;
  faceSwipeCooldown: number;
  confirmProgress: number; // 0..1
  confirmTriggered: boolean;
  isHoldingRightHand: boolean;
  autoUnlockTriggered: boolean;
  // Motion readouts
  leftWrist: WristMotion;
  rightWrist: WristMotion;
  // Minigame signals
  wipeActiveLeft: boolean;
  wipeActiveRight: boolean;
  sliceActiveLeft: boolean;
  sliceActiveRight: boolean;
  fireworkArmedLeft: boolean;
  fireworkArmedRight: boolean;
  fireworkLit: boolean;
  // Spec completeness for MG2/MG4/MG5
  jumpTriggered: boolean;
  jumpLift: number; // 0..1 visual upward jump displacement
  eatTriggered: boolean;
  eatReadyLeft: boolean;
  eatReadyRight: boolean;
  flipImpulse: number;
  flipTriggered: boolean;
  ceilingSplatTriggered: boolean;
  calibration: HeightCalibration;
}

interface InternalLaneState {
  prevLWrist: { x: number; y: number } | null;
  prevRWrist: { x: number; y: number } | null;
  faceSwipeCooldown: number;
  confirmHoldSec: number;
  absentSec: number;
  // Firework two-stage state machine
  lArmedUntil: number;
  rArmedUntil: number;
  fireworkCooldown: number;
  // Eat food two-stage state machine
  lEatReady: boolean;
  rEatReady: boolean;
  // Jump mud rolling hip baseline
  hipHistory: Array<{ t: number; y: number }>;
  jumpCooldown: number;
  // Pancake flip rolling wrist Y history (0.25s window)
  wristYHistory: Array<{ t: number; y: number }>;
  flipCooldown: number;
}

function createInternalState(): InternalLaneState {
  return {
    prevLWrist: null,
    prevRWrist: null,
    faceSwipeCooldown: 0,
    confirmHoldSec: 0,
    absentSec: 0,
    lArmedUntil: 0,
    rArmedUntil: 0,
    fireworkCooldown: 0,
    lEatReady: false,
    rEatReady: false,
    hipHistory: [],
    jumpCooldown: 0,
    wristYHistory: [],
    flipCooldown: 0,
  };
}

/**
 * Exact 2D segment-to-circle intersection test (used by ACT_SLICE_LINE
 * so fast hand swipes never skip over fruits).
 */
export function segmentCircleIntersect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  radius: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) {
    return Math.hypot(x1 - cx, y1 - cy) <= radius;
  }
  const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  return Math.hypot(closestX - cx, closestY - cy) <= radius;
}

/**
 * 2D segment-to-AABB intersection test (used by ACT_LIGHT_FIREWORK fuse box).
 */
export function segmentRectIntersect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const inside = (x: number, y: number) =>
    x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
  if (inside(x1, y1) || inside(x2, y2)) return true;

  // Sample 5 points along segment for fast reliable intersection on small dt steps
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    if (inside(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return true;
  }
  return false;
}

export class ActionDetector {
  private states: [InternalLaneState, InternalLaneState, InternalLaneState, InternalLaneState] = [
    createInternalState(),
    createInternalState(),
    createInternalState(),
    createInternalState(),
  ];

  resetAll(): void {
    this.states = [
      createInternalState(),
      createInternalState(),
      createInternalState(),
      createInternalState(),
    ];
  }

  resetLaneConfirm(laneId: LaneId): void {
    this.states[laneId].confirmHoldSec = 0;
    this.states[laneId].absentSec = 0;
  }

  updateLane(
    frame: LanePoseFrame,
    dt: number,
    nowSec: number,
    options: {
      isLocked: boolean;
      inLobby: boolean;
      fuseBox?: { x: number; y: number; w: number; h: number };
    }
  ): LaneDetectorSnapshot {
    const st = this.states[frame.laneId];
    const safeDt = Math.max(0.004, Math.min(0.12, dt));

    st.faceSwipeCooldown = Math.max(0, st.faceSwipeCooldown - safeDt);
    st.fireworkCooldown = Math.max(0, st.fireworkCooldown - safeDt);
    st.jumpCooldown = Math.max(0, st.jumpCooldown - safeDt);
    st.flipCooldown = Math.max(0, st.flipCooldown - safeDt);

    const shoulderY = (frame.lShoulder.y + frame.rShoulder.y) / 2;
    const hipY = (frame.lHip.y + frame.rHip.y) / 2;
    const calibration: HeightCalibration = {
      shoulderY,
      shoulderWidth: frame.shoulderWidth,
      torsoLen: frame.torsoLen,
      hipBaseY: hipY,
    };

    // Spec 2.3: Face trigger box dimensions
    const radiusX = Math.max(0.048, frame.shoulderWidth * 0.65);
    const radiusY = Math.max(0.055, frame.torsoLen * 0.35);
    const faceBox = {
      cx: frame.faceCenter.x,
      cy: frame.faceCenter.y,
      radiusX,
      radiusY,
    };

    const emptyWrist = (kp: Keypoint2D): WristMotion => ({
      prevX: kp.x,
      prevY: kp.y,
      currX: kp.x,
      currY: kp.y,
      vx: 0,
      vy: 0,
      speed: 0,
      active: false,
    });

    if (!frame.isPresent) {
      st.prevLWrist = null;
      st.prevRWrist = null;
      st.confirmHoldSec = Math.max(0, st.confirmHoldSec - safeDt * 2.5);

      let autoUnlockTriggered = false;
      if (options.inLobby && options.isLocked) {
        st.absentSec += safeDt;
        if (st.absentSec >= 2.0) {
          autoUnlockTriggered = true;
          st.absentSec = 0;
        }
      } else {
        st.absentSec = 0;
      }

      return {
        laneId: frame.laneId,
        faceBox,
        faceSwipeTriggered: false,
        faceSwipeCooldown: st.faceSwipeCooldown,
        confirmProgress: st.confirmHoldSec / 1.5,
        confirmTriggered: false,
        isHoldingRightHand: false,
        autoUnlockTriggered,
        leftWrist: emptyWrist(frame.lWrist),
        rightWrist: emptyWrist(frame.rWrist),
        wipeActiveLeft: false,
        wipeActiveRight: false,
        sliceActiveLeft: false,
        sliceActiveRight: false,
        fireworkArmedLeft: false,
        fireworkArmedRight: false,
        fireworkLit: false,
        jumpTriggered: false,
        jumpLift: 0,
        eatTriggered: false,
        eatReadyLeft: false,
        eatReadyRight: false,
        flipImpulse: 0,
        flipTriggered: false,
        ceilingSplatTriggered: false,
        calibration,
      };
    }

    st.absentSec = 0;

    // Compute wrist velocities
    const computeWrist = (
      kp: Keypoint2D,
      prev: { x: number; y: number } | null
    ): WristMotion => {
      const visible = kp.score >= 0.22;
      if (!visible || !prev) {
        return {
          prevX: kp.x,
          prevY: kp.y,
          currX: kp.x,
          currY: kp.y,
          vx: 0,
          vy: 0,
          speed: 0,
          active: visible,
        };
      }
      const dx = kp.x - prev.x;
      const dy = kp.y - prev.y;
      const vx = dx / safeDt;
      const vy = dy / safeDt;
      return {
        prevX: prev.x,
        prevY: prev.y,
        currX: kp.x,
        currY: kp.y,
        vx,
        vy,
        speed: Math.hypot(vx, vy),
        active: true,
      };
    };

    const leftWrist = computeWrist(frame.lWrist, st.prevLWrist);
    const rightWrist = computeWrist(frame.rWrist, st.prevRWrist);

    if (frame.lWrist.score >= 0.22) {
      st.prevLWrist = { x: frame.lWrist.x, y: frame.lWrist.y };
    }
    if (frame.rWrist.score >= 0.22) {
      st.prevRWrist = { x: frame.rWrist.x, y: frame.rWrist.y };
    }

    // -------------------------------------------------------------------------
    // 1. ACT_FACE_SWIPE_SWITCH (Spec Section 2.3)
    // -------------------------------------------------------------------------
    const isInsideFaceBox = (x: number, y: number) =>
      Math.abs(x - faceBox.cx) <= faceBox.radiusX &&
      Math.abs(y - faceBox.cy) <= faceBox.radiusY;

    const checkWristFaceSwipe = (w: WristMotion): boolean => {
      if (!w.active) return false;
      const inBox =
        isInsideFaceBox(w.currX, w.currY) ||
        segmentRectIntersect(
          w.prevX,
          w.prevY,
          w.currX,
          w.currY,
          faceBox.cx - faceBox.radiusX,
          faceBox.cy - faceBox.radiusY,
          faceBox.radiusX * 2,
          faceBox.radiusY * 2
        );
      if (!inBox) return false;

      const fastHorizontal = Math.abs(w.vx) > 0.55;
      const crossedCenter =
        Math.abs(w.currX - w.prevX) > 0.004 &&
        (w.prevX - faceBox.cx) * (w.currX - faceBox.cx) <= 0;

      return fastHorizontal || crossedCenter;
    };

    let faceSwipeTriggered = false;
    if (options.inLobby && !options.isLocked && st.faceSwipeCooldown <= 0) {
      if (checkWristFaceSwipe(rightWrist) || checkWristFaceSwipe(leftWrist)) {
        faceSwipeTriggered = true;
        st.faceSwipeCooldown = 0.85; // 0.85s cooldown prevents multi-skip
        st.confirmHoldSec = 0; // Anti-conflict: clear confirm progress immediately
      }
    }

    // -------------------------------------------------------------------------
    // 2. ACT_CONFIRM_RIGHT_HAND (Spec Section 2.3)
    // -------------------------------------------------------------------------
    let isHoldingRightHand = false;
    let confirmTriggered = false;

    if (options.inLobby && !options.isLocked) {
      const rAboveShoulder =
        rightWrist.active && frame.rWrist.y < frame.rShoulder.y - 0.05;
      const outsideFaceOrAbove =
        !isInsideFaceBox(frame.rWrist.x, frame.rWrist.y) ||
        frame.rWrist.y < faceBox.cy - faceBox.radiusY;

      if (rAboveShoulder && outsideFaceOrAbove && st.faceSwipeCooldown <= 0) {
        isHoldingRightHand = true;
        st.confirmHoldSec = Math.min(1.5, st.confirmHoldSec + safeDt);
        if (st.confirmHoldSec >= 1.5) {
          confirmTriggered = true;
        }
      } else {
        st.confirmHoldSec = Math.max(0, st.confirmHoldSec - safeDt * 1.8);
      }
    } else if (options.isLocked) {
      st.confirmHoldSec = 1.5;
    }

    // -------------------------------------------------------------------------
    // 3. ACT_WIPE_FAST (MG1: V > 0.6)
    // -------------------------------------------------------------------------
    const wipeActiveLeft = leftWrist.active && leftWrist.speed > 0.6;
    const wipeActiveRight = rightWrist.active && rightWrist.speed > 0.6;

    // -------------------------------------------------------------------------
    // 4. ACT_SLICE_LINE (MG3: V > 0.8)
    // -------------------------------------------------------------------------
    const sliceActiveLeft = leftWrist.active && leftWrist.speed > 0.8;
    const sliceActiveRight = rightWrist.active && rightWrist.speed > 0.8;

    // -------------------------------------------------------------------------
    // 5. ACT_LIGHT_FIREWORK (MG6: Stage 1 wrist.y < faceCenter.y for 1.0s -> Stage 2 downward through fuseBox)
    // -------------------------------------------------------------------------
    if (leftWrist.active && frame.lWrist.y < frame.faceCenter.y) {
      st.lArmedUntil = nowSec + 1.0;
    }
    if (rightWrist.active && frame.rWrist.y < frame.faceCenter.y) {
      st.rArmedUntil = nowSec + 1.0;
    }

    const fireworkArmedLeft = nowSec <= st.lArmedUntil;
    const fireworkArmedRight = nowSec <= st.rArmedUntil;
    let fireworkLit = false;

    if (options.fuseBox && st.fireworkCooldown <= 0) {
      const fb = options.fuseBox;
      const checkIgnite = (w: WristMotion, armed: boolean) => {
        if (!w.active || !armed) return false;
        const movingDown = w.currY >= w.prevY - 0.002;
        if (!movingDown) return false;
        return segmentRectIntersect(
          w.prevX,
          w.prevY,
          w.currX,
          w.currY,
          fb.x,
          fb.y,
          fb.w,
          fb.h
        );
      };

      if (
        checkIgnite(rightWrist, fireworkArmedRight) ||
        checkIgnite(leftWrist, fireworkArmedLeft)
      ) {
        fireworkLit = true;
        st.fireworkCooldown = 0.55;
        st.lArmedUntil = 0;
        st.rArmedUntil = 0;
      }
    }

    // -------------------------------------------------------------------------
    // 6. Spec MG5 ACT_JUMP, MG4 ACT_EAT_FOOD, MG2 ACT_STIR_AND_FLIP
    // -------------------------------------------------------------------------
    st.hipHistory.push({ t: nowSec, y: hipY });
    while (st.hipHistory.length > 0 && nowSec - st.hipHistory[0].t > 2.0) {
      st.hipHistory.shift();
    }
    const hipAvgY =
      st.hipHistory.reduce((acc, item) => acc + item.y, 0) /
      Math.max(1, st.hipHistory.length);
    const jumpThreshold = frame.torsoLen * 0.18;
    const rawLift = Math.max(0, (hipAvgY - hipY) / Math.max(0.05, frame.torsoLen * 0.35));
    const jumpLift = Math.min(1, rawLift);

    let jumpTriggered = false;
    if (st.jumpCooldown <= 0 && hipY < hipAvgY - jumpThreshold) {
      jumpTriggered = true;
      st.jumpCooldown = 0.35;
    }

    let eatTriggered = false;
    if (rightWrist.active) {
      if (frame.rWrist.y > shoulderY + 0.04) st.rEatReady = true;
      else if (
        st.rEatReady &&
        Math.hypot(frame.rWrist.x - frame.faceCenter.x, frame.rWrist.y - frame.faceCenter.y) <
          frame.torsoLen * 0.48
      ) {
        eatTriggered = true;
        st.rEatReady = false;
      }
    }
    if (leftWrist.active) {
      if (frame.lWrist.y > shoulderY + 0.04) st.lEatReady = true;
      else if (
        st.lEatReady &&
        Math.hypot(frame.lWrist.x - frame.faceCenter.x, frame.lWrist.y - frame.faceCenter.y) <
          frame.torsoLen * 0.48
      ) {
        eatTriggered = true;
        st.lEatReady = false;
      }
    }

    const avgWristY =
      leftWrist.active && rightWrist.active
        ? (frame.lWrist.y + frame.rWrist.y) / 2
        : rightWrist.active
        ? frame.rWrist.y
        : frame.lWrist.y;
    st.wristYHistory.push({ t: nowSec, y: avgWristY });
    while (st.wristYHistory.length > 0 && nowSec - st.wristYHistory[0].t > 0.25) {
      st.wristYHistory.shift();
    }
    const oldestWristY = st.wristYHistory[0]?.y ?? avgWristY;
    const flipImpulse = avgWristY - oldestWristY; // negative means strong upward flip

    let flipTriggered = false;
    let ceilingSplatTriggered = false;
    if (st.flipCooldown <= 0 && flipImpulse < -0.16) {
      flipTriggered = true;
      ceilingSplatTriggered = flipImpulse < -0.32;
      st.flipCooldown = 0.65;
      st.wristYHistory = [];
    }

    return {
      laneId: frame.laneId,
      faceBox,
      faceSwipeTriggered,
      faceSwipeCooldown: st.faceSwipeCooldown,
      confirmProgress: Math.max(0, Math.min(1, st.confirmHoldSec / 1.5)),
      confirmTriggered,
      isHoldingRightHand,
      autoUnlockTriggered: false,
      leftWrist,
      rightWrist,
      wipeActiveLeft,
      wipeActiveRight,
      sliceActiveLeft,
      sliceActiveRight,
      fireworkArmedLeft,
      fireworkArmedRight,
      fireworkLit,
      jumpTriggered,
      jumpLift,
      eatTriggered,
      eatReadyLeft: st.lEatReady,
      eatReadyRight: st.rEatReady,
      flipImpulse,
      flipTriggered,
      ceilingSplatTriggered,
      calibration,
    };
  }
}
