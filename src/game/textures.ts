import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassTop: THREE.CanvasTexture;
  grassSide: THREE.CanvasTexture;
  stoneBlock: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  sandstoneBlock: THREE.CanvasTexture;
  mossStoneBlock: THREE.CanvasTexture;
  darkSlateBlock: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  runeLiftAzure: THREE.CanvasTexture;
  runeLiftAmber: THREE.CanvasTexture;
  runeSliderAmber: THREE.CanvasTexture;
  runeSliderAzure: THREE.CanvasTexture;
  waterSurface: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  stainedGlass: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true,
  wrap: THREE.Wrapping = THREE.RepeatWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Deep enchanted storybook moss & clover turf (rich fantasy palette, not Mario green) */
function makeEnchantedMossTop(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const rand = seededRand(117);

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 190);
  grad.addColorStop(0, '#4e9e67');
  grad.addColorStop(1, '#347852');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft mossy patches & woodland dappled shade
  for (let i = 0; i < 60; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 12 + rand() * 28;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 196, 124, 0.24)' : 'rgba(34, 88, 66, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle carved stone flagstone peeking beneath the moss
  ctx.strokeStyle = 'rgba(218, 224, 200, 0.14)';
  ctx.lineWidth = 5;
  roundedRect(ctx, 18, 18, 220, 220, 18);
  ctx.stroke();

  // Enchanted woodland clover & tiny fairy blossoms
  ctx.lineCap = 'round';
  for (let i = 0; i < 75; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.strokeStyle = rand() > 0.45 ? '#75c481' : '#296144';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3 + rand() * 6, y - 5 - rand() * 5);
    ctx.stroke();
  }

  for (let i = 0; i < 7; i++) {
    const x = 24 + rand() * 208;
    const y = 24 + rand() * 208;
    ctx.fillStyle = rand() > 0.5 ? '#c7f5ff' : '#ffe38c';
    ctx.beginPath();
    ctx.arc(x, y, 3.0, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, anisotropy, true);
}

/** Ancient mossy cliff masonry with overhanging woodland turf */
function makeEnchantedMossSide(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const rand = seededRand(229);

  // Deep weathered earthen slate base
  ctx.fillStyle = '#5e564d';
  ctx.fillRect(0, 0, 256, 256);

  // Hand-hewn cliff stones
  for (let row = 0; row < 4; row++) {
    const y = 60 + row * 48;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset + 3;
      const shade = 0.86 + rand() * 0.22;
      ctx.fillStyle = `rgb(${Math.round(134 * shade)}, ${Math.round(121 * shade)}, ${Math.round(106 * shade)})`;
      roundedRect(ctx, x, y, 58, 42, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(38, 34, 30, 0.42)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Overhanging scalloped forest moss cap
  ctx.fillStyle = '#255c42';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 66);
  for (let x = 256; x >= 0; x -= 32) {
    ctx.quadraticCurveTo(x - 16, 86, x - 32, 66);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#479462';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 56);
  for (let x = 256; x >= 0; x -= 32) {
    ctx.quadraticCurveTo(x - 16, 74, x - 32, 56);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, anisotropy, true);
}

function makeMasonryTexture(
  anisotropy: number,
  baseRgb: [number, number, number],
  mortarColor: string,
  seed: number,
  mossy = false,
  carvedTrim = false,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const rand = seededRand(seed);

  ctx.fillStyle = mortarColor;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 4;
  const rowH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 3 : 4;
    const colW = 256 / cols;
    const offset = r % 2 === 0 ? 0 : -colW * 0.35;

    for (let c = 0; c <= cols; c++) {
      const bx = c * colW + offset + 4;
      const by = r * rowH + 4;
      const bw = colW - 8;
      const bh = rowH - 8;
      const v = 0.88 + rand() * 0.2;
      const cr = Math.min(255, Math.round(baseRgb[0] * v));
      const cg = Math.min(255, Math.round(baseRgb[1] * v));
      const cb = Math.min(255, Math.round(baseRgb[2] * v));

      ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      roundedRect(ctx, bx, by, bw, bh, 7);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 250, 238, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + 4);
      ctx.lineTo(bx + bw - 8, by + 4);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(25, 20, 18, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + bh - 3);
      ctx.lineTo(bx + bw - 8, by + bh - 3);
      ctx.stroke();
    }
  }

  if (carvedTrim) {
    // Subtle dwarven/elven inlaid cornice band
    ctx.strokeStyle = 'rgba(232, 198, 128, 0.34)';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 236, 236);
  }

  // Painterly gouache brush-strokes & weathered chisel marks
  ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const sx = rand() * 256;
    const sy = rand() * 256;
    const len = 10 + rand() * 22;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255, 248, 230, 0.08)' : 'rgba(24, 18, 14, 0.09)';
    ctx.lineWidth = 2 + rand() * 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy + (rand() - 0.5) * 6);
    ctx.stroke();
  }

  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,18,16,0.07)';
    ctx.fillRect(rand() * 256, rand() * 256, 3, 3);
  }

  if (mossy) {
    for (let i = 0; i < 20; i++) {
      const mx = rand() * 256;
      const my = rand() * 140;
      const mr = 8 + rand() * 18;
      ctx.fillStyle = 'rgba(64, 145, 92, 0.55)';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, anisotropy, true);
}

function makeStoneBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 4;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 3 : 4;
    const colW = 256 / cols;
    const offset = r % 2 === 0 ? 0 : -colW * 0.35;
    for (let c = 0; c <= cols; c++) {
      const bx = c * colW + offset + 4;
      const by = r * rowH + 4;
      ctx.fillStyle = '#dcdcdc';
      roundedRect(ctx, bx, by, colW - 8, rowH - 8, 7);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, anisotropy, false);
}

function makeWoodPlankTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const rand = seededRand(505);

  ctx.fillStyle = '#4e2f1c';
  ctx.fillRect(0, 0, 256, 256);

  const planks = 4;
  const ph = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph + 3;
    const shade = 0.86 + rand() * 0.22;
    ctx.fillStyle = `rgb(${Math.round(148 * shade)}, ${Math.round(98 * shade)}, ${Math.round(58 * shade)})`;
    roundedRect(ctx, 3, y, 250, ph - 6, 5);
    ctx.fill();

    ctx.strokeStyle = 'rgba(68, 36, 16, 0.26)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 5; g++) {
      const gy = y + 8 + g * ((ph - 18) / 4);
      ctx.beginPath();
      ctx.moveTo(8, gy);
      ctx.bezierCurveTo(86, gy + (rand() - 0.5) * 8, 170, gy + (rand() - 0.5) * 8, 248, gy);
      ctx.stroke();
    }

    // Wrought-iron studs
    ctx.fillStyle = '#d4af59';
    ctx.beginPath();
    ctx.arc(16, y + ph * 0.45, 4, 0, Math.PI * 2);
    ctx.arc(240, y + ph * 0.45, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, anisotropy, true);
}

/** Unmistakable carved interactive Rune Block texture with double directional chevrons & brass border */
function makeInteractiveRuneTexture(
  anisotropy: number,
  accent: string,
  bg: string,
  mode: 'lift' | 'slider',
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Heavy bronze outer frame
  ctx.strokeStyle = '#e6be63';
  ctx.lineWidth = 16;
  roundedRect(ctx, 8, 8, 240, 240, 20);
  ctx.stroke();

  // Inner carved recessed panel
  ctx.strokeStyle = 'rgba(15, 22, 34, 0.45)';
  ctx.lineWidth = 6;
  roundedRect(ctx, 24, 24, 208, 208, 14);
  ctx.stroke();

  // Glowing arcane directional chevrons so players instantly recognize movable blocks!
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mode === 'lift') {
    // Up chevron
    ctx.beginPath();
    ctx.moveTo(74, 102);
    ctx.lineTo(128, 52);
    ctx.lineTo(182, 102);
    ctx.stroke();

    // Down chevron
    ctx.beginPath();
    ctx.moveTo(74, 154);
    ctx.lineTo(128, 204);
    ctx.lineTo(182, 154);
    ctx.stroke();
  } else {
    // Left / Right horizontal slide chevrons
    ctx.beginPath();
    ctx.moveTo(102, 74);
    ctx.lineTo(52, 128);
    ctx.lineTo(102, 182);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(154, 74);
    ctx.lineTo(204, 128);
    ctx.lineTo(154, 182);
    ctx.stroke();
  }

  // Luminous center rune diamond
  ctx.fillStyle = '#fff9e6';
  ctx.beginPath();
  ctx.moveTo(128, 104);
  ctx.lineTo(152, 128);
  ctx.lineTo(128, 152);
  ctx.lineTo(104, 128);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, anisotropy, true);
}

