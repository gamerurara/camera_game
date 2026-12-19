import { CHARACTERS, LANE_THEMES } from '../constants/characters';
import { CharacterId, LanePoseFrame } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';

export type SceneTheme = 'lobby' | 'kitchen' | 'fruit' | 'night' | 'podium';

function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.arc(-34, 8, 24, 0, Math.PI * 2);
  ctx.arc(34, 6, 26, 0, Math.PI * 2);
  ctx.arc(14, -14, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStorybookBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: SceneTheme,
  timeSec: number,
  transparentSky = false
): void {
  ctx.save();

  if (scene === 'night') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0B1433');
    grad.addColorStop(0.6, '#172A5E');
    grad.addColorStop(1, '#223B7A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Twinkling storybook stars
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 211.7) % w);
      const sy = ((i * 97.3) % (h * 0.62));
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2.5 + i * 1.7);
      const r = (i % 3 === 0 ? 3.5 : 2.1) * (0.8 + 0.3 * twinkle);
      ctx.fillStyle = `rgba(255, 248, 190, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crescent Moon
    ctx.save();
    ctx.translate(w * 0.88, h * 0.16);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111F49';
    ctx.beginPath();
    ctx.arc(16, -8, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rolling night hills
    ctx.fillStyle = '#1E5B3A';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.82);
    ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.5, h * 0.81);
    ctx.quadraticCurveTo(w * 0.78, h * 0.9, w, h * 0.79);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#247349';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.88);
    ctx.quadraticCurveTo(w * 0.35, h * 0.8, w * 0.68, h * 0.87);
    ctx.quadraticCurveTo(w * 0.88, h * 0.91, w, h * 0.85);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    return;
  }

  if (scene === 'kitchen') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#FFF8E7');
    grad.addColorStop(1, '#FDECC8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Pastel kitchen subway tiles
    ctx.strokeStyle = 'rgba(230, 188, 125, 0.28)';
    ctx.lineWidth = 2;
    const tileW = 96;
    const tileH = 54;
    for (let y = 0; y < h * 0.75; y += tileH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const offset = (Math.floor(y / tileH) % 2) * (tileW / 2);
      for (let x = offset; x < w; x += tileW) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + tileH);
        ctx.stroke();
      }
    }

    // Kitchen countertop at bottom
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(0, h * 0.82, w, 14);
    ctx.restore();
    return;
  }

  // Sunny storybook sky (lobby / fruit / podium)
  if (!transparentSky) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#72C8FA');
    sky.addColorStop(0.65, '#B6E6FF');
    sky.addColorStop(1, '#E0F5FF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Smiling Sun
    const sunX = w * 0.91;
    const sunY = h * 0.14;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(timeSec * 0.12);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 56, Math.sin(a) * 56);
      ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74);
      ctx.stroke();
    }
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Drifting clouds
    drawCloud(ctx, ((timeSec * 16 + 180) % (w + 240)) - 120, h * 0.15, 1.05);
    drawCloud(ctx, ((timeSec * 11 + 880) % (w + 240)) - 120, h * 0.21, 0.85);
    drawCloud(ctx, ((timeSec * 14 + 1480) % (w + 240)) - 120, h * 0.13, 0.95);
  }

  // Rolling green hills
  ctx.fillStyle = '#8BE06D';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.28, h * 0.64, w * 0.56, h * 0.77);
  ctx.quadraticCurveTo(w * 0.8, h * 0.88, w, h * 0.73);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Iconic Peppa Yellow House on the hill (subtle in background)
  if (scene === 'lobby' && !transparentSky) {
    ctx.save();
    ctx.translate(w * 0.14, h * 0.65);
    // House body
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    ctx.fillRect(-52, -46, 104, 72);
    ctx.strokeRect(-52, -46, 104, 72);
    // Roof
    ctx.fillStyle = '#F87171';
    ctx.strokeStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-64, -44);
    ctx.lineTo(0, -92);
    ctx.lineTo(64, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Door
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-14, -8, 28, 34);
    // Windows
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(-40, -32, 20, 20);
    ctx.fillRect(20, -32, 20, 20);
    ctx.restore();
  }

  // Front hill
  ctx.fillStyle = '#6BCB54';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.86);
  ctx.quadraticCurveTo(w * 0.35, h * 0.79, w * 0.7, h * 0.87);
  ctx.quadraticCurveTo(w * 0.88, h * 0.91, w, h * 0.83);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Festive bunting flags for fruit garden & podium
  if (scene === 'fruit' || scene === 'podium') {
    const flagColors = ['#FF6B9D', '#FACC15', '#38BDF8', '#FB923C', '#34D399', '#A78BFA'];
    const flagCount = 24;
    const step = w / flagCount;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.quadraticCurveTo(w * 0.5, 112, w, 74);
    ctx.stroke();
    for (let i = 0; i < flagCount; i++) {
      const t = (i + 0.5) / flagCount;
      const fx = t * w;
      const fy = 74 + Math.sin(t * Math.PI) * 19;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(fx - step * 0.36, fy);
      ctx.lineTo(fx + step * 0.36, fy);
      ctx.lineTo(fx, fy + 34);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws a cute storybook wearable AR headpiece/mask anchored at faceCenter.
 * Designed to look crisp and delightful both over live camera video and on cartoon stage.
 */
export function drawARMask(
  ctx: CanvasRenderingContext2D,
  faceX: number,
  faceY: number,
  scaleRadius: number,
  charId: CharacterId,
  hasDuplicateBow = false,
  laneColor?: string
): void {
  const def = CHARACTERS[charId];
  const r = Math.max(42, Math.min(130, scaleRadius));

  ctx.save();
  ctx.translate(faceX, faceY);

  // Soft white storybook halo behind mask so it reads cleanly on dark/busy living rooms
  ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  const isPig =
    charId === 'peppa' ||
    charId === 'george' ||
    charId === 'mummy' ||
    charId === 'daddy';

  if (isPig) {
    // Two cute rounded pig ears on top of head
    const earPositions = [
      { x: -r * 0.42, y: -r * 0.92, rot: -0.25 },
      { x: r * 0.42, y: -r * 0.92, rot: 0.25 },
    ];
    earPositions.forEach((e) => {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.rot);
      ctx.fillStyle = def.skinColor;
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = Math.max(4, r * 0.08);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.22, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF8DB1';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.05, r * 0.1, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Headband connecting ears
    ctx.strokeStyle = laneColor ?? def.outfitColor;
    ctx.lineWidth = Math.max(6, r * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -r * 0.15, r * 0.85, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Adorable translucent pink cheeks & pig snout sticker over nose
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 126, 165, 0.55)';
    ctx.beginPath();
    ctx.arc(-r * 0.62, r * 0.12, r * 0.2, 0, Math.PI * 2);
    ctx.arc(r * 0.62, r * 0.12, r * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Cute piggy snout at nose center
    ctx.fillStyle = def.skinColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = Math.max(3.5, r * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.34, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = def.outlineColor;
    ctx.beginPath();
    ctx.arc(-r * 0.11, r * 0.05, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.11, r * 0.05, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // Character-specific accessories
    if (charId === 'daddy') {
      // Iconic Daddy Pig round black glasses + stubble smile
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(4, r * 0.08);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(-r * 0.36, -r * 0.28, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.36, -r * 0.28, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.28);
      ctx.lineTo(r * 0.12, -r * 0.28);
      ctx.stroke();
    } else if (charId === 'george') {
      // Cute green mini dinosaur cap crest on top!
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = Math.max(3, r * 0.06);
      ctx.beginPath();
      ctx.arc(0, -r * 0.92, r * 0.28, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little yellow dino spikes
      ctx.fillStyle = '#FACC15';
      [-0.14, 0, 0.14].forEach((ox) => {
        ctx.beginPath();
        ctx.moveTo(r * (ox - 0.07), -r * 1.14);
        ctx.lineTo(r * ox, -r * 1.32);
        ctx.lineTo(r * (ox + 0.07), -r * 1.14);
        ctx.closePath();
        ctx.fill();
      });
    } else if (charId === 'mummy') {
      // Sweet orange/yellow floral bow
      drawCuteBow(ctx, 0, -r * 0.98, r * 0.36, '#FB923C', '#C2410C');
      // Subtle eyelashes
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3;
      [-1, 1].forEach((side) => {
        const ex = side * r * 0.42;
        const ey = -r * 0.32;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + side * r * 0.12, ey - r * 0.1);
        ctx.stroke();
      });
    }
  } else if (charId === 'suzy') {
    // Fluffy cloud wool crown + drooping cute sheep ears
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = Math.max(4, r * 0.07);
    [-0.55, -0.25, 0.05, 0.35, 0.58].forEach((ox, idx) => {
      ctx.beginPath();
      ctx.arc(r * ox, -r * (0.88 + (idx % 2) * 0.08), r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    // Droopy pink-lined ears
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.88, -r * 0.42);
      ctx.rotate(side * 0.45);
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#D97706';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.18, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    // Rosy cheeks
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(253, 164, 175, 0.6)';
    ctx.beginPath();
    ctx.arc(-r * 0.58, r * 0.14, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.58, r * 0.14, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (charId === 'pedro') {
    // Pony ears + mane tuft + round Pedro glasses
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.48, -r * 0.96);
      ctx.rotate(side * 0.22);
      ctx.fillStyle = '#E8C59E';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = Math.max(4, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.2);
      ctx.lineTo(0, -r * 0.32);
      ctx.lineTo(r * 0.16, r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    // Brown mane tuft
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(0, -r * 0.9, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    // Pedro's dark blue glasses
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = Math.max(4, r * 0.07);
    ctx.beginPath();
    ctx.arc(-r * 0.34, -r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.34, -r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.24);
    ctx.lineTo(r * 0.12, -r * 0.24);
    ctx.stroke();
  } else if (charId === 'ai_teddy') {
    // Round teddy bear ears
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#D99B66';
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = Math.max(4, r * 0.07);
      ctx.beginPath();
      ctx.arc(side * r * 0.56, -r * 0.85, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(side * r * 0.56, -r * 0.85, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // AI Mr. Dinosaur crest
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = Math.max(4, r * 0.07);
    [-0.36, 0, 0.36].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(r * (ox - 0.16), -r * 0.82);
      ctx.lineTo(r * ox, -r * 1.24);
      ctx.lineTo(r * (ox + 0.16), -r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  // Duplicate character distinction bow (Spec 4.2: prevent fighting over Peppa!)
  if (hasDuplicateBow) {
    drawCuteBow(
      ctx,
      r * 0.64,
      -r * 1.05,
      r * 0.32,
      laneColor ?? '#FACC15',
      '#1E293B'
    );
  }

  ctx.restore();
}

function drawCuteBow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  stroke: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.ellipse(-size * 0.55, 0, size * 0.55, size * 0.34, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(size * 0.55, 0, size * 0.55, size * 0.34, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws full cartoon character head/bust (used in simulated mode, AI lanes, and photo booth fallback)
 */
export function drawCartoonCharacterBust(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  charId: CharacterId,
  hasDuplicateBow = false,
  laneColor?: string
): void {
  const def = CHARACTERS[charId];
  ctx.save();
  ctx.translate(x, y);

  // Cute dress/shirt body
  ctx.fillStyle = def.outfitColor;
  ctx.strokeStyle = def.outlineColor;
  ctx.lineWidth = Math.max(4, radius * 0.08);
  ctx.beginPath();
  ctx.moveTo(-radius * 0.85, radius * 1.65);
  ctx.quadraticCurveTo(-radius * 0.72, radius * 0.68, 0, radius * 0.62);
  ctx.quadraticCurveTo(radius * 0.72, radius * 0.68, radius * 0.85, radius * 1.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head circle
  ctx.fillStyle = def.skinColor;
  ctx.strokeStyle = def.outlineColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  [-0.26, 0.26].forEach((ox) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(radius * ox, -radius * 0.22, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(radius * ox + 2, -radius * 0.22, radius * 0.065, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cheerful smile
  ctx.strokeStyle = def.outlineColor;
  ctx.lineWidth = Math.max(3.5, radius * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, radius * 0.24, radius * 0.28, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  ctx.restore();

  // Overlay wearable AR ears / glasses / bow on top
  drawARMask(ctx, x, y, radius * 0.9, charId, hasDuplicateBow, laneColor);
}

/**
 * Draws the festive "小猪佩奇 · 欢乐大聚餐" photo frame overlay for both live preview and PNG export.
 */
export function drawPhotoFrameOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  ctx.save();

  const border = 26;
  // Cheerful storybook yellow outer frame
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = border * 2;
  ctx.strokeRect(0, 0, w, h);

  // Inner pink dashed stitch border
  ctx.strokeStyle = '#FF6B9D';
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(border + 6, border + 6, w - (border + 6) * 2, h - (border + 6) * 2);
  ctx.setLineDash([]);

  // Top festive bunting flags
  const flagColors = ['#FF6B9D', '#38BDF8', '#FB923C', '#34D399', '#A78BFA', '#FACC15'];
  const count = 18;
  const span = (w - 140) / count;
  for (let i = 0; i < count; i++) {
    const x1 = 70 + i * span;
    const x2 = x1 + span * 0.85;
    const xm = (x1 + x2) / 2;
    ctx.fillStyle = flagColors[i % flagColors.length];
    ctx.beginPath();
    ctx.moveTo(x1, border);
    ctx.lineTo(x2, border);
    ctx.lineTo(xm, border + 46);
    ctx.closePath();
    ctx.fill();
  }

  // Bottom storybook ribbon title plaque
  const plaqueW = 660;
  const plaqueH = 84;
  const px = (w - plaqueW) / 2;
  const py = h - plaqueH - 22;

  ctx.fillStyle = '#FFFDF6';
  ctx.strokeStyle = '#FF6B9D';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(px, py, plaqueW, plaqueH, 42);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#BE185D';
  ctx.font = '700 38px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🐷 小猪佩奇：欢乐大聚餐 🎉', w / 2, py + plaqueH * 0.44);

  const dateText = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillStyle = '#64748B';
  ctx.font = '700 18px "Nunito", "PingFang SC", sans-serif';
  ctx.fillText(`FAMILY PARTY MEMORIES · ${dateText}`, w / 2, py + plaqueH * 0.78);

  // Decorative corner stars
  const stars = [
    [68, 72, '#FACC15'],
    [w - 68, 72, '#38BDF8'],
    [68, h - 68, '#34D399'],
    [w - 68, h - 68, '#FB923C'],
  ] as const;
  stars.forEach(([sx, sy, color]) => {
    drawStar(ctx, sx, sy, 24, 11, 5, color, '#FFFFFF');
  });

  ctx.restore();
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  fill: string,
  stroke?: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Debug overlay showing 4-lane boundaries, MoveNet skeleton, anti-occlusion face box,
 * wrist velocities, and real-time action flags.
 */
export function drawSkeletonDebug(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frames: LanePoseFrame[],
  snapshots: LaneDetectorSnapshot[]
): void {
  ctx.save();

  // Lane dividers
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  for (let i = 1; i < 4; i++) {
    const lx = (w / 4) * i;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, h);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  frames.forEach((frame, idx) => {
    if (!frame.isPresent) return;
    const snap = snapshots[idx];
    const theme = LANE_THEMES[idx];

    // Anti-occlusion face trigger box
    const bx = (snap.faceBox.cx - snap.faceBox.radiusX) * w;
    const by = (snap.faceBox.cy - snap.faceBox.radiusY) * h;
    const bw = snap.faceBox.radiusX * 2 * w;
    const bh = snap.faceBox.radiusY * 2 * h;

    ctx.strokeStyle = frame.faceOccluded ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);

    // FaceCenter crosshair
    const fcx = frame.faceCenter.x * w;
    const fcy = frame.faceCenter.y * h;
    ctx.strokeStyle = frame.faceOccluded ? '#FACC15' : '#22C55E';
    ctx.beginPath();
    ctx.moveTo(fcx - 10, fcy);
    ctx.lineTo(fcx + 10, fcy);
    ctx.moveTo(fcx, fcy - 10);
    ctx.lineTo(fcx, fcy + 10);
    ctx.stroke();

    // Bones
    const bones: Array<[typeof frame.lShoulder, typeof frame.rShoulder]> = [
      [frame.lShoulder, frame.rShoulder],
      [frame.lShoulder, frame.lElbow],
      [frame.lElbow, frame.lWrist],
      [frame.rShoulder, frame.rElbow],
      [frame.rElbow, frame.rWrist],
      [frame.lShoulder, frame.lHip],
      [frame.rShoulder, frame.rHip],
      [frame.lHip, frame.rHip],
    ];

    ctx.strokeStyle = theme.color;
    ctx.lineWidth = 4;
    bones.forEach(([a, b]) => {
      if (a.score < 0.18 || b.score < 0.18) return;
      ctx.beginPath();
      ctx.moveTo(a.x * w, a.y * h);
      ctx.lineTo(b.x * w, b.y * h);
      ctx.stroke();
    });

    // Keypoint dots
    const pts = [
      { kp: frame.nose, label: 'N', color: '#FACC15' },
      { kp: frame.lShoulder, label: 'LS', color: '#FFFFFF' },
      { kp: frame.rShoulder, label: 'RS', color: '#FFFFFF' },
      { kp: frame.lWrist, label: 'LW', color: '#38BDF8' },
      { kp: frame.rWrist, label: 'RW', color: '#F43F5E' },
      { kp: frame.lHip, label: 'LH', color: '#CBD5E1' },
      { kp: frame.rHip, label: 'RH', color: '#CBD5E1' },
    ];
    pts.forEach(({ kp, label, color }) => {
      if (kp.score < 0.15) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(kp.x * w, kp.y * h, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 11px monospace';
      ctx.fillText(label, kp.x * w + 8, kp.y * h - 6);
    });

    // Compact telemetry box near top of lane
    const tx = idx * (w / 4) + 12;
    const ty = h - 76;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(tx, ty, 240, 62, 10);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 12px monospace';
    ctx.fillText(
      `L${idx + 1} ${frame.faceOccluded ? 'FACE:SHOULDER-EST' : 'FACE:NOSE'}`,
      tx + 10,
      ty + 20
    );
    ctx.fillText(
      `VR:${snap.rightWrist.speed.toFixed(2)} VL:${snap.leftWrist.speed.toFixed(2)}`,
      tx + 10,
      ty + 38
    );
    ctx.fillStyle = '#FACC15';
    ctx.fillText(
      `SWIPE_CD:${snap.faceSwipeCooldown.toFixed(2)}s HOLD:${(snap.confirmProgress * 100).toFixed(0)}%`,
      tx + 10,
      ty + 54
    );
  });

  ctx.restore();
}
