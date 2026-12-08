import * as THREE from 'three';

export interface PanelDrawOptions {
  width: number;
  height: number;
  background?: string;
  borderColor?: string;
  borderWidth?: number;
  radius?: number;
}

export function createCanvasTexture(
  opts: PanelDrawOptions,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = opts.width;
  canvas.height = opts.height;
  const ctx = canvas.getContext('2d')!;

  const r = opts.radius ?? 24;
  ctx.clearRect(0, 0, opts.width, opts.height);

  drawRoundedRect(ctx, 0, 0, opts.width, opts.height, r);
  ctx.fillStyle = opts.background ?? '#0f172a';
  ctx.fill();

  if (opts.borderColor) {
    const bw = opts.borderWidth ?? 6;
    drawRoundedRect(ctx, bw / 2, bw / 2, opts.width - bw, opts.height - bw, Math.max(0, r - bw / 2));
    ctx.strokeStyle = opts.borderColor;
    ctx.lineWidth = bw;
    ctx.stroke();
  }

  draw(ctx, opts.width, opts.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const clipped = lines.slice(0, maxLines);
  const startY = y - ((clipped.length - 1) * lineHeight) / 2;
  clipped.forEach((line, idx) => {
    ctx.fillText(line, x, startY + idx * lineHeight);
  });
  return clipped.length;
}
