import { CHARACTERS, LANE_THEMES } from '../constants/characters';
import { CharacterId, LanePoseFrame } from '../types/game';
import { LaneDetectorSnapshot } from '../vision/ActionDetector';
import { customCharacterAssets } from './CustomCharacterAssets';

export type SceneTheme =
  | 'lobby'
  | 'kitchen'
  | 'fruit'
  | 'dining'
  | 'mudyard'
  | 'night'
  | 'podium';

const SCENE_IMAGE_URLS: Record<SceneTheme, string> = {
  lobby: '/src/assets/images/bg_storybook_hill_1797677251317.jpg',
  kitchen: '/src/assets/images/bg_storybook_kitchen_1797677255765.jpg',
  fruit: '/src/assets/images/bg_storybook_picnic_1797677251223.jpg',
  dining: '/src/assets/images/bg_storybook_dining_1797679662895.jpg',
  mudyard: '/src/assets/images/bg_storybook_mudyard_1797679664070.jpg',
  night: '/src/assets/images/bg_storybook_night_1797677252953.jpg',
  podium: '/src/assets/images/bg_storybook_hill_1797677251317.jpg',
};

const imageCache: Partial<Record<SceneTheme, HTMLImageElement>> = {};
const imageLoaded: Partial<Record<SceneTheme, boolean>> = {};

function getSceneImage(scene: SceneTheme): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  if (!imageCache[scene]) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageLoaded[scene] = true;
    };
    img.onerror = () => {
      imageLoaded[scene] = false;
    };
    img.src = SCENE_IMAGE_URLS[scene];
    imageCache[scene] = img;
  }
  return imageLoaded[scene] ? imageCache[scene]! : null;
}

