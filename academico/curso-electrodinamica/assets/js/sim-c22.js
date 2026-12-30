/* Clase 22 · #sim-pul y #sim-ret.  MF.c22 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, linea, horizontal, vertical, panel, lineas, montar, mandos } = T, PI = Math.PI;
  /* línea de campo: ángulo t adentro; afuera, tan = γ tan */
  const linc = (b, ct, d, t, L) => { const g = 1 / Math.sqrt(1 - b * b), c = Math.cos(t), s = Math.sin(t), m = Math.hypot(c / g, s), u = [c / g / m, s / m], x0 = b * ct, q = x0 * u[0], R = ct + d, r = -q + Math.sqrt(q * q + R * R - x0 * x0), p = [x0 + r * u[0], r * u[1]], a0 = Math.atan2(s, c); let a1 = Math.atan2(p[1], p[0]); const P = []; for (let i = 0; i <= 12; i++) { const f = i / 12, a = a0 + (a1 - a0) * f, k = ct + d * f; P.push([k * Math.cos(a), k * Math.sin(a)]); } P.push([p[0] + L * u[0], p[1] + L * u[1]]); return { P, t: Math.atan2(u[1], u[0]) }; };
  const ret = (B, t, x) => { let a = t - x - 3, b = t; const f = s => s + (x - B * Math.sin(s)) - t; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return (a + b) / 2; };
  MF.c22 = { linc, ret };
  montar('pul', 400, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'p-b', 2], ['t', 'p-t', 2], ['d', 'p-d', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), ct = c.t(), d = c.d(), k = Math.min(W, H) / 2 / 1.25, X = W * .45, Y = H / 2, q = p => [X + k * p[0], Y - k * p[1]], n = 24;
      ctx.save(); ctx.strokeStyle = col.naranja; ctx.globalAlpha = .3; ctx.lineWidth = Math.max(1, k * d); ctx.beginPath(); ctx.arc(X, Y, k * (ct + d / 2), 0, 7); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.5; for (let i = 0; i < n; i++) { const L = linc(b, ct, d, (i + .5) * 2 * PI / n, 3); ctx.beginPath(); ctx.moveTo(X, Y); for (const p of L.P) ctx.lineTo(...q(p)); ctx.stroke(); }
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X, Y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = col['ink-2']; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(...q([b * ct, 0]), 6, 0, 7); ctx.stroke(); ctx.setLineDash([]);
     
      lec.innerHTML = lineas([['γ inicial', fmt(1 / Math.sqrt(1 - b * b), 3)], ['donde estaría', fmt(b * ct, 3)], ['radio del pulso', fmt(ct, 2) + ' a ' + fmt(ct + d, 2)], ['Eθ / Er a 90°, lento', fmt(b * ct / d, 2)]]);
    });
  });
  montar('ret', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'r-b', 2], ['t', 'r-t', 1], ['x', 'r-x', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const B = c.b(), t = c.t(), x = c.x(), s = ret(B, t, x), p = panel(ctx, col, { x0: 44, x1: W - 14, y0: H - 42, y1: 30, a: -1.5, b: 4.5, c: -6, d: 13, tx: [-1, 0, 1, 2, 3, 4], ty: [-5, 0, 5, 10], etX: 'ωx / c', etY: 'ωt' }), P = [];
      for (let i = 0; i <= 400; i++) { const u = -6 + 19 * i / 400; P.push([B * Math.sin(u), u]); } linea(ctx, p, P, col.acc, 2.4); vertical(ctx, p.X(x), p.m.y1, p.m.y0, col['ink-2']);
      const xs = B * Math.sin(s); ctx.save(); ctx.beginPath(); ctx.rect(p.m.x0, p.m.y1, p.m.x1 - p.m.x0, p.m.y0 - p.m.y1); ctx.clip(); ctx.strokeStyle = col.naranja; ctx.lineWidth = 1.8; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(p.X(x), p.Y(t)); ctx.lineTo(p.X(x - 8), p.Y(t - 8)); ctx.moveTo(p.X(x), p.Y(t)); ctx.lineTo(p.X(x + 8), p.Y(t - 8)); ctx.stroke(); ctx.setLineDash([]);
      for (const [a, b, cc] of [[x, t, col.ink], [xs, s, col.naranja]]) { ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(p.X(a), p.Y(b), 6, 0, 7); ctx.fill(); } ctx.restore();
      const v = B * Math.cos(s), k = 1 - v; lec.innerHTML = lineas([['ωt′', fmt(s, 3)], ['distancia ωR/c', fmt(x - xs, 3)], ['velocidad entonces', fmt(v, 3) + ' c'], ['dt′/dt', fmt(1 / k, 3)], ['velocidad aparente', fmt(v / k, 3) + ' c'], ['Φ · (x c/ωq)', fmt(x / ((x - xs) * k), 3)]]);
    });
  });
})();
