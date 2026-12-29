/* Proyección paralela para las simulaciones de cuerpo rígido.  z hacia arriba; ángulos de Euler z-x-z.  MF.tri */
(function () {
  'use strict';
  const MF = window.MF, M = MF && MF.mec; if (!M) return;
  function vista(cx, cy, esc, az, el) {
    const a = az * Math.PI / 180, e = el * Math.PI / 180, u = [-Math.sin(a), Math.cos(a), 0], v = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)], n = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], d = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const P = p => [cx + esc * d(p, u), cy - esc * d(p, v)]; P.prof = p => d(p, n); return P;
  }
  const mas = (...v) => [0, 1, 2].map(i => v.reduce((s, x) => s + x[i], 0)), por = (k, v) => v.map(x => k * x), esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mod = v => Math.hypot(...v);
  /* versores del cuerpo en ejes fijos */
  function euler(f, t, q) { const cf = Math.cos(f), sf = Math.sin(f), ct = Math.cos(t), st = Math.sin(t), cq = Math.cos(q), sq = Math.sin(q); return [[cq * cf - ct * sf * sq, cq * sf + ct * cf * sq, sq * st], [-sq * cf - ct * sf * cq, -sq * sf + ct * cf * cq, cq * st], [st * sf, -st * cf, ct]]; }
  const seg = (ctx, P, a, b, col, w, tr) => M.seg(ctx, ...P(a), ...P(b), col, w, tr);
  function flecha(ctx, P, a, b, col, w) { const p = P(a), q = P(b), L = Math.hypot(q[0] - p[0], q[1] - p[1]); M.seg(ctx, ...p, ...q, col, w || 2); if (L < 6) return; const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], h = Math.min(10, L / 2); ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...q); ctx.lineTo(q[0] - h * u[0] - h * .45 * u[1], q[1] - h * u[1] + h * .45 * u[0]); ctx.lineTo(q[0] - h * u[0] + h * .45 * u[1], q[1] - h * u[1] - h * .45 * u[0]); ctx.fill(); ctx.restore(); }
  const letra = (ctx, P, p, t, col, dx, dy) => { const q = P(p); ctx.save(); ctx.fillStyle = col; ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, q[0] + (dx || 0), q[1] + (dy || 0)); ctx.restore(); };
  function cara(ctx, P, pts, borde, relleno, op, w) { ctx.save(); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p))); ctx.closePath(); if (relleno) { ctx.globalAlpha = op === undefined ? .3 : op; ctx.fillStyle = relleno; ctx.fill(); ctx.globalAlpha = 1; } if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = w || 1.4; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.restore(); }
  const anillo = (c, a, b, r, n) => Array.from({ length: n || 48 }, (_, i) => { const t = 2 * Math.PI * i / (n || 48); return mas(c, por(r * Math.cos(t), a), por(r * Math.sin(t), b)); });
  const linea = (ctx, P, pts, col, w, tr) => M.camino(ctx, pts.map(p => P(p)), x => x, y => y, col, w, tr);
  /* caja de lados a, b, c sobre los versores E, con las caras pintadas de atrás para adelante */
  function caja(ctx, P, o, E, l, cols, borde) { const v = (i, j, k) => mas(o, por(i * l[0] / 2, E[0]), por(j * l[1] / 2, E[1]), por(k * l[2] / 2, E[2])), F = []; for (const s of [-1, 1]) { F.push([[v(s, -1, -1), v(s, 1, -1), v(s, 1, 1), v(s, -1, 1)], 0, por(s * l[0] / 2, E[0])]); F.push([[v(-1, s, -1), v(1, s, -1), v(1, s, 1), v(-1, s, 1)], 1, por(s * l[1] / 2, E[1])]); F.push([[v(-1, -1, s), v(1, -1, s), v(1, 1, s), v(-1, 1, s)], 2, por(s * l[2] / 2, E[2])]); } F.sort((a, b) => P.prof(a[2]) - P.prof(b[2])).forEach(f => { if (P.prof(f[2]) > 0) cara(ctx, P, f[0], borde, cols[f[1]], .85); }); }
  const ejes = (ctx, P, L, col, n) => ['x', 'y', 'z'].forEach((t, i) => { const v = [0, 0, 0]; v[i] = L; flecha(ctx, P, [0, 0, 0], v, col, 1.3); if (n !== false) letra(ctx, P, por(1.1, v), t, col); });
  MF.tri = { vista, euler, mas, por, esc, cruz, mod, seg, flecha, letra, cara, anillo, linea, caja, ejes };
})();
