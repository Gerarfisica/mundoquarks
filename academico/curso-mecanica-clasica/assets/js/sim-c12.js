/* Clase 12 · #sim-res y #sim-par.  MF.c12 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, linea, punto, horizontal, vertical, rotulo } = T, rad = Math.PI / 180;
  const fr = (w, g) => (t, y) => [y[1], Math.cos(w * t) - g * y[1] - y[0]], amp = (w, g) => 1 / Math.max(1e-9, Math.hypot(1 - w * w, g * w)), fase = (w, g) => -Math.atan2(g * w, 1 - w * w);
  const fp = (h, w, g) => (t, y) => [y[1], -g * y[1] - (1 + h * Math.cos(w * t)) * Math.sin(y[0])], tasa = (h, w, g) => { const e = w - 2, d = h * h / 4 - e * e; return (d > 0 ? Math.sqrt(d) / 2 : 0) - g / 2; };
  MF.c12 = { fr, amp, fase, fp, tasa };
  const tiempo = (ctx, col, S, o) => { const b = Math.max(o.v, S.t), p = panel(ctx, col, { x0: 46, x1: o.W - 12, y0: o.y0, y1: o.y1, a: b - o.v, b, c: -o.d, d: o.d, tx: [Math.ceil(b - o.v), Math.round(b - o.v / 2)], ty: [-o.d, 0, o.d], etX: 'tiempo, ω₀t', etY: o.et }); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); linea(ctx, p, S.tr, col.acc, 1.8); return p; };
  M.armar({
    id: 'res', alto: 520, ids: [['w', 'res-w', 2], ['g', 'res-g', 2]], h: .01, ritmo: 6, cada: 8, largo: 1400, previo: 80,
    inicio: () => [0, 0], f: (t, y, c) => fr(c.w(), c.g())(t, y), guarda: (y, t) => [t, y[0]], fin: (y, t) => t > 300 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      let m = 1; S.tr.forEach(q => { m = Math.max(m, Math.abs(q[1])); }); const b = amp(c.w(), c.g()), d = Math.ceil(1.1 * m), p = tiempo(ctx, col, S, { W, v: 100, y0: H * .46, y1: 26, d, et: 'x / x estático' });
      if (b < d) { horizontal(ctx, p.Y(b), p.m.x0, p.m.x1, col.warn); horizontal(ctx, p.Y(-b), p.m.x0, p.m.x1, col.warn); }
      const mx = 12, q = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 38, y1: H * .46 + 64, a: 0, b: 2.5, c: 0, d: mx, dx: 1, tx: [0, .5, 1, 1.5, 2, 2.5], ty: [0, 5, 10], etX: 'ω / ω₀', etY: 'amplitud estacionaria' }); vertical(ctx, q.X(1), q.m.y0, q.m.y1, col['ink-2']); curva(ctx, q, w => Math.min(mx, amp(w, c.g())), 0, 2.5, col.ej, false, 2.2); punto(ctx, q, c.w(), Math.min(mx, b), col.warn, 6);
    },
    lee: (S, c) => { const b = amp(c.w(), c.g()), s = c.g() > 0; return [['amplitud estacionaria', b > 1e6 ? 'no hay' : fmt(b, 3)], ['fase', b > 1e6 ? '−90°' : fmt(fase(c.w(), c.g()) / rad, 1) + '°'], ['Q', s ? fmt(1 / c.g(), 1) : 'infinito'], ['2/γ', s ? fmt(2 / c.g(), 1) : 'infinito'], ['ω₀t', fmt(S.t, 0)]]; }
  });
  M.armar({
    id: 'par', alto: 540, ids: [['h', 'par-h', 2], ['w', 'par-w', 2], ['g', 'par-g', 2]], h: .01, ritmo: 7, cada: 8, largo: 1900, previo: 110,
    inicio: () => [3 * rad, 0], f: (t, y, c) => fp(c.h(), c.w(), c.g())(t, y), guarda: (y, t) => [t, y[0] / rad], fin: (y, t) => Math.abs(y[0]) > Math.PI ? 'dio la vuelta' : t > 500 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      let m = 5; S.tr.forEach(q => { m = Math.max(m, Math.abs(q[1])); }); const d = Math.ceil(m / 10) * 10; tiempo(ctx, col, S, { W, v: 140, y0: H * .46, y1: 26, d, et: 'θ (grados)' });
      const q = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 38, y1: H * .46 + 64, a: 1.5, b: 2.5, c: 0, d: .62, dx: 1, dy: 1, tx: [1.5, 2, 2.5], ty: [0, .3, .6], etX: 'Ω / ω₀', etY: 'h' }), P = []; for (let i = 0; i <= 100; i++) { const w = 1.5 + i / 100; P.push([w, Math.min(.62, 2 * Math.hypot(w - 2, c.g()))]); }
      ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = col.ej; ctx.beginPath(); P.forEach((z, i) => i ? ctx.lineTo(q.X(z[0]), q.Y(z[1])) : ctx.moveTo(q.X(z[0]), q.Y(z[1]))); ctx.lineTo(q.X(2.5), q.Y(.62)); ctx.lineTo(q.X(1.5), q.Y(.62)); ctx.fill(); ctx.restore(); linea(ctx, q, P, col.ej, 2); rotulo(ctx, 'crece', q.X(2), q.Y(.54), col.ej, 'center'); punto(ctx, q, c.w(), c.h(), col.warn, 6);
    },
    lee: (S, c) => { const s = tasa(c.h(), c.w(), c.g()); return [['ritmo de crecimiento lineal', fmt(s, 3)], ['se duplica en ω₀t', s > 0 ? fmt(Math.LN2 / s, 1) : 'no crece'], ['h mínimo', fmt(2 * Math.hypot(c.w() - 2, c.g()), 3)], ['θ', fmt(S.y[0] / rad, 1) + '°'], ['estado', S.fin || 'andando']]; }
  });
})();
