import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawStar, drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

interface FireworkRocket {
  laneId: LaneId;
  x: number;
  y: number;
  targetY: number;
  vy: number;
  color: string;
  isPeppaMega: boolean;
  isAI: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  gravityScale: number;
}

interface FloatingBanner {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const FIREWORK_COLORS = ['#FF6B9D', '#FACC15', '#38BDF8', '#34D399', '#FB923C', '#C084FC'];

export class FireworksEngine {
  private rockets: FireworkRocket[] = [];
  private sparks: SparkParticle[] = [];
  private banners: FloatingBanner[] = [];
  private laneLaunchCount: [number, number, number, number] = [0, 0, 0, 0];
  private aiTimers: [number, number, number, number] = [1.4, 2.0, 1.7, 2.3];
  private tubeRecoil: [number, number, number, number] = [0, 0, 0, 0];

  reset(): void {
    this.rockets = [];
    this.sparks = [];
    this.banners = [];
    this.laneLaunchCount = [0, 0, 0, 0];
    this.aiTimers = [1.2, 1.8, 1.5, 2.1];
    this.tubeRecoil = [0, 0, 0, 0];
  }

  /** Returns normalized [0,1] fuse collision box for ActionDetector ACT_LIGHT_FIREWORK */
  getFuseBoxNormalized(laneId: LaneId): { x: number; y: number; w: number; h: number } {
    const laneLeft = laneId * 0.25;
    return {
      x: laneLeft + 0.04,
      y: 0.66,
      w: 0.17,
      h: 0.24,
    };
  }

  private launchFirework(
    laneId: LaneId,
    w: number,
    h: number,
    isAI: boolean,
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    const laneW = w / 4;
    const cx = laneId * laneW + laneW * 0.5;
    this.laneLaunchCount[laneId] += 1;
    this.tubeRecoil[laneId] = 1;

    // Every 3rd firework is a spectacular Peppa Pig Silhouette Mega-Firework!
    const isPeppaMega = this.laneLaunchCount[laneId] % 3 === 0;
    const color = FIREWORK_COLORS[(this.laneLaunchCount[laneId] + laneId) % FIREWORK_COLORS.length];

    this.rockets.push({
      laneId,
      x: cx + (Math.random() - 0.5) * 32,
      y: h * 0.77,
      targetY: h * (isPeppaMega ? 0.28 : 0.22 + Math.random() * 0.18),
      vy: -(h * 0.88),
      color,
      isPeppaMega,
      isAI,
    });

    // Fuse ignition burst at tube
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      this.sparks.push({
        x: cx,
        y: h * 0.79,
        vx: Math.cos(a) * (70 + Math.random() * 110),
        vy: Math.sin(a) * (70 + Math.random() * 110) - 40,
        r: 4 + Math.random() * 4,
        color: '#FEF08A',
        life: 0,
        maxLife: 0.4,
        gravityScale: 0.5,
      });
    }

    const pts = isPeppaMega ? 40 : 20;
    onScore(laneId, pts, 1);
    if (!isAI) soundEngine.playFireworkLaunch();
  }