// Pre-warm all 6 high-resolution storybook scene backdrops at boot
if (typeof window !== 'undefined') {
  (['lobby', 'kitchen', 'fruit', 'dining', 'mudyard', 'night'] as SceneTheme[]).forEach((s) => {
    getSceneImage(s);
  });
}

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

  // Prefer the rich illustrated storybook backdrop when loaded (with high-quality 4K/8K interpolation)
  const img = !transparentSky ? getSceneImage(scene) : null;
  if (img && img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';

    // For night scene, gently crop outer 9% margin so the cream picture-book border is cropped cleanly edge-to-edge
    if (scene === 'night') {
      const cropX = img.naturalWidth * 0.085;
      const cropY = img.naturalHeight * 0.085;
      const cropW = img.naturalWidth * 0.83;
      const cropH = img.naturalHeight * 0.83;
      ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, w, h);

      // Subtle living twinkling stars overlaid on night sky
      for (let i = 0; i < 24; i++) {
        const sx = (i * 257.3) % w;
        const sy = (i * 83.7) % (h * 0.55);
        const tw = 0.35 + 0.65 * Math.sin(timeSec * 3.1 + i * 1.9);
        ctx.fillStyle = `rgba(254, 240, 138, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Aspect-cover fill for crisp 16:9 presentation at any 1080p/4K/8K scale
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }

    // Add gentle celebratory bunting overlay on podium scene
    if (scene === 'podium') {
      const flagColors = ['#FF6B9D', '#FACC15', '#38BDF8', '#FB923C', '#34D399', '#A78BFA'];
      const flagCount = 24;
      const step = w / flagCount;
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 68);
      ctx.quadraticCurveTo(w * 0.5, 104, w, 68);
      ctx.stroke();
      for (let i = 0; i < flagCount; i++) {
        const t = (i + 0.5) / flagCount;
        const fx = t * w;
        const fy = 68 + Math.sin(t * Math.PI) * 18;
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
    return;
  }

  // Fallback resolution-independent vector storybook scenery while images load
  if (scene === 'night') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0B1433');
    grad.addColorStop(0.6, '#172A5E');
    grad.addColorStop(1, '#223B7A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1E5B3A';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.82);
    ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.5, h * 0.81);
    ctx.quadraticCurveTo(w * 0.78, h * 0.9, w, h * 0.79);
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
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
    ctx.restore();
    return;
  }

  if (!transparentSky) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#72C8FA');
    sky.addColorStop(0.65, '#B6E6FF');
    sky.addColorStop(1, '#E0F5FF');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawCloud(ctx, ((timeSec * 16 + 180) % (w + 240)) - 120, h * 0.15, 1.05);
    drawCloud(ctx, ((timeSec * 11 + 880) % (w + 240)) - 120, h * 0.21, 0.85);
  }

  ctx.fillStyle = '#8BE06D';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.28, h * 0.64, w * 0.56, h * 0.77);
  ctx.quadraticCurveTo(w * 0.8, h * 0.88, w, h * 0.73);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a crisp, storybook wearable AR headpiece/mask anchored at faceCenter.
 * Resolution-independent vector math stays razor-sharp at 4K and 8K.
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
  const r = Math.max(44, Math.min(132, scaleRadius));

  // Auto-swap to drop-in custom AR mask from public/assets/characters/char_<id>_mask.png
  const customMaskImg = customCharacterAssets.getImage(charId, 'mask');
  if (customMaskImg && customMaskImg.naturalWidth > 0) {
    ctx.save();
    ctx.translate(faceX, faceY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const boxSize = r * 2.55;
    const aspect = customMaskImg.naturalWidth / customMaskImg.naturalHeight;
    const dw = aspect >= 1 ? boxSize : boxSize * aspect;
    const dh = aspect >= 1 ? boxSize / aspect : boxSize;
    ctx.drawImage(customMaskImg, -dw / 2, -dh * 0.56, dw, dh);
    if (hasDuplicateBow) {
      drawCuteBow(ctx, r * 0.64, -r * 1.05, r * 0.32, laneColor ?? '#FACC15', '#1E293B');
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(faceX, faceY);

  ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  const isPig =
    charId === 'peppa' ||
    charId === 'george' ||
    charId === 'mummy' ||
    charId === 'daddy' ||
    charId === 'grandpa';

  if (isPig) {
    // Classic upright twin pink storybook pig ears
    const earPositions = [
      { x: -r * 0.34, y: -r * 0.94, rot: -0.2 },
      { x: r * 0.34, y: -r * 0.94, rot: 0.2 },
    ];
    earPositions.forEach((e) => {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.rot);
      ctx.fillStyle = def.skinColor;
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = Math.max(4, r * 0.08);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.2, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF8DB1';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.05, r * 0.09, r * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Headband connecting ears
    ctx.strokeStyle = laneColor ?? def.outfitColor;
    ctx.lineWidth = Math.max(6, r * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.84, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    ctx.shadowBlur = 0;
    // Signature big storybook pink cheek circles
    ctx.fillStyle = 'rgba(255, 118, 162, 0.6)';
    ctx.beginPath();
    ctx.arc(-r * 0.62, r * 0.14, r * 0.21, 0, Math.PI * 2);
    ctx.arc(r * 0.62, r * 0.14, r * 0.21, 0, Math.PI * 2);
    ctx.fill();

    // Cute piggy snout sticker at nose center
    ctx.fillStyle = '#FF9EB8';
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = Math.max(3.5, r * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.33, r * 0.23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = def.outlineColor;
    ctx.beginPath();
    ctx.arc(-r * 0.11, r * 0.05, r * 0.058, 0, Math.PI * 2);
    ctx.arc(r * 0.11, r * 0.05, r * 0.058, 0, Math.PI * 2);
    ctx.fill();

    if (charId === 'daddy') {
      // Daddy Pig iconic thin round black glasses
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(4, r * 0.075);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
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
      // George green mini dino cap crest
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = Math.max(3, r * 0.06);
      ctx.beginPath();
      ctx.arc(0, -r * 0.92, r * 0.28, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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
      drawCuteBow(ctx, 0, -r * 0.98, r * 0.35, '#FB923C', '#C2410C');
    } else if (charId === 'grandpa') {
      // Grandpa Pig iconic white sailor captain hat + fluffy white beard!
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = Math.max(4, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.88);
      ctx.quadraticCurveTo(0, -r * 1.48, r * 0.7, -r * 0.88);
      ctx.lineTo(r * 0.58, -r * 0.66);
      ctx.lineTo(-r * 0.58, -r * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Navy band + gold anchor emblem
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(-r * 0.58, -r * 0.8, r * 1.16, r * 0.16);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, -r * 0.98, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      // Fluffy white beard below chin
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = Math.max(3, r * 0.055);
      ctx.beginPath();
      ctx.arc(0, r * 0.52, r * 0.54, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.quadraticCurveTo(0, r * 0.74, -r * 0.53, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (charId === 'suzy') {
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = Math.max(4, r * 0.07);
    [-0.54, -0.24, 0.06, 0.34, 0.56].forEach((ox, idx) => {
      ctx.beginPath();
      ctx.arc(r * ox, -r * (0.88 + (idx % 2) * 0.08), r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.86, -r * 0.4);
      ctx.rotate(side * 0.45);
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#B45309';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.17, r * 0.33, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (charId === 'pedro') {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.46, -r * 0.95);
      ctx.rotate(side * 0.2);
      ctx.fillStyle = '#E8C59E';
      ctx.strokeStyle = '#78350F';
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
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = Math.max(4, r * 0.075);
    ctx.beginPath();
    ctx.arc(-r * 0.34, -r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.34, -r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.24);
    ctx.lineTo(r * 0.12, -r * 0.24);
    ctx.stroke();
  } else if (charId === 'rebecca') {
    // Rebecca Rabbit — Tall fluffy twin bunny ears + cute pink bunny nose & whiskers
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.34, -r * 1.24);
      ctx.rotate(side * 0.18);
      ctx.fillStyle = '#E7D5C4';
      ctx.strokeStyle = '#9A7B63';
      ctx.lineWidth = Math.max(4, r * 0.075);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.2, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.04, r * 0.095, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = '#9A7B63';
    ctx.lineWidth = Math.max(3, r * 0.055);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.06, r * 0.16, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = Math.max(3, r * 0.05);
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.26, r * 0.04);
      ctx.lineTo(side * r * 0.72, -r * 0.04);
      ctx.moveTo(side * r * 0.26, r * 0.14);
      ctx.lineTo(side * r * 0.72, r * 0.22);
      ctx.stroke();
    });
  } else if (charId === 'danny') {
    // Danny Dog — Floppy warm brown puppy ears + shiny black puppy nose
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.84, -r * 0.36);
      ctx.rotate(side * 0.34);
      ctx.fillStyle = '#A16207';
      ctx.strokeStyle = '#713F12';
      ctx.lineWidth = Math.max(4, r * 0.075);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.24, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    // Headband
    ctx.strokeStyle = '#818CF8';
    ctx.lineWidth = Math.max(6, r * 0.1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.84, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Shiny black dog nose
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.06, r * 0.24, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.07, r * 0.01, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
  } else if (charId === 'candy') {
    // Candy Cat — Pointy ginger kitty ears + playful whiskers + pink triangle nose
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.5, -r * 0.96);
      ctx.rotate(side * 0.22);
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = '#C2410C';
      ctx.lineWidth = Math.max(4, r * 0.075);
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, r * 0.22);
      ctx.lineTo(0, -r * 0.36);
      ctx.lineTo(r * 0.24, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, r * 0.14);
      ctx.lineTo(0, -r * 0.18);
      ctx.lineTo(r * 0.12, r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, 0);
    ctx.lineTo(r * 0.14, 0);
    ctx.lineTo(0, r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = Math.max(3.5, r * 0.055);
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.28, r * 0.02);
      ctx.lineTo(side * r * 0.82, -r * 0.08);
      ctx.moveTo(side * r * 0.28, r * 0.14);
      ctx.lineTo(side * r * 0.84, r * 0.18);
      ctx.moveTo(side * r * 0.26, r * 0.25);
      ctx.lineTo(side * r * 0.76, r * 0.36);
      ctx.stroke();
    });
  } else if (charId === 'emily') {
    // Emily Elephant — Big fan elephant ears + cute curving trunk sticker
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(4, r * 0.075);
      ctx.beginPath();
      ctx.ellipse(side * r * 0.96, -r * 0.1, r * 0.44, r * 0.56, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 207, 232, 0.72)';
      ctx.beginPath();
      ctx.ellipse(side * r * 0.94, -r * 0.08, r * 0.24, r * 0.34, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
    // Cute upward-curling mini elephant trunk
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(4, r * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, 0);
    ctx.quadraticCurveTo(0, r * 0.54, r * 0.44, r * 0.36);
    ctx.quadraticCurveTo(r * 0.56, r * 0.26, r * 0.44, r * 0.18);
    ctx.quadraticCurveTo(r * 0.16, r * 0.3, r * 0.14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (charId === 'zoe') {
    // Zoe Zebra — Black-and-white striped ears + spiky mohawk mane
    ctx.fillStyle = '#0F172A';
    [-0.24, 0, 0.24].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(r * (ox - 0.14), -r * 0.8);
      ctx.lineTo(r * ox, -r * 1.28);
      ctx.lineTo(r * (ox + 0.14), -r * 0.8);
      ctx.closePath();
      ctx.fill();
    });
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * r * 0.52, -r * 0.96);
      ctx.rotate(side * 0.22);
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(4, r * 0.075);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.18, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-r * 0.14, -r * 0.08, r * 0.28, r * 0.09);
      ctx.restore();
    });
    ctx.shadowBlur = 0;
    // Cute zebra stripe cheek marks
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(4, r * 0.07);
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.5, r * 0.05);
      ctx.lineTo(side * r * 0.76, r * 0.01);
      ctx.moveTo(side * r * 0.48, r * 0.22);
      ctx.lineTo(side * r * 0.74, r * 0.2);
      ctx.stroke();
    });
  } else if (charId === 'ai_teddy') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = '#D99B66';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = Math.max(4, r * 0.07);
      ctx.beginPath();
      ctx.arc(side * r * 0.54, -r * 0.85, r * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(side * r * 0.54, -r * 0.85, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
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
 * Full classic British picture-book side-profile character figure for Simulated Mode,
 * AI lanes, and Photo Booth. Resolution-independent vector curves look razor-sharp at 4K/8K.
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

  // Auto-swap to drop-in custom character portrait from public/assets/characters/char_<id>.png
  const customPortraitImg = customCharacterAssets.getImage(charId, 'portrait');
  if (customPortraitImg && customPortraitImg.naturalWidth > 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Soft ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, radius * 1.85, radius * 0.92, radius * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    const targetH = radius * 3.35;
    const aspect = customPortraitImg.naturalWidth / customPortraitImg.naturalHeight;
    const dw = targetH * aspect;
    const dh = targetH;
    ctx.drawImage(customPortraitImg, -dw / 2, -dh * 0.44, dw, dh);

    if (hasDuplicateBow) {
      drawCuteBow(ctx, radius * 0.65, -radius * 1.0, radius * 0.34, laneColor ?? '#FACC15', '#1E293B');
    }
    ctx.restore();
    return;
  }

  const s = radius / 44; // Normalize to clean design coordinate unit
  const isPig =
    charId === 'peppa' ||
    charId === 'george' ||
    charId === 'mummy' ||
    charId === 'daddy' ||
    charId === 'grandpa';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Soft storybook ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 95, 42, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute stick legs & classic shiny black shoes
  ctx.strokeStyle = def.skinColor;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 72);
  ctx.lineTo(-14, 92);
  ctx.moveTo(14, 72);
  ctx.lineTo(14, 92);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(-20, 93, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(8, 93, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic flat bell/trapezoid dress or jumper
  ctx.fillStyle = def.outfitColor;
  ctx.strokeStyle = def.outlineColor;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 74);
  ctx.quadraticCurveTo(-30, 26, 0, 24);
  ctx.quadraticCurveTo(30, 26, 34, 74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute curly piggy tail sticking out the right side
  if (isPig) {
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(32, 62);
    ctx.bezierCurveTo(46, 56, 48, 72, 38, 70);
    ctx.bezierCurveTo(32, 68, 42, 56, 50, 66);
    ctx.stroke();
  }

  // Stick arms
  ctx.strokeStyle = def.outlineColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-28, 42);
  ctx.lineTo(-50, 32);
  ctx.moveTo(28, 42);
  ctx.lineTo(50, 32);
  ctx.stroke();

  if (isPig) {
    // Upright twin pink ears
    [-6, 12].forEach((ex, i) => {
      ctx.save();
      ctx.translate(ex, -46);
      ctx.rotate(i === 0 ? -0.18 : 0.14);
      ctx.fillStyle = def.skinColor;
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Iconic side-profile curved snout + round face
    ctx.fillStyle = def.skinColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.bezierCurveTo(-48, -26, -54, -14, -50, -3);
    ctx.bezierCurveTo(-46, 6, -34, 6, -24, 6);
    ctx.bezierCurveTo(-18, 22, -4, 30, 12, 29);
    ctx.bezierCurveTo(32, 28, 44, 12, 42, -8);
    ctx.bezierCurveTo(40, -28, 24, -40, 4, -39);
    ctx.bezierCurveTo(-8, -38, -18, -32, -26, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Snout oval tip + two nostrils
    ctx.save();
    ctx.translate(-44, -10);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#FF9EB8';
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.outlineColor;
    ctx.beginPath();
    ctx.arc(-2, -3.5, 2.4, 0, Math.PI * 2);
    ctx.arc(2.5, 2.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Twin side-by-side eyes
    [
      [-12, -16],
      [6, -17],
    ].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = def.outlineColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ex, ey, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Big signature rosy cheek
    ctx.fillStyle = def.cheekColor;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(20, 2, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Bright happy smile
    ctx.strokeStyle = '#D92D6B';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(-2, 4, 14, 0.16 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    if (charId === 'daddy') {
      // Daddy's glasses + stubble
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-12, -16, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -17, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -17);
      ctx.lineTo(36, -19);
      ctx.stroke();
    } else if (charId === 'mummy') {
      drawCuteBow(ctx, 4, -44, 14, '#FB923C', '#C2410C');
    } else if (charId === 'george') {
      // Tiny green dino plush tucked by George's arm
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(46, 28, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (charId === 'grandpa') {
      // Grandpa Pig white beard & sailor captain hat
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, 18);
      ctx.quadraticCurveTo(6, 40, 34, 14);
      ctx.quadraticCurveTo(10, 22, -16, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-26, -34);
      ctx.quadraticCurveTo(6, -60, 36, -32);
      ctx.lineTo(32, -24);
      ctx.lineTo(-24, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(-24, -30, 56, 7);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(6, -40, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (charId === 'suzy') {
    // Side-profile storybook sheep
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-2, -6, 38, 30, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wool clouds
    ctx.fillStyle = '#FFFFFF';
    [
      [-10, -34, 11],
      [6, -37, 12],
      [22, -32, 11],
      [32, -18, 10],
    ].forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    // Eyes & cheek
    [
      [-12, -14],
      [6, -15],
    ].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath();
    ctx.arc(18, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-4, 4, 12, 0.16 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  } else if (charId === 'pedro') {
    // Side-profile storybook pony
    ctx.fillStyle = '#E8C59E';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-2, -6, 39, 30, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ears + dark mane
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(2, -52);
    ctx.lineTo(10, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(16, -34);
    ctx.quadraticCurveTo(36, -24, 38, 12);
    ctx.stroke();
    // Eyes + blue glasses
    [
      [-12, -14],
      [6, -15],
    ].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1E3A8A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ex, ey, 9.8, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else if (charId === 'rebecca') {
    // Rebecca Rabbit — Tall bunny ears + side-profile rabbit head
    [-6, 12].forEach((ex, i) => {
      ctx.save();
      ctx.translate(ex, -56);
      ctx.rotate(i === 0 ? -0.2 : 0.22);
      ctx.fillStyle = '#E7D5C4';
      ctx.strokeStyle = '#9A7B63';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.ellipse(0, 2, 4, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = '#E7D5C4';
    ctx.strokeStyle = '#9A7B63';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-2, -6, 38, 30, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [[-12, -14], [6, -15]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(-38, -2, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath();
    ctx.arc(18, 2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-4, 4, 12, 0.16 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  } else if (charId === 'danny') {
    // Danny Dog — Floppy puppy ears + black dog nose
    ctx.save();
    ctx.translate(32, -8);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#A16207';
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#C89B6E';
    ctx.strokeStyle = '#7C4A22';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-3, -6, 39, 30, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(-40, -6, 7.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-12, -14], [6, -15]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-4, 4, 13, 0.16 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  } else if (charId === 'candy') {
    // Candy Cat — Pointy ginger ears + whiskers
    [-16, 16].forEach((ex, i) => {
      ctx.save();
      ctx.translate(ex, -36);
      ctx.rotate(i === 0 ? -0.25 : 0.25);
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = '#C2410C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.lineTo(0, -18);
      ctx.lineTo(12, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.fillStyle = '#FDBA74';
    ctx.strokeStyle = '#C2410C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -6, 35, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [[-12, -12], [12, -12]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.lineTo(5, -2);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 2.6;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 16, 0);
      ctx.lineTo(side * 40, -5);
      ctx.moveTo(side * 16, 6);
      ctx.lineTo(side * 40, 10);
      ctx.stroke();
    });
  } else if (charId === 'emily') {
    // Emily Elephant — Big fan ear + curving trunk
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(30, -6, 20, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FBCFE8';
    ctx.beginPath();
    ctx.ellipse(30, -6, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(0, -6, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Upward curving trunk
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(-52, -12, -52, -30);
    ctx.quadraticCurveTo(-52, -38, -42, -34);
    ctx.quadraticCurveTo(-40, -22, -26, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    [[-12, -14], [6, -15]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.arc(16, 4, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (charId === 'zoe') {
    // Zoe Zebra — Black & white striped pony head
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(8, -38);
    ctx.lineTo(28, -40);
    ctx.lineTo(36, -18);
    ctx.lineTo(42, 4);
    ctx.lineTo(26, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-2, -6, 38, 30, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp zebra stripes
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(-6, -24);
    ctx.moveTo(10, -34);
    ctx.lineTo(8, -24);
    ctx.moveTo(30, -10);
    ctx.lineTo(20, -8);
    ctx.moveTo(28, 4);
    ctx.lineTo(18, 4);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(-36, -4, 6.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-12, -14], [6, -15]].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Teddy / Mr. Dinosaur AI buddy
    ctx.fillStyle = def.skinColor;
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -6, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    [
      [-12, -12],
      [12, -12],
    ].forEach(([ex, ey]) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = def.outlineColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 4, 12, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  }

  // Duplicate character distinction bow
  if (hasDuplicateBow) {
    drawCuteBow(ctx, 28, -42, 14, laneColor ?? '#FACC15', '#1E293B');
  }

  ctx.restore();
}

/**
 * Draws the festive "小猪佩奇 · 欢乐大聚餐" photo frame overlay for both live preview and 4K PNG export.
 */
export function drawPhotoFrameOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  ctx.save();

  const border = 26;
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = border * 2;
  ctx.strokeRect(0, 0, w, h);

  ctx.strokeStyle = '#FF6B9D';
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(border + 6, border + 6, w - (border + 6) * 2, h - (border + 6) * 2);
  ctx.setLineDash([]);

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

  const plaqueW = 680;
  const plaqueH = 88;
  const px = (w - plaqueW) / 2;
  const py = h - plaqueH - 22;

  ctx.fillStyle = '#FFFDF6';
  ctx.strokeStyle = '#FF6B9D';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(px, py, plaqueW, plaqueH, 44);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#BE185D';
  ctx.font = '700 38px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🐷 小猪佩奇：欢乐大聚餐 🎉', w / 2, py + plaqueH * 0.43);

  const dateText = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillStyle = '#64748B';
  ctx.font = '700 18px "Nunito", "PingFang SC", sans-serif';
  ctx.fillText(`FAMILY PARTY MEMORIES · ${dateText}`, w / 2, py + plaqueH * 0.78);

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

export function drawSkeletonDebug(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frames: LanePoseFrame[],
  snapshots: LaneDetectorSnapshot[]
): void {
  ctx.save();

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

    const bx = (snap.faceBox.cx - snap.faceBox.radiusX) * w;
    const by = (snap.faceBox.cy - snap.faceBox.radiusY) * h;
    const bw = snap.faceBox.radiusX * 2 * w;
    const bh = snap.faceBox.radiusY * 2 * h;

    ctx.strokeStyle = frame.faceOccluded ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);

    const fcx = frame.faceCenter.x * w;
    const fcy = frame.faceCenter.y * h;
    ctx.strokeStyle = frame.faceOccluded ? '#FACC15' : '#22C55E';
    ctx.beginPath();
    ctx.moveTo(fcx - 10, fcy);
    ctx.lineTo(fcx + 10, fcy);
    ctx.moveTo(fcx, fcy - 10);
    ctx.lineTo(fcx, fcy + 10);
    ctx.stroke();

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
