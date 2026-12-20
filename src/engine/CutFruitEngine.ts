import { soundEngine } from '../audio/SoundEngine';
import { LANE_THEMES } from '../constants/characters';
import { drawStorybookBackground } from '../graphics/CartoonRenderer';
import { LaneId, LanePoseFrame, PlayerSlot } from '../types/game';
import { LaneDetectorSnapshot, segmentCircleIntersect } from '../vision/ActionDetector';

type ThrowKind = 'apple' | 'strawberry' | 'banana' | 'watermelon' | 'sock' | 'mud';

interface FruitSpec {
  kind: ThrowKind;
  emoji: string;
  color: string;
  r: number;
  points: number;
  isHazard: boolean;
}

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

// Doubled fruit & hazard radii for big, juicy, TV-friendly targets
const FRUIT_SPECS: FruitSpec[] = [
  { kind: 'apple', emoji: '🍎', color: '#EF4444', r: 84, points: 15, isHazard: false },
  { kind: 'strawberry', emoji: '🍓', color: '#FB7185', r: 78, points: 20, isHazard: false },
  { kind: 'banana', emoji: '🍌', color: '#FACC15', r: 84, points: 15, isHazard: false },
  { kind: 'watermelon', emoji: '🍉', color: '#22C55E', r: 96, points: 25, isHazard: false },
  { kind: 'sock', emoji: '🧦', color: '#84CC16', r: 78, points: -10, isHazard: true },
  { kind: 'mud', emoji: '🪨', color: '#78350F', r: 76, points: -10, isHazard: true },
];

const GOOD_SPECS = FRUIT_SPECS.filter((s) => !s.isHazard);
const HAZARD_SPECS = FRUIT_SPECS.filter((s) => s.isHazard);
const RAINBOW_COLORS = ['#FF6B9D', '#FB923C', '#FACC15', '#34D399', '#38BDF8', '#A78BFA'];

// Pre-rendered offscreen sprite cache so 60 FPS canvas never re-rasterizes rotated color emojis
const wholeSpriteCache = new Map<ThrowKind, HTMLCanvasElement>();
const halfSpriteCache = new Map<string, HTMLCanvasElement>();

