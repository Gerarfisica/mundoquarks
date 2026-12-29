/* Clase 14 · #sim-con y #sim-pla.  MF.c14 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec, R = MF && MF.tri; if (!R) return;
  const { fmt, panel, curva, punto, vertical, horizontal } = T, rad = Math.PI / 180;
  const fp = (k, g) => (t, y) => [y[1], -Math.sin(y[0]) * (.75 + Math.cos(y[0])) - k * Math.cos(y[0]) - g * y[1]];
  const Vp = (q, k) => -.75 * Math.cos(q) - .5 * Math.cos(q) ** 2 + k * Math.sin(q);
  const Tc = a => 3 / 40 * (1 + 5 * Math.cos(a) ** 2);
  MF.c14 = { fp, Vp, Tc };
  M.armar({
    id: 'con', alto: 420, ids: [['a', 'con-a', 0]], h: .01, ritmo: 1, inicio: () => [.4], f: () => [.6], fin: () => '', previo: 1,
    pinta: (ctx, W, H, col, S, c) => {
      const a = c.a() * rad, f = S.y[0], n = (.4 - f) / Math.sin(a), g = 1.25 * Math.cos(a), h = g * Math.cos(a), r = g * Math.sin(a), k = Math.min(W / 3.2, H / 2.7), P = R.vista(W / 2, H * .6, k, -60, 26), O = [0, 0, 0], e = [Math.cos(a) * Math.cos(f), Math.cos(a) * Math.sin(f), Math.sin(a)], u = [-Math.sin(a) * Math.cos(f), -Math.sin(a) * Math.sin(f), Math.cos(a)], v = R.cruz(e, u), C = R.por(h, e), q = s => R.mas(C, R.por(r * Math.cos(s), u), R.por(r * Math.sin(s), v));
      R.cara(ctx, P, R.anillo(O, [1, 0, 0], [0, 1, 0], g), col['ink-2'], col['ink-2'], .08, 1); R.flecha(ctx, P, O, [0, 0, 1.15], col['ink-2'], 1.3); R.letra(ctx, P, [0, 0, 1.25], 'z', col['ink-2']);
      const caras = []; for (let i = 0; i < 24; i++) { const s = 2 * Math.PI * i / 24, z = 2 * Math.PI * (i + 1) / 24, A = q(s), B = q(z); caras.push([P.prof(R.mas(A, B)) / 3, [O, A, B]]); } caras.sort((x, y) => x[0] - y[0]).forEach(x => R.cara(ctx, P, x[1], null, col.acc, .16)); R.cara(ctx, P, R.anillo(C, u, v, r), col.acc, col.acc, .2, 2);
      for (let i = 0; i < 6; i++) R.seg(ctx, P, C, q(n + i * Math.PI / 3), i ? col['ink-2'] : col.warn, i ? .7 : 2.4); M.disco(ctx, ...P(q(n)), 6, col.warn);
      const w = -Math.min(1.5, .55 / Math.tan(a)); R.flecha(ctx, P, O, [w * Math.cos(f), w * Math.sin(f), 0], col.ej, 3); R.letra(ctx, P, [(w - .12) * Math.cos(f), (w - .12) * Math.sin(f), 0], 'ω', col.ej); R.seg(ctx, P, O, [g * Math.cos(f), g * Math.sin(f), 0], col.ej, 2.4, true);
    },
    lee: (S, c) => { const a = c.a() * rad; return [['ω / φ̇', fmt(1 / Math.tan(a), 3)], ['giros propios por vuelta', fmt(1 / Math.sin(a), 3)], ['T / (M h² φ̇²)', fmt(Tc(a), 4)]]; }
  });
  M.armar({
    id: 'pla', alto: 520, ids: [['q', 'pla-t', 0], ['k', 'pla-k', 2], ['g', 'pla-g', 2]], h: .005, ritmo: 1.5, cada: 5, largo: 10, previo: 4, inicio: c => [c.q() * rad, 0], f: (t, y, c) => fp(c.k(), c.g())(t, y), fin: (y, t, c) => t > 5 && c.g() > 0 && Math.abs(y[1]) < 1e-4 && Math.abs(fp(c.k(), 0)(0, y)[1]) < 1e-3 ? 'en equilibrio' : t > 90 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .54, k = Math.min(W / 3.4, h1 / 2.3), cx = W / 2 - k * .45, cy = h1 / 2, q = S.y[0]; M.seg(ctx, cx, cy - k * .9, cx, cy + k * .9, col['ink-2'], 1.2, true); M.seg(ctx, cx - k / 2, cy, cx + k / 2, cy, col.ink, 5); M.seg(ctx, cx + k / 2, cy, cx + k * (.5 + Math.cos(q)), cy - k * Math.sin(q), col.acc, 5); M.disco(ctx, cx + k / 2, cy, 5, col.warn); T.rotulo(ctx, 'Ω', cx + 10, cy - k * .9 + 6, col.ink);
      let z = ((q + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; const V = []; for (let i = -180; i <= 180; i += 3) V.push(Vp(i * rad, c.k())); const lo = Math.min(...V), hi = Math.max(...V), m = .1 * (hi - lo), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 38, y1: h1 + 26, a: -180, b: 180, c: lo - m, d: hi + m, tx: [-180, -90, 0, 90, 180], ty: [], etX: 'θ (grados)', etY: 'potencial efectivo' });
      curva(ctx, p, g => Vp(g * rad, c.k()), -180, 180, col.acc, false, 2.2); punto(ctx, p, z / rad, Vp(z, c.k()), col.warn, 6);
    },
    lee: (S, c) => { const e = M.raices(q => fp(c.k(), 0)(0, [q, 0])[1], -Math.PI + 1e-4, Math.PI + 1e-3, 1440).filter(q => fp(c.k(), 0)(0, [q + 1e-3, 0])[1] < 0).map(q => fmt(q / rad, 0) + '°'); return [['θ', fmt(S.y[0] / rad, 1) + '°'], ['equilibrios estables', e.join(' y ')], ...(S.fin ? [['estado', S.fin]] : [])]; }
  });
})();
