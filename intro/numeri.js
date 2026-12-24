/* Piccola matematica comune: numeri a caso ma sempre uguali, rumore, curve. Tutto dipende solo dal tempo e dal seme, così
   ogni fotogramma viene uguale anche se lo si rende da solo. */
export const chiudi = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const liscio = (a, b, v) => { const t = chiudi((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rampa = (a, b, v) => chiudi((v - a) / (b - a));
export const esce = (t, n = 3) => 1 - Math.pow(1 - chiudi(t), n);
export const entra = (t, n = 3) => Math.pow(chiudi(t), n);
export function caso(seme) {
  let s = (seme * 2654435761) >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const casella = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function rumore(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const r = (a, b) => mix(casella(X, Y + a, Z + b), casella(X + 1, Y + a, Z + b), u);
  return mix(mix(r(0, 0), r(1, 0), v), mix(r(0, 1), r(1, 1), v), w) * 2 - 1;
}
export function nube(x, y, z, ottave = 5, calo = 0.5) { let s = 0, a = 1, n = 0; for (let i = 0; i < ottave; i++) { s += a * rumore(x, y, z); n += a; a *= calo; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; z = z * 2.03 + 3.7; } return s / n; }
export function creste(x, y, z, ottave = 5) { let s = 0, a = 1, n = 0; for (let i = 0; i < ottave; i++) { s += a * (1 - Math.abs(rumore(x, y, z)) * 2); n += a; a *= 0.5; x = x * 2.07 + 11.3; y = y * 2.07 + 5.1; z = z * 2.07 + 7.7; } return s / n; }
/** Valore fra i punti [[tempo, valore|[valori]], ...], con curva morbida che passa da tutti. */
export function chiavi(punti, t) {
  const n = punti.length;
  if (t <= punti[0][0]) return punti[0][1];
  if (t >= punti[n - 1][0]) return punti[n - 1][1];
  let i = 0; while (t > punti[i + 1][0]) i++;
  const P = (k) => punti[chiudi(k, 0, n - 1)], [t1, a] = P(i), [t2, b] = P(i + 1), [t0, p] = P(i - 1), [t3, q] = P(i + 2), d = t2 - t1, u = (t - t1) / d;
  const uno = (p, a, b, q) => {
    let m1 = t2 > t0 ? (b - p) / (t2 - t0) * d : 0, m2 = t3 > t1 ? (q - a) / (t3 - t1) * d : 0;
    if (i === 0) m1 = b - a; if (i === n - 2) m2 = b - a;
    // niente gobbe: la pendenza non supera tre volte il salto, ed è zero dove la curva torna indietro
    if ((b - a) * m1 <= 0) m1 = 0; else if (Math.abs(m1) > 3 * Math.abs(b - a)) m1 = 3 * (b - a);
    if ((b - a) * m2 <= 0) m2 = 0; else if (Math.abs(m2) > 3 * Math.abs(b - a)) m2 = 3 * (b - a);
    const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + m1 * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + m2 * (u3 - u2);
  };
  return Array.isArray(a) ? a.map((_, k) => uno(p[k], a[k], b[k], q[k])) : uno(p, a, b, q);
}
