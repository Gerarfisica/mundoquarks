/* Clase 18 · #sim-gri y #sim-res.  MF.c18 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, horizontal, rotulo } = T;
  const mapa = {
    osc: (q, p) => [Math.atan2(q, p), (q * q + p * p) / 2], pol: (q, p) => [Math.atan2(q, p), Math.hypot(q, p)], cor: (q, p, a) => [q - a * p, p], rot: (q, p, a) => [q * Math.cos(a) + p * Math.sin(a), -q * Math.sin(a) + p * Math.cos(a)],
    esc: (q, p, a) => [a * q, p / a], log: (q, p) => [Math.log(q), q * p], inv: (q, p) => [-1 / q, p * q * q]
  };
  const borde = (q, p, l) => { const R = [], n = 40; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const s = l * (i / n - .5), m = l / 2; R.push(k === 0 ? [q + s, p - m] : k === 1 ? [q + m, p + s] : k === 2 ? [q - s, p + m] : [q - m, p - s]); } return R; };
  const area = Q => { let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
  const forz = (t, y, O, A) => { const c = Math.cos(O * t), s = Math.sin(O * t); return [y[1] - A / 2 * c, -y[0] + A / 2 * s]; };
  const gira = (t, y, O) => [y[1] * Math.cos(O * t) + y[0] * Math.sin(O * t), y[0] * Math.cos(O * t) - y[1] * Math.sin(O * t)];
  const K1 = (x, O, A) => (1 - O) * (x[0] ** 2 + x[1] ** 2) / 2 - A / 2 * x[0];
  MF.c18 = { mapa, borde, area, forz, gira, K1 };
  const lleno = (ctx, p, Q, color) => { ctx.save(); ctx.beginPath(); ctx.rect(p.m.x0, p.m.y1, p.m.x1 - p.m.x0, p.m.y0 - p.m.y1); ctx.clip(); ctx.beginPath(); Q.forEach((q, i) => i ? ctx.lineTo(p.X(q[0]), p.Y(q[1])) : ctx.moveTo(p.X(q[0]), p.Y(q[1]))); ctx.closePath(); ctx.globalAlpha = .35; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); };
  /* dos cuadros con la misma escala: uno al lado del otro, o apilados si no entran */
  function dos(ctx, W, H, col, r, c1, c2, e1, e2) {
    const al = W > 560, w = al ? W / 2 : W, h = al ? H : H / 2, k = Math.min((w - 60) / (2 * r), (h - 80) / (2 * r)), f = (x, y, c, e) => { const cx = x + w / 2 + 10, cy = y + h / 2 + 4; return panel(ctx, col, { x0: cx - k * r, x1: cx + k * r, y0: cy + k * r, y1: cy - k * r, a: c[0] - r, b: c[0] + r, c: c[1] - r, d: c[1] + r, tx: [Math.ceil(c[0] - r + .01), Math.round(c[0]), Math.floor(c[0] + r - .01)], ty: [Math.ceil(c[1] - r + .01), Math.round(c[1]), Math.floor(c[1] + r - .01)], etX: e[0], etY: e[1] }); };
    return [f(0, 0, c1, e1), f(al ? w : 0, al ? 0 : h, c2, e2)];
  }
  M.armar({
    id: 'gri', alto: 460, ids: [['a', 'gri-a', 2], ['q', 'gri-q', 2], ['p', 'gri-p', 2], ['l', 'gri-l', 2]], elige: { m: 'gri-m' },
    listo: (S, c) => { S.V = borde(c.q(), c.p(), c.l()); S.N = S.V.map(q => mapa[c.m()](q[0], q[1], c.a())); S.r = Math.abs(area(S.N)) / Math.abs(area(S.V)); },
    pinta: (ctx, W, H, col, S, c) => {
      const f = mapa[c.m()], a = c.a(), cen = f(c.q(), c.p(), a), R = 1.7; let ext = R; S.N.forEach(q => { ext = Math.max(ext, Math.abs(q[0] - cen[0]) * 1.1, Math.abs(q[1] - cen[1]) * 1.1); });
      const [p, n] = dos(ctx, W, H, col, ext, [c.q(), c.p()], cen, ['q', 'p'], ['Q', 'P']);
      for (let i = -12; i <= 12; i++) for (const eje of [0, 1]) { let T1 = [], T2 = []; const x = Math.round(eje ? c.p() : c.q()) + i * .5; for (let j = 0; j <= 240; j++) { const s = (eje ? c.q() : c.p()) - 4 + 8 * j / 240, q = eje ? s : x, z = eje ? x : s; if (q < .06) { T1 = []; T2 = []; continue; } T1.push([q, z]); T2.push(f(q, z, a)); } linea(ctx, p, T1, col['ink-2'], .5); linea(ctx, n, T2, eje ? col.eq : col.ej, .7); }
      lleno(ctx, p, S.V, col.acc); lleno(ctx, n, S.N, Math.abs(S.r - 1) < 5e-3 ? col.acc : col.bad);
    },
    lee: (S, c) => [['área en (q, p)', fmt(Math.abs(area(S.V)), 4)], ['área en (Q, P)', fmt(Math.abs(area(S.N)), 4)], ['cociente', fmt(S.r, 3)], ['¿canónica?', c.m() === 'pol' ? 'no' : 'sí']]
  });
  M.armar({
    id: 'res', alto: 460, ids: [['o', 'res-o', 2], ['a', 'res-a', 2], ['q', 'res-q', 1]], h: .02, cada: 2, ritmo: 3, previo: 25, largo: 2000, inicio: c => [c.q(), 0], f: (t, y, c) => forz(t, y, c.o(), c.a()), guarda: (y, t, c) => [y.slice(), gira(t, y, c.o())], fin: (y, t) => t > 60 ? 'fin' : '',
    listo: (S, c) => { S.K0 = K1(gira(0, S.y, c.o()), c.o(), c.a()); },
    pinta: (ctx, W, H, col, S, c) => { let r = 2; S.tr.forEach(q => { r = Math.max(r, 1.08 * Math.hypot(...q[0])); }); const [p, n] = dos(ctx, W, H, col, r, [0, 0], [0, 0], ['q', 'p'], ['√2J cos ϕ', '√2J sen ϕ']); linea(ctx, p, S.tr.map(q => q[0]), col.acc, 1.5); linea(ctx, n, S.tr.map(q => q[1]), col.warn, 2); const g = gira(S.t, S.y, c.o()); punto(ctx, p, S.y[0], S.y[1], col.acc, 6); punto(ctx, n, g[0], g[1], col.warn, 6); },
    lee: (S, c) => { const g = gira(S.t, S.y, c.o()); return [['tiempo', fmt(S.t, 1)], ['J', fmt((g[0] ** 2 + g[1] ** 2) / 2, 3)], ['K₁', fmt(K1(g, c.o(), c.a()), 4)], ['deriva de K₁', M.cient(K1(g, c.o(), c.a()) - S.K0)]]; }
  });
})();
