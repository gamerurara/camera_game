import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawStar, drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

interface BatterBubble {
  x: number;
  y: number;
  vy: number;
  r: number;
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

interface LanePancakeState {
  // Phase 1: Stirring (first 15s)
  batterProgress: number; // 0..1 repeating bowl meter
  swirlAngle: number;
  stirSoundCd: number;
  // Phase 2: Flipping (last 15s)
  pancakeState: 'in_pan' | 'flying' | 'stuck_ceiling' | 'falling';
  pancakeY: number; // 0 = pan, 1 = ceiling
  pancakeVy: number;
  pancakeSpin: number;
  stuckTimer: number;
  panTilt: number;
  flipCount: number;
  aiTimer: number;
  aiPhase: number;
}

function createLaneState(): LanePancakeState {
  return {
    batterProgress: 0,
    swirlAngle: 0,
    stirSoundCd: 0,
    pancakeState: 'in_pan',
    pancakeY: 0,
    pancakeVy: 0,
    pancakeSpin: 0,
    stuckTimer: 0,
    panTilt: 0,
    flipCount: 0,
    aiTimer: 1.1 + Math.random() * 1.1,
    aiPhase: Math.random() * Math.PI * 2,
  };
}

export class MakePancakeEngine {
  private lanes: [LanePancakeState, LanePancakeState, LanePancakeState, LanePancakeState] = [
    createLaneState(),
    createLaneState(),
    createLaneState(),
    createLaneState(),
  ];
  private bubbles: BatterBubble[] = [];
  private banners: FloatingBanner[] = [];

  reset(): void {
    this.lanes = [
      createLaneState(),
      createLaneState(),
      createLaneState(),
      createLaneState(),
    ];
    this.bubbles = [];
    this.banners = [];
  }

  private spawnStirBubble(x: number, y: number): void {
    this.bubbles.push({
      x: x + (Math.random() - 0.5) * 90,
      y: y + (Math.random() - 0.5) * 40,
      vy: -45 - Math.random() * 65,
      r: 7 + Math.random() * 9,
      life: 0,
      maxLife: 0.7 + Math.random() * 0.35,
    });
  }

