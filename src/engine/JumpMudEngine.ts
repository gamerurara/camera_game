import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawCartoonCharacterBust, drawStar, drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

interface MudSplash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingBanner {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface LaneMudState {
  isGolden: boolean;
  puddleTimer: number;
  ripple: number;
  charJumpHeight: number; // 0..1 visual jump arc
  charJumpVy: number;
  squash: number; // landing squish feedback
  aiTimer: number;
}

function createLaneState(laneId: LaneId): LaneMudState {
  return {
    isGolden: laneId === 1,
    puddleTimer: 3.5 + laneId * 0.8,
    ripple: 0,
    charJumpHeight: 0,
    charJumpVy: 0,
    squash: 0,
    aiTimer: 0.9 + laneId * 0.35,
  };
}

export class JumpMudEngine {
  private lanes: [LaneMudState, LaneMudState, LaneMudState, LaneMudState] = [
    createLaneState(0),
    createLaneState(1),
    createLaneState(2),
    createLaneState(3),
  ];
  private splashes: MudSplash[] = [];
  private banners: FloatingBanner[] = [];

  reset(): void {
    this.lanes = [
      createLaneState(0),
      createLaneState(1),
      createLaneState(2),
      createLaneState(3),
    ];
    this.splashes = [];
    this.banners = [];
  }

  private triggerSplash(
    laneId: LaneId,
    w: number,
    h: number,
    isAI: boolean,
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    const st = this.lanes[laneId];
    const laneW = w / 4;
    const cx = laneId * laneW + laneW * 0.5;
    const py = h * 0.83;

    st.charJumpHeight = 0.05;
    st.charJumpVy = 3.6;
    st.ripple = 1;
    st.squash = 1;

    const pts = st.isGolden ? 30 : 10;
    const palette = st.isGolden
      ? ['#FACC15', '#FEF08A', '#F59E0B', '#FFFFFF']
      : ['#92400E', '#78350F', '#B45309', '#D97706'];

    for (let k = 0; k < (st.isGolden ? 26 : 16); k++) {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const sp = 140 + Math.random() * 290;
      this.splashes.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: py - 8,
        vx: Math.cos(angle) * sp,
        vy: Math.sin(angle) * sp,
        r: 7 + Math.random() * 11,
        color: palette[k % palette.length],
        life: 0,
        maxLife: 0.65 + Math.random() * 0.3,
      });
    }

    this.banners.push({
      x: cx,
      y: h * 0.44,
      text: st.isGolden ? '✨ 金色泥坑 +30！' : '💦 咕叽 +10！',
      color: st.isGolden ? '#D97706' : '#78350F',
      life: 0,
      maxLife: 0.95,
    });

    onScore(laneId, pts, 1);
    if (!isAI) soundEngine.playMudSquelch(st.isGolden);