  private explodeRocket(r: FireworkRocket): void {
    if (!r.isAI) soundEngine.playFireworkBoom(r.isPeppaMega);

    if (r.isPeppaMega) {
      // Draw a shimmering Peppa Pig head silhouette made of glowing pink & gold sparks!
      const pts: Array<{ dx: number; dy: number; c: string }> = [];
      // Main head circle
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        pts.push({ dx: Math.cos(a) * 115, dy: Math.sin(a) * 105, c: '#FF6B9D' });
      }
      // Left & right pig ears
      [-48, 48].forEach((ex) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          pts.push({ dx: ex + Math.cos(a) * 24, dy: -128 + Math.sin(a) * 42, c: '#FFB3C9' });
        }
      });
      // Cute snout oval
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        pts.push({ dx: Math.cos(a) * 42, dy: 12 + Math.sin(a) * 26, c: '#FDE047' });
      }
      // Two bright eyes
      pts.push({ dx: -36, dy: -26, c: '#FFFFFF' }, { dx: 36, dy: -26, c: '#FFFFFF' });

      pts.forEach((p) => {
        this.sparks.push({
          x: r.x,
          y: r.y,
          vx: p.dx * 1.45,
          vy: p.dy * 1.45,
          r: 6.5,
          color: p.c,
          life: 0,
          maxLife: 1.35,
          gravityScale: 0.08,
        });
      });

      this.banners.push({
        x: r.x,
        y: r.y - 110,
        text: '🐷 佩奇超级烟花 +40！',
        color: '#FDE047',
        life: 0,
        maxLife: 1.3,
      });
      return;
    }

    // Standard multi-ring colorful festival bloom
    const ringCount = 44;
    const secondary = FIREWORK_COLORS[(FIREWORK_COLORS.indexOf(r.color) + 2) % FIREWORK_COLORS.length];
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const isOuter = i % 2 === 0;
      const sp = isOuter ? 170 + Math.random() * 80 : 95 + Math.random() * 45;
      this.sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: isOuter ? 5.5 : 4,
        color: isOuter ? r.color : secondary,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.35,
        gravityScale: 0.32,
      });
    }

    this.banners.push({
      x: r.x,
      y: r.y - 45,
      text: '🎆 +20',
      color: '#FDE047',
      life: 0,
      maxLife: 0.9,
    });
  }

  update(
    dt: number,
    w: number,
    h: number,
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[],
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      this.tubeRecoil[laneId] = Math.max(0, this.tubeRecoil[laneId] - dt * 4);

      if (players[laneId].isAI) {
        this.aiTimers[laneId] -= dt;
        if (this.aiTimers[laneId] <= 0) {
          this.launchFirework(laneId, w, h, true, onScore);
          this.aiTimers[laneId] = 2.0 + Math.random() * 1.3;
        }
      } else if (snapshots[laneId].fireworkLit) {
        this.launchFirework(laneId, w, h, false, onScore);
      }
    }

    // Update ascending rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.y += r.vy * dt;
      // Trail spark
      this.sparks.push({
        x: r.x + (Math.random() - 0.5) * 6,
        y: r.y + 14,
        vx: (Math.random() - 0.5) * 35,
        vy: 50 + Math.random() * 40,
        r: 3.5,
        color: '#FDE047',
        life: 0,
        maxLife: 0.25,
        gravityScale: 0.1,
      });

      if (r.y <= r.targetY) {
        this.explodeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    // Update explosion sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.965;
      s.vy = s.vy * 0.965 + 220 * s.gravityScale * dt;
    }

    // Floating score banners
    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.banners.splice(i, 1);
        continue;
      }
      b.y -= 42 * dt;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeSec: number,
    hasLiveVideo: boolean,
    frames: LanePoseFrame[],
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[]
  ): void {
    ctx.save();
    ctx.globalAlpha = hasLiveVideo ? 0.88 : 1;
    drawStorybookBackground(ctx, w, h, 'night', timeSec, false);
    ctx.restore();

    const laneW = w / 4;

    // Subtle starry lane dividers
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 12]);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * laneW, 92);
      ctx.lineTo(i * laneW, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Per-lane launcher tube, fuse hitbox, and curved downward guide arrow
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const cx = laneId * laneW + laneW * 0.5;
      const theme = LANE_THEMES[laneId];
      const snap = snapshots[laneId];
      const player = players[laneId];
      const isArmed = !player.isAI && (snap.fireworkArmedLeft || snap.fireworkArmedRight);

      // Curved downward swipe guidance arrow (Spec 4.4 MG6)
      if (!player.isAI) {
        ctx.save();
        const arrowColor = isArmed ? '#FACC15' : 'rgba(255, 255, 255, 0.42)';
        ctx.strokeStyle = arrowColor;
        ctx.lineWidth = isArmed ? 8 : 5;
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -timeSec * 80;
        ctx.beginPath();
        ctx.moveTo(cx + 42, h * 0.34);
        ctx.quadraticCurveTo(cx + 88, h * 0.54, cx + 16, h * 0.72);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead pointing into fuse
        ctx.fillStyle = arrowColor;
        ctx.beginPath();
        ctx.moveTo(cx + 12, h * 0.74);
        ctx.lineTo(cx + 34, h * 0.71);
        ctx.lineTo(cx + 18, h * 0.69);
        ctx.closePath();
        ctx.fill();

        // Compact stage hint text
        ctx.font = '700 20px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isArmed ? '#FEF08A' : 'rgba(226, 232, 240, 0.85)';
        ctx.fillText(isArmed ? '往下划点火！🔥' : '先举高手 ✋', cx, h * 0.64);
        ctx.restore();
      }

      // Fuse box glow
      const fb = this.getFuseBoxNormalized(laneId);
      ctx.save();
      ctx.fillStyle = isArmed ? 'rgba(250, 204, 21, 0.24)' : 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = isArmed ? '#FACC15' : 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = isArmed ? 4 : 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.roundRect(fb.x * w, fb.y * h, fb.w * w, fb.h * h, 24);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Colorful firework launcher tube
      const recoilY = this.tubeRecoil[laneId] * 18;
      const tubeY = h * 0.78 + recoilY;
      ctx.save();
      ctx.translate(cx, tubeY);
      // Tube body
      ctx.fillStyle = theme.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-28, 0, 56, 110, 12);
      ctx.fill();
      ctx.stroke();

      // Festive diagonal stripes
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-26, 22, 52, 14);
      ctx.fillRect(-26, 56, 52, 14);

      // Fuse cord curving out with twinkling spark
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(26, 26);
      ctx.quadraticCurveTo(56, 10, 52, -10);
      ctx.stroke();

      const sparkSize = 10 + 4 * Math.sin(timeSec * 18 + laneId);
      drawStar(ctx, 52, -12, sparkSize, sparkSize * 0.45, 5, '#FEF08A', '#FB923C');
      ctx.restore();

      // Sparkler wand cursors on human wrists
      if (!player.isAI && frames[laneId].isPresent) {
        [frames[laneId].lWrist, frames[laneId].rWrist].forEach((kp) => {
          if (kp.score < 0.22) return;
          const wx = kp.x * w;
          const wy = kp.y * h;
          ctx.save();
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(wx - 14, wy + 22);
          ctx.lineTo(wx, wy);
          ctx.stroke();
          drawStar(
            ctx,
            wx,
            wy,
            isArmed ? 22 : 15,
            isArmed ? 9 : 6,
            6,
            isArmed ? '#FEF08A' : '#FFFFFF',
            '#FB923C'
          );
          ctx.restore();
        });
      }
    }

    // Rockets
    for (const r of this.rockets) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.fillStyle = r.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(13, 8);
      ctx.lineTo(-13, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Glowing sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score banners
    for (const b of this.banners) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.font = '700 32px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0F172A';
      ctx.strokeText(b.text, b.x, b.y);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, b.x, b.y);
      ctx.restore();
    }
  }
}
