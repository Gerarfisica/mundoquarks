/* Clase 19 · #sim-flu y #sim-laz.  MF.c19 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, rotulo } = T;
  /* flujo exacto de cada generador; g: gradiente (∂q, ∂p) */
  const gen = {
    p: { f: (q, p, s) => [q + s, p], v: (q, p) => p, g: () => [0, 1] }, q: { f: (q, p, s) => [q, p - s], v: q => q, g: () => [1, 0] },
    q2: { f: (q, p, s) => [q, p - s * q], v: q => q * q / 2, g: q => [q, 0] }, p2: { f: (q, p, s) => [q + s * p, p], v: (q, p) => p * p / 2, g: (q, p) => [0, p] },
    qp: { f: (q, p, s) => [q * Math.exp(s), p * Math.exp(-s)], v: (q, p) => q * p, g: (q, p) => [p, q] },
    osc: { f: (q, p, s) => [q * Math.cos(s) + p * Math.sin(s), p * Math.cos(s) - q * Math.sin(s)], v: (q, p) => (q * q + p * p) / 2, g: (q, p) => [q, p] },
    pen: { f: (q, p, s) => { let y = [q, p]; const n = 60; for (let i = 0; i < n; i++) y = M.rk4((t, z) => [z[1], -Math.sin(z[0])], 0, y, s / n); return y; }, v: (q, p) => p * p / 2 - Math.cos(q), g: (q, p) => [Math.sin(q), p] }
  };
  /* [a,b] en función de (q,p), y su gradiente por diferencias */
  const cor = (a, b, q, p) => { const u = gen[a].g(q, p), v = gen[b].g(q, p); return u[0] * v[1] - u[1] * v[0]; };
  const pred = (a, b, q, p) => { const h = 1e-4, f = (x, y) => cor(b, a, x, y); return [(f(q, p + h) - f(q, p - h)) / 2 / h, -(f(q + h, p) - f(q - h, p)) / 2 / h]; };
  const lazo = (a, b, q, p, s) => { const R = [[q, p]]; let y = [q, p]; for (const [k, r] of [[a, s], [b, s], [a, -s], [b, -s]]) { const z = y; for (let i = 1; i <= 20; i++) R.push(gen[k].f(z[0], z[1], r * i / 20)); y = R[R.length - 1]; } return R; };
  const borde = (q, p, l) => { const R = [], n = 30; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const s = l * (i / n - .5), m = l / 2; R.push(k === 0 ? [q + s, p - m] : k === 1 ? [q + m, p + s] : k === 2 ? [q - s, p + m] : [q - m, p - s]); } return R; };
  const area = Q => { let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s) / 2; };
  MF.c19 = { gen, cor, pred, lazo, borde, area };
  const marco = (ctx, W, H, col, L, c) => { const k = Math.min((W - 60) / (2 * L), (H - 80) / (2 * L)), cx = W / 2 + 8, cy = H / 2, t = [-1, 0, 1].map(v => v * Math.floor(L * .8) || v); return panel(ctx, col, { x0: cx - k * L, x1: cx + k * L, y0: cy + k * L, y1: cy - k * L, a: c[0] - L, b: c[0] + L, c: c[1] - L, d: c[1] + L, tx: L > 1 ? t : [], ty: L > 1 ? t : [], etX: 'q', etY: 'p' }); };
  const zona = (ctx, p, Q, color, a) => { ctx.save(); ctx.beginPath(); ctx.rect(p.m.x0, p.m.y1, p.m.x1 - p.m.x0, p.m.y0 - p.m.y1); ctx.clip(); ctx.beginPath(); Q.forEach((q, i) => i ? ctx.lineTo(p.X(q[0]), p.Y(q[1])) : ctx.moveTo(p.X(q[0]), p.Y(q[1]))); ctx.closePath(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore(); };
  M.armar({
    id: 'flu', alto: 460, ids: [['s', 'flu-s', 2], ['q', 'flu-q', 2], ['p', 'flu-p', 2]], elige: { g: 'flu-g' }, listo: (S, c) => { S.A = borde(c.q(), c.p(), .6); S.B = S.A.map(z => gen[c.g()].f(z[0], z[1], c.s())); },
    pinta: (ctx, W, H, col, S, c) => {
      const p = marco(ctx, W, H, col, 4, [0, 0]), G = gen[c.g()];
      for (let i = -3.5; i <= 3.5; i++) for (let j = -3.5; j <= 3.5; j++) { const g = G.g(i, j), v = [g[1], -g[0]], n = Math.hypot(...v); if (n < 1e-3) continue; const l = .42 * Math.min(1, n) / n, x = p.X(i + l * v[0]), y = p.Y(j + l * v[1]), a = Math.atan2(y - p.Y(j), x - p.X(i)); ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.X(i), p.Y(j)); ctx.lineTo(x, y); ctx.moveTo(x - 5 * Math.cos(a - .5), y - 5 * Math.sin(a - .5)); ctx.lineTo(x, y); ctx.lineTo(x - 5 * Math.cos(a + .5), y - 5 * Math.sin(a + .5)); ctx.stroke(); }
      const R = []; for (let i = 0; i <= 80; i++) R.push(G.f(c.q(), c.p(), c.s() * i / 80)); linea(ctx, p, R, col.warn, 1.6); zona(ctx, p, S.A, col['ink-2'], .25); zona(ctx, p, S.B, col.acc, .4); punto(ctx, p, c.q(), c.p(), col.warn, 3);
    },
    lee: (S, c) => { const G = gen[c.g()], z = G.f(c.q(), c.p(), c.s()); return [['área antes y después', fmt(area(S.A), 3) + ' · ' + fmt(area(S.B), 3)], ['centro', '(' + fmt(z[0], 2) + '; ' + fmt(z[1], 2) + ')'], ['G antes y después', fmt(G.v(c.q(), c.p()), 3) + ' · ' + fmt(G.v(...z), 3)]]; }
  });
  M.armar({
    id: 'laz', alto: 460, ids: [['s', 'laz-s', 2], ['q', 'laz-q', 1], ['p', 'laz-p', 1]], elige: { a: 'laz-a', b: 'laz-b' }, listo: (S, c) => { S.R = lazo(c.a(), c.b(), c.q(), c.p(), c.s()); const f = S.R[80]; S.h = [f[0] - c.q(), f[1] - c.p()]; const e = pred(c.a(), c.b(), c.q(), c.p()); S.e = [c.s() ** 2 * e[0], c.s() ** 2 * e[1]]; },
    pinta: (ctx, W, H, col, S, c) => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; S.R.forEach(z => { x0 = Math.min(x0, z[0]); x1 = Math.max(x1, z[0]); y0 = Math.min(y0, z[1]); y1 = Math.max(y1, z[1]); }); const L = Math.max(.12, x1 - x0, y1 - y0) * .72, p = marco(ctx, W, H, col, L, [(x0 + x1) / 2, (y0 + y1) / 2]);
      [col.acc, col.ej, col.acc, col.ej].forEach((k, i) => linea(ctx, p, S.R.slice(20 * i, 20 * i + 21), k, i < 2 ? 3 : 1.6)); punto(ctx, p, c.q(), c.p(), col.ink, 6); punto(ctx, p, ...S.R[80], col.warn, 6); linea(ctx, p, [[c.q(), c.p()], [c.q() + S.e[0], c.p() + S.e[1]]], col.warn, 2);
      rotulo(ctx, 'f', 14, 18, col.acc); rotulo(ctx, 'g', 30, 18, col.ej); rotulo(ctx, 'hueco previsto', W - 12, 18, col.warn, 'right');
    },
    lee: (S, c) => [['[f, g] en el punto', fmt(cor(c.a(), c.b(), c.q(), c.p()), 3)], ['hueco medido', '(' + S.h.map(v => fmt(Math.abs(v) < 5e-5 ? 0 : v, 4)).join('; ') + ')'], ['hueco previsto', '(' + S.e.map(v => fmt(Math.abs(v) < 5e-5 ? 0 : v, 4)).join('; ') + ')']]
  });
})();