  update(
    dt: number,
    timerSec: number,
    w: number,
    h: number,
    frames: LanePoseFrame[],
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[],
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    const isStirPhase = timerSec > 15;
    const laneW = w / 4;

    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const st = this.lanes[laneId];
      const player = players[laneId];
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      const cx = laneId * laneW + laneW * 0.5;
      const bowlCy = h * 0.57;

      st.stirSoundCd = Math.max(0, st.stirSoundCd - dt);
      st.panTilt = Math.max(0, st.panTilt - dt * 3.5);

      if (isStirPhase) {
        // Phase 1: Accumulate wrist arc length inside the bowl area
        let arcAdded = 0;
        if (player.isAI) {
          st.aiPhase += dt * (4.6 + (laneId % 2) * 0.6);
          arcAdded = dt * 0.27;
        } else if (frame.isPresent) {
          const checkWrist = (wm: LaneDetectorSnapshot['rightWrist']) => {
            if (!wm.active) return 0;
            const wx = wm.currX * w;
            const wy = wm.currY * h;
            if (Math.hypot(wx - cx, wy - bowlCy) < laneW * 0.44) {
              return Math.hypot(wm.currX - wm.prevX, wm.currY - wm.prevY);
            }
            return 0;
          };
          arcAdded = checkWrist(snap.rightWrist) + checkWrist(snap.leftWrist);
        }

        if (arcAdded > 0.002) {
          st.swirlAngle += arcAdded * 16;
          st.batterProgress += arcAdded * 0.42;

          if (st.stirSoundCd <= 0) {
            this.spawnStirBubble(cx, bowlCy - 20);
            if (!player.isAI) soundEngine.playBubblePop();
            st.stirSoundCd = 0.16;
          }

          if (st.batterProgress >= 1) {
            st.batterProgress -= 1;
            st.flipCount += 1;
            onScore(laneId, 20, 1);
            this.banners.push({
              x: cx,
              y: bowlCy - 120,
              text: '🥣 香滑面糊 +20！',
              color: '#EA580C',
              life: 0,
              maxLife: 0.95,
            });
            if (!player.isAI) soundEngine.playPlateStack();
          }
        }
      } else {
        // Phase 2: Flipping pancakes (and classic ceiling splat Easter egg!)
        if (st.pancakeState === 'in_pan') {
          let triggerFlip = false;
          let triggerCeiling = false;

          if (player.isAI) {
            st.aiTimer -= dt;
            if (st.aiTimer <= 0) {
              triggerFlip = true;
              triggerCeiling = Math.random() < 0.28;
              st.aiTimer = 1.9 + Math.random() * 1.1;
            }
          } else if (frame.isPresent && snap.flipTriggered) {
            triggerFlip = true;
            triggerCeiling = snap.ceilingSplatTriggered;
          }

          if (triggerFlip) {
            st.panTilt = 1;
            if (triggerCeiling) {
              st.pancakeState = 'flying';
              st.pancakeY = 0.04;
              st.pancakeVy = 3.2; // Rocket straight to the ceiling!
              st.pancakeSpin = 0;
              if (!player.isAI) soundEngine.playPanWhoosh();
            } else {
              st.pancakeState = 'flying';
              st.pancakeY = 0.04;
              st.pancakeVy = 1.85;
              st.pancakeSpin = 0;
              if (!player.isAI) soundEngine.playPanWhoosh();
            }
          }
        } else if (st.pancakeState === 'flying') {
          st.pancakeY += st.pancakeVy * dt;
          st.pancakeVy -= 2.8 * dt;
          st.pancakeSpin += dt * 11;

          // Hit the ceiling! Classic Daddy Pig Splat Easter Egg!
          if (st.pancakeY >= 0.96) {
            st.pancakeY = 0.96;
            st.pancakeState = 'stuck_ceiling';
            st.stuckTimer = 2.0; // Sticks to ceiling for 2 seconds per spec
            st.flipCount += 1;
            onScore(laneId, 35, 1);
            this.banners.push({
              x: cx,
              y: h * 0.22,
              text: '🥞 啪叽！粘天花板彩蛋 +35！',
              color: '#E11D48',
              life: 0,
              maxLife: 1.5,
            });
            if (!player.isAI) soundEngine.playSplatCeiling();
          } else if (st.pancakeY <= 0 && st.pancakeVy < 0) {
            // Perfect catch back in the frying pan!
            st.pancakeY = 0;
            st.pancakeVy = 0;
            st.pancakeSpin = 0;
            st.pancakeState = 'in_pan';
            st.flipCount += 1;
            onScore(laneId, 25, 1);
            this.banners.push({
              x: cx,
              y: h * 0.64,
              text: '🍳 完美颠锅 +25！',
              color: '#16A34A',
              life: 0,
              maxLife: 1.0,
            });
            if (!player.isAI) soundEngine.playPlateStack();
          }
        } else if (st.pancakeState === 'stuck_ceiling') {
          st.stuckTimer -= dt;
          if (st.stuckTimer <= 0) {
            st.pancakeState = 'falling';
            st.pancakeVy = -0.35;
          }
        } else if (st.pancakeState === 'falling') {
          st.pancakeY += st.pancakeVy * dt;
          st.pancakeVy -= 2.2 * dt;
          st.pancakeSpin += dt * 6;
          if (st.pancakeY <= 0) {
            st.pancakeY = 0;
            st.pancakeVy = 0;
            st.pancakeSpin = 0;
            st.pancakeState = 'in_pan';
            if (!player.isAI) soundEngine.playBubblePop();
          }
        }
      }
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bubbles.splice(i, 1);
        continue;
      }
      b.y += b.vy * dt;
    }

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
    timerSec: number,
    hasLiveVideo: boolean,
    frames: LanePoseFrame[],
    players: PlayerSlot[]
  ): void {
    const isStirPhase = timerSec > 15;

    ctx.save();
    ctx.globalAlpha = hasLiveVideo ? 0.84 : 1;
    drawStorybookBackground(ctx, w, h, 'kitchen', timeSec, false);
    ctx.restore();

    const laneW = w / 4;

    // Prominent kitchen ceiling beam at top (so ceiling splat pancake looks super funny & clear!)
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 88, w, 18);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(0, 102, w, 5);
    ctx.restore();

    // Stage banner pill
    ctx.save();
    const bannerText = isStirPhase
      ? `阶段 1/2：双手画圈搅拌面糊！（还有 ${Math.ceil(timerSec - 15)}s 切颠锅）`
      : '阶段 2/2：向上猛抬双手颠锅抛煎饼！（超猛用力会粘天花板！）';
    ctx.fillStyle = isStirPhase ? 'rgba(255, 253, 246, 0.94)' : 'rgba(254, 243, 199, 0.96)';
    ctx.strokeStyle = isStirPhase ? '#38BDF8' : '#F97316';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 380, 114, 760, 46, 23);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 22px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bannerText, w / 2, 137);
    ctx.restore();

    // Lane dividers
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * laneW, 106);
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
      const cx = laneId * laneW + laneW * 0.5;

      if (isStirPhase) {
        const cy = h * 0.57;
        const r = Math.min(laneW * 0.34, 150);

        // Mixing bowl
        ctx.save();
        ctx.fillStyle = theme.color;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Creamy batter swirl inside
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(st.swirlAngle);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        for (let arm = 0; arm < 3; arm++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.arc(24, 0, r * 0.36, 0, Math.PI * 1.15);
          ctx.stroke();
        }
        ctx.restore();

        // Batter gauge bar beneath bowl
        const barW = laneW * 0.62;
        const barX = cx - barW / 2;
        const barY = cy + r + 32;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = theme.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, 28, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.roundRect(
          barX + 4,
          barY + 4,
          Math.max(12, (barW - 8) * Math.min(1, st.batterProgress)),
          20,
          10
        );
        ctx.fill();
        ctx.restore();

        // Draw whisk cursors
        if (player.isAI) {
          const wx = cx + Math.cos(st.aiPhase) * 65;
          const wy = cy + Math.sin(st.aiPhase) * 55;
          this.drawWhisk(ctx, wx, wy);
        } else if (frame.isPresent) {
          if (frame.rWrist.score >= 0.22) this.drawWhisk(ctx, frame.rWrist.x * w, frame.rWrist.y * h);
          if (frame.lWrist.score >= 0.22) this.drawWhisk(ctx, frame.lWrist.x * w, frame.lWrist.y * h);
        }
      } else {
        // Phase 2: Frying Pan + Flying / Ceiling-Splat Pancake
        const panY = h * 0.78 - st.panTilt * 45;
        const ceilingY = 124;
        const py = panY - st.pancakeY * (panY - ceilingY);

        // Upward flip hint arrow when pancake is in pan
        if (!player.isAI && st.pancakeState === 'in_pan') {
          const bob = Math.sin(timeSec * 7) * 10;
          ctx.save();
          ctx.font = '700 24px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#EA580C';
          ctx.fillText('⬆️ 向上猛抬颠锅！', cx, h * 0.56 + bob);
          ctx.restore();
        }

        // Frying pan body + handle
        ctx.save();
        ctx.translate(cx, panY);
        ctx.rotate(-st.panTilt * 0.22);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 5;
        // Handle
        ctx.beginPath();
        ctx.roundRect(84, -8, 92, 18, 9);
        ctx.fill();
        ctx.stroke();
        // Pan bowl
        ctx.beginPath();
        ctx.ellipse(0, 6, 118, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(0, 0, 102, 21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Draw golden pancake
        ctx.save();
        ctx.translate(cx, py);
        if (st.pancakeState === 'stuck_ceiling') {
          // Squashed flat against ceiling with comical wobble!
          const drip = Math.max(0, 1 - st.stuckTimer / 2.0) * 14;
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(0, drip * 0.4, 108, 22 + drip * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          drawStar(ctx, -90, 14, 14, 6, 4, '#FEF08A');
          drawStar(ctx, 90, 18, 12, 5, 4, '#FEF08A');
        } else {
          ctx.rotate(st.pancakeSpin);
          ctx.fillStyle = '#FBBF24';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(0, -6, 86, 24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Melted butter pat on top
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(-16, -15, 32, 12);
        }
        ctx.restore();
      }
    }

    // Batter bubbles
    for (const b of this.bubbles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Floating score banners
    for (const b of this.banners) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.font = '700 30px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(b.text, b.x, b.y);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, b.x, b.y);
      ctx.restore();
    }
  }

  private drawWhisk(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.35);
    // Wooden handle
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-8, -56, 16, 46, 8);
    ctx.fill();
    ctx.stroke();
    // Whisk wires
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3.5;
    [-12, 0, 12].forEach((ox) => {
      ctx.beginPath();
      ctx.ellipse(ox * 0.5, 16, 16 - Math.abs(ox) * 0.4, 28, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }
}
