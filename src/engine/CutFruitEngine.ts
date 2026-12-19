import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot, segmentCircleIntersect } from '../vision/ActionDetector';

type ThrowKind = 'apple' | 'strawberry' | 'banana' | 'watermelon' | 'sock' | 'mud';

interface ThrownItem {
  id: number;
  laneId: LaneId;
  kind: ThrowKind;
  isHazard: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  points: number;
  color: string;
  emoji: string;
}

interface SlicedHalf {
  laneId: LaneId;
  kind: ThrowKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  side: -1 | 1;
  settled: boolean;
  color: string;
  emoji: string;
}

interface JuiceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const FRUIT_SPECS: Array<{ kind: ThrowKind; emoji: string; color: string; r: number; points: number; isHazard: boolean }> = [
  { kind: 'apple', emoji: '🍎', color: '#EF4444', r: 44, points: 15, isHazard: false },
  { kind: 'strawberry', emoji: '🍓', color: '#FB7185', r: 40, points: 20, isHazard: false },
  { kind: 'banana', emoji: '🍌', color: '#FACC15', r: 44, points: 15, isHazard: false },
  { kind: 'watermelon', emoji: '🍉', color: '#22C55E', r: 52, points: 25, isHazard: false },
  { kind: 'sock', emoji: '🧦', color: '#84CC16', r: 42, points: -10, isHazard: true },
  { kind: 'mud', emoji: '🪨', color: '#78350F', r: 40, points: -10, isHazard: true },
];

export class CutFruitEngine {
  private items: ThrownItem[] = [];
  private halves: SlicedHalf[] = [];
  private particles: JuiceParticle[] = [];
  private texts: FloatingText[] = [];
  private spawnTimers: [number, number, number, number] = [0.4, 0.7, 0.5, 0.9];
  private aiSlashTimers: [number, number, number, number] = [0.5, 0.5, 0.5, 0.5];
  private nextId = 1;

  // Trail history for rainbow blade per lane (left & right hand)
  private trails: Array<{ left: TrailPoint[]; right: TrailPoint[] }> = [
    { left: [], right: [] },
    { left: [], right: [] },
    { left: [], right: [] },
    { left: [], right: [] },
  ];

  reset(): void {
    this.items = [];
    this.halves = [];
    this.particles = [];
    this.texts = [];
    this.spawnTimers = [0.35, 0.55, 0.45, 0.65];
    this.aiSlashTimers = [0.4, 0.6, 0.5, 0.7];
    this.trails = [
      { left: [], right: [] },
      { left: [], right: [] },
      { left: [], right: [] },
      { left: [], right: [] },
    ];
  }

  private spawnItem(laneId: LaneId, w: number, h: number): void {
    const laneW = w / 4;
    const isHazard = Math.random() < 0.17;
    const pool = FRUIT_SPECS.filter((s) => s.isHazard === isHazard);
    const spec = pool[Math.floor(Math.random() * pool.length)];

    const startX = laneId * laneW + laneW * (0.22 + Math.random() * 0.56);
    const targetX = laneId * laneW + laneW * (0.28 + Math.random() * 0.44);
    const flightTime = 1.45;
    const vx = (targetX - startX) / flightTime;
    const vy = -(h * (0.94 + Math.random() * 0.22));

    this.items.push({
      id: this.nextId++,
      laneId,
      kind: spec.kind,
      isHazard: spec.isHazard,
      x: startX,
      y: h * 0.94,
      vx,
      vy,
      r: spec.r,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 4.2,
      points: spec.points,
      color: spec.color,
      emoji: spec.emoji,
    });
  }

  private sliceItem(
    item: ThrownItem,
    isAI: boolean,
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    if (item.isHazard) {
      // Stink / mud cloud
      for (let k = 0; k < 14; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 170;
        this.particles.push({
          x: item.x,
          y: item.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 10 + Math.random() * 10,
          color: item.kind === 'sock' ? '#A3E635' : '#92400E',
          life: 0,
          maxLife: 0.6,
        });
      }
      this.texts.push({
        x: item.x,
        y: item.y - 20,
        text: item.kind === 'sock' ? '臭袜子 -10' : '泥团 -10',
        color: '#DC2626',
        life: 0,
        maxLife: 0.95,
      });
      onScore(item.laneId, item.points, 0);
      if (!isAI) soundEngine.playEwSock();
      return;
    }

    // Split fruit into two falling halves that stack into the bowl!
    ([-1, 1] as const).forEach((side) => {
      this.halves.push({
        laneId: item.laneId,
        kind: item.kind,
        x: item.x + side * 12,
        y: item.y,
        vx: item.vx * 0.4 + side * (95 + Math.random() * 55),
        vy: Math.min(-60, item.vy * 0.35 - 80),
        r: item.r * 0.72,
        rot: item.rot,
        vrot: side * (3 + Math.random() * 3),
        side,
        settled: false,
        color: item.color,
        emoji: item.emoji,
      });
    });

    // Limit piled fruit halves per lane to keep 60fps crisp
    const laneHalves = this.halves.filter((h) => h.laneId === item.laneId && h.settled);
    if (laneHalves.length > 26) {
      const idx = this.halves.indexOf(laneHalves[0]);
      if (idx >= 0) this.halves.splice(idx, 1);
    }

    // Juicy splash droplets
    for (let k = 0; k < 16; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 90 + Math.random() * 240;
      this.particles.push({
        x: item.x,
        y: item.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 6 + Math.random() * 8,
        color: item.color,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
      });
    }

    this.texts.push({
      x: item.x,
      y: item.y - 24,
      text: `+${item.points}`,
      color: '#16A34A',
      life: 0,
      maxLife: 0.85,
    });

    onScore(item.laneId, item.points, 1);
    if (!isAI) soundEngine.playSliceFruit();
  }

