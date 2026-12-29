/* Clase 02 · #sim-dob y #sim-sop.  MF.c02 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, horizontal, rotulo } = T, rad = Math.PI / 180;
  const fd = (t, y) => { const [a, b, u, v] = y, D = a - b, c = Math.cos(D), s = Math.sin(D), p = -v * v * s - 2 * Math.sin(a), q = u * u * s - Math.sin(b), d = 2 - c * c; return [u, v, (p - c * q) / d, (2 * q - c * p) / d]; };
  const ed = y => y[2] ** 2 + y[3] ** 2 / 2 + y[2] * y[3] * Math.cos(y[0] - y[1]) - 2 * Math.cos(y[0]) - Math.cos(y[1]);
  const td = y => { const f = fd(0, y), D = y[0] - y[1], t2 = Math.cos(y[1]) + y[3] ** 2 + y[2] ** 2 * Math.cos(D) + f[2] * Math.sin(D); return [Math.cos(y[0]) + y[2] ** 2 + t2 * Math.cos(D), t2]; };
  const sop = { c: (a, w, t) => [a * Math.cos(w * t), a * Math.sin(w * t), -a * w * w * Math.cos(w * t), -a * w * w * Math.sin(w * t)], v: (a, w, t) => [0, a * Math.cos(w * t), 0, -a * w * w * Math.cos(w * t)], h: (a, w, t) => [a * Math.cos(w * t), 0, -a * w * w * Math.cos(w * t), 0] };
  const fs = (m, g, a, w) => (t, y) => { const s = sop[m](a, w, t); return [y[1], -(g + s[3]) * Math.sin(y[0]) - s[2] * Math.cos(y[0])]; };
  MF.c02 = { fd, ed, td, fs };
  const dos = (t, y) => [...fd(t, y.slice(0, 4)), ...fd(t, y.slice(4))];
  M.armar({
    id: 'dob', alto: 560, ids: [['a', 'dob-a', 0], ['b', 'dob-b', 0]], h: .004, ritmo: 1.6, cada: 6, largo: 900, previo: 24,
    inicio: c => { const a = c.a() * rad, b = c.b() * rad; return [a, b, 0, 0, a, b + .5 * rad, 0, 0]; }, f: dos,
    guarda: (y, t) => { const d = Math.hypot(Math.sin(y[1]) + Math.sin(y[0]) - Math.sin(y[5]) - Math.sin(y[4]), Math.cos(y[1]) + Math.cos(y[0]) - Math.cos(y[5]) - Math.cos(y[4])); return [t, d, Math.sin(y[0]) + Math.sin(y[1]), Math.cos(y[0]) + Math.cos(y[1])]; },
    pinta: (ctx, W, H, col, S) => {
      const h1 = H * .68, k = Math.min(W, h1) / 4.5, cx = W / 2, cy = h1 / 2;
      M.camino(ctx, S.tr.map(q => [q[2], q[3]]), v => cx + k * v, v => cy + k * v, col['ink-2'], .8);
      const dib = (y, al, r) => { ctx.save(); ctx.globalAlpha = al; const x1 = cx + k * Math.sin(y[0]), y1 = cy + k * Math.cos(y[0]), x2 = x1 + k * Math.sin(y[1]), y2 = y1 + k * Math.cos(y[1]); M.seg(ctx, cx, cy, x1, y1, col.ink, 2); M.seg(ctx, x1, y1, x2, y2, col.ink, 2); M.disco(ctx, x1, y1, r, col.acc); M.disco(ctx, x2, y2, r, col.warn); ctx.restore(); };
      dib(S.y.slice(4), .35, 6); dib(S.y.slice(0, 4), 1, 9); M.disco(ctx, cx, cy, 3, col['ink-2']);
      const b = Math.max(24, S.t), p = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 38, y1: h1 + 24, a: b - 24, b, c: 0, d: 4, tx: [Math.ceil(b - 24), Math.round(b - 12)], ty: [0, 2, 4], etX: 'tiempo', etY: 'distancia' }); linea(ctx, p, S.tr, col.ej, 2);
    },
    lee: S => { const y = S.y.slice(0, 4), t = td(y); return [['θ₁ y θ₂', fmt(y[0] / rad, 1) + '° y ' + fmt(y[1] / rad, 1) + '°'], ['tensión T₁/mg', fmt(t[0], 2)], ['tensión T₂/mg', fmt(t[1], 2)], ['energía E/mgl', fmt(ed(y), 4)], ['deriva de E', M.cient(ed(y) - ed(S.y0.slice(0, 4)))]]; }
  });
  M.armar({
    id: 'sop', alto: 560, ids: [['r', 'sop-r', 2], ['w', 'sop-w', 2], ['t', 'sop-t', 0]], elige: { m: 'sop-m', g: 'sop-g' }, h: .002, ritmo: 1.8, cada: 14, largo: 900, previo: 20,
    inicio: c => [c.t() * rad, 0], f: (t, y, c) => fs(c.m(), +c.g(), c.r(), c.w())(t, y), guarda: (y, t) => { let a = y[0] / rad; a = ((a + 180) % 360 + 360) % 360 - 180; return [t, a]; },
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .64, k = Math.min(W, h1) / 4.4, cx = W / 2, cy = h1 / 2, s = sop[c.m()](c.r(), c.w(), S.t), x0 = cx + k * s[0], y0 = cy - k * s[1], x = x0 + k * Math.sin(S.y[0]), y = y0 + k * Math.cos(S.y[0]), a = k * c.r();
      if (c.m() === 'c') M.aro(ctx, cx, cy, a, col['ink-2'], true, 1.2); else if (c.m() === 'v') M.seg(ctx, cx, cy - a, cx, cy + a, col['ink-2'], 1.2); else M.seg(ctx, cx - a, cy, cx + a, cy, col['ink-2'], 1.2);
      M.seg(ctx, x0, y0, x, y, col.ink, 2); M.disco(ctx, x0, y0, 5, col['ink-2']); M.disco(ctx, x, y, 10, col.acc);
      const b = Math.max(20, S.t), p = panel(ctx, col, { x0: 50, x1: W - 12, y0: H - 38, y1: h1 + 24, a: b - 20, b, c: -190, d: 190, tx: [Math.ceil(b - 20), Math.round(b - 10)], ty: [-180, 0, 180], etX: 'tiempo', etY: 'θ (grados)' }); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']);
      let g = []; S.tr.forEach((q, i) => { if (i && Math.abs(q[1] - S.tr[i - 1][1]) > 180) { linea(ctx, p, g, col.acc, 2); g = []; } g.push(q); }); linea(ctx, p, g, col.acc, 2);
    },
    lee: (S, c) => { const s = sop[c.m()](c.r(), c.w(), S.t), a = ((S.y[0] / rad + 180) % 360 + 360) % 360 - 180; return [['θ', fmt(a, 1) + '°'], ['velocidad angular', fmt(S.y[1], 3)], ['gravedad efectiva g + Ÿ', fmt(+c.g() + s[3], 2)], ['empuje horizontal −Ẍ', fmt(-s[2], 2)]]; }
  });
})();
