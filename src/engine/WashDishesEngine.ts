import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawStar, drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

interface StainSpot {
  ox: number; // Offset relative to plate center (-1..1 normalized to plateRadius)
  oy: number;
  r: number;  // Relative radius
  hp: number; // 1 -> 0
  kind: 'mud' | 'jam';
  seed: number;
}

interface BubbleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface FlyingCleanPlate {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number; // 0..1
}

interface FloatingScore {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

interface LaneWashState {
  stains: StainSpot[];
  stackedCount: number;
  plateScale: number; // Pop-in animation 0..1
  cleanFlash: number;
  flyingPlates: FlyingCleanPlate[];
  aiPhase: number;
  aiHandX: number;
  aiHandY: number;
  bubbleCooldown: number;
}

function createStains(): StainSpot[] {
  const count = 6 + Math.floor(Math.random() * 2); // 6~7 stains per plate
  const stains: StainSpot[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const dist = 0.16 + Math.random() * 0.48;
    stains.push({
      ox: Math.cos(angle) * dist,
      oy: Math.sin(angle) * dist,
      r: 0.18 + Math.random() * 0.08,
      hp: 1,
      kind: i % 2 === 0 ? 'mud' : 'jam',
      seed: Math.random() * Math.PI * 2,
    });
  }
  return stains;
}

function createLaneState(): LaneWashState {
  return {
    stains: createStains(),
    stackedCount: 0,
    plateScale: 1,
    cleanFlash: 0,
    flyingPlates: [],
    aiPhase: Math.random() * Math.PI * 2,
    aiHandX: 0.5,
    aiHandY: 0.5,
    bubbleCooldown: 0,
  };
}

export class WashDishesEngine {
  private lanes: [LaneWashState, LaneWashState, LaneWashState, LaneWashState] = [
    createLaneState(),
    createLaneState(),
    createLaneState(),
    createLaneState(),
  ];
  private bubbles: BubbleParticle[] = [];
  private popups: FloatingScore[] = [];

  reset(): void {
    this.lanes = [
      createLaneState(),
      createLaneState(),
      createLaneState(),
      createLaneState(),
    ];
    this.bubbles = [];
    this.popups = [];
  }

  private getPlateAnchor(laneId: LaneId, player: PlayerSlot, w: number, h: number) {
    const laneW = w / 4;
    const cx = laneId * laneW + laneW * 0.5;
    // Dynamically anchored near calibrated shoulderY (Spec 4.4)
    const clampedY = Math.max(0.42, Math.min(0.62, player.calibration.shoulderY + 0.05));
    const cy = clampedY * h;
    const radius = Math.min(laneW * 0.34, h * 0.175);
    return { cx, cy, radius, laneW };
  }

