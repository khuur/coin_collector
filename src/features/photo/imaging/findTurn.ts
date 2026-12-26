import { blur } from './blur.ts';

// Za koliko stopinj je treba zavrteti sliko a, da bo obrnjena kot b. Obe sta sivini n × n s kovancem čez cel kvadrat.
// Primerja robove po kolobarjih, zato svetloba in barva ne motita.
// Vrne { turns, sure }: najverjetnejše zasuke, najboljši prvi, in ali je prvi nedvoumen.
export interface Turns {
  turns: number[];
  sure: boolean;
}

export function findTurn(a: Float32Array, b: Float32Array, n: number): Turns {
  const RINGS = 26,
    N = 180;
  const edges = (g: Float32Array) => {
    const m = new Float32Array(n * n),
      s = blur(g, n, 1);
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const i = y * n + x;
        m[i] = Math.hypot(s[i + 1] - s[i - 1], s[i + n] - s[i - n]);
      }
    const near = blur(m, n, Math.round(n * 0.06)); // enaka teža svetlim in temnim delom
    for (let i = 0; i < m.length; i++) m[i] /= near[i] + 1.5;
    return blur(m, n, 1);
  };
  const polar = (m: Float32Array, dx: number, dy: number, k: number) => {
    const p = new Float32Array(RINGS * N);
    for (let r = 0; r < RINGS; r++) {
      const q = (((0.12 + (0.8 * r) / (RINGS - 1)) * n) / 2) * k;
      let mean = 0,
        pow = 0;
      for (let t = 0; t < N; t++) {
        const w = (t * 2 * Math.PI) / N,
          x = Math.round(n / 2 + dx + Math.cos(w) * q),
          y = Math.round(n / 2 + dy + Math.sin(w) * q);
        mean += p[r * N + t] = x >= 0 && y >= 0 && x < n && y < n ? m[y * n + x] : 0;
      }
      mean /= N;
      for (let t = 0; t < N; t++) pow += (p[r * N + t] -= mean) ** 2;
      const g = Math.sqrt(q / n / (pow || 1)); // daljši kolobar šteje več
      for (let t = 0; t < N; t++) p[r * N + t] *= g;
    }
    return p;
  };
  const ea = edges(a),
    B = polar(edges(b), 0, 0, 1),
    peak = new Float32Array(N).fill(-1);
  for (const k of [0.92, 0.96, 1, 1.04])
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const A = polar(ea, dx * n * 0.015, dy * n * 0.015, k);
        for (let s = 0; s < N; s++) {
          let v = 0;
          for (let r = 0; r < RINGS; r++)
            for (let t = 0, o = r * N; t < N; t++) v += A[o + t] * B[o + ((t + s) % N)];
          if (v > peak[s]) peak[s] = v;
        }
      }
  // Najboljši položaji, razmaknjeni vsaj 14 stopinj.
  const turns: number[] = [],
    values: number[] = [],
    rest = Float32Array.from(peak);
  for (let q = 0; q < 5; q++) {
    let top = 0;
    for (let s = 1; s < N; s++) if (rest[s] > rest[top]) top = s;
    // Vrh med vzorci (parabola), ker je korak 2 stopinji.
    const l = peak[(top + N - 1) % N],
      h = peak[(top + 1) % N],
      c = peak[top],
      sub = Math.max(-1, Math.min(1, (l - h) / (2 * (l - 2 * c + h) || 1)));
    turns.push(((Math.round((top + sub) * 2) + 540) % 360) - 180);
    values.push(c);
    for (let d = -7; d <= 7; d++) rest[(top + d + N) % N] = -2;
  }
  return { turns, sure: values[0] > values[1] * 1.15 };
}
