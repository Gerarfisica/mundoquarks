/* Clase 16 · #sim-tro y #sim-dor.  Unidades I = Mgl = 1.  MF.c16 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec, R = MF && MF.tri; if (!R) return;
  const { fmt, panel, curva, punto, horizontal, vertical } = T, rad = Math.PI / 180;
  const cons = c => { const q = c.t() * rad, s = Math.sin(q); return [c.p(), c.f() * s * s + c.p() * Math.cos(q)]; };
  const V = (q, b, a) => { const s = Math.sin(q); return (a - b * Math.cos(q)) ** 2 / (2 * s * s) + Math.cos(q); };
  /* extremo del eje como vector: n'' = -|n'|² n - b n×n' ... con el peso; evita la singularidad de θ = 0. Los dos últimos términos de k mantienen |n| = 1 */
  const fn = b => (t, y) => { const n = y.slice(0, 3), v = y.slice(3, 6), c = R.cruz(n, v), G = [n[2] * n[0], n[2] * n[1], n[2] * n[2] - 1], k = R.esc(v, v) + 6 * R.esc(n, v) + 5 * (R.esc(n, n) - 1); return [...v, ...[0, 1, 2].map(i => -k * n[i] + b * c[i] + G[i])]; };
  const Vd = (q, b) => b * b / 2 * Math.tan(q / 2) ** 2 + Math.cos(q);
  MF.c16 = { cons, V, fn, Vd };
  M.armar({
    id: 'tro', alto: 540, ids: [['p', 'tro-p', 1], ['f', 'tro-f', 2], ['t', 'tro-t', 0]], h: .004, ritmo: 2, cada: 6, largo: 1800, previo: 25,
    inicio: c => { const q = c.t() * rad, s = Math.sin(q); return [0, -s, Math.cos(q), c.f() * s, 0, 0]; }, f: (t, y, c) => fn(c.p())(t, y), guarda: y => y.slice(0, 3),
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .6, k = Math.min(W, h1) / 2.9, P = R.vista(W / 2, h1 * .56, k, -50, 20), n = S.y.slice(0, 3), O = [0, 0, 0]; ctx.save(); ctx.globalAlpha = .06; M.disco(ctx, ...P(O), k * 1.15, col['ink-2']); ctx.restore(); M.aro(ctx, ...P(O), k * 1.15, col['ink-2'], false, .7); R.flecha(ctx, P, O, [0, 0, 1.4], col['ink-2'], 1.2); R.letra(ctx, P, [0, 0, 1.5], 'z', col['ink-2']);
      R.linea(ctx, P, S.tr.map(q => R.por(1.15, q)), col.acc, 1.8); let a = R.cruz(n, [0, 0, 1]); if (R.mod(a) < 1e-3) a = [1, 0, 0]; a = R.por(1 / R.mod(a), a); const b = R.cruz(n, a), C = R.por(.62, n), an = 3 * S.t; R.seg(ctx, P, O, R.por(1.15, n), col.ink, 3); R.cara(ctx, P, R.anillo(C, a, b, .36), col.ej, col.ej, .35, 2); if (c.p()) R.seg(ctx, P, C, R.mas(C, R.por(.36 * Math.cos(an), a), R.por(.36 * Math.sin(an), b)), col.warn, 2.4); M.disco(ctx, ...P(R.por(1.15, n)), 5, col.warn);
      const [B, A] = cons(c), E = V(c.t() * rad, B, A), z = Math.acos(Math.max(-1, Math.min(1, n[2]))) / rad; let lo = 1e9; for (let i = 2; i < 179; i++) lo = Math.min(lo, V(i * rad, B, A)); const d = Math.max(.4, E - lo), p = panel(ctx, col, { x0: 44, x1: W - 14, y0: H - 36, y1: h1 + 26, a: 0, b: 180, c: lo - .3 * d, d: lo + 3 * d, tx: [0, 45, 90, 135, 180], ty: [], etX: 'θ (grados)', etY: 'potencial efectivo' });
      curva(ctx, p, g => { const v = V(g * rad, B, A); return v > lo + 3 * d ? NaN : v; }, 1, 179, col.acc, false, 2.2); horizontal(ctx, p.Y(E), p.m.x0, p.m.x1, col['ink-2']); punto(ctx, p, z, V(Math.max(.02, z * rad), B, A), col.warn, 6);
    },
    lee: (S, c) => { const n = S.y.slice(0, 3), v = S.y.slice(3), L0 = cons(c)[1], L = R.cruz(n, v)[2] + c.p() * n[2]; return [['θ', fmt(Math.acos(Math.max(-1, Math.min(1, n[2]))) / rad, 1) + '°'], ['precesión lenta, 1/pψ', c.p() ? fmt(1 / c.p(), 3) : 'no hay'], ['deriva de pφ', M.cient(L - L0)]]; }
  });
  M.armar({
    id: 'dor', alto: 380, ids: [['p', 'dor-p', 2]],
    pinta: (ctx, W, H, col, S, c) => { const b = c.p(), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: 30, a: -150, b: 150, c: -1.1, d: 2.4, tx: [-120, -60, 0, 60, 120], ty: [-1, 0, 1, 2], etX: 'θ (grados)', etY: 'Vef / Mgl' }); curva(ctx, p, g => { const v = Vd(g * rad, b); return v > 2.4 ? NaN : v; }, -150, 150, col.acc, false, 2.4); horizontal(ctx, p.Y(1), p.m.x0, p.m.x1, col['ink-2']); if (b < 2) { const q = Math.acos(Math.max(-1, Math.min(1, b - 1))) / rad; [q, -q].forEach(z => { if (z < 150 && z > -150) punto(ctx, p, z, Vd(z * rad, b), col.ok, 6); }); } punto(ctx, p, 0, 1, b < 2 ? col.bad : col.ok, 6); },
    lee: (S, c) => { const b = c.p(); return b < 2 ? [['vertical', 'inestable'], ['mínimo en', fmt(Math.acos(b - 1) / rad, 1) + '°'], ['cabecea hasta', fmt(Math.acos(b * b / 2 - 1) / rad, 1) + '°']] : [['vertical', 'estable'], ['frecuencia de cabeceo', fmt(Math.sqrt(b * b / 4 - 1), 3)]]; }
  });
})();
