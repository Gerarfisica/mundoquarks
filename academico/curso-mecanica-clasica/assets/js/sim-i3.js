/* Integración 3 · #sim-cua.  MF.i3 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, rotulo } = T, P = Math.PI;
  /* q, p, S y ángulo exactos, con m = 1 */
  const est = (t, E, w, d) => { const a = w * t + d, A = Math.sqrt(2 * E) / w; return { q: A * Math.sin(a), p: A * w * Math.cos(a), S: E / (2 * w) * (Math.sin(2 * a) - Math.sin(2 * d)), th: ((a % (2 * P)) + 2 * P) % (2 * P), J: E / w }; };
  MF.i3 = { est };
  M.armar({
    id: 'cua', alto: 520, ids: [['e', 'cua-e', 2], ['w', 'cua-w', 2], ['d', 'cua-d', 0]], h: .01, ritmo: 1.5, cada: 5, largo: 2000, previo: 5,
    inicio: c => { const s = est(0, c.e(), c.w(), c.d() * P / 180); return [s.q, s.p, 0]; }, f: (t, y, c) => [y[1], -(c.w() ** 2) * y[0], y[1] ** 2 / 2 - c.w() ** 2 * y[0] ** 2 / 2], guarda: (y, t) => [t, y[0], y[1], y[2]], fin: (y, t) => t > 25 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const E = c.e(), w = c.w(), Q = Math.sqrt(2 * E) / w, K = Math.sqrt(2 * E), g = 44, xm = W / 2, h = H / 2, y = S.y, t = S.t, s = est(t, E, w, c.d() * P / 180), q = 1.15 * Q, k = 1.15 * K, r = 1.2 * Math.max(E / (2 * w) * 2, .1);
      const a = panel(ctx, col, { x0: g, x1: xm - 12, y0: h - 34, y1: 30, a: 0, b: 25, c: -q, d: q, tx: [0, 10, 20], ty: [0] }), b = panel(ctx, col, { x0: xm + g - 8, x1: W - 10, y0: h - 34, y1: 30, a: -q, b: q, c: -k, d: k, tx: [0], ty: [0] });
      const d = panel(ctx, col, { x0: g, x1: xm - 12, y0: H - 32, y1: h + 30, a: 0, b: 25, c: -r, d: r, tx: [0, 10, 20], ty: [0] }), e = panel(ctx, col, { x0: xm + g - 8, x1: W - 10, y0: H - 32, y1: h + 30, a: 0, b: 2 * P, c: 0, d: Math.max(1.3 * E / w, .5), tx: [0], ty: [0] });
      [['q(t) · Lagrange', g, 18], ['(q, p) · Hamilton', xm + g - 8, 18], ['S(t) · Hamilton-Jacobi', g, h + 18], ['(θ, J) · ángulo-acción', xm + g - 8, h + 18]].forEach(z => rotulo(ctx, z[0], z[1], z[2], col.ink));
      linea(ctx, a, S.tr.map(z => [z[0], z[1]]), col.acc, 2); punto(ctx, a, t, y[0], col.acc);
      const el = []; for (let i = 0; i <= 90; i++) el.push([Q * Math.sin(2 * P * i / 90), K * Math.cos(2 * P * i / 90)]); ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = col.ej; ctx.beginPath(); el.forEach((z, i) => ctx[i ? 'lineTo' : 'moveTo'](b.X(z[0]), b.Y(z[1]))); ctx.fill(); ctx.restore(); linea(ctx, b, el, col.ej, 2); punto(ctx, b, y[0], y[1], col.ej);
      linea(ctx, d, S.tr.map(z => [z[0], z[3]]), col.warn, 2); punto(ctx, d, t, y[2], col.warn);
      linea(ctx, e, [[0, s.J], [2 * P, s.J]], col.eq, 2.2); punto(ctx, e, s.th, s.J, col.eq); rotulo(ctx, '2π', e.X(2 * P), H - 15, col['ink-2'], 'right');
    },
    lee: (S, c) => { const E = c.e(), w = c.w(), s = est(S.t, E, w, c.d() * P / 180); return [['q', fmt(S.y[0], 3)], ['p', fmt(S.y[1], 3)], ['S', fmt(S.y[2], 3)], ['θ', fmt(s.th * 180 / P, 0) + '°'], ['J', fmt(s.J, 3)], ['período', fmt(2 * P / w, 3)]]; }
  });
})();
