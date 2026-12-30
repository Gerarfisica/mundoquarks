/* Clase 13 · #sim-ten y #sim-hem.  MF.c13 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, horizontal, rotulo, lineas, montar, mandos } = T;
  /* q1 = 1 en z = 0, q2 en z = 1.  Fuerza sobre q1 hacia -z = -∫ T_zz dS en el disco de radio R del plano z = s, con 8πT_zz = Ez² - Eρ² */
  const dens = (q, s, r) => { const a = Math.pow(r * r + s * s, -1.5), t = 1 - s, b = Math.pow(r * r + t * t, -1.5), Ez = s * a - q * t * b, Er = r * (a + q * b); return -(Ez * Ez - Er * Er) / 4 * r; };
  const curvaF = (q, s, R, n) => { const P = [[0, 0]]; let F = 0; const h = R / n; for (let i = 0; i < n; i++) { const r = i * h; F += h / 6 * (dens(q, s, r) + 4 * dens(q, s, r + h / 2) + dens(q, s, r + h)); P.push([r + h, F]); } return P; };
  /* esfera: σ en unidades de E0 ; tracción 2πσ² en unidades de E0² */
  const sg = (Q, c) => (3 * c + Q) / (4 * Math.PI), pr = (Q, c) => 2 * Math.PI * sg(Q, c) ** 2;
  const hemi = Q => { const n = 400; let a = 0, b = 0; for (let i = 0; i < n; i++) { const m = (i + .5) / n; a += pr(Q, m) * m; b -= pr(Q, -m) * m; } return [2 * Math.PI * a / n, 2 * Math.PI * b / n]; };
  MF.c13 = { curvaF, pr, hemi };
  montar('ten', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['q', 't-q', 1], ['s', 't-s', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const q = c.q(), s = c.s(), P = curvaF(q, s, 10, 800), ys = P.map(v => v[1]), lo = Math.min(q, 0, ...ys), hi = Math.max(q, 0, ...ys), m = .12 * (hi - lo) + .1;
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 10, c: lo - m, d: hi + m, tx: [0, 2, 4, 6, 8, 10], ty: [0, q].filter((v, i, A) => A.indexOf(v) === i), dy: 1, etX: 'R / d', etY: 'fuerza' });
      horizontal(ctx, p.Y(q), p.m.x0, p.m.x1, col.acc); horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); linea(ctx, p, P, col.naranja, 2.4);
      lec.innerHTML = lineas([['q₁q₂/d²', fmt(q, 3)], ['tensor hasta R = 2d', fmt(P[160][1], 3)], ['tensor hasta R = 10d', fmt(P[800][1], 3)], ['signo', q > 0 ? 'se repelen' : q < 0 ? 'se atraen' : 'sin fuerza']]);
    });
  });
  montar('hem', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['Q', 'h-q', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const Q = c.Q(), X = W / 2, Y = H / 2, a = Math.min(W, H) * .22, mx = pr(Q, Q < 0 ? -1 : 1), L = Math.min(W, H) * .24 / mx, f = hemi(Q);
      ctx.save(); ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, a, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([5, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X - a * 1.5, Y); ctx.lineTo(X + a * 1.5, Y); ctx.stroke(); ctx.setLineDash([]);
      for (let k = 0; k < 24; k++) { const t = k * Math.PI / 12, s = Math.sin(t), k1 = Math.cos(t), l = L * pr(Q, k1), color = sg(Q, k1) >= 0 ? col.naranja : col.acc; if (l < 2) continue; const x0 = X + a * s, y0 = Y - a * k1, x1 = x0 + l * s, y1 = y0 - l * k1; ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); const g = Math.min(6, l * .6); ctx.beginPath(); ctx.moveTo(x1 + g * s, y1 - g * k1); ctx.lineTo(x1 - g * .5 * k1, y1 - g * .5 * s); ctx.lineTo(x1 + g * .5 * k1, y1 + g * .5 * s); ctx.fill(); }
      ctx.restore(); rotulo(ctx, 'carga positiva', 12, 20, col.naranja); rotulo(ctx, 'carga negativa', 12, 38, col.acc); rotulo(ctx, 'E₀ ↑', W - 14, 20, col['ink-2'], 'right');
      lec.innerHTML = lineas([['fuerza sobre el superior', fmt(f[0], 3) + ' a²E₀²'], ['sobre el inferior', fmt(f[1], 3) + ' a²E₀²'], ['suma', fmt(f[0] + f[1], 3)], ['QE₀', fmt(Q, 3)], ['separación', fmt((f[0] - f[1]) / 2, 3)], ['9/16 + Q²/8', fmt(9 / 16 + Q * Q / 8, 3)]]);
    });
  });
})();
