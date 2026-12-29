/* Clase 22 · #sim-mink y #sim-cielo.  MF.c22 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, rotulo } = T, P = Math.PI;
  const gam = b => 1 / Math.sqrt(1 - b * b), lor = (t, x, b) => [gam(b) * (t - b * x), gam(b) * (x - b * t)];
  const abe = (c, b) => (c + b) / (1 + b * c), dop = (c, b) => gam(b) * (1 + b * c);
  /* estrellas repartidas de manera uniforme, siempre las mismas */
  const E = []; { let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 600; i++) E.push([2 * az() - 1, 2 * P * az(), .8 + 1.5 * az() ** 3]); }
  MF.c22 = { lor, abe, dop, E };
  const mez = (a, b, f) => { const h = c => { const m = c.match(/[\d.]+/g); return m && m.length > 2 ? m.slice(0, 3).map(Number) : [200, 200, 200]; }, x = h(a), y = h(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',') + ')'; };
  M.armar({
    id: 'mink', alto: 470, ids: [['b', 'mink-b', 2], ['x', 'mink-x', 2], ['t', 'mink-t', 2]],
    pinta: (ctx, W, H, col, S, c) => {
      const b = c.b(), x = c.x(), t = c.t(), e = Math.min((W - 40) / 7.4, (H - 40) / 5.4), x0 = (W - 7.4 * e) / 2, y0 = (H + 5.4 * e) / 2, p = { X: v => x0 + (v + 2.6) * e, Y: v => y0 - (v + .7) * e, m: { x0, x1: x0 + 7.4 * e, y0, y1: y0 - 5.4 * e } }, g = gam(b), [t1, x1] = lor(t, x, b);
      linea(ctx, p, [[-9, 0], [9, 0]], col['ink-2'], 1.4); linea(ctx, p, [[0, -9], [0, 9]], col['ink-2'], 1.4);
      for (const s of [1, -1]) linea(ctx, p, [[-9 * s, -9], [9 * s, 9]], col.warn, 1.2);
      for (const u of [1, 2, 3]) { const A = [], B = [], D = []; for (let i = -30; i <= 30; i++) { const z = i / 12; A.push([u * Math.sinh(z), u * Math.cosh(z)]); B.push([u * Math.cosh(z), u * Math.sinh(z)]); D.push([-u * Math.cosh(z), u * Math.sinh(z)]); } ctx.globalAlpha = .35; [A, B, D].forEach(q => linea(ctx, p, q, col['ink-2'], .9)); ctx.globalAlpha = 1; }
      linea(ctx, p, [[-9 * b, -9], [9 * b, 9]], col.acc, 2.2); linea(ctx, p, [[-9, -9 * b], [9, 9 * b]], col.acc, 2.2);
      for (const u of [1, 2, 3]) { punto(ctx, p, g * b * u, g * u, col.acc, 3); punto(ctx, p, g * u, g * b * u, col.acc, 3); punto(ctx, p, 0, u, col['ink-2'], 3); punto(ctx, p, u, 0, col['ink-2'], 3); }
      ctx.setLineDash([5, 4]); linea(ctx, p, [[x, 0], [x, t], [0, t]], col.ink, 1.3); linea(ctx, p, [[g * x1, g * b * x1], [x, t], [g * b * t1, g * t1]], col.acc, 1.5); ctx.setLineDash([]);
      punto(ctx, p, x, t, col.ej, 7); rotulo(ctx, 'x', p.m.x1 - 12, p.Y(0) + 16, col['ink-2']); rotulo(ctx, 'ct', p.X(0) - 8, p.m.y1 + 14, col['ink-2'], 'right');
      const q = Math.min(4.3 / Math.max(1, 1), 4.3); rotulo(ctx, 'ct′', p.X(q * b) + 8, p.Y(q) + 4, col.acc); rotulo(ctx, 'x′', p.X(4.3), p.Y(4.3 * b) - 8, col.acc);
    },
    lee: (S, c) => { const b = c.b(), [t1, x1] = lor(c.t(), c.x(), b), s = c.t() ** 2 - c.x() ** 2; return [['γ', fmt(gam(b), 3)], ['ct′', fmt(t1, 3)], ['x′', fmt(x1, 3)], ['s²', fmt(s, 3)], ['tipo', Math.abs(s) < 1e-9 ? 'luz' : s > 0 ? 'temporal' : 'espacial']]; }
  });
  M.armar({
    id: 'cielo', alto: 330, ids: [['b', 'cielo-b', 2]],
    pinta: (ctx, W, H, col, S, c) => {
      const b = c.b(), R = Math.min((W - 30) / 4, (H - 60) / 2), Y = H / 2 - 6, C = [W / 2 - R - 6, W / 2 + R + 6]; ctx.lineWidth = 1.4; ctx.strokeStyle = col['ink-2'];
      C.forEach(x => { ctx.beginPath(); ctx.arc(x, Y, R, 0, 2 * P); ctx.stroke(); });
            for (const [k, f, r] of E) { const q = abe(k, b), D = dop(k, b), ad = q > 0, h = R * Math.sqrt(1 - Math.abs(q)), l = Math.max(-1, Math.min(1, 1.6 * Math.log(D))); ctx.fillStyle = l > 0 ? mez(col.ink, col.acc, l) : mez(col.ink, col.bad, -l); ctx.beginPath(); ctx.arc(C[ad ? 0 : 1] + (ad ? 1 : -1) * h * Math.cos(f), Y - h * Math.sin(f), r, 0, 2 * P); ctx.fill(); }
      ctx.save(); ctx.strokeStyle = col.acc; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(C[0], Y, R * Math.sqrt(1 - b), 0, 2 * P); ctx.stroke(); ctx.restore();
      rotulo(ctx, 'adelante', C[0], H - 10, col['ink-2'], 'center'); rotulo(ctx, 'atrás', C[1], H - 10, col['ink-2'], 'center');
    },
    lee: (S, c) => { const b = c.b(); return [['γ', fmt(gam(b), 3)], ['estrellas adelante', E.filter(e => abe(e[0], b) > 0).length + ' de 600'], ['esperadas', fmt(300 * (1 + b), 0)], ['medio cielo en un cono de', fmt(Math.acos(b) * 180 / P, 1) + '°'], ['frecuencia justo adelante', '× ' + fmt(dop(1, b), 2)], ['justo atrás', '× ' + fmt(dop(-1, b), 2)]]; }
  });
})();