    // Refresh puddle color occasionally after golden hit
    if (st.isGolden) {
      st.isGolden = false;
      st.puddleTimer = 3.2 + Math.random() * 2.2;
    }
  }

  update(
    dt: number,
    w: number,
    h: number,
    frames: LanePoseFrame[],
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[],
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const st = this.lanes[laneId];
      const player = players[laneId];
      const frame = frames[laneId];
      const snap = snapshots[laneId];

      st.ripple = Math.max(0, st.ripple - dt * 2.4);
      st.squash = Math.max(0, st.squash - dt * 4.2);

      // Periodically spawn golden shiny mud puddle (+30)
      st.puddleTimer -= dt;
      if (st.puddleTimer <= 0) {
        st.isGolden = Math.random() < 0.45;
        st.puddleTimer = st.isGolden ? 3.8 : 2.6 + Math.random() * 1.8;
      }

      // Spring jump physics
      if (st.charJumpHeight > 0 || st.charJumpVy > 0) {
        st.charJumpHeight += st.charJumpVy * dt;
        st.charJumpVy -= 11.5 * dt;
        if (st.charJumpHeight <= 0) {
          st.charJumpHeight = 0;
          st.charJumpVy = 0;
          st.squash = 0.8;
        }
      }

      if (player.isAI) {
        st.aiTimer -= dt;
        if (st.aiTimer <= 0) {
          this.triggerSplash(laneId, w, h, true, onScore);
          st.aiTimer = st.isGolden ? 0.65 : 1.05 + Math.random() * 0.7;
        }
      } else if (frame.isPresent && snap.jumpTriggered) {
        this.triggerSplash(laneId, w, h, false, onScore);
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.splashes.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 880 * dt;
    }

    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.banners.splice(i, 1);
        continue;
      }
      b.y -= 54 * dt;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeSec: number,
    hasLiveVideo: boolean,
    mouseSimMode: boolean,
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[],
    duplicateBows: boolean[]
  ): void {
    ctx.save();
    ctx.globalAlpha = hasLiveVideo ? 0.85 : 1;
    drawStorybookBackground(ctx, w, h, 'mudyard', timeSec, false);
    ctx.restore();

    const laneW = w / 4;

    // Lane dividers
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * laneW, 92);
      ctx.lineTo(i * laneW, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const st = this.lanes[laneId];
      const player = players[laneId];
      const snap = snapshots[laneId];
      const theme = LANE_THEMES[laneId];
      const cx = laneId * laneW + laneW * 0.5;
      const puddleY = h * 0.83;

      // Muddy Puddle on the lush meadow
      ctx.save();
      const pxScale = 1 + st.ripple * 0.16;
      ctx.translate(cx, puddleY);
      ctx.scale(pxScale, 1 + st.ripple * 0.08);

      // Outer splash ring
      if (st.ripple > 0.05) {
        ctx.strokeStyle = st.isGolden ? '#FEF08A' : '#B45309';
        ctx.lineWidth = 5;
        ctx.globalAlpha = st.ripple;
        ctx.beginPath();
        ctx.ellipse(0, 0, 150 + (1 - st.ripple) * 40, 48 + (1 - st.ripple) * 18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Organic mud puddle blob
      ctx.fillStyle = st.isGolden ? '#FACC15' : '#854D0E';
      ctx.strokeStyle = st.isGolden ? '#CA8A04' : '#451A03';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 136, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glossy highlight
      ctx.fillStyle = st.isGolden ? 'rgba(255, 255, 255, 0.7)' : 'rgba(217, 119, 6, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-42, -12, 42, 11, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Sparkle stars on Golden Puddle
      if (st.isGolden) {
        const sPop = 14 + Math.sin(timeSec * 9 + laneId) * 4;
        drawStar(ctx, -95, -26, sPop, sPop * 0.45, 4, '#FEF08A', '#FFFFFF');
        drawStar(ctx, 98, -18, sPop * 0.85, sPop * 0.4, 4, '#FFFFFF', '#F59E0B');
      }
      ctx.restore();

      // Character figure bouncing in center of lane (live jumpLift + spring arc!)
      const liveLift = !player.isAI ? snap.jumpLift : 0;
      const totalLift = Math.max(st.charJumpHeight, liveLift * 0.9);
      const charY = puddleY - 195 - totalLift * 240;

      ctx.save();
      ctx.translate(cx, charY);
      const sx = 1 + st.squash * 0.12 - totalLift * 0.06;
      const sy = 1 - st.squash * 0.12 + totalLift * 0.08;
      ctx.scale(sx, sy);
      drawCartoonCharacterBust(
        ctx,
        0,
        0,
        78,
        player.characterId,
        duplicateBows[laneId],
        theme.color
      );
      ctx.restore();

      // Puddle label / simulation hint
      ctx.save();
      ctx.font = '700 20px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = st.isGolden ? '#B45309' : '#1E293B';
      const hint = st.isGolden
        ? '🌟 闪光金泥坑 +30！快跳！'
        : !player.isAI && mouseSimMode
        ? '左键 / 空格 / 鼠标上提起跳！'
        : '双脚起跳踩泥坑 +10';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(hint, cx, h * 0.94);
      ctx.fillText(hint, cx, h * 0.94);
      ctx.restore();
    }

    // Mud splash droplets
    for (const s of this.splashes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (const b of this.banners) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.font = '700 32px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(b.text, b.x, b.y);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, b.x, b.y);
      ctx.restore();
    }
  }
}
