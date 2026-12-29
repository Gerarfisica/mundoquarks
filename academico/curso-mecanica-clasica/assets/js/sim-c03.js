/* Clase 03 · #sim-cono y #sim-aro.  MF.c03 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, linea, punto, horizontal, rotulo } = T, rad = Math.PI / 180;
  /* cono: r(0) = 1, m = g = 1; ℓ² = β² cos α sen² α */
  const ele2 = (a, b) => b * b * Math.cos(a) * Math.sin(a) ** 2, vc = (a, b) => r => ele2(a, b) / (2 * r * r * Math.sin(a) ** 2) + r * Math.cos(a);
  const otro = b => { const k = b * b / 2; return (k + Math.sqrt(k * k + 4 * k)) / 2; }; /* k/r² + r = k + 1 → r² − k r − k = 0 */
  const fc = (a, b) => (t, y) => [y[1], ele2(a, b) / (y[0] ** 3 * Math.sin(a) ** 2) - Math.cos(a), Math.sqrt(ele2(a, b)) / (y[0] ** 2 * Math.sin(a) ** 2)];
  const va = w => q => -.5 * w * w * Math.sin(q) ** 2 - Math.cos(q), fa = (w, c) => (t, y) => [y[1], w * w * Math.sin(y[0]) * Math.cos(y[0]) - Math.sin(y[0]) - c * y[1]];
  MF.c03 = { otro, fc, fa, va, vc };
  M.armar({
    id: 'cono', alto: 580, ids: [['a', 'cono-a', 1], ['b', 'cono-b', 3]], h: .002, ritmo: 1.8, cada: 10, largo: 1600, previo: 24,
    inicio: () => [1, 0, 0], f: (t, y, c) => fc(c.a() * rad, c.b())(t, y), guarda: (y, t, c) => { const s = Math.sin(c.a() * rad); return [y[0] * s * Math.cos(y[2]), y[0] * s * Math.sin(y[2])]; },
    pinta: (ctx, W, H, col, S, c) => {
      const a = c.a() * rad, o = otro(c.b()), lo = Math.min(1, o), hi = Math.max(1, o), s = Math.sin(a), h1 = H * .6, k = Math.min(W, h1) * .46 / (hi * s), cx = W / 2, cy = h1 / 2, X = v => cx + k * v, Y = v => cy - k * v;
      [lo, hi].forEach(r => M.aro(ctx, cx, cy, r * s * k, col['ink-2'], true)); M.camino(ctx, S.tr, X, Y, col.acc, 1.6); const x = S.y[0] * s * Math.cos(S.y[2]), y = S.y[0] * s * Math.sin(S.y[2]); M.seg(ctx, cx, cy, X(x), Y(y), col['ink-2']); M.disco(ctx, X(x), Y(y), 8, col.warn); M.disco(ctx, cx, cy, 3, col.ink); rotulo(ctx, 'visto desde arriba', 6, 16, col['ink-2']);
      const V = vc(a, c.b()), E = V(1), m = V(Math.cbrt(c.b() ** 2)), al = Math.max(E - m, .15 * Math.abs(m)), p = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 40, y1: h1 + 28, a: 0, b: hi * 1.5, c: m - .4 * al, d: E + 1.2 * al, tx: [0, 1, 2, 3].filter(v => v < hi * 1.5), ty: [], etX: 'r', etY: 'V efectivo' });
      curva(ctx, p, V, lo * .2, hi * 1.5, col.acc); horizontal(ctx, p.Y(E), p.m.x0, p.m.x1, col.warn); punto(ctx, p, S.y[0], V(S.y[0]), col.warn, 6);
    },
    lee: (S, c) => { const a = c.a() * rad, o = otro(c.b()), E = y => y[1] ** 2 / 2 + vc(a, c.b())(y[0]); return [['r', fmt(S.y[0], 3)], ['r mínimo', fmt(Math.min(1, o), 3)], ['r máximo', fmt(Math.max(1, o), 3)], ['vueltas', fmt(S.y[2] / 2 / Math.PI, 2)], ['√3 sen α', fmt(Math.sqrt(3) * Math.sin(a), 3)], ['deriva de E', M.cient(E(S.y) - E(S.y0))]]; }
  });
  M.armar({
    id: 'aro', alto: 580, ids: [['w', 'aro-w', 2], ['t', 'aro-t', 0], ['c', 'aro-c', 2]], h: .002, ritmo: 1.8, cada: 12, largo: 10, previo: 10,
    inicio: c => [c.t() * rad, 0, 0], f: (t, y, c) => [...fa(c.w(), c.c())(t, y), c.w()], sigue: ['c'],
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .55, R = Math.min(W * .4, h1 * .42), cx = W / 2, cy = h1 / 2, f = S.y[2], ux = Math.cos(f), pr = q => [cx + R * Math.sin(q) * ux, cy + R * Math.cos(q) + R * .22 * Math.sin(q) * Math.sin(f)];
      M.seg(ctx, cx, cy - R * 1.18, cx, cy + R * 1.18, col['ink-2'], 1, true); const P = []; for (let i = 0; i <= 90; i++) P.push(pr(i * Math.PI / 45)); M.camino(ctx, P, v => v, v => v, col.ink, 2.4);
      const w = c.w(), q0 = w > 1 ? Math.acos(1 / w / w) : 0; [q0, -q0].forEach(q => { const [x, y] = pr(q); M.aro(ctx, x, y, 9, col.ej, false, 2); }); const [x, y] = pr(S.y[0]); M.disco(ctx, x, y, 9, col.acc);
      const V = va(w), lo = Math.min(V(0), V(q0)), hi = Math.max(1, V(Math.PI)), p = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 40, y1: h1 + 28, a: -180, b: 180, c: lo - .2 * (hi - lo), d: hi + .1 * (hi - lo), tx: [-180, -90, 0, 90, 180], ty: [], etX: 'θ (grados)', etY: 'V efectivo' });
      curva(ctx, p, d => V(d * rad), -180, 180, col.acc); let g = S.y[0] / rad; g = ((g + 180) % 360 + 360) % 360 - 180; horizontal(ctx, p.Y(S.y[1] ** 2 / 2 + V(S.y[0])), p.m.x0, p.m.x1, col.warn); punto(ctx, p, g, V(S.y[0]), col.warn, 6);
    },
    lee: (S, c) => { const w = c.w(), h = y => y[1] ** 2 / 2 + va(w)(y[0]); return [['θ', fmt((((S.y[0] / rad + 180) % 360 + 360) % 360) - 180, 1) + '°'], ['equilibrio estable', w > 1 ? '±' + fmt(Math.acos(1 / w / w) / rad, 1) + '°' : '0°'], ['frecuencia chica', fmt(w > 1 ? w * Math.sin(Math.acos(1 / w / w)) : Math.sqrt(1 - w * w), 3)], ['h', fmt(h(S.y), 3)], ['E', fmt(h(S.y) + w * w * Math.sin(S.y[0]) ** 2, 3)]]; }
  });
})();
