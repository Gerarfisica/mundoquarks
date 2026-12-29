/* Clase 04 · #sim-mon y #sim-des.  MF.c04 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, punto, horizontal, vertical, rotulo } = T, rad = Math.PI / 180;
  /* moneda: x, y, theta, phi, phi' con I1 = 1/2; x ladera abajo */
  const fm = (g, w) => (t, y) => [y[4] * Math.cos(y[2]), y[4] * Math.sin(y[2]), w, y[4], g * Math.cos(y[2]) / 1.5];
  const roce = (y, g, w) => { const dv = g * Math.cos(y[2]) / 1.5, a = dv - g * Math.cos(y[2]), b = y[4] * w + g * Math.sin(y[2]); return Math.hypot(a, b); };
  const nor = (th, t0, c) => Math.cos(th) - 2 * (Math.cos(t0) - Math.cos(th)) / (1 + c), sale = (t0, c) => Math.acos(2 * Math.cos(t0) / (3 + c));
  /* x, y, vx, vy, theta, theta' y si sigue apoyada */
  const fd = c => (t, y) => y[4] > .5 ? [y[2], y[3], 0, -1, 0] : [y[1], Math.sin(y[0]) / (1 + c), 0, 0, 0];
  MF.c04 = { fm, roce, nor, sale };
  M.armar({
    id: 'mon', alto: 460, ids: [['a', 'mon-a', 0], ['w', 'mon-w', 2], ['v', 'mon-v', 2]], h: .01, ritmo: 3, cada: 5, largo: 2500, previo: 25,
    inicio: c => [0, 0, 0, 0, c.v()], f: (t, y, c) => fm(Math.sin(c.a() * rad), c.w())(t, y), guarda: y => [y[1], -y[0]], fin: (y, t) => t > 90 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      let a = -1, b = 1, d = -1, e = 1; S.tr.forEach(q => { a = Math.min(a, q[0] - .8); b = Math.max(b, q[0] + .8); d = Math.min(d, q[1] - .8); e = Math.max(e, q[1] + .8); }); const k = Math.min((W - 30) / (b - a), (H - 60) / (e - d)), X = v => W / 2 + k * (v - (a + b) / 2), Y = v => H / 2 + 10 - k * (v - (d + e) / 2), t = S.y[2], x = S.y[1], y = -S.y[0], R = Math.max(10, Math.min(24, k * .8));
      M.camino(ctx, S.tr, X, Y, col.acc, 2); M.seg(ctx, X(x) - R * Math.sin(t), Y(y) - R * Math.cos(t), X(x) + R * Math.sin(t), Y(y) + R * Math.cos(t), col.warn, 5); if (c.a() > 0) { M.seg(ctx, 20, 30, 20, 70, col.ej, 2); M.seg(ctx, 20, 70, 14, 60, col.ej, 2); M.seg(ctx, 20, 70, 26, 60, col.ej, 2); rotulo(ctx, 'ladera abajo', 32, 54, col.ej); }
    },
    lee: (S, c) => { const g = Math.sin(c.a() * rad), y = S.y, r = roce(y, g, c.w()); return [['bajó', fmt(y[0], 2)], ['se corrió de costado', fmt(y[1], 2)], ['velocidad', fmt(y[4], 2)], ['roce / mg', fmt(r, 3)], ['μ necesario ahora', fmt(r / Math.cos(c.a() * rad), 3)]]; }
  });
  M.armar({
    id: 'des', alto: 520, ids: [['t', 'des-t', 0]], elige: { c: 'des-c' }, h: .001, ritmo: .9, cada: 10, largo: 900, previo: 3.2,
    inicio: c => [c.t() * rad, 0, 0, 0, 0], f: (t, y, c) => fd(+c.c())(t, y), guarda: y => y[4] > .5 ? [y[0], y[1]] : [Math.sin(y[0]), Math.cos(y[0])],
    fin: (y, t, c) => { if (y[4] < .5 && nor(y[0], c.t() * rad, +c.c()) <= 0) { const a = y[0], w = y[1]; y[0] = Math.sin(a); y[1] = Math.cos(a); y[2] = w * Math.cos(a); y[3] = -w * Math.sin(a); y[4] = 1; } return y[4] > .5 && y[1] < .08 ? 'llegó al piso' : ''; },
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .54, k = Math.min(W / 3.2, h1 - 34), cx = W * .42, cy = h1 - 8, X = v => cx + k * v, Y = v => cy - k * v, q = S.y[4] > .5 ? [S.y[0], S.y[1]] : [Math.sin(S.y[0]), Math.cos(S.y[0])], r = +c.c() ? .12 : .035, a0 = c.t() * rad, ad = sale(a0, +c.c());
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Math.max(1, k * (1 - r)), Math.PI, 2 * Math.PI); ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); M.seg(ctx, 10, cy, W - 10, cy, col['ink-2'], 1.4); M.seg(ctx, cx, cy, X(1.15 * Math.sin(ad)), Y(1.15 * Math.cos(ad)), col.warn, 1.2, true); M.camino(ctx, S.tr, X, Y, col.acc, 1.4); if (+c.c() === 1) M.aro(ctx, X(q[0]), Y(q[1]), k * r, col.acc, false, 3); else M.disco(ctx, X(q[0]), Y(q[1]), Math.max(5, k * r), col.acc);
      const g = d => nor(d * rad, a0, +c.c()), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 38, y1: h1 + 28, a: 0, b: 90, c: -.4, d: 1.05, tx: [0, 30, 60, 90], ty: [0, 1], etX: 'θ (grados)', etY: 'N / mg' }); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); curva(ctx, p, g, c.t(), ad / rad, col.ej, false, 2.4); vertical(ctx, p.X(ad / rad), p.m.y0, p.m.y1, col.warn); if (S.y[4] < .5) punto(ctx, p, S.y[0] / rad, g(S.y[0] / rad), col.acc, 6);
    },
    lee: (S, c) => { const a0 = c.t() * rad, k = +c.c(), pe = S.y[4] < .5; return [['estado', pe ? 'apoyada' : S.fin || 'en el aire'], ['N / mg', pe ? fmt(nor(S.y[0], a0, k), 3) : '0'], ['se despega en', fmt(sale(a0, k) / rad, 1) + '°']]; }
  });
})();
