export type LaneId = 0 | 1 | 2 | 3;

export type CharacterId =
  | 'peppa'
  | 'george'
  | 'mummy'
  | 'daddy'
  | 'suzy'
  | 'pedro'
  | 'rebecca'
  | 'danny'
  | 'candy'
  | 'emily'
  | 'zoe'
  | 'grandpa'
  | 'ai_teddy'
  | 'ai_dino';

export type SelectableCharacterId =
  | 'peppa'
  | 'george'
  | 'mummy'
  | 'daddy'
  | 'suzy'
  | 'pedro'
  | 'rebecca'
  | 'danny'
  | 'candy'
  | 'emily'
  | 'zoe'
  | 'grandpa';

export type GamePhase =
  | 'BOOT_CAMERA'
  | 'LOBBY_ROLE_SELECT'
  | 'MINIGAME_TUTORIAL'
  | 'MINIGAME_PLAYING'
  | 'ROUND_RANKING'
  | 'FINALE_PHOTOBOOTH'
  | 'FINAL_VICTORY';

export type MinigameId =
  | 'MG1_WASH_DISHES'
  | 'MG2_MAKE_PANCAKE'
  | 'MG3_CUT_FRUIT'
  | 'MG4_EAT_DINNER'
  | 'MG5_JUMP_MUD'
  | 'MG6_FIREWORKS';

export interface Keypoint2D {
  x: number; // Mirrored normalized [0, 1]
  y: number; // Normalized [0, 1], top=0 bottom=1
  score: number;
}

export interface HeightCalibration {
  shoulderY: number;
  shoulderWidth: number;
  torsoLen: number;
  hipBaseY: number;
}

export interface LanePoseFrame {
  laneId: LaneId;
  isPresent: boolean;
  nose: Keypoint2D;
  faceCenter: { x: number; y: number }; // Anti-occlusion face center
  faceOccluded: boolean;
  lShoulder: Keypoint2D;
  rShoulder: Keypoint2D;
  lElbow: Keypoint2D;
  rElbow: Keypoint2D;
  lWrist: Keypoint2D;
  rWrist: Keypoint2D;
  lHip: Keypoint2D;
  rHip: Keypoint2D;
  shoulderWidth: number;
  torsoLen: number;
  poseScore: number;
}

export interface PlayerSlot {
  laneId: LaneId;
  isPresent: boolean;
  isAI: boolean;
  characterIndex: number; // Index into SELECTABLE_CHARACTERS (0..5)
  characterId: CharacterId;
  isLocked: boolean;
  confirmProgress: number; // 0..1
  calibration: HeightCalibration;
  roundScore: number;
  totalScore: number;
  roundStat: number; // e.g., stacked plates, fruits sliced, fireworks lit
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  shortName: string;
  tagline: string;
  skinColor: string;
  outlineColor: string;
  outfitColor: string;
  cheekColor: string;
  accentColor: string;
  maskLabel: string;
}

export interface LaneTheme {
  laneId: LaneId;
  label: string;
  color: string;
  softBg: string;
  border: string;
  badgeText: string;
}

export interface MinigameMeta {
  id: MinigameId;
  roundNumber: number;
  title: string;
  shortTitle: string;
  instruction: string;
  gestureHint: string;
  durationSec: number;
  unitLabel: string;
  titlesByRank: [string, string, string, string];
}
