import { LANE_THEMES } from '../constants/characters';
import { drawARMask, drawCartoonCharacterBust, drawStar, drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

interface MagicPoofParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  isStar: boolean;
  rot: number;
  vrot: number;
}

interface FloatingBanner {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class LobbyCanvasEngine {
  private poofs: MagicPoofParticle[] = [];
  private banners: FloatingBanner[] = [];

  reset(): void {
    this.poofs = [];
    this.banners = [];
  }

  spawnFaceChangePoof(x: number, y: number, label: string, color: string): void {
    const palette = ['#FFFFFF', '#FDE047', '#FF6B9D', '#38BDF8', '#A78BFA', color];
    // Soft puffy cartoon cloud ring + flying stars
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const speed = 70 + Math.random() * 210;
      const isStar = i % 2 === 0;
      this.poofs.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: isStar ? 12 + Math.random() * 14 : 24 + Math.random() * 24,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        isStar,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
      });
    }

    this.banners.push({
      x,
      y: y - 90,
      text: `✨ 变身 ${label}！`,
      color,
      life: 0,
      maxLife: 1.0,
    });
  }

  spawnConfirmBurst(x: number, y: number, label: string): void {
    const palette = ['#FACC15', '#10B981', '#FF6B9D', '#38BDF8', '#FFFFFF'];
    for (let i = 0; i < 34; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 260;
      this.poofs.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 11 + Math.random() * 12,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        isStar: true,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
    this.banners.push({
      x,
      y: y - 105,
      text: `🎉 ${label} 锁定成功！`,
      color: '#10B981',
      life: 0,
      maxLife: 1.25,
    });
  }

  update(dt: number): void {
    for (let i = this.poofs.length - 1; i >= 0; i--) {
      const p = this.poofs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.poofs.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rot += p.vrot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.banners.splice(i, 1);
        continue;
      }
      b.y -= 48 * dt;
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
    duplicateBowFlags: boolean[]
  ): void {
    // Draw sunny storybook backdrop when video is off (Mouse Sim Mode)
    if (!hasLiveVideo) {
      drawStorybookBackground(ctx, w, h, 'lobby', timeSec, false);
    }

    // Subtle 4-lane dividers
    const laneW = w / 4;
    ctx.save();
    for (let i = 1; i < 4; i++) {
      ctx.strokeStyle = hasLiveVideo ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.moveTo(i * laneW, 130);
      ctx.lineTo(i * laneW, h - 24);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Render each lane's AR mask / simulated cartoon character + confirm hold ring
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      const player = players[laneId];
      const theme = LANE_THEMES[laneId];

      if (!frame.isPresent && !player.isLocked) continue;

      const fx = frame.isPresent ? frame.faceCenter.x * w : (laneId + 0.5) * laneW;
      const fy = frame.isPresent ? frame.faceCenter.y * h : h * 0.42;
      const maskRadius = Math.max(
        52,
        Math.min(115, (frame.isPresent ? frame.shoulderWidth : 0.11) * w * 0.44)
      );

      if (!hasLiveVideo) {
        // In Mouse Simulation mode, render the full cute cartoon character bust in the lane
        drawCartoonCharacterBust(
          ctx,
          fx,
          fy + 16,
          maskRadius,
          player.characterId,
          duplicateBowFlags[laneId],
          theme.color
        );

        // Draw subtle interactive swipe halo around face if not locked
        if (!player.isLocked && frame.isPresent) {
          const pulse = 1 + 0.06 * Math.sin(timeSec * 4.5 + laneId);
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.ellipse(
            fx,
            fy,
            snap.faceBox.radiusX * w * pulse,
            snap.faceBox.radiusY * h * pulse,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Live camera mode: overlay crisp wearable AR mask directly on player's faceCenter
        drawARMask(
          ctx,
          fx,
          fy,
          maskRadius,
          player.characterId,
          duplicateBowFlags[laneId],
          theme.color
        );
      }

      // Draw playful glowing hand pointer in lobby (especially helpful in Mouse Sim Mode!)
      if (frame.isPresent && !player.isLocked && frame.rWrist.score >= 0.25) {
        const wx = frame.rWrist.x * w;
        const wy = frame.rWrist.y * h;

        // If confirming right hand, draw golden circular 1.5s progress ring around raised hand
        if (snap.confirmProgress > 0.02) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(wx, wy, 48, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 253, 246, 0.82)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
          ctx.lineWidth = 10;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(
            wx,
            wy,
            48,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * snap.confirmProgress
          );
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.fillStyle = '#065F46';
          ctx.font = '700 22px "Fredoka", "Nunito", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✋', wx, wy - 2);
          ctx.restore();
        } else if (!hasLiveVideo) {
          // Subtle sparkling hand cursor in simulation mode
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.strokeStyle = theme.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(wx, wy, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('👋', wx, wy + 1);
          ctx.restore();
        }
      }

      // Locked golden crown sparkle above character
      if (player.isLocked) {
        const crownY = fy - maskRadius * 1.42 + Math.sin(timeSec * 4 + laneId) * 6;
        ctx.save();
        ctx.font = '42px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👑', fx, crownY);
        ctx.restore();
      }
    }

    // Magic face-change poof particles
    for (const p of this.poofs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.isStar) {
        drawStar(ctx, 0, 0, p.size, p.size * 0.45, 5, p.color, '#FFFFFF');
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (0.7 + 0.5 * (1 - p.alpha)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating face-change & confirm banners
    for (const b of this.banners) {
      const alpha = Math.min(1, (1 - b.life / b.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '700 32px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(b.text, b.x, b.y);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, b.x, b.y);
      ctx.restore();
    }
  }
}
