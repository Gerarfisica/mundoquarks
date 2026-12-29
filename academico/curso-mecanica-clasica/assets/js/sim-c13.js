/* Clase 13 · #sim-eul y #sim-ten.  MF.c13 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec, R = MF && MF.tri; if (!R) return;
  const { fmt, panel, curva, punto, vertical, rotulo } = T, rad = Math.PI / 180;
  const Lp = a => { const c = Math.cos(a), s = Math.sin(a); return [2 * c + s, c + 2 * s]; }, In = a => { const l = Lp(a); return l[0] * Math.cos(a) + l[1] * Math.sin(a); };
  MF.c13 = { Lp, In };
  M.armar({
    id: 'eul', alto: 440, ids: [['f', 'eul-f', 0], ['t', 'eul-t', 0], ['p', 'eul-p', 0]],
    pinta: (ctx, W, H, col, S, c) => {
      const k = Math.min(W, H) / 3.1, P = R.vista(W / 2, H * .56, k, 25, 22), f = c.f() * rad, t = c.t() * rad, q = c.p() * rad, E = R.euler(f, t, q), n = [Math.cos(f), Math.sin(f), 0], m = R.cruz(E[2], n), O = [0, 0, 0], w = R.cruz(n, [0, 0, 1]);
      R.cara(ctx, P, R.anillo(O, [1, 0, 0], [0, 1, 0], 1), col['ink-2'], col['ink-2'], .08, 1); R.ejes(ctx, P, 1.3, col['ink-2']); R.seg(ctx, P, R.por(-1.1, n), R.por(1.1, n), col.pr || col.eq, 2.4); R.caja(ctx, P, O, E, [.9, .6, .3], [col.acc, col.ej, col.warn], col.ink);
      R.linea(ctx, P, R.anillo(O, E[0], E[1], 1), col.acc, 1); [col.acc, col.ej, col.warn].forEach((z, i) => { R.flecha(ctx, P, O, R.por(1.15, E[i]), z, 2.2); R.letra(ctx, P, R.por(1.27, E[i]), 'x' + '₁₂₃'[i], z); });
      const ar = (a, b, an, r) => { const L = []; for (let i = 0; i <= 40; i++) { const s = an * i / 40; L.push(R.mas(R.por(r * Math.cos(s), a), R.por(r * Math.sin(s), b))); } R.linea(ctx, P, L, col.warn, 2); }; ar([1, 0, 0], [0, 1, 0], f, .72); ar([0, 0, 1], w, t, .8); ar(n, m, q, .88);
    },
    lee: (S, c) => { const E = R.euler(c.f() * rad, c.t() * rad, c.p() * rad), tr = E[0][0] + E[1][1] + E[2][2]; return [...E.map((e, i) => ['x' + '₁₂₃'[i], '(' + e.map(v => fmt(v, 2)).join('; ') + ')']), ['giro único equivalente', fmt(Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))) / rad, 1) + '°']]; }
  });
  M.armar({
    id: 'ten', alto: 520, ids: [['a', 'ten-a', 0]],
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .56, k = Math.min(W * .5, h1 * .62), cx = W / 2 - k * .05, cy = h1 * .55, X = x => cx + k * x, Y = y => cy - k * y, a = c.a() * rad, L = Lp(a), z = .19, F = (x, y, co) => R.flecha(ctx, p => [X(p[0]), Y(p[1])], [0, 0], [x, y], co, 3);
      R.cara(ctx, p => [X(p[0]), Y(p[1])], [[-1 / 3, -1 / 3], [2 / 3, -1 / 3], [-1 / 3, 2 / 3]], col.acc, col.acc, .16, 2); M.seg(ctx, X(-.75 * Math.cos(a)), Y(-.75 * Math.sin(a)), X(.75 * Math.cos(a)), Y(.75 * Math.sin(a)), col['ink-2'], 1.2, true); [45, 135].forEach(g => M.seg(ctx, X(-.4 * Math.cos(g * rad)), Y(-.4 * Math.sin(g * rad)), X(.4 * Math.cos(g * rad)), Y(.4 * Math.sin(g * rad)), col.eq, 1)); F(z * L[0], z * L[1], col.warn); F(.42 * Math.cos(a), .42 * Math.sin(a), col.ej); rotulo(ctx, 'ω', 16, 22, col.ej); rotulo(ctx, 'L', 40, 22, col.warn);
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 38, y1: h1 + 28, a: 0, b: 180, c: 0, d: 3.4, tx: [0, 45, 90, 135, 180], ty: [0, 1, 2, 3], etX: 'α (grados)', etY: 'I / (Ma²/36)' }); curva(ctx, p, g => In(g * rad), 0, 180, col.acc, false, 2.2); vertical(ctx, p.X(c.a()), p.m.y0, p.m.y1, col['ink-2']); punto(ctx, p, c.a(), In(a), col.warn, 6);
    },
    lee: (S, c) => { const a = c.a() * rad, L = Lp(a), d = Math.acos(Math.min(1, In(a) / Math.hypot(...L))) / rad; return [['I alrededor del eje', fmt(In(a), 3)], ['ángulo entre L y ω', fmt(d, 1) + '°'], ['eje', d < .5 ? 'principal' : 'no principal']]; }
  });
})();
