function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function toFraction(value: number): string {
  const denom = 20; // step is 0.05 = 1/20
  const numer = Math.round(value * denom);
  const g = gcd(numer, denom);
  const n = numer / g;
  const d = denom / g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

export function drawCheckerboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tileSize = 16
): void {
  for (let row = 0; row * tileSize < h; row++) {
    for (let col = 0; col * tileSize < w; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? "#252525" : "#1e1e1e";
      ctx.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
    }
  }
}

export function drawAngleArc(
  ctx: CanvasRenderingContext2D,
  vertex: [number, number],
  prev: [number, number],
  next: [number, number],
  radius: number,
  color: string
): void {
  const [vx, vy] = vertex;
  const a1 = Math.atan2(prev[1] - vy, prev[0] - vx);
  const a2 = Math.atan2(next[1] - vy, next[0] - vx);

  let diff = a2 - a1;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;

  // Draw the short arc (interior angle); sweep direction depends on sign of diff
  ctx.beginPath();
  ctx.arc(vx, vy, radius, a1, a2, diff < 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.stroke();
}

// Draws 1–3 concentric arcs at a vertex (congruence notation)
export function drawAngleArcs(
  ctx: CanvasRenderingContext2D,
  vertex: [number, number],
  prev: [number, number],
  next: [number, number],
  baseRadius: number,
  count: number,
  color: string
): void {
  for (let i = 0; i < count; i++) {
    drawAngleArc(ctx, vertex, prev, next, baseRadius + i * 6, color);
  }
}

// Draws 1–3 perpendicular tick marks at the midpoint of a side (congruence notation)
export function drawSideTicks(
  ctx: CanvasRenderingContext2D,
  p1: [number, number],
  p2: [number, number],
  count: number,
  color: string
): void {
  const mx = (p1[0] + p2[0]) / 2;
  const my = (p1[1] + p2[1]) / 2;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const ux = dx / len; // unit along side
  const uy = dy / len;
  const px = -uy; // unit perpendicular
  const py = ux;

  const tickHalf = 6;
  const gap = 4;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const t = (i - (count - 1) / 2) * gap;
    const bx = mx + ux * t;
    const by = my + uy * t;
    ctx.moveTo(bx - px * tickHalf, by - py * tickHalf);
    ctx.lineTo(bx + px * tickHalf, by + py * tickHalf);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawSubscriptLabel(
  ctx: CanvasRenderingContext2D,
  letter: string,
  sub: string,
  x: number,
  y: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.font = "bold 12px monospace";
  ctx.fillText(letter, x, y);
  const w = ctx.measureText(letter).width;
  ctx.font = "bold 9px monospace";
  ctx.fillText(sub, x + w + 1, y + 4);
  ctx.restore();
}

// Works for convex polygons — checks all cross-products share the same sign
export function pointInPolygon(
  px: number,
  py: number,
  vertices: [number, number][]
): boolean {
  const n = vertices.length;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = vertices[i];
    const [bx, by] = vertices[(i + 1) % n];
    const cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    if (Math.abs(cross) < 1e-10) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return sign !== 0;
}