  private spawnBubbles(x: number, y: number, count = 4): void {
    for (let i = 0; i < count; i++) {
      this.bubbles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 32,
        vx: (Math.random() - 0.5) * 95,
        vy: -55 - Math.random() * 110,
        r: 8 + Math.random() * 14,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.4,
        hue: 185 + Math.random() * 45,
      });
    }
  }

  update(
    dt: number,
    w: number,
    h: number,
    frames: LanePoseFrame[],
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[],
    onScore: (laneId: LaneId, points: number, plateDelta: number) => void
  ): void {
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const st = this.lanes[laneId];
      const player = players[laneId];
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      const { cx, cy, radius, laneW } = this.getPlateAnchor(laneId, player, w, h);

      st.plateScale = Math.min(1, st.plateScale + dt * 4.5);
      st.cleanFlash = Math.max(0, st.cleanFlash - dt * 2.4);
      st.bubbleCooldown = Math.max(0, st.bubbleCooldown - dt);

      // Collect active wiping cursors in pixel coordinates
      const activeSponges: Array<{ x: number; y: number; power: number }> = [];

      if (player.isAI) {
        // AI smoothly scrubs in figure-8 across active stains
        st.aiPhase += dt * (4.0 + (laneId % 2) * 0.7);
        const targetStain = st.stains.find((s) => s.hp > 0.05);
        const tx = targetStain ? cx + targetStain.ox * radius : cx;
        const ty = targetStain ? cy + targetStain.oy * radius : cy;
        const wx = tx + Math.cos(st.aiPhase * 2.2) * 36;
        const wy = ty + Math.sin(st.aiPhase * 3.1) * 28;
        st.aiHandX = wx;
        st.aiHandY = wy;
        activeSponges.push({ x: wx, y: wy, power: 1.05 });
      } else if (frame.isPresent) {
        if (snap.wipeActiveRight) {
          activeSponges.push({
            x: frame.rWrist.x * w,
            y: frame.rWrist.y * h,
            power: Math.min(2.8, snap.rightWrist.speed * 1.15),
          });
        }
        if (snap.wipeActiveLeft) {
          activeSponges.push({
            x: frame.lWrist.x * w,
            y: frame.lWrist.y * h,
            power: Math.min(2.8, snap.leftWrist.speed * 1.15),
          });
        }
      }

      // Apply wiping damage to colliding stains
      let scrubbedThisFrame = false;
      for (const sponge of activeSponges) {
        for (const stain of st.stains) {
          if (stain.hp <= 0) continue;
          const sx = cx + stain.ox * radius;
          const sy = cy + stain.oy * radius;
          const hitRadius = stain.r * radius + 54;
          if (Math.hypot(sponge.x - sx, sponge.y - sy) <= hitRadius) {
            stain.hp = Math.max(0, stain.hp - dt * 2.2 * sponge.power);
            scrubbedThisFrame = true;
            if (st.bubbleCooldown <= 0) {
              this.spawnBubbles(sx, sy, 3);
              if (!player.isAI) soundEngine.playBubblePop();
              st.bubbleCooldown = 0.13;
            }
          }
        }
      }

      if (scrubbedThisFrame) {
        // Check if entire plate is clean
        const remaining = st.stains.filter((s) => s.hp > 0.06).length;
        if (remaining === 0) {
          st.stackedCount += 1;
          st.cleanFlash = 1;
          st.plateScale = 0.25;
          st.stains = createStains();

          const stackX = laneId * laneW + laneW * 0.78;
          const stackY = h * 0.85 - Math.min(st.stackedCount, 14) * 9;
          st.flyingPlates.push({
            startX: cx,
            startY: cy,
            targetX: stackX,
            targetY: stackY,
            t: 0,
          });

          this.spawnBubbles(cx, cy, 12);
          this.popups.push({
            x: cx,
            y: cy - radius * 0.7,
            text: '✨ 闪亮 +25',
            life: 0,
            maxLife: 0.95,
            color: '#10B981',
          });

          onScore(laneId, 25, 1);
          if (!player.isAI) {
            soundEngine.playPlateStack();
          }
        }
      }

      // Advance flying clean plates
      for (let k = st.flyingPlates.length - 1; k >= 0; k--) {
        st.flyingPlates[k].t += dt * 2.6;
        if (st.flyingPlates[k].t >= 1) {
          st.flyingPlates.splice(k, 1);
        }
      }
    }

    // Update soap bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bubbles.splice(i, 1);
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.96;
    }

    // Update floating score popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.popups.splice(i, 1);
        continue;
      }
      p.y -= 54 * dt;
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timeSec: number,
    hasLiveVideo: boolean,
    frames: LanePoseFrame[],
    players: PlayerSlot[]
  ): void {
    // Translucent kitchen backdrop so weak video preview (opacity 0.15) can peek through cleanly
    ctx.save();
    ctx.globalAlpha = hasLiveVideo ? 0.84 : 1;
    drawStorybookBackground(ctx, w, h, 'kitchen', timeSec, false);
    ctx.restore();

    const laneW = w / 4;

    // Lane dividers
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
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
      const theme = LANE_THEMES[laneId];
      const { cx, cy, radius } = this.getPlateAnchor(laneId, player, w, h);

      // Draw stacked clean plates in bottom-right of lane
      const stackX = laneId * laneW + laneW * 0.78;
      const baseStackY = h * 0.88;
      const visiblePlates = Math.min(14, st.stackedCount);
      for (let p = 0; p < visiblePlates; p++) {
        const py = baseStackY - p * 9;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(stackX, py, 52, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Stack counter badge
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = theme.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(stackX - 42, baseStackY + 18, 84, 34, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 20px "Fredoka", "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`x${st.stackedCount}`, stackX, baseStackY + 35);
      ctx.restore();

      // Draw main ceramic plate
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(st.plateScale, st.plateScale);

      // Soft shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 14, radius * 1.02, 0, Math.PI * 2);
      ctx.fill();

      // Outer rim
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = theme.color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner rim circle
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Dirty stains
      for (const stain of st.stains) {
        if (stain.hp <= 0.03) continue;
        const sx = stain.ox * radius;
        const sy = stain.oy * radius;
        const sr = stain.r * radius * (0.5 + 0.5 * stain.hp);
        ctx.save();
        ctx.globalAlpha = Math.min(0.92, stain.hp);
        ctx.translate(sx, sy);
        ctx.rotate(stain.seed);
        ctx.fillStyle = stain.kind === 'mud' ? '#92400E' : '#BE123C';
        ctx.beginPath();
        ctx.ellipse(0, 0, sr * 1.15, sr * 0.85, 0, 0, Math.PI * 2);
        ctx.ellipse(sr * 0.55, sr * 0.35, sr * 0.5, sr * 0.42, 0.4, 0, Math.PI * 2);
        ctx.ellipse(-sr * 0.5, -sr * 0.25, sr * 0.46, sr * 0.38, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Clean sparkle ring when newly scrubbed
      if (st.cleanFlash > 0) {
        ctx.save();
        ctx.globalAlpha = st.cleanFlash;
        drawStar(ctx, -radius * 0.55, -radius * 0.5, 22, 9, 4, '#FDE047', '#FFFFFF');
        drawStar(ctx, radius * 0.55, radius * 0.35, 18, 7, 4, '#38BDF8', '#FFFFFF');
        ctx.restore();
      }
      ctx.restore();

      // Flying clean plates
      for (const fp of st.flyingPlates) {
        const u = Math.min(1, fp.t);
        const px = fp.startX + (fp.targetX - fp.startX) * u;
        const py = fp.startY + (fp.targetY - fp.startY) * u - Math.sin(u * Math.PI) * 140;
        const sc = 1 - u * 0.58;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(sc, sc);
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw yellow foamy sponge cursors
      if (player.isAI) {
        this.drawSpongeCursor(ctx, st.aiHandX, st.aiHandY, timeSec);
      } else if (frame.isPresent) {
        if (frame.lWrist.score >= 0.22) {
          this.drawSpongeCursor(ctx, frame.lWrist.x * w, frame.lWrist.y * h, timeSec);
        }
        if (frame.rWrist.score >= 0.22) {
          this.drawSpongeCursor(ctx, frame.rWrist.x * w, frame.rWrist.y * h, timeSec + 1.2);
        }
      }
    }

    // Soap bubbles
    for (const b of this.bubbles) {
      const alpha = 1 - b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = `hsla(${b.hue}, 90%, 82%, 0.55)`;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (const p of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.font = '700 32px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  private drawSpongeCursor(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    timeSec: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(timeSec * 8) * 0.12);

    // Green scrub top
    ctx.fillStyle = '#22C55E';
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-34, -28, 68, 16, 8);
    ctx.fill();
    ctx.stroke();

    // Yellow porous sponge body
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-34, -14, 68, 40, 12);
    ctx.fill();
    ctx.stroke();

    // Cute sponge pores
    ctx.fillStyle = '#EAB308';
    [
      [-16, 0, 4.5],
      [4, -3, 3.5],
      [18, 6, 4.5],
      [-6, 13, 3.8],
      [11, 16, 3],
    ].forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }
}
