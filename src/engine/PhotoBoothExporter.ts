import { LANE_THEMES } from '../constants/characters';
import {
  drawARMask,
  drawCartoonCharacterBust,
  drawPhotoFrameOverlay,
  drawStorybookBackground,
} from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';

export function computeDuplicateBowFlags(players: PlayerSlot[]): boolean[] {
  const seen = new Set<string>();
  return players.map((p) => {
    if (seen.has(p.characterId)) return true;
    seen.add(p.characterId);
    return false;
  });
}

export function renderPhotoBoothScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  hasLiveVideo: boolean,
  frames: LanePoseFrame[],
  players: PlayerSlot[],
  videoEl?: HTMLVideoElement | null,
  includeVideoInCanvas = false
): void {
  const duplicateBows = computeDuplicateBowFlags(players);

  if (includeVideoInCanvas && hasLiveVideo && videoEl && videoEl.readyState >= 2) {
    // Draw mirrored webcam frame with cover crop onto offscreen 1920x1080 canvas
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);

    const vw = videoEl.videoWidth || w;
    const vh = videoEl.videoHeight || h;
    const scale = Math.max(w / vw, h / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.drawImage(videoEl, dx, dy, dw, dh);
    ctx.restore();
  } else if (!hasLiveVideo) {
    drawStorybookBackground(ctx, w, h, 'podium', timeSec, false);
  }

  // Draw AR headpieces for live humans (or full cute character busts for AI / simulated mode)
  const laneW = w / 4;
  for (let i = 0; i < 4; i++) {
    const laneId = i as LaneId;
    const player = players[laneId];
    const frame = frames[laneId];
    const theme = LANE_THEMES[laneId];

    const fx = frame.isPresent && !player.isAI ? frame.faceCenter.x * w : (laneId + 0.5) * laneW;
    const fy = frame.isPresent && !player.isAI ? frame.faceCenter.y * h : h * 0.48;
    const radius = Math.max(
      60,
      Math.min(125, (frame.isPresent ? frame.shoulderWidth : 0.12) * w * 0.45)
    );

    if (hasLiveVideo && frame.isPresent && !player.isAI) {
      drawARMask(
        ctx,
        fx,
        fy,
        radius,
        player.characterId,
        duplicateBows[laneId],
        theme.color
      );
    } else {
      // Draw adorable cartoon character bust for AI teammates or mouse-sim players
      const hopY = Math.sin(timeSec * 4 + laneId) * 8;
      drawCartoonCharacterBust(
        ctx,
        fx,
        fy + 30 + hopY,
        radius * 0.95,
        player.characterId,
        duplicateBows[laneId],
        theme.color
      );
    }
  }

  // Draw festive storybook photo frame overlay
  drawPhotoFrameOverlay(ctx, w, h);
}

/**
 * Composites high-resolution PNG photo (up to 4K 3840x2160 on HiDPI/4K/8K displays)
 * combining mirrored video (if live) + AR masks + festive frame.
 */
export function captureCompositePhoto(
  videoEl: HTMLVideoElement | null,
  hasLiveVideo: boolean,
  frames: LanePoseFrame[],
  players: PlayerSlot[],
  timeSec: number
): string {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const screenW = typeof window !== 'undefined' ? window.innerWidth * dpr : 1920;
  const scale = screenW >= 2560 ? 2 : 1; // 3840x2160 on 4K/8K/Retina, 1920x1080 on FHD

  const offscreen = document.createElement('canvas');
  offscreen.width = 1920 * scale;
  offscreen.height = 1080 * scale;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return '';

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  renderPhotoBoothScene(
    ctx,
    1920,
    1080,
    timeSec,
    hasLiveVideo,
    frames,
    players,
    videoEl,
    true
  );

  return offscreen.toDataURL('image/png');
}
