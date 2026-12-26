// Poišče zunanji rob kovanca (krog) v sliki sivin.
export interface CoinCircle {
  x: number;
  y: number;
  r: number;
  /** Kolikšen del kroga leži na robu (0–1). */
  coverage: number;
}

export function findCoin(
  g: Float32Array,
  w: number,
  h: number,
  from = 0.15,
  to = 0.54,
): CoinCircle | null {
  const gx = new Float32Array(w * h),
    gy = new Float32Array(w * h),
    mag = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      gx[i] =
        g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
      gy[i] =
        g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
      mag[i] = Math.hypot(gx[i], gy[i]);
    }
  const edge = Math.max(20, Float32Array.from(mag).sort()[Math.floor(w * h * 0.85)]);
  const min = Math.min(w, h),
    r0 = Math.round(min * from),
    r1 = Math.round(min * to);
  // Vsak rob glasuje za središča, ki ležijo pravokotno nanj.
  const acc = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++)
    if (mag[i] >= edge) {
      const x = i % w,
        y = (i - x) / w,
        dx = gx[i] / mag[i],
        dy = gy[i] / mag[i];
      for (let r = r0; r <= r1; r++)
        for (const s of [r, -r]) {
          const cx = Math.round(x + dx * s),
            cy = Math.round(y + dy * s);
          if (cx >= 0 && cy >= 0 && cx < w && cy < h) acc[cy * w + cx]++;
        }
    }
  const sum = new Float32Array(w * h);
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      let n = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) n += acc[(y + b) * w + x + a];
      sum[y * w + x] = n;
    }

  const A = Array.from({ length: 96 }, (_, k) => [
    Math.cos((k * Math.PI) / 48),
    Math.sin((k * Math.PI) / 48),
  ]);
  // Kolikšen del kroga leži na robu, ki je obrnjen proti središču.
  const cover = (cx: number, cy: number, r: number) => {
    let hit = 0,
      seen = 0;
    for (const [c, s] of A) {
      let ok = 0,
        inside = false;
      for (const d of [-1, 0, 1]) {
        const x = Math.round(cx + c * (r + d)),
          y = Math.round(cy + s * (r + d));
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
        inside = true;
        const i = y * w + x,
          radial = Math.abs(gx[i] * c + gy[i] * s);
        if (radial > edge * 0.6 && radial > mag[i] * 0.94) ok = 1;
      }
      if (inside) {
        seen++;
        hit += ok;
      }
    }
    return seen < A.length * 0.6 ? 0 : hit / seen;
  };
  let best: (CoinCircle & { score: number }) | null = null;
  for (let k = 0; k < 8; k++) {
    let p = 0;
    for (let i = 1; i < sum.length; i++) if (sum[i] > sum[p]) p = i;
    if (!sum[p]) break;
    const px = p % w,
      py = (p - px) / w;
    for (let y = Math.max(0, py - 6); y <= Math.min(h - 1, py + 6); y++)
      for (let x = Math.max(0, px - 6); x <= Math.min(w - 1, px + 6); x++) sum[y * w + x] = 0;
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++)
        for (let r = r0; r <= r1; r++) {
          const coverage = cover(px + dx, py + dy, r),
            score = coverage * Math.sqrt(r);
          if (coverage > 0.4 && (!best || score > best.score))
            best = { x: px + dx, y: py + dy, r, coverage, score };
        }
  }
  if (!best) return null;
  // Notranji obroč je lahko izrazitejši od zunanjega roba, zato vzamemo največji dobro pokrit krog okoli istega središča.
  let out: CoinCircle = best;
  for (let r = r1; r > best.r + 2; r--) {
    let top: CoinCircle | null = null;
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const coverage = cover(best.x + dx, best.y + dy, r);
        if (!top || coverage > top.coverage) top = { x: best.x + dx, y: best.y + dy, r, coverage };
      }
    if (top && top.coverage >= Math.max(0.5, best.coverage * 0.86)) {
      out = top;
      break;
    }
  }
  return { x: out.x, y: out.y, r: out.r, coverage: out.coverage };
}