  update(
    dt: number,
    nowSec: number,
    w: number,
    h: number,
    frames: LanePoseFrame[],
    snapshots: LaneDetectorSnapshot[],
    players: PlayerSlot[],
    onScore: (laneId: LaneId, points: number, statDelta: number) => void
  ): void {
    const gravity = h * 0.98;
    const laneW = w / 4;

    // 1. Spawn fruits per lane
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      this.spawnTimers[laneId] -= dt;
      if (this.spawnTimers[laneId] <= 0) {
        this.spawnItem(laneId, w, h);
        this.spawnTimers[laneId] = 0.88 + Math.random() * 0.65;
      }

      // Record rainbow blade trails
      const trail = this.trails[laneId];
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      const player = players[laneId];

      if (!player.isAI && frame.isPresent) {
        if (snap.sliceActiveRight || snap.rightWrist.speed > 0.35) {
          trail.right.push({ x: frame.rWrist.x * w, y: frame.rWrist.y * h, t: nowSec });
        }
        if (snap.sliceActiveLeft || snap.leftWrist.speed > 0.35) {
          trail.left.push({ x: frame.lWrist.x * w, y: frame.lWrist.y * h, t: nowSec });
        }
      }

      // Prune old trail points (> 0.18s)
      trail.right = trail.right.filter((pt) => nowSec - pt.t <= 0.18);
      trail.left = trail.left.filter((pt) => nowSec - pt.t <= 0.18);
    }

    // 2. Update airborne items & check slice intersections
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vy += gravity * dt;
      item.rot += item.vrot * dt;

      // Keep inside its lane walls softly
      const minX = item.laneId * laneW + item.r;
      const maxX = (item.laneId + 1) * laneW - item.r;
      if (item.x < minX) {
        item.x = minX;
        item.vx = Math.abs(item.vx) * 0.7;
      } else if (item.x > maxX) {
        item.x = maxX;
        item.vx = -Math.abs(item.vx) * 0.7;
      }

      if (item.y > h + 90) {
        this.items.splice(i, 1);
        continue;
      }

      const player = players[item.laneId];
      const snap = snapshots[item.laneId];
      let wasSliced = false;

      if (!player.isAI && frames[item.laneId].isPresent) {
        // Spec 2.3 ACT_SLICE_LINE: segment-to-circle intersection when speed > 0.8
        const checkSegment = (active: boolean, wx1: number, wy1: number, wx2: number, wy2: number) => {
          if (!active) return false;
          return segmentCircleIntersect(
            wx1 * w,
            wy1 * h,
            wx2 * w,
            wy2 * h,
            item.x,
            item.y,
            item.r + 22
          );
        };

        if (
          checkSegment(
            snap.sliceActiveRight,
            snap.rightWrist.prevX,
            snap.rightWrist.prevY,
            snap.rightWrist.currX,
            snap.rightWrist.currY
          ) ||
          checkSegment(
            snap.sliceActiveLeft,
            snap.leftWrist.prevX,
            snap.leftWrist.prevY,
            snap.leftWrist.currX,
            snap.leftWrist.currY
          )
        ) {
          wasSliced = true;
        }
      }

