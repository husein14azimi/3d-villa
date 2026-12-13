import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, anisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWoodFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#a87849';
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 8;
  const plankH = 512 / plankRows;
  for (let r = 0; r < plankRows; r++) {
    const offset = (r % 2) * 128;
    for (let c = -1; c < 3; c++) {
      const x = c * 256 + offset;
      const y = r * plankH;
      const shade = ((r * 7 + c * 13) % 5) - 2;
      const baseR = 166 + shade * 6;
      const baseG = 118 + shade * 5;
      const baseB = 72 + shade * 4;
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(x + 1, y + 1, 254, plankH - 2);

      // Subtle wood grain fibers
      ctx.strokeStyle = `rgba(72, 42, 18, 0.14)`;
      ctx.lineWidth = 1;
      for (let g = 0; g < 10; g++) {
        const gy = y + 4 + (g / 10) * (plankH - 8);
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(
          x + 85,
          gy + Math.sin(g + r) * 3,
          x + 170,
          gy - Math.cos(g + c) * 3,
          x + 252,
          gy
        );
        ctx.stroke();
      }
    }
  }
  return finalizeTexture(canvas, anisotropy, true, 5, 5);
}

export function createMarbleFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ece9e2';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const size = 512 / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const x = c * size;
      const y = r * size;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f1ea' : '#ebe6dc';
      ctx.fillRect(x + 2, y + 2, size - 4, size - 4);

      // Delicate marble veins
      ctx.strokeStyle = 'rgba(130, 122, 110, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (r * 19 + 20) % (size - 20));
      ctx.bezierCurveTo(
        x + size * 0.35,
        y + size * 0.25,
        x + size * 0.65,
        y + size * 0.75,
        x + size - 6,
        y + size - 14
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(182, 152, 96, 0.18)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x + size * 0.2, y + 6);
      ctx.lineTo(x + size * 0.85, y + size * 0.7);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, anisotropy, true, 5, 5);
}

export function createTerrazzoFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#ddd6ca';
  ctx.fillRect(0, 0, 512, 512);

  const chips = ['#9b7b5b', '#4d5d53', '#c88c65', '#f7f4ee', '#6e737b'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rad = 2.5 + rand() * 7;
    ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
    ctx.beginPath();
    ctx.moveTo(cx + rad, cy);
    for (let k = 1; k <= 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const r2 = rad * (0.6 + rand() * 0.5);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    }
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(canvas, anisotropy, true, 6, 6);
}

export function createPlasterBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const img = ctx.createImageData(256, 256);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const v = 115 + Math.floor((seed / 4294967296) * 26);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, anisotropy, false, 6, 3);
}

export function createTileTexture(
  anisotropy: number,
  bgHex: string,
  groutHex: string,
  cols: number,
  rows: number,
  repX = 3,
  repY = 3
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, 256, 256);
  const w = 256 / cols;
  const h = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(c * w + 2, r * h + 2, w - 4, h - 4);
    }
  }
  return finalizeTexture(canvas, anisotropy, true, repX, repY);
}

export function createPersianRugTexture(
  anisotropy: number,
  variant: 'crimson' | 'teal' | 'sand'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const palettes = {
    crimson: { base: '#7f1d1d', border: '#1e293b', gold: '#d9a441', inner: '#f3e8d2' },
    teal: { base: '#115e59', border: '#172554', gold: '#e0b354', inner: '#f5efe6' },
    sand: { base: '#8c6d46', border: '#3f3f46', gold: '#e7d3b0', inner: '#faf5eb' },
  };
  const p = palettes[variant];

  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, 512, 512);

  // Outer borders
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 34;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 48, 416, 416);
  ctx.strokeRect(64, 64, 384, 384);

  // Corner spandrels
  ctx.fillStyle = p.inner;
  const corners = [
    [68, 68],
    [444, 68],
    [68, 444],
    [444, 444],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central Persian Medallion
  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = p.border;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 115 : 88;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = p.gold;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = p.inner;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 44 : 24;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle woven thread lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 512; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, anisotropy, true, 1, 1);
}

export function createGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4b7a3c';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 99;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? '#5b8f48' : '#3d6631';
    ctx.fillRect(x, y, 2, 5);
  }
  return finalizeTexture(canvas, anisotropy, true, 12, 12);
}

export function createWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1ca3c9';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(220, 248, 255, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const x = ((i * 59) % 230) + 12;
    const y = ((i * 83) % 230) + 12;
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 14, i * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeTexture(canvas, anisotropy, true, 3, 3);
}

export function createArtworkTexture(
  anisotropy: number,
  variant: 0 | 1 | 2
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 320);
  if (variant === 0) {
    ctx.fillStyle = '#f2eadc';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(128, 130, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(42, 180, 172, 92);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(88, 108, 80, 130);
  } else if (variant === 1) {
    ctx.fillStyle = '#172536';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.moveTo(20, 280);
    ctx.lineTo(128, 70);
    ctx.lineTo(236, 280);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(178, 86, 28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#faf5ed';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 160, 74, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(165, 110, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, anisotropy, true, 1, 1);
}

export function drawTVChannel(
  ctx: CanvasRenderingContext2D,
  channel: number,
  time: number
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  if (channel === 0) {
    // Standby dark slate with subtle architectural emblem
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.42, h * 0.36, w * 0.16, h * 0.28);
    return;
  }

  if (channel === 1) {
    // Cozy Crackling Fireplace
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1a0c06');
    grad.addColorStop(1, '#3b1508');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Hearth bricks
    ctx.fillStyle = '#24120c';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);

    // Dancing flames
    for (let i = 0; i < 9; i++) {
      const fx = w * (0.22 + i * 0.07);
      const fh = 55 + Math.sin(time * 7 + i * 1.7) * 18;
      const sway = Math.cos(time * 5 + i) * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.85)' : 'rgba(250, 204, 21, 0.85)';
      ctx.beginPath();
      ctx.moveTo(fx - 18, h * 0.8);
      ctx.quadraticCurveTo(fx + sway, h * 0.8 - fh, fx + 18, h * 0.8);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = 'bold 13px Vazirmatn, sans-serif';
    ctx.fillText('شبکه ۰۱ · شومینه', 14, 24);
    return;
  }

  if (channel === 2) {
    // Starry Cosmos
    ctx.fillStyle = '#070b19';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 73 + time * 12) % w);
      const sy = ((i * 41) % h);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillStyle = `rgba(224, 242, 254, ${twinkle.toFixed(2)})`;
      ctx.fillRect(sx, sy, 2.5, 2.5);
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.52, 46 + Math.sin(time) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = 'bold 13px Vazirmatn, sans-serif';
    ctx.fillText('شبکه ۰۲ · آسمان شب', 14, 24);
    return;
  }

  // Channel 3: Retro Arcade Pong
  ctx.fillStyle = '#06130f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();
  ctx.setLineDash([]);

  const ballX = w * 0.5 + Math.sin(time * 2.2) * (w * 0.36);
  const ballY = h * 0.5 + Math.cos(time * 3.1) * (h * 0.32);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(18, ballY - 22, 8, 44);
  ctx.fillRect(w - 26, h - ballY - 22, 8, 44);
  ctx.fillRect(ballX - 5, ballY - 5, 10, 10);
  ctx.font = 'bold 13px Vazirmatn, sans-serif';
  ctx.fillText('شبکه ۰۳ · بازی کلاسیک', 14, 24);
}
