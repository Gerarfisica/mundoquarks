/* Integración 1 · #sim-cen y #sim-mod.  MF.i1 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, linea, horizontal, vertical } = T;
  /* V, V' con la circular en r = 1 */
  const P = [
    [r => r ** 4, r => 4 * r ** 3, 6],
    [null, r => Math.exp(-r / 3) / (r * r), 1 - 1 / 3],
    /* I1 (d): alfa² = 4ck y r_c = 3 alfa / 2k = 1 con k = 1 da c = 1/9 */
    [r => -1 / r - 1 / (9 * r ** 3), r => 1 / (r * r) + 1 / (3 * r ** 4), .5],
    [r => -(1 + .03 / (r * r)) / r, r => (1 + .09 / (r * r)) / (r * r), .91 / 1.09],
    [r => -(r ** (-2 / 3)), r => 2 / 3 * r ** (-5 / 3), 4 / 3]];
  /* fuerza apantallada: V por integración desde 1 */
  P[1][0] = r => { const n = 40, h = (r - 1) / n; let s = 0; for (let i = 0; i < n; i++) s += P[1][1](1 + h * (i + .5)); return s * h - 1; };
  const l2 = P.map(p => p[1](1)), Vef = (i, r) => l2[i] / (2 * r * r) + P[i][0](r);
  const fo = i => (t, y) => [y[1], l2[i] / y[0] ** 3 - P[i][1](y[0]), Math.sqrt(l2[i]) / (y[0] * y[0])];
  const fx = R => (t, y) => { const [a, b, c, d] = y, u = (d - 2 * b + a + c) / R; return [y[4], y[5], y[6], y[7], b - a, u, b - c, -d - u]; };
  const INI = [[0, 0, -2, 2], [1, 0, -1, 0], [1, 0, 1, -2], [1, -1, 1, 2], [2, 0, 0, 0]];
  MF.i1 = { P, l2, Vef, fo, fx, INI };
  M.armar({
    id: 'cen', alto: 540, ids: [['e', 'cen-e', 2]], elige: { v: 'cen-v' }, h: .003, ritmo: 3.2, cada: 5, largo: 5000, previo: 26,
    inicio: c => [1 + c.e(), 0, 0],
    f: (t, y, c) => fo(+c.v())(t, y), guarda: y => [y[0] * Math.cos(y[2]), y[0] * Math.sin(y[2])],
    fin: (y, t) => y[0] < .12 ? 'cayó al centro' : t > 260 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const i = +c.v(), h1 = H * .56, d = 1.12 * (1 + c.e()) * (i === 0 ? 1 : 1.05), k = Math.min(W, h1) / 2 / Math.max(d, ...S.tr.map(q => Math.hypot(...q) * 1.05)), X = v => W / 2 + k * v, Y = v => h1 / 2 - k * v;
      M.aro(ctx, X(0), Y(0), k, col['ink-2'], true); M.disco(ctx, X(0), Y(0), 5, col.warn); M.camino(ctx, S.tr, X, Y, col.acc, 1.3); M.disco(ctx, X(S.y[0] * Math.cos(S.y[2])), Y(S.y[0] * Math.sin(S.y[2])), 6, col.acc);
      const E = Vef(i, 1 + c.e()), V0 = Vef(i, 1), am = Math.max(.02, 2.2 * (E - V0)), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 38, y1: h1 + 28, a: .3, b: 2.2, c: V0 - (i === 2 ? am : .25 * am), d: V0 + 1.6 * am, tx: [.5, 1, 1.5, 2], ty: [], dx: 1, etX: 'r', etY: 'potencial efectivo' });
      curva(ctx, p, r => Math.min(V0 + 1.6 * am, Math.max(V0 - (i === 2 ? am : .25 * am), Vef(i, r))), .3, 2.2, col.ej, false, 2.2); horizontal(ctx, p.Y(E), p.m.x0, p.m.x1, col.warn); vertical(ctx, p.X(S.y[0]), p.m.y0, p.m.y1, col.acc);
    },
    lee: (S, c) => { const i = +c.v(), t = Math.sqrt(P[i][2]), m = medir(i, c.e()); return [['ω_r / ω_φ, teoría', fmt(t, 3)], ['medido', m ? fmt(m, 3) : 'no vuelve'], ['ángulo entre mínimos', m ? fmt(360 / m, 1) + '°' : '–'], ['r', fmt(S.y[0], 3)], ['estado', S.fin || 'andando']]; }
  });
  function medir(i, e) { const k = i + '|' + e; medir.m = medir.m || {}; if (k in medir.m) return medir.m[k]; let y = [1 + Math.max(e, .002), 0, 0], n = 0, v = 0, r = null; for (let j = 0; j < 40000; j++) { v = y[1]; const a = y[2]; y = M.rk4(fo(i), 0, y, .002); if (y[0] < .1) break; if (v > 0 && y[1] <= 0) { const f = v / (v - y[1]); r = 2 * Math.PI / (a + f * (y[2] - a)); break; } } return medir.m[k] = r; }
  MF.i1.medir = medir;
  M.armar({
    id: 'mod', alto: 500, ids: [], elige: { i: 'mod-i' }, h: .01, ritmo: 2.4, cada: 5, largo: 700, previo: 24,
    inicio: c => INI[+c.i()].concat([0, 0, 0, 0]), f: fx(3), guarda: (y, t) => [t, y[0], y[1], y[2], y[3]],
    pinta: (ctx, W, H, col, S) => {
      const h1 = H * .46, k = W / 4.6, y0 = 34, a = k * .19, X = [-1.45, 0, 1.45].map((e, j) => W / 2 + k * e + a * S.y[j]), th = Math.max(-1.2, Math.min(1.2, .22 * S.y[3])), l = h1 - 70, q = [X[1] + l * Math.sin(th), y0 + l * Math.cos(th)];
      M.seg(ctx, 8, y0, W - 8, y0, col['ink-2'], 1.4); M.resorte(ctx, X[0], y0, X[1], y0, col.ink, 11); M.resorte(ctx, X[1], y0, X[2], y0, col.ink, 11); M.seg(ctx, X[1], y0, ...q, col.ink, 2); M.disco(ctx, X[0], y0, 11, col.acc); M.disco(ctx, X[1], y0, 15, col.warn); M.disco(ctx, X[2], y0, 11, col.ej); M.disco(ctx, ...q, 11, col.eq);
      const v = 30, b = Math.max(v, S.t); let d = 2.2; S.tr.forEach(z => { for (let j = 1; j < 5; j++) d = Math.max(d, Math.abs(z[j])); }); d = Math.ceil(d); const p = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 38, y1: h1 + 28, a: b - v, b, c: -d, d, tx: [Math.ceil(b - v), Math.round(b - v / 2)], ty: [-d, 0, d], etX: 'tiempo', etY: 'apartamientos' }); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); [col.acc, col.warn, col.ej, col.eq].forEach((c, j) => linea(ctx, p, S.tr.map(z => [z[0], z[j + 1]]), c, 2));
    },
    lee: S => { const y = S.y; return [['izquierda, η₁', fmt(y[0], 2)], ['central, η₂', fmt(y[1], 2)], ['derecha, η₃', fmt(y[2], 2)], ['péndulo, η₄', fmt(y[3], 2)], ['impulso total', fmt(y[4] + 4 * y[5] + y[6] + y[7], 4)]]; }
  });
})();
