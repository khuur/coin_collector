// Izboljšava slike kovanca, v celoti v brskalniku: poišče kovanec, popravi barvo in svetlobo, izostri.
// Podrobnosti ne dodaja: kar kamera ni posnela, ostane neostro.

// Poišče zunanji rob kovanca (krog) v sliki sivin. Vrne { x, y, r, c } ali null; c je pokritost roba.
export function findCoin(g, w, h, from = .15, to = .54) {
  const gx = new Float32Array(w * h), gy = new Float32Array(w * h), mag = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    gx[i] = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
    gy[i] = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
    mag[i] = Math.hypot(gx[i], gy[i]);
  }
  const edge = Math.max(20, Float32Array.from(mag).sort()[Math.floor(w * h * .85)]);
  const min = Math.min(w, h), r0 = Math.round(min * from), r1 = Math.round(min * to);
  // Vsak rob glasuje za središča, ki ležijo pravokotno nanj.
  const acc = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) if (mag[i] >= edge) {
    const x = i % w, y = (i - x) / w, dx = gx[i] / mag[i], dy = gy[i] / mag[i];
    for (let r = r0; r <= r1; r++) for (const s of [r, -r]) {
      const cx = Math.round(x + dx * s), cy = Math.round(y + dy * s);
      if (cx >= 0 && cy >= 0 && cx < w && cy < h) acc[cy * w + cx]++;
    }
  }
  const sum = new Float32Array(w * h);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) n += acc[(y + b) * w + x + a]; sum[y * w + x] = n; }

  const A = Array.from({ length: 96 }, (_, k) => [Math.cos(k * Math.PI / 48), Math.sin(k * Math.PI / 48)]);
  // Kolikšen del kroga leži na robu, ki je obrnjen proti središču.
  const cover = (cx, cy, r) => {
    let hit = 0, seen = 0;
    for (const [c, s] of A) {
      let ok = 0, inside = false;
      for (const d of [-1, 0, 1]) {
        const x = Math.round(cx + c * (r + d)), y = Math.round(cy + s * (r + d));
        if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
        inside = true;
        const i = y * w + x, radial = Math.abs(gx[i] * c + gy[i] * s);
        if (radial > edge * .6 && radial > mag[i] * .94) ok = 1;
      }
      if (inside) { seen++; hit += ok; }
    }
    return seen < A.length * .6 ? 0 : hit / seen;
  };
  let best = null;
  for (let k = 0; k < 8; k++) {
    let p = 0;
    for (let i = 1; i < sum.length; i++) if (sum[i] > sum[p]) p = i;
    if (!sum[p]) break;
    const px = p % w, py = (p - px) / w;
    for (let y = Math.max(0, py - 6); y <= Math.min(h - 1, py + 6); y++) for (let x = Math.max(0, px - 6); x <= Math.min(w - 1, px + 6); x++) sum[y * w + x] = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) for (let r = r0; r <= r1; r++) {
      const c = cover(px + dx, py + dy, r);
      if (c > .4 && (!best || c * Math.sqrt(r) > best.s)) best = { x: px + dx, y: py + dy, r, c, s: c * Math.sqrt(r) };
    }
  }
  if (!best) return null;
  // Notranji obroč je lahko izrazitejši od zunanjega roba, zato vzamemo največji dobro pokrit krog okoli istega središča.
  let out = best;
  for (let r = r1; r > best.r + 2; r--) {
    let top = null;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const c = cover(best.x + dx, best.y + dy, r); if (!top || c > top.c) top = { x: best.x + dx, y: best.y + dy, r, c }; }
    if (top.c >= Math.max(.5, best.c * .86)) { out = top; break; }
  }
  return { x: out.x, y: out.y, r: out.r, c: out.c };
}

// Široko zameglitev računamo na pomanjšani sliki, ker je na veliki prepočasna.
function blurWide(src, n, r) {
  const k = Math.max(1, Math.floor(r / 5)), m = Math.ceil(n / k), s = new Float32Array(m * m), out = new Float32Array(n * n);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    let v = 0, c = 0;
    for (let j = y * k; j < Math.min(n, y * k + k); j++) for (let i = x * k; i < Math.min(n, x * k + k); i++) { v += src[j * n + i]; c++; }
    s[y * m + x] = v / c;
  }
  const b = blur(s, m, Math.max(2, Math.round(r / k)));
  for (let y = 0; y < n; y++) {
    const v = Math.max(0, Math.min(m - 1.001, (y + .5) / k - .5)), j = Math.floor(v), fy = v - j, j2 = Math.min(m - 1, j + 1);
    for (let x = 0; x < n; x++) {
      const u = Math.max(0, Math.min(m - 1.001, (x + .5) / k - .5)), i = Math.floor(u), fx = u - i, i2 = Math.min(m - 1, i + 1);
      out[y * n + x] = (b[j * m + i] * (1 - fx) + b[j * m + i2] * fx) * (1 - fy) + (b[j2 * m + i] * (1 - fx) + b[j2 * m + i2] * fx) * fy;
    }
  }
  return out;
}