/** Enchanted arcane mana water with shimmering runic caustics */
function makeManaWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  const rand = seededRand(818);

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#1fa8c9');
  grad.addColorStop(0.5, '#1783b5');
  grad.addColorStop(1, '#26b8cc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(186, 250, 255, 0.44)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 20; i++) {
    const cx = rand() * 256;
    const cy = rand() * 256;
    const rx = 16 + rand() * 34;
    const ry = 8 + rand() * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(canvas, anisotropy, true);
}

function makeContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(14, 12, 18, 0.72)');
  grad.addColorStop(0.55, 'rgba(14, 12, 18, 0.34)');
  grad.addColorStop(1, 'rgba(14, 12, 18, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(canvas, anisotropy, true, THREE.ClampToEdgeWrapping);
}

/** Cathedral Stained-Glass Rose Window Texture (luminous sapphire, ruby, gold & emerald leadwork) */
function makeStainedGlassTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);

  ctx.fillStyle = '#1b1d2e';
  ctx.fillRect(0, 0, 256, 256);

  // Jewel-toned diamond lattice lower panes
  const colors = ['#2b6de0', '#c9385b', '#e8a832', '#2ab88f', '#6b48d4'];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      ctx.fillStyle = colors[(r * 3 + c * 2) % colors.length];
      ctx.beginPath();
      const cx = c * 46 + (r % 2) * 23;
      const cy = r * 46;
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 22, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.lineTo(cx - 22, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1a1c28';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  // Radiant golden rose medallion in upper half
  const cx = 128;
  const cy = 92;
  const petalCount = 8;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#ffd85c' : '#58e2ff';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1c28';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.fillStyle = '#fff2b0';
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1c28';
  ctx.lineWidth = 5;
  ctx.stroke();

  return finalizeTexture(canvas, anisotropy, true, THREE.ClampToEdgeWrapping);
}

export function createProceduralTextures(anisotropy: number): ProceduralTextureSet {
  const grassTop = makeEnchantedMossTop(anisotropy);
  const grassSide = makeEnchantedMossSide(anisotropy);
  const stoneBlock = makeMasonryTexture(anisotropy, [186, 179, 168], '#635d55', 303, false, true);
  const stoneBump = makeStoneBumpTexture(anisotropy);
  const sandstoneBlock = makeMasonryTexture(anisotropy, [212, 176, 128], '#7c5d3c', 404, false, true);
  const mossStoneBlock = makeMasonryTexture(anisotropy, [162, 162, 154], '#53544e', 606, true, false);
  const darkSlateBlock = makeMasonryTexture(anisotropy, [92, 102, 128], '#353c4f', 707, false, true);
  const woodPlank = makeWoodPlankTexture(anisotropy);
  const runeLiftAzure = makeInteractiveRuneTexture(anisotropy, '#7af0ff', '#1e547d', 'lift');
  const runeLiftAmber = makeInteractiveRuneTexture(anisotropy, '#ffe07d', '#8c4b1e', 'lift');
  const runeSliderAmber = makeInteractiveRuneTexture(anisotropy, '#ffe07d', '#8c4b1e', 'slider');
  const runeSliderAzure = makeInteractiveRuneTexture(anisotropy, '#7af0ff', '#1e547d', 'slider');
  const waterSurface = makeManaWaterTexture(anisotropy);
  const contactShadow = makeContactShadowTexture(anisotropy);
  const stainedGlass = makeStainedGlassTexture(anisotropy);

  const all = [
    grassTop,
    grassSide,
    stoneBlock,
    stoneBump,
    sandstoneBlock,
    mossStoneBlock,
    darkSlateBlock,
    woodPlank,
    runeLiftAzure,
    runeLiftAmber,
    runeSliderAmber,
    runeSliderAzure,
    waterSurface,
    contactShadow,
    stainedGlass,
  ];

  return {
    grassTop,
    grassSide,
    stoneBlock,
    stoneBump,
    sandstoneBlock,
    mossStoneBlock,
    darkSlateBlock,
    woodPlank,
    runeLiftAzure,
    runeLiftAmber,
    runeSliderAmber,
    runeSliderAzure,
    waterSurface,
    contactShadow,
    stainedGlass,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