function ensureFruitSprites(): void {
  if (wholeSpriteCache.size > 0 || typeof document === 'undefined') return;

  const emojiFont = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

  for (const spec of FRUIT_SPECS) {
    // 1. Whole sticker sprite (256x256)
    const size = 256;
    const half = size / 2;
    const stickerR = 114;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (g) {
      g.translate(half, half);

      // Sticker backing circle
      g.fillStyle = spec.isHazard ? 'rgba(254, 226, 226, 0.96)' : 'rgba(255, 255, 255, 0.95)';
      g.strokeStyle = spec.isHazard ? '#DC2626' : spec.color;
      g.lineWidth = 11;
      g.beginPath();
      g.arc(0, 0, stickerR, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Subtle glossy highlight arc on upper-left
      if (!spec.isHazard) {
        g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        g.lineWidth = 8;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(0, 0, stickerR - 14, Math.PI * 1.12, Math.PI * 1.48);
        g.stroke();
      } else {
        // Dashed danger ring for hazards
        g.strokeStyle = 'rgba(220, 38, 38, 0.55)';
        g.lineWidth = 6;
        g.setLineDash([16, 12]);
        g.beginPath();
        g.arc(0, 0, stickerR - 16, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }

      // Large crisp fruit emoji baked once into bitmap
      g.font = `144px ${emojiFont}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(spec.emoji, 0, 8);
    }
    wholeSpriteCache.set(spec.kind, c);

    // 2. Sliced half sprites (left -1 and right +1, 192x192)
    if (!spec.isHazard) {
      ([-1, 1] as const).forEach((side) => {
        const hs = 192;
        const hMid = hs / 2;
        const hr = 84;
        const hc = document.createElement('canvas');
        hc.width = hs;
        hc.height = hs;
        const hg = hc.getContext('2d');
        if (hg) {
          hg.translate(hMid, hMid);
          hg.beginPath();
          hg.arc(
            0,
            0,
            hr,
            side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5,
            side === -1 ? Math.PI * 1.5 : Math.PI * 0.5
          );
          hg.closePath();
          hg.fillStyle = spec.color;
          hg.fill();
          hg.strokeStyle = '#FFFFFF';
          hg.lineWidth = 7;
          hg.stroke();

          hg.save();
          hg.clip();
          hg.font = `104px ${emojiFont}`;
          hg.textAlign = 'center';
          hg.textBaseline = 'middle';
          hg.fillText(spec.emoji, side * 8, 6);
          hg.restore();
        }
        halfSpriteCache.set(`${spec.kind}_${side}`, hc);
      });
    }
  }
}

export class CutFruitEngine {
  private items: ThrownItem[] = [];
  private halves: SlicedHalf[] = [];
  private settledCounts: [number, number, number, number] = [0, 0, 0, 0];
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
    ensureFruitSprites();
    this.items = [];
    this.halves = [];
    this.settledCounts = [0, 0, 0, 0];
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
    const pool = isHazard ? HAZARD_SPECS : GOOD_SPECS;
    const spec = pool[Math.floor(Math.random() * pool.length)];

    const pad = spec.r + 18;
    const usableW = Math.max(40, laneW - pad * 2);
    const startX = laneId * laneW + pad + Math.random() * usableW;
    const targetX = laneId * laneW + pad + Math.random() * usableW;
    const flightTime = 1.5;
    const vx = (targetX - startX) / flightTime;
    const vy = -(h * (0.96 + Math.random() * 0.2));

    this.items.push({
      id: this.nextId++,
      laneId,
      kind: spec.kind,
      isHazard: spec.isHazard,
      x: startX,
      y: h * 0.96,
      vx,
      vy,
      r: spec.r,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 3.6,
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
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 70 + Math.random() * 190;
        this.particles.push({
          x: item.x,
          y: item.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 12 + Math.random() * 12,
          color: item.kind === 'sock' ? '#A3E635' : '#92400E',
          life: 0,
          maxLife: 0.55,
        });
      }
      this.texts.push({
        x: item.x,
        y: item.y - 26,
        text: item.kind === 'sock' ? '臭袜子 -10' : '泥团 -10',
        color: '#DC2626',
        life: 0,
        maxLife: 0.9,
      });
      onScore(item.laneId, item.points, 0);
      if (!isAI) soundEngine.playEwSock();
      return;
    }

    // Split fruit into two falling halves that stack into the bowl
    ([-1, 1] as const).forEach((side) => {
      this.halves.push({
        laneId: item.laneId,
        kind: item.kind,
        x: item.x + side * 20,
        y: item.y,
        vx: item.vx * 0.4 + side * (110 + Math.random() * 65),
        vy: Math.min(-70, item.vy * 0.35 - 90),
        r: item.r * 0.62,
        rot: item.rot,
        vrot: side * (2.8 + Math.random() * 2.6),
        side,
        settled: false,
        color: item.color,
      });
    });

    // Cap piled fruit halves per lane to keep bowl neat and 60fps effortless
    if (this.settledCounts[item.laneId] > 14) {
      const oldestIdx = this.halves.findIndex(
        (h2) => h2.laneId === item.laneId && h2.settled
      );
      if (oldestIdx >= 0) {
        this.halves.splice(oldestIdx, 1);
        this.settledCounts[item.laneId]--;
      }
    }

    // Juicy splash droplets (capped total for silky FPS)
    const dropCount = this.particles.length > 60 ? 6 : 12;
    for (let k = 0; k < dropCount; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 100 + Math.random() * 260;
      this.particles.push({
        x: item.x,
        y: item.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 50,
        r: 8 + Math.random() * 10,
        color: item.color,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.22,
      });
    }

    this.texts.push({
      x: item.x,
      y: item.y - 30,
      text: `+${item.points}`,
      color: '#16A34A',
      life: 0,
      maxLife: 0.8,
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
    const gravity = h * 0.96;
    const laneW = w / 4;

    // 1. Spawn fruits per lane & update blade trails
    for (let i = 0; i < 4; i++) {
      const laneId = i as LaneId;
      this.spawnTimers[laneId] -= dt;
      if (this.spawnTimers[laneId] <= 0) {
        this.spawnItem(laneId, w, h);
        this.spawnTimers[laneId] = 1.02 + Math.random() * 0.65;
      }

      const trail = this.trails[laneId];
      const frame = frames[laneId];
      const snap = snapshots[laneId];
      const player = players[laneId];

      if (!player.isAI && frame.isPresent) {
        if (snap.sliceActiveRight || snap.rightWrist.speed > 0.35) {
          trail.right.push({ x: frame.rWrist.x * w, y: frame.rWrist.y * h, t: nowSec });
          if (trail.right.length > 12) trail.right.shift();
        }
        if (snap.sliceActiveLeft || snap.leftWrist.speed > 0.35) {
          trail.left.push({ x: frame.lWrist.x * w, y: frame.lWrist.y * h, t: nowSec });
          if (trail.left.length > 12) trail.left.shift();
        }
      }

      // Prune expired trail points in place without creating temporary arrays
      while (trail.right.length > 0 && nowSec - trail.right[0].t > 0.16) {
        trail.right.shift();
      }
      while (trail.left.length > 0 && nowSec - trail.left[0].t > 0.16) {
        trail.left.shift();
      }
    }

    // 2. Update airborne items & check slice intersections
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vy += gravity * dt;
      item.rot += item.vrot * dt;

      // Soft bounce inside lane walls
      const minX = item.laneId * laneW + item.r + 8;
      const maxX = (item.laneId + 1) * laneW - item.r - 8;
      if (item.x < minX) {
        item.x = minX;
        item.vx = Math.abs(item.vx) * 0.7;
      } else if (item.x > maxX) {
        item.x = maxX;
        item.vx = -Math.abs(item.vx) * 0.7;
      }

      if (item.y > h + item.r + 40) {
        this.items.splice(i, 1);
        continue;
      }

      const player = players[item.laneId];
      const snap = snapshots[item.laneId];
      let wasSliced = false;

      if (!player.isAI && frames[item.laneId].isPresent) {
        const hitR = item.r + 24;
        if (
          (snap.sliceActiveRight &&
            segmentCircleIntersect(
              snap.rightWrist.prevX * w,
              snap.rightWrist.prevY * h,
              snap.rightWrist.currX * w,
              snap.rightWrist.currY * h,
              item.x,
              item.y,
              hitR
            )) ||
          (snap.sliceActiveLeft &&
            segmentCircleIntersect(
              snap.leftWrist.prevX * w,
              snap.leftWrist.prevY * h,
              snap.leftWrist.currX * w,
              snap.leftWrist.currY * h,
              item.x,
              item.y,
              hitR
            ))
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
          (it) => it.laneId === laneId && !it.isHazard && it.y < h * 0.62 && it.y > h * 0.18
        );
        if (candidateIdx >= 0) {
          const target = this.items[candidateIdx];
          this.trails[laneId].right.push(
            { x: target.x - 85, y: target.y + 48, t: nowSec - 0.06 },
            { x: target.x, y: target.y, t: nowSec - 0.03 },
            { x: target.x + 85, y: target.y - 48, t: nowSec }
          );
          this.sliceItem(target, true, onScore);
          this.items.splice(candidateIdx, 1);
          this.aiSlashTimers[laneId] = 0.8 + Math.random() * 0.55;
        }
      }
    }

    // 4. Update falling fruit halves piling into bottom fruit bowl (O(1) settled tracking)
    const bowlFloorY = h * 0.855;
    for (let i = 0; i < this.halves.length; i++) {
      const half = this.halves[i];
      if (half.settled) continue;
      half.x += half.vx * dt;
      half.y += half.vy * dt;
      half.vy += gravity * 1.1 * dt;
      half.rot += half.vrot * dt;

      const bowlCenterX = half.laneId * laneW + laneW * 0.5;
      const maxOffset = laneW * 0.28;
      if (half.x < bowlCenterX - maxOffset) {
        half.x = bowlCenterX - maxOffset;
        half.vx *= -0.4;
      } else if (half.x > bowlCenterX + maxOffset) {
        half.x = bowlCenterX + maxOffset;
        half.vx *= -0.4;
      }

      const settledInLane = this.settledCounts[half.laneId];
      const pileY = bowlFloorY - Math.min(82, settledInLane * 5.2);
      if (half.y >= pileY) {
        half.y = pileY + (Math.random() - 0.5) * 14;
        half.settled = true;
        this.settledCounts[half.laneId]++;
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
      t.y -= 64 * dt;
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
    ensureFruitSprites();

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
    ctx.save();
    ctx.fillStyle = '#FEF3C7';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const cx = i * laneW + laneW * 0.5;
      const by = h * 0.86;
      ctx.strokeStyle = LANE_THEMES[i].color;
      ctx.beginPath();
      ctx.ellipse(cx, by, laneW * 0.36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Draw sliced fruit halves via cached GPU bitmaps (zero per-frame fillText!)
    for (let i = 0; i < this.halves.length; i++) {
      const half = this.halves[i];
      const sprite = halfSpriteCache.get(`${half.kind}_${half.side}`);
      if (!sprite) continue;
      const drawR = half.r * 1.14;
      ctx.save();
      ctx.translate(half.x, half.y);
      ctx.rotate(half.rot);
      ctx.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2);
      ctx.restore();
    }

    // Draw bowl front body over the piled fruits
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const cx = i * laneW + laneW * 0.5;
      const by = h * 0.86;
      const rx = laneW * 0.37;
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

      ctx.fillStyle = LANE_THEMES[i].color;
      ctx.beginPath();
      ctx.arc(cx - rx * 0.45, by + 48, 8, 0, Math.PI * 2);
      ctx.arc(cx, by + 48, 8, 0, Math.PI * 2);
      ctx.arc(cx + rx * 0.45, by + 48, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Draw whole flying fruits & hazards via cached GPU bitmaps (2x larger!)
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const sprite = wholeSpriteCache.get(item.kind);
      if (!sprite) continue;
      // Scale sprite slightly so stickerR (114/128) aligns cleanly with item.r
      const drawR = item.r * (128 / 114);
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rot);
      ctx.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2);
      ctx.restore();
    }

    // Draw rainbow slice trails (single save/restore)
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const tr = this.trails[i];
      for (let hIdx = 0; hIdx < 2; hIdx++) {
        const pts = hIdx === 0 ? tr.left : tr.right;
        const len = pts.length;
        if (len < 2) continue;
        for (let k = 1; k < len; k++) {
          const p0 = pts[k - 1];
          const p1 = pts[k];
          const ratio = k / len;
          ctx.globalAlpha = ratio * 0.92;
          ctx.strokeStyle = RAINBOW_COLORS[k % RAINBOW_COLORS.length];
          ctx.lineWidth = 6 + ratio * 22;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5 + ratio * 7;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Draw subtle blade sparkle at human wrists so players always see their cursor
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      if (players[i].isAI || !frames[i].isPresent) continue;
      ctx.strokeStyle = LANE_THEMES[i].color;
      const lKp = frames[i].lWrist;
      if (lKp.score >= 0.22) {
        ctx.beginPath();
        ctx.arc(lKp.x * w, lKp.y * h, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const rKp = frames[i].rWrist;
      if (rKp.score >= 0.22) {
        ctx.beginPath();
        ctx.arc(rKp.x * w, rKp.y * h, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Juice droplets (single save/restore)
    if (this.particles.length > 0) {
      ctx.save();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Score popups (single save/restore)
    if (this.texts.length > 0) {
      ctx.save();
      ctx.font = '700 38px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#FFFFFF';
      for (let i = 0; i < this.texts.length; i++) {
        const t = this.texts[i];
        ctx.globalAlpha = Math.max(0, 1 - t.life / t.maxLife);
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    }
  }
}