function blur(src, n, r, passes = 4) { // povprečje po vrsticah in stolpcih, večkrat: približek Gaussa
  let a = src, b = new Float32Array(n * n);
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < n; y++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += a[y * n + Math.max(0, Math.min(n - 1, k))];
      for (let x = 0; x < n; x++) { b[x * n + y] = s / (2 * r + 1); s += a[y * n + Math.min(n - 1, x + r + 1)] - a[y * n + Math.max(0, x - r)]; }
    }
    a = b; b = new Float32Array(n * n);
  }
  return a;
}

// Popravi kvadratno sliko RGBA (n × n), v kateri kovanec sega do polmera rad · n / 2.
export function improve(d, n, rad = 1) {
  const R = n / 2 * rad, hist = new Float32Array(256), ring = [0, 0, 0], step = Math.max(1, Math.floor(n / 400));
  let count = 0;
  for (let y = 0; y < n; y += step) for (let x = 0; x < n; x += step) {
    const q = Math.hypot(x - n / 2, y - n / 2) / R, i = (y * n + x) * 4;
    // Zunanji obroč kovanca za 2 € je srebrn, zato je dobra opora za nevtralno barvo.
    if (q > .8 && q < .93 && Math.max(d[i], d[i + 1], d[i + 2]) < 250) { for (let c = 0; c < 3; c++) ring[c] += d[i + c]; count++; }
  }
  const mean = (ring[0] + ring[1] + ring[2]) / 3, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const gain = ring.map(v => count && v ? lim(1 + (mean / v - 1) * .8, .7, 1.5) : 1);
  const L = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) L[i] = .299 * d[i * 4] * gain[0] + .587 * d[i * 4 + 1] * gain[1] + .114 * d[i * 4 + 2] * gain[2];
  let total = 0;
  for (let y = 0; y < n; y += step) for (let x = 0; x < n; x += step) if (Math.hypot(x - n / 2, y - n / 2) < R * .96) { hist[lim(Math.round(L[y * n + x]), 0, 255)]++; total++; }
  const at = p => { let s = 0; for (let v = 0; v < 256; v++) if ((s += hist[v]) >= total * p) return v; return 255; };
  const lo = at(.004), hi = at(.993), mid = at(.5), k = Math.min(1.8, 228 / Math.max(1, hi - lo));
  const base = 18 + Math.max(0, 228 - (hi - lo) * k) * .5, line = v => lim(base + (v - lo) * k, 1, 254);
  const gamma = lim(Math.log(132 / 255) / Math.log(line(mid) / 255), .7, 1.08);
  const tone = Float32Array.from({ length: 512 }, (_, v) => 255 * Math.pow(line(v) / 255, gamma));
  for (let i = 0; i < n * n; i++) L[i] = tone[Math.min(511, Math.round(L[i]))];
  const wide = blurWide(L, n, n * .02), fine = blur(L, n, 1, 2);
  for (let i = 0; i < n * n; i++) {
    const j = i * 4, old = Math.max(1, .299 * d[j] * gain[0] + .587 * d[j + 1] * gain[1] + .114 * d[j + 2] * gain[2]);
    const sharp = L[i] - fine[i], detail = Math.abs(sharp) < 1.5 ? 0 : sharp; // šuma ne ostrimo
    const v = lim(L[i] + lim((L[i] - wide[i]) * .2, -16, 16) + lim(detail * .8, -24, 24), 0, 255), m = Math.min(4, v / old);
    for (let c = 0; c < 3; c++) d[j + c] = v + (d[j + c] * gain[c] * m - v) * .95;
  }
  return d;
}

