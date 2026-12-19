import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import * as poseDetection from '@tensorflow-models/pose-detection';
import { Keypoint2D, LaneId, LanePoseFrame } from '../types/game';
import { OneEuroPoint2D } from './OneEuroFilter';

const KP = {
  NOSE: 0,
  LEFT_SHOULDER: 5,
  RIGHT_SHOULDER: 6,
  LEFT_ELBOW: 7,
  RIGHT_ELBOW: 8,
  LEFT_WRIST: 9,
  RIGHT_WRIST: 10,
  LEFT_HIP: 11,
  RIGHT_HIP: 12,
} as const;

interface LaneFilterBank {
  nose: OneEuroPoint2D;
  lShoulder: OneEuroPoint2D;
  rShoulder: OneEuroPoint2D;
  lElbow: OneEuroPoint2D;
  rElbow: OneEuroPoint2D;
  lWrist: OneEuroPoint2D;
  rWrist: OneEuroPoint2D;
  lHip: OneEuroPoint2D;
  rHip: OneEuroPoint2D;
}

function createFilterBank(): LaneFilterBank {
  return {
    nose: new OneEuroPoint2D(1.5, 0.06, 1.0),
    lShoulder: new OneEuroPoint2D(1.2, 0.03, 1.0),
    rShoulder: new OneEuroPoint2D(1.2, 0.03, 1.0),
    lElbow: new OneEuroPoint2D(1.6, 0.08, 1.0),
    rElbow: new OneEuroPoint2D(1.6, 0.08, 1.0),
    lWrist: new OneEuroPoint2D(1.8, 0.14, 1.0),
    rWrist: new OneEuroPoint2D(1.8, 0.14, 1.0),
    lHip: new OneEuroPoint2D(1.2, 0.03, 1.0),
    rHip: new OneEuroPoint2D(1.2, 0.03, 1.0),
  };
}

export function createEmptyLaneFrame(laneId: LaneId): LanePoseFrame {
  const cx = laneId * 0.25 + 0.125;
  const zero: Keypoint2D = { x: cx, y: 0.5, score: 0 };
  return {
    laneId,
    isPresent: false,
    nose: { x: cx, y: 0.32, score: 0 },
    faceCenter: { x: cx, y: 0.32 },
    faceOccluded: false,
    lShoulder: { x: cx + 0.055, y: 0.44, score: 0 },
    rShoulder: { x: cx - 0.055, y: 0.44, score: 0 },
    lElbow: { x: cx + 0.075, y: 0.55, score: 0 },
    rElbow: { x: cx - 0.075, y: 0.55, score: 0 },
    lWrist: { x: cx + 0.075, y: 0.64, score: 0 },
    rWrist: { x: cx - 0.075, y: 0.64, score: 0 },
    lHip: { x: cx + 0.045, y: 0.66, score: 0 },
    rHip: { x: cx - 0.045, y: 0.66, score: 0 },
    shoulderWidth: 0.11,
    torsoLen: 0.22,
    poseScore: 0,
  };
}

export function laneIndexFromX(normX: number): LaneId {
  if (normX < 0.25) return 0;
  if (normX < 0.5) return 1;
  if (normX < 0.75) return 2;
  return 3;
}

export interface MouseSimInput {
  active: boolean;
  normX: number; // [0, 1]
  normY: number; // [0, 1]
  isLeftDown: boolean;
  isRightDown: boolean;
  isSpaceDown?: boolean;
}

/**
 * MoveNetService
 * - Strictly enforces flipHorizontal: false + manual mirrored normalization
 * - Hard-locks players into 4 vertical lanes via shoulder midpoint X
 * - Smooths wrists & nose using One Euro Filter
 * - Computes anti-occlusion faceCenter fallback from shoulders
 * - Supports seamless Mouse Simulation Mode emitting identical LanePoseFrame[4]
 */
export class MoveNetService {
  private detector: poseDetection.PoseDetector | null = null;
  private isInitializing = false;
  private filterBanks: [LaneFilterBank, LaneFilterBank, LaneFilterBank, LaneFilterBank] = [
    createFilterBank(),
    createFilterBank(),
    createFilterBank(),
    createFilterBank(),
  ];
  private lastMouseLane: LaneId | null = null;

