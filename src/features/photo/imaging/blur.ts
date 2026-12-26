/** Povprečje po vrsticah in stolpcih, večkrat: približek Gaussove zameglitve. */
export function blur(src: Float32Array, n: number, r: number, passes = 4): Float32Array {
  let a = src,
    b = new Float32Array(n * n);
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < n; y++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += a[y * n + Math.max(0, Math.min(n - 1, k))];
      for (let x = 0; x < n; x++) {
        b[x * n + y] = s / (2 * r + 1);
        s += a[y * n + Math.min(n - 1, x + r + 1)] - a[y * n + Math.max(0, x - r)];
      }
    }
    a = b;
    b = new Float32Array(n * n);
  }
  return a;
}

// Široko zameglitev računamo na pomanjšani sliki, ker je na veliki prepočasna.
export function blurWide(src: Float32Array, n: number, r: number): Float32Array {
  const k = Math.max(1, Math.floor(r / 5)),
    m = Math.ceil(n / k),
    s = new Float32Array(m * m),
    out = new Float32Array(n * n);
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      let v = 0,
        c = 0;
      for (let j = y * k; j < Math.min(n, y * k + k); j++)
        for (let i = x * k; i < Math.min(n, x * k + k); i++) {
          v += src[j * n + i];
          c++;
        }
      s[y * m + x] = v / c;
    }
  const b = blur(s, m, Math.max(2, Math.round(r / k)));
  for (let y = 0; y < n; y++) {
    const v = Math.max(0, Math.min(m - 1.001, (y + 0.5) / k - 0.5)),
      j = Math.floor(v),
      fy = v - j,
      j2 = Math.min(m - 1, j + 1);
    for (let x = 0; x < n; x++) {
      const u = Math.max(0, Math.min(m - 1.001, (x + 0.5) / k - 0.5)),
        i = Math.floor(u),
        fx = u - i,
        i2 = Math.min(m - 1, i + 1);
      out[y * n + x] =
        (b[j * m + i] * (1 - fx) + b[j * m + i2] * fx) * (1 - fy) +
        (b[j2 * m + i] * (1 - fx) + b[j2 * m + i2] * fx) * fy;
    }
  }
  return out;
}
