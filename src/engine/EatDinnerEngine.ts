import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawCartoonCharacterBust, drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

interface MunchParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  emoji: string;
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

const DISHES = [
  { name: '意大利面', emoji: '🍝', points: 15 },
  { name: '水果蛋糕', emoji: '🍰', points: 20 },
  { name: '黄金松饼', emoji: '🥞', points: 15 },
  { name: '草莓布丁', emoji: '🍮', points: 20 },
];

interface LaneEatState {
  dishIdx: number;
  munchFlash: number;
  aiPhase: number;
  aiJustAte: boolean;
}

function createLaneState(laneId: LaneId): LaneEatState {
  return {
    dishIdx: laneId % DISHES.length,
    munchFlash: 0,
    aiPhase: laneId * 1.1,
    aiJustAte: false,
  };
}

export class EatDinnerEngine {
  private lanes: [LaneEatState, LaneEatState, LaneEatState, LaneEatState] = [
    createLaneState(0),
    createLaneState(1),
    createLaneState(2),
    createLaneState(3),
  ];
  private particles: MunchParticle[] = [];
  private banners: FloatingBanner[] = [];

  reset(): void {
    this.lanes = [
      createLaneState(0),
      createLaneState(1),
      createLaneState(2),
      createLaneState(3),
    ];
    this.particles = [];
    this.banners = [];
  }

  private triggerBite(
    laneId: LaneId,
    mx: number,
    my: number,
    isAI: boolean,
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    const st = this.lanes[laneId];
    const dish = DISHES[st.dishIdx];
    st.munchFlash = 1;
    st.dishIdx = (st.dishIdx + 1) % DISHES.length;

    const icons = ['💖', '✨', '😋', dish.emoji];
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 140;
      this.particles.push({
        x: mx,
        y: my,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        emoji: icons[k % icons.length],
        life: 0,
        maxLife: 0.75,
      });
    }

    this.banners.push({
      x: mx,
      y: my - 56,
      text: `+${dish.points} 真香！😋`,
      color: '#E11D48',
      life: 0,
      maxLife: 0.9,
    });

    onScore(laneId, dish.points, 1);
    if (!isAI) soundEngine.playMunchYummy();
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
    const laneW = w / 4;

    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const st = this.lanes[laneId];
      const player = players[laneId];
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      st.munchFlash = Math.max(0, st.munchFlash - dt * 3);

      if (player.isAI) {
        st.aiPhase += dt * (2.6 + (laneId % 2) * 0.45);
        const wave = Math.sin(st.aiPhase);
        if (wave > 0.92 && !st.aiJustAte) {
          st.aiJustAte = true;
          this.triggerBite(laneId, laneId * laneW + laneW * 0.5, h * 0.42, true, onScore);
        } else if (wave < -0.5) {
          st.aiJustAte = false;
        }
      } else if (frame.isPresent && snap.eatTriggered) {
        this.triggerBite(
          laneId,
          frame.faceCenter.x * w,
          frame.faceCenter.y * h,
          false,
          onScore
        );
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.banners.splice(i, 1);
        continue;
      }
      b.y -= 50 * dt;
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
    players: PlayerSlot[],
    duplicateBows: boolean[]
  ): void {
    // Spec 4.1: Keep live camera clearly visible during Eat Dinner so kids see themselves eating!
    if (!hasLiveVideo) {
      drawStorybookBackground(ctx, w, h, 'dining', timeSec, false);
    }

    const laneW = w / 4;

    // Red-and-white checkered dining table runner along bottom foreground
    ctx.save();
    const tableY = h * 0.75;
    const cell = 38;
    for (let y = tableY; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const isRed = (Math.floor((x) / cell) + Math.floor((y - tableY) / cell)) % 2 === 0;
        ctx.fillStyle = isRed ? '#FB7185' : '#FFFDF6';
        ctx.fillRect(x, y, cell, cell);
      }
    }
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(0, tableY, w, 10);
    ctx.restore();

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
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      const theme = LANE_THEMES[laneId];
      const dish = DISHES[st.dishIdx];
      const cx = laneId * laneW + laneW * 0.5;

      // Face mouth target coordinates
      const fx = !player.isAI && frame.isPresent ? frame.faceCenter.x * w : cx;
      const fy = !player.isAI && frame.isPresent ? frame.faceCenter.y * h : h * 0.41;

      // In simulated mode or AI lanes, draw the cute cartoon character sitting at the table
      if (!hasLiveVideo || player.isAI) {
        drawCartoonCharacterBust(
          ctx,
          fx,
          fy + 18,
          68,
          player.characterId,
          duplicateBows[laneId],
          theme.color
        );
      }

      // Glowing "Open Mouth Target Ring" at faceCenter (Spec 4.4 MG4)
      const hasFoodReady = !player.isAI && (snap.eatReadyLeft || snap.eatReadyRight);
      const pulse = 1 + 0.08 * Math.sin(timeSec * 8 + laneId);
      const ringR = (hasFoodReady ? 58 : 44) * (1 + st.munchFlash * 0.25) * pulse;
      ctx.save();
      ctx.strokeStyle = hasFoodReady ? '#10B981' : '#FACC15';
      ctx.fillStyle = hasFoodReady ? 'rgba(16, 185, 129, 0.16)' : 'rgba(250, 204, 21, 0.12)';
      ctx.lineWidth = hasFoodReady ? 6 : 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(fx, fy + 16, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '700 20px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FFFFFF';
      const mouthHint = hasFoodReady ? '啊呜！送到嘴边 😋' : '先往下叉美食 🍴';
      ctx.strokeText(mouthHint, fx, fy - ringR - 8);
      ctx.fillStyle = hasFoodReady ? '#047857' : '#B45309';
      ctx.fillText(mouthHint, fx, fy - ringR - 8);
      ctx.restore();

      // Dinner plate on the checkered table
      const plateY = h * 0.85;
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = theme.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(cx, plateY, 118, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '74px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dish.emoji, cx, plateY - 12);
      ctx.restore();

      // Fork cursors (with food visibly speared when eatReady!)
      if (player.isAI) {
        const lift = (Math.sin(st.aiPhase) + 1) * 0.5; // 0 = plate, 1 = mouth
        const fyFork = plateY - lift * (plateY - (fy + 16));
        this.drawFork(ctx, cx + 24, fyFork, lift > 0.2 ? dish.emoji : null);
      } else if (frame.isPresent) {
        if (frame.rWrist.score >= 0.22) {
          this.drawFork(
            ctx,
            frame.rWrist.x * w,
            frame.rWrist.y * h,
            snap.eatReadyRight ? dish.emoji : null
          );
        }
        if (frame.lWrist.score >= 0.22) {
          this.drawFork(
            ctx,
            frame.lWrist.x * w,
            frame.lWrist.y * h,
            snap.eatReadyLeft ? dish.emoji : null
          );
        }
      }
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.emoji, p.x, p.y);
      ctx.restore();
    }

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

  private drawFork(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    foodEmoji: string | null
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.25);

    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    // Handle
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 54, 6);
    ctx.fill();
    ctx.stroke();
    // Prongs
    [-11, 0, 11].forEach((px) => {
      ctx.beginPath();
      ctx.roundRect(px - 3, -34, 6, 36, 3);
      ctx.fill();
      ctx.stroke();
    });

    if (foodEmoji) {
      ctx.font = '44px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(foodEmoji, 0, -24);
    }
    ctx.restore();
  }
}