  async init(onProgress?: (pct: number) => void): Promise<void> {
    if (this.detector) {
      onProgress?.(100);
      return;
    }
    if (this.isInitializing) return;
    this.isInitializing = true;

    try {
      onProgress?.(18);
      await tf.setBackend('webgl');
      await tf.ready();
      onProgress?.(55);

      this.detector = await poseDetection.createDetector(
        poseDetection.SupportedModels.MoveNet,
        {
          modelType: poseDetection.movenet.modelType.MULTIPOSE_LIGHTNING,
          enableTracking: true,
          trackerType: poseDetection.TrackerType.BoundingBox,
          minPoseScore: 0.25,
        }
      );
      onProgress?.(100);
    } finally {
      this.isInitializing = false;
    }
  }

  isReady(): boolean {
    return this.detector !== null;
  }

  resetFilters(): void {
    this.filterBanks.forEach((bank) => {
      Object.values(bank).forEach((f) => f.reset());
    });
  }

  async estimateLaneFrames(
    videoEl: HTMLVideoElement,
    timestampSec: number
  ): Promise<LanePoseFrame[]> {
    const emptyFrames: LanePoseFrame[] = [
      createEmptyLaneFrame(0),
      createEmptyLaneFrame(1),
      createEmptyLaneFrame(2),
      createEmptyLaneFrame(3),
    ];

    if (
      !this.detector ||
      videoEl.readyState < 2 ||
      videoEl.videoWidth === 0 ||
      videoEl.videoHeight === 0
    ) {
      return emptyFrames;
    }

    // MIRRORING IRON RULE: flipHorizontal MUST be false so right_wrist stays physical right hand
    const poses = await this.detector.estimatePoses(videoEl, {
      flipHorizontal: false,
    });

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;

    interface CandidatePose {
      laneId: LaneId;
      priority: number;
      pose: poseDetection.Pose;
    }

    const bestByLane: Partial<Record<LaneId, CandidatePose>> = {};

    for (const pose of poses) {
      const kps = pose.keypoints;
      if (!kps || kps.length < 13) continue;

      const lsRaw = kps[KP.LEFT_SHOULDER];
      const rsRaw = kps[KP.RIGHT_SHOULDER];
      const lsScore = lsRaw?.score ?? 0;
      const rsScore = rsRaw?.score ?? 0;

      // Require at least reasonable shoulder visibility to anchor a lane
      if (lsScore < 0.2 && rsScore < 0.2) continue;

      // Mirror normalization: normX = 1.0 - (kp.x / videoWidth)
      const lsX = 1.0 - lsRaw.x / vw;
      const rsX = 1.0 - rsRaw.x / vw;
      const lsY = lsRaw.y / vh;
      const rsY = rsRaw.y / vh;

      const centerX =
        lsScore >= 0.2 && rsScore >= 0.2
          ? (lsX + rsX) / 2
          : lsScore >= rsScore
          ? lsX
          : rsX;

      const clampedCenterX = Math.max(0, Math.min(0.9999, centerX));
      const laneId = laneIndexFromX(clampedCenterX);

      const shoulderWidth = Math.max(0.04, Math.abs(lsX - rsX));
      const lHipY = (kps[KP.LEFT_HIP]?.y ?? vh * 0.68) / vh;
      const rHipY = (kps[KP.RIGHT_HIP]?.y ?? vh * 0.68) / vh;
      const hipY = (lHipY + rHipY) / 2;
      const shoulderY = (lsY + rsY) / 2;
      const torsoLen = Math.max(0.08, Math.abs(hipY - shoulderY));
      const poseScore = pose.score ?? (lsScore + rsScore) / 2;

      // Pick largest area * confidence if multiple people stand in same lane
      const priority = shoulderWidth * torsoLen * Math.max(0.1, poseScore);

      const existing = bestByLane[laneId];
      if (!existing || priority > existing.priority) {
        bestByLane[laneId] = { laneId, priority, pose };
      }
    }

    const frames: LanePoseFrame[] = [0, 1, 2, 3].map((idx) => {
      const laneId = idx as LaneId;
      const candidate = bestByLane[laneId];
      if (!candidate) {
        return createEmptyLaneFrame(laneId);
      }

      const bank = this.filterBanks[laneId];
      const kps = candidate.pose.keypoints;

      const readKp = (kpIdx: number, filter: OneEuroPoint2D): Keypoint2D => {
        const raw = kps[kpIdx];
        const score = raw?.score ?? 0;
        const normX = Math.max(0, Math.min(1, 1.0 - (raw?.x ?? vw * 0.5) / vw));
        const normY = Math.max(0, Math.min(1, (raw?.y ?? vh * 0.5) / vh));
        if (score >= 0.15) {
          const smoothed = filter.filter(normX, normY, timestampSec);
          return { x: smoothed.x, y: smoothed.y, score };
        }
        return { x: normX, y: normY, score };
      };

      const nose = readKp(KP.NOSE, bank.nose);
      const lShoulder = readKp(KP.LEFT_SHOULDER, bank.lShoulder);
      const rShoulder = readKp(KP.RIGHT_SHOULDER, bank.rShoulder);
      const lElbow = readKp(KP.LEFT_ELBOW, bank.lElbow);
      const rElbow = readKp(KP.RIGHT_ELBOW, bank.rElbow);
      const lWrist = readKp(KP.LEFT_WRIST, bank.lWrist);
      const rWrist = readKp(KP.RIGHT_WRIST, bank.rWrist);
      const lHip = readKp(KP.LEFT_HIP, bank.lHip);
      const rHip = readKp(KP.RIGHT_HIP, bank.rHip);

      const shoulderY = (lShoulder.y + rShoulder.y) / 2;
      const hipY =
        lHip.score > 0.2 || rHip.score > 0.2
          ? (lHip.y + rHip.y) / 2
          : shoulderY + 0.22;
      const shoulderWidth = Math.max(0.055, Math.abs(lShoulder.x - rShoulder.x));
      const torsoLen = Math.max(0.11, Math.min(0.45, Math.abs(hipY - shoulderY)));

      // Anti-occlusion faceCenter per Section 2.3:
      // If nose.score >= 0.4 use nose; otherwise derive from shoulders + torsoLen
      const faceOccluded = nose.score < 0.4;
      const faceCenter = faceOccluded
        ? {
            x: (lShoulder.x + rShoulder.x) / 2,
            y: Math.max(0.08, shoulderY - torsoLen * 0.35),
          }
        : { x: nose.x, y: nose.y };

      return {
        laneId,
        isPresent: true,
        nose,
        faceCenter,
        faceOccluded,
        lShoulder,
        rShoulder,
        lElbow,
        rElbow,
        lWrist,
        rWrist,
        lHip,
        rHip,
        shoulderWidth,
        torsoLen,
        poseScore: candidate.pose.score ?? 0.6,
      };
    });

    return frames;
  }