      if (wasSliced) {
        this.sliceItem(item, false, onScore);
        this.items.splice(i, 1);
      }
    }

    // 3. AI lanes slash airborne fruits near apex
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      if (!players[laneId].isAI) continue;
      this.aiSlashTimers[laneId] -= dt;
      if (this.aiSlashTimers[laneId] <= 0) {
        const candidateIdx = this.items.findIndex(
          (it) => it.laneId === laneId && !it.isHazard && it.y < h * 0.62 && it.y > h * 0.2
        );
        if (candidateIdx >= 0) {
          const target = this.items[candidateIdx];
          // Add decorative AI rainbow slash trail across fruit
          this.trails[laneId].right.push(
            { x: target.x - 65, y: target.y + 38, t: nowSec - 0.06 },
            { x: target.x, y: target.y, t: nowSec - 0.03 },
            { x: target.x + 65, y: target.y - 38, t: nowSec }
          );
          this.sliceItem(target, true, onScore);
          this.items.splice(candidateIdx, 1);
          this.aiSlashTimers[laneId] = 0.72 + Math.random() * 0.55;
        }
      }
    }

    // 4. Update falling fruit halves piling into bottom fruit bowl
    const bowlFloorY = h * 0.855;
    for (const half of this.halves) {
      if (half.settled) continue;
      half.x += half.vx * dt;
      half.y += half.vy * dt;
      half.vy += gravity * 1.1 * dt;
      half.rot += half.vrot * dt;

      const bowlCenterX = half.laneId * laneW + laneW * 0.5;
      const maxOffset = laneW * 0.3;
      if (half.x < bowlCenterX - maxOffset) {
        half.x = bowlCenterX - maxOffset;
        half.vx *= -0.4;
      } else if (half.x > bowlCenterX + maxOffset) {
        half.x = bowlCenterX + maxOffset;
        half.vx *= -0.4;
      }

      const settledInLane = this.halves.filter((h2) => h2.laneId === half.laneId && h2.settled).length;
      const pileY = bowlFloorY - Math.min(85, settledInLane * 4.5);
      if (half.y >= pileY) {
        half.y = pileY + (Math.random() - 0.5) * 14;
        half.settled = true;
      }
    }

    // 5. Particles & popups
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += gravity * 0.55 * dt;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dt;
      if (t.life >= t.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y -= 58 * dt;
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
    ctx.save();
    ctx.globalAlpha = hasLiveVideo ? 0.85 : 1;
    drawStorybookBackground(ctx, w, h, 'fruit', timeSec, false);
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

    // Draw bowl back rim per lane
    for (let i = 0; i < 4; i++) {
      const cx = i * laneW + laneW * 0.5;
      const by = h * 0.86;
      ctx.save();
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = LANE_THEMES[i].color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(cx, by, laneW * 0.36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw sliced fruit halves (piling in bowl + falling)
    for (const half of this.halves) {
      ctx.save();
      ctx.translate(half.x, half.y);
      ctx.rotate(half.rot);
      ctx.beginPath();
      ctx.arc(0, 0, half.r, half.side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5, half.side === -1 ? Math.PI * 1.5 : Math.PI * 0.5);
      ctx.closePath();
      ctx.fillStyle = half.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = `${Math.round(half.r * 1.15)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(half.emoji, 0, 2);
      ctx.restore();
    }

    // Draw bowl front body over the piled fruits
    for (let i = 0; i < 4; i++) {
      const cx = i * laneW + laneW * 0.5;
      const by = h * 0.86;
      const rx = laneW * 0.37;
      ctx.save();
      ctx.fillStyle = '#FFFDF6';
      ctx.strokeStyle = LANE_THEMES[i].color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - rx, by);
      ctx.quadraticCurveTo(cx - rx * 0.82, by + 95, cx, by + 95);
      ctx.quadraticCurveTo(cx + rx * 0.82, by + 95, cx + rx, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bowl decorative polka dots
      ctx.fillStyle = LANE_THEMES[i].color;
      [-0.45, 0, 0.45].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(cx + rx * ox, by + 48, 8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Draw whole flying fruits & hazards
    for (const item of this.items) {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rot);

      // Clean white cartoon sticker backing so emoji reads crisply at 60fps
      ctx.fillStyle = item.isHazard ? 'rgba(254, 226, 226, 0.94)' : 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = item.isHazard ? '#DC2626' : item.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, item.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = `${Math.round(item.r * 1.25)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.emoji, 0, 3);
      ctx.restore();
    }

    // Draw rainbow slice trails
    const rainbow = ['#FF6B9D', '#FB923C', '#FACC15', '#34D399', '#38BDF8', '#A78BFA'];
    this.trails.forEach((tr) => {
      [tr.left, tr.right].forEach((pts) => {
        if (pts.length < 2) return;
        for (let k = 1; k < pts.length; k++) {
          const p0 = pts[k - 1];
          const p1 = pts[k];
          const ratio = k / pts.length;
          ctx.save();
          ctx.strokeStyle = rainbow[k % rainbow.length];
          ctx.lineWidth = 5 + ratio * 18;
          ctx.lineCap = 'round';
          ctx.globalAlpha = ratio * 0.92;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // White hot inner core
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2 + ratio * 6;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.restore();
        }
      });
    });

    // Draw subtle blade sparkle at human wrists so players always see their cursor
    for (let i = 0; i < 4; i++) {
      if (players[i].isAI || !frames[i].isPresent) continue;
      [frames[i].lWrist, frames[i].rWrist].forEach((kp) => {
        if (kp.score < 0.22) return;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = LANE_THEMES[i].color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(kp.x * w, kp.y * h, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    // Juice droplets
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Score popups
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t.life / t.maxLife);
      ctx.font = '700 32px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
