/* Clase 11 · #sim-mol y #sim-aco.  MF.c11 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, horizontal, rotulo } = T, rad = Math.PI / 180;
  const fm = R => (t, y) => { const p = y[1] - y[0], q = y[2] - y[1]; return [y[3], y[4], y[5], p, (q - p) / R, -q]; };
  const fa = k => { const d = 1.6; return (t, y) => { const [a, b] = y, X = d + Math.sin(b) - Math.sin(a), Y = Math.cos(b) - Math.cos(a), L = Math.hypot(X, Y), F = k * (L - d) / L; return [y[2], y[3], -Math.sin(a) + F * (X * Math.cos(a) - Y * Math.sin(a)), -Math.sin(b) - F * (X * Math.cos(b) - Y * Math.sin(b))]; }; };
  const modos = R => [1, Math.sqrt(1 + 2 / R)];
  MF.c11 = { fm, fa, modos };
  const graf = (ctx, W, H, col, S, h1, vent, d, et, series) => { const b = Math.max(vent, S.t), p = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 38, y1: h1 + 24, a: b - vent, b, c: -d, d, tx: [Math.ceil(b - vent), Math.round(b - vent / 2)], ty: [-d, 0, d], etX: 'tiempo', etY: et }); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); series.forEach(([i, c]) => linea(ctx, p, S.tr.map(q => [q[0], q[i]]), c, 2)); };
  M.armar({
    id: 'mol', alto: 500, ids: [['s', 'mol-s', 2], ['a', 'mol-a', 2], ['v', 'mol-v', 3], ['m', 'mol-m', 2]], h: .01, ritmo: 2, cada: 5, largo: 900, previo: 0,
    inicio: c => { const s = .3 * c.s(), a = .25 * c.a(), v = c.v(); return [-s + a, -2 * a / c.m(), s + a, v, v, v]; }, f: (t, y, c) => fm(c.m())(t, y), guarda: (y, t) => [t, y[0], y[1], y[2]],
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .4, k = W / 5.4, y = h1 / 2, cm = (S.y[0] + S.y[2] + c.m() * S.y[1]) / (2 + c.m()), des = cm - (((cm + 1.2) % 2.4 + 2.4) % 2.4 - 1.2), x = [-1.3, 0, 1.3].map((e, i) => W / 2 + k * (e + S.y[i] - des)), r = Math.min(20, 7 + 6 * Math.cbrt(c.m()));
      [-1.3, 0, 1.3].forEach(e => M.seg(ctx, W / 2 + k * e, y - 34, W / 2 + k * e, y + 34, col['ink-2'], 1, true)); M.resorte(ctx, x[0], y, x[1], y, col['ink-2'], 10); M.resorte(ctx, x[1], y, x[2], y, col['ink-2'], 10); M.disco(ctx, x[0], y, 13, col.acc); M.disco(ctx, x[1], y, r, col.warn); M.disco(ctx, x[2], y, 13, col.ej);
      const S2 = { t: S.t, tr: S.tr.map(q => { const m = c.v() * q[0]; return [q[0], q[1] - m, q[2] - m, q[3] - m]; }) }; graf(ctx, W, H, col, S2, h1, 30, 1, c.v() ? 'apartamiento, sin el arrastre' : 'apartamiento', [[1, col.acc], [2, col.warn], [3, col.ej]]);
    },
    lee: (S, c) => { const y = S.y, w = modos(c.m()), Es = (y[5] - y[3]) ** 2 / 4 + (y[2] - y[0]) ** 2 / 4, q = (y[0] + y[2]) / 2 - y[1], u = (y[3] + y[5]) / 2 - y[4], R = c.m(); return [['ω simétrico', fmt(w[0], 3)], ['ω antisimétrico', fmt(w[1], 3)], ['energía del simétrico', fmt(Es, 4)], ['energía del antisimétrico', fmt(R / (2 + R) * u * u + q * q, 4)]]; }
  });
  M.armar({
    id: 'aco', alto: 520, ids: [['k', 'aco-k', 2], ['a', 'aco-a', 0], ['b', 'aco-b', 0]], h: .005, ritmo: 3, cada: 14, largo: 1500, previo: 60,
    inicio: c => [c.a() * rad, c.b() * rad, 0, 0], f: (t, y, c) => fa(c.k())(t, y), guarda: (y, t) => [t, y[0] / rad, y[1] / rad],
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .46, k = Math.min(W / 3.8, h1 - 36), y0 = 14, xa = W / 2 - .8 * k, xb = W / 2 + .8 * k, P = (x, a) => [x + k * Math.sin(a), y0 + k * Math.cos(a)], p = P(xa, S.y[0]), q = P(xb, S.y[1]);
      M.seg(ctx, xa - 30, y0, xb + 30, y0, col.ink, 3); M.seg(ctx, xa, y0, ...p, col.ink, 2); M.seg(ctx, xb, y0, ...q, col.ink, 2); if (c.k() > 0) M.resorte(ctx, ...p, ...q, col['ink-2'], 12); M.disco(ctx, ...p, 10, col.acc); M.disco(ctx, ...q, 10, col.warn);
      const d = Math.max(20, 1.15 * Math.max(Math.abs(c.a()), Math.abs(c.b()))); graf(ctx, W, H, col, S, h1, 90, Math.ceil(d / 5) * 5, 'ángulos (grados)', [[1, col.acc], [2, col.warn]]);
    },
    lee: (S, c) => { const w = Math.sqrt(1 + 2 * c.k()); return [['θ₁ y θ₂', fmt(S.y[0] / rad, 1) + '° y ' + fmt(S.y[1] / rad, 1) + '°'], ['ω en fase', '1,000'], ['ω en contrafase', fmt(w, 3)], ['traspaso, π/(ω₂−ω₁)', c.k() ? fmt(Math.PI / (w - 1), 1) : 'nunca']]; }
  });
})();
