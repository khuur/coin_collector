import { blur, blurWide } from './blur.ts';

// Popravi kvadratno sliko RGBA (n × n), v kateri kovanec sega do polmera rad · n / 2.
export function improve(d: Uint8ClampedArray, n: number, rad = 1): Uint8ClampedArray {
  const R = (n / 2) * rad,
    hist = new Float32Array(256),
    ring = [0, 0, 0],
    step = Math.max(1, Math.floor(n / 400));
  let count = 0;
  for (let y = 0; y < n; y += step)
    for (let x = 0; x < n; x += step) {
      const q = Math.hypot(x - n / 2, y - n / 2) / R,
        i = (y * n + x) * 4;
      // Zunanji obroč kovanca za 2 € je srebrn, zato je dobra opora za nevtralno barvo.
      if (q > 0.8 && q < 0.93 && Math.max(d[i], d[i + 1], d[i + 2]) < 250) {
        for (let c = 0; c < 3; c++) ring[c] += d[i + c];
        count++;
      }
    }
  const mean = (ring[0] + ring[1] + ring[2]) / 3,
    lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const gain = ring.map((v) => (count && v ? lim(1 + (mean / v - 1) * 0.8, 0.7, 1.5) : 1));
  const L = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++)
    L[i] =
      0.299 * d[i * 4] * gain[0] + 0.587 * d[i * 4 + 1] * gain[1] + 0.114 * d[i * 4 + 2] * gain[2];
  let total = 0;
  for (let y = 0; y < n; y += step)
    for (let x = 0; x < n; x += step)
      if (Math.hypot(x - n / 2, y - n / 2) < R * 0.96) {
        hist[lim(Math.round(L[y * n + x]), 0, 255)]++;
        total++;
      }
  const at = (p: number) => {
    let s = 0;
    for (let v = 0; v < 256; v++) if ((s += hist[v]) >= total * p) return v;
    return 255;
  };
  const lo = at(0.004),
    hi = at(0.993),
    mid = at(0.5),
    k = Math.min(1.8, 228 / Math.max(1, hi - lo));
  const base = 18 + Math.max(0, 228 - (hi - lo) * k) * 0.5,
    line = (v: number) => lim(base + (v - lo) * k, 1, 254);
  const gamma = lim(Math.log(132 / 255) / Math.log(line(mid) / 255), 0.7, 1.08);
  const tone = Float32Array.from({ length: 512 }, (_, v) => 255 * Math.pow(line(v) / 255, gamma));
  for (let i = 0; i < n * n; i++) L[i] = tone[Math.min(511, Math.round(L[i]))];
  const wide = blurWide(L, n, n * 0.02),
    fine = blur(L, n, 1, 2);
  for (let i = 0; i < n * n; i++) {
    const j = i * 4,
      old = Math.max(
        1,
        0.299 * d[j] * gain[0] + 0.587 * d[j + 1] * gain[1] + 0.114 * d[j + 2] * gain[2],
      );
    const sharp = L[i] - fine[i],
      detail = Math.abs(sharp) < 1.5 ? 0 : sharp; // šuma ne ostrimo
    const v = lim(L[i] + lim((L[i] - wide[i]) * 0.2, -16, 16) + lim(detail * 0.8, -24, 24), 0, 255),
      m = Math.min(4, v / old);
    for (let c = 0; c < 3; c++) d[j + c] = v + (d[j + c] * gain[c] * m - v) * 0.95;
  }
  return d;
}