  /**
   * Generates anatomically coherent simulated LanePoseFrame[4] from mouse input.
   * - Mouse automatically controls whichever lane the cursor is inside
   * - Holding Left Mouse simulates raising the physical right hand cleanly outside the face box
   * - Moving mouse across the lane face triggers ACT_FACE_SWIPE_SWITCH seamlessly
   * - In minigames, mouse drives the active right wrist directly (and left wrist mirrors slightly in Wash Dishes)
   */
  simulateFromMouse(
    input: MouseSimInput,
    phase: string,
    lockedLanes: boolean[],
    minigameId?: string
  ): LanePoseFrame[] {
    const frames: LanePoseFrame[] = [
      createEmptyLaneFrame(0),
      createEmptyLaneFrame(1),
      createEmptyLaneFrame(2),
      createEmptyLaneFrame(3),
    ];

    if (input.active) {
      this.lastMouseLane = laneIndexFromX(Math.max(0, Math.min(0.999, input.normX)));
    }

    const activeLane = this.lastMouseLane ?? 0;

    // Populate locked human lanes + current active mouse lane so multi-lane testing works smoothly
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const isMouseTarget = laneId === activeLane && input.active;
      const isAlreadyLocked = lockedLanes[laneId];

      if (!isMouseTarget && !isAlreadyLocked) {
        continue;
      }

      const laneCenterX = laneId * 0.25 + 0.125;
      const isJumpingSim =
        isMouseTarget &&
        phase === 'MINIGAME_PLAYING' &&
        minigameId === 'MG5_JUMP_MUD' &&
        (input.isLeftDown || Boolean(input.isSpaceDown) || input.normY < 0.36);

      const jumpShift = isJumpingSim ? -0.095 : 0;
      const shoulderY = 0.48 + jumpShift;
      const shoulderWidth = 0.115;
      const torsoLen = 0.23;
      const faceX = laneCenterX;
      const faceY = shoulderY - torsoLen * 0.38;

      // Mirrored screen convention:
      // Player facing camera => physical RIGHT shoulder appears on viewer's LEFT (smaller X),
      // physical LEFT shoulder appears on viewer's RIGHT (larger X)
      const rShoulder: Keypoint2D = {
        x: laneCenterX - shoulderWidth * 0.5,
        y: shoulderY,
        score: 0.95,
      };
      const lShoulder: Keypoint2D = {
        x: laneCenterX + shoulderWidth * 0.5,
        y: shoulderY,
        score: 0.95,
      };
      const rHip: Keypoint2D = {
        x: laneCenterX - shoulderWidth * 0.4,
        y: shoulderY + torsoLen,
        score: 0.92,
      };
      const lHip: Keypoint2D = {
        x: laneCenterX + shoulderWidth * 0.4,
        y: shoulderY + torsoLen,
        score: 0.92,
      };

      // Default relaxed wrists
      let rWristX = laneCenterX - shoulderWidth * 0.72;
      let rWristY = shoulderY + 0.16;
      let lWristX = laneCenterX + shoulderWidth * 0.72;
      let lWristY = shoulderY + 0.16;

      if (isMouseTarget) {
        if (phase === 'LOBBY_ROLE_SELECT' && input.isLeftDown) {
          // Hold left click => raise physical right hand clearly above right shoulder & outside face box!
          rWristX = laneCenterX - shoulderWidth * 0.95;
          rWristY = shoulderY - 0.17;
        } else {
          // Follow pointer directly with physical right wrist
          rWristX = input.normX;
          rWristY = input.normY;
          // In wash dishes, bring left hand along with a playful offset so dual-sponge wiping feels lush
          if (phase === 'MINIGAME_PLAYING') {
            const offset = 0.045;
            lWristX = Math.min(laneId * 0.25 + 0.235, Math.max(laneId * 0.25 + 0.015, input.normX + offset));
            lWristY = Math.min(0.95, Math.max(0.08, input.normY + 0.018));
          }
        }
      }

      // Simulate realistic nose occlusion if mouse wrist passes right over nose
      const distWristNose = Math.hypot(rWristX - faceX, rWristY - faceY);
      const faceOccluded = isMouseTarget && distWristNose < 0.032;

      const nose: Keypoint2D = {
        x: faceX,
        y: faceY,
        score: faceOccluded ? 0.15 : 0.96,
      };

      const derivedFaceCenter = faceOccluded
        ? {
            x: (lShoulder.x + rShoulder.x) / 2,
            y: shoulderY - torsoLen * 0.35,
          }
        : { x: nose.x, y: nose.y };

      const rElbow: Keypoint2D = {
        x: (rShoulder.x + rWristX) * 0.5 - 0.015,
        y: (rShoulder.y + rWristY) * 0.5 + 0.03,
        score: 0.9,
      };
      const lElbow: Keypoint2D = {
        x: (lShoulder.x + lWristX) * 0.5 + 0.015,
        y: (lShoulder.y + lWristY) * 0.5 + 0.03,
        score: 0.9,
      };

      frames[laneId] = {
        laneId,
        isPresent: true,
        nose,
        faceCenter: derivedFaceCenter,
        faceOccluded,
        lShoulder,
        rShoulder,
        lElbow,
        rElbow,
        lWrist: { x: lWristX, y: lWristY, score: 0.95 },
        rWrist: { x: rWristX, y: rWristY, score: 0.95 },
        lHip,
        rHip,
        shoulderWidth,
        torsoLen,
        poseScore: 0.95,
      };
    }

    return frames;
  }

  dispose(): void {
    this.detector?.dispose();
    this.detector = null;
  }
}