const SURE = .6; // pod to pokritostjo raje ne režemo
// Za koliko stopinj je treba zavrteti sliko a, da bo obrnjena kot b. Obe sta sivini n × n s kovancem čez cel kvadrat.
// Primerja robove po kolobarjih, zato svetloba in barva ne motita.
// Vrne { turns, sure }: najverjetnejše zasuke, najboljši prvi, in ali je prvi nedvoumen.
export function findTurn(a, b, n) {
  const RINGS = 26, N = 180;
  const edges = g => {
    const m = new Float32Array(n * n), s = blur(g, n, 1);
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; m[i] = Math.hypot(s[i + 1] - s[i - 1], s[i + n] - s[i - n]); }
    const near = blur(m, n, Math.round(n * .06)); // enaka teža svetlim in temnim delom
    for (let i = 0; i < m.length; i++) m[i] /= near[i] + 1.5;
    return blur(m, n, 1);
  };
  const polar = (m, dx, dy, k) => {
    const p = new Float32Array(RINGS * N);
    for (let r = 0; r < RINGS; r++) {
      const q = (.12 + .8 * r / (RINGS - 1)) * n / 2 * k;
      let mean = 0, pow = 0;
      for (let t = 0; t < N; t++) {
        const w = t * 2 * Math.PI / N, x = Math.round(n / 2 + dx + Math.cos(w) * q), y = Math.round(n / 2 + dy + Math.sin(w) * q);
        mean += p[r * N + t] = x >= 0 && y >= 0 && x < n && y < n ? m[y * n + x] : 0;
      }
      mean /= N;
      for (let t = 0; t < N; t++) pow += (p[r * N + t] -= mean) ** 2;
      const g = Math.sqrt(q / n / (pow || 1)); // daljši kolobar šteje več
      for (let t = 0; t < N; t++) p[r * N + t] *= g;
    }
    return p;
  };
  const ea = edges(a), B = polar(edges(b), 0, 0, 1), peak = new Float32Array(N).fill(-1);
  for (const k of [.92, .96, 1, 1.04]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const A = polar(ea, dx * n * .015, dy * n * .015, k);
    for (let s = 0; s < N; s++) {
      let v = 0;
      for (let r = 0; r < RINGS; r++) for (let t = 0, o = r * N; t < N; t++) v += A[o + t] * B[o + (t + s) % N];
      if (v > peak[s]) peak[s] = v;
    }
  }
  // Najboljši položaji, razmaknjeni vsaj 14 stopinj.
  const turns = [], values = [], rest = Float32Array.from(peak);
  for (let q = 0; q < 5; q++) {
    let top = 0;
    for (let s = 1; s < N; s++) if (rest[s] > rest[top]) top = s;
    // Vrh med vzorci (parabola), ker je korak 2 stopinji.
    const l = peak[(top + N - 1) % N], h = peak[(top + 1) % N], c = peak[top], sub = Math.max(-1, Math.min(1, (l - h) / (2 * (l - 2 * c + h) || 1)));
    turns.push(((Math.round((top + sub) * 2) + 540) % 360) - 180); values.push(c);
    for (let d = -7; d <= 7; d++) rest[(top + d + N) % N] = -2;
  }
  return { turns, sure: values[0] > values[1] * 1.15 };
}

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; };

// Iz datoteke naredi { better, plain, found }: izboljšano in nespremenjeno sliko (platno).
// max: največji premer kovanca v pikah; manjšega ne povečujemo, da se nič ne zmehča.
export async function enhance(file, max = 2000) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    // Prvi pogled na celo sliko, nato natančneje samo okoli najdenega kovanca.
    const look = (cx, cy, hw, hh, from, to) => {
      const k = 120 / Math.min(hw, hh), w = Math.round(hw * 2 * k), h = Math.round(hh * 2 * k), [, s] = canvas(w, h);
      s.drawImage(b, (hw - cx) * k, (hh - cy) * k, b.width * k, b.height * k);
      const p = s.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) g[i] = .299 * p[i * 4] + .587 * p[i * 4 + 1] + .114 * p[i * 4 + 2];
      const f = findCoin(g, w, h, from, to);
      return f && { x: (f.x + .5) / k + cx - hw, y: (f.y + .5) / k + cy - hh, r: f.r / k, c: f.c };
    };
    let coin = look(b.width / 2, b.height / 2, b.width / 2, b.height / 2);
    if (coin) { const half = coin.r * 1.3; coin = look(coin.x, coin.y, half, half, .27, .46); }
    if (coin && coin.c < SURE) coin = null;
    const cut = (cx, cy, half, limit) => {
      const n = Math.round(Math.min(limit, Math.max(480, half * 2))), [c, x] = canvas(n), f = n / (half * 2);
      if (n === Math.round(half * 2)) x.drawImage(b, Math.round(half - cx), Math.round(half - cy)); // ena na ena, brez preračunavanja pik
      else x.drawImage(b, (half - cx) * f, (half - cy) * f, b.width * f, b.height * f);
      return [c, x, n];
    };
    // Izvirna je cela slika v kvadratu, da jo lahko ročno obrežeš kjer koli. zoom pove, kolikšna povečava lepo zapolni krog.
    const whole = Math.max(b.width, b.height) / 2, fill = whole * 2 / Math.min(b.width, b.height), MARGIN = 1.15;
    const [plain] = cut(b.width / 2, b.height / 2, whole, max * 1.5);
    const [better, x, n] = coin ? cut(coin.x, coin.y, coin.r * MARGIN, max * 1.15) : cut(b.width / 2, b.height / 2, whole, max * 1.25);
    const px = x.getImageData(0, 0, n, n);
    improve(px.data, n, coin ? 1 / MARGIN : 1 / fill);
    x.putImageData(px, 0, 0);
    return { better, plain, zoom: { better: coin ? MARGIN / 1.02 : fill, plain: fill }, found: !!coin, coin };
  } finally { b.close(); }
}

// Isto za sliki ali platni, ki ju kaže brskalnik.
export function turnBetween(mine, official) {
  const n = 160, gray = i => {
    const [, x] = canvas(n); x.drawImage(i, 0, 0, n, n);
    const p = x.getImageData(0, 0, n, n).data;
    return Float32Array.from({ length: n * n }, (_, i) => .299 * p[i * 4] + .587 * p[i * 4 + 1] + .114 * p[i * 4 + 2]);
  };
  return findTurn(gray(mine), gray(official), n);
}
