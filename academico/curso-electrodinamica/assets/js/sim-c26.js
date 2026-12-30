/* Clase 26 · #sim-lam y #sim-liq.  MF.c26 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T;
  /* capacitor en unidades del vacío: C(x)=1+(e-1)x; W0=1 */
  const W = (m, x, e) => { const C = 1 + (e - 1) * x; return m === 'q' ? 1 / C : C; }, F = (m, x, e) => { const C = 1 + (e - 1) * x; return m === 'q' ? (e - 1) / (C * C) : e - 1; };
  const alt = (kv, dmm, e, rho) => { const E = kv * 1000 / 299.792 / (dmm / 10); return (e - 1) * E * E / (8 * Math.PI * (rho || .9) * 980.7); };   /* cm */
  MF.c26 = { W, F, alt };
  const graf = (ctx, X, Y, A, H, f, x0, x1, y0, y1, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const x = x0 + (x1 - x0) * i / 200, v = Math.max(y0, Math.min(y1, f(x))); ctx.lineTo(X + A * i / 200, Y + H - H * (v - y0) / (y1 - y0)); } ctx.stroke(); };
  const ejes = (ctx, X, Y, A, H, col) => { ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + H); ctx.lineTo(X + A, Y + H); ctx.stroke(); };
  montar('lam', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['x', 'l-x', 2], ['e', 'l-e', 1]], { m: 'l-m' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, Wd, H, col) => {
      const m = c.m(), x = c.x(), e = c.e(), X = Wd * .26, L = Wd * .6, y = 34, d = 62;
      ctx.fillStyle = col.acc; ctx.globalAlpha = .22; ctx.fillRect(X - L * .35, y + 10, L * (.35 + x), d - 4); ctx.globalAlpha = 1; ctx.fillStyle = col['ink-2']; ctx.fillRect(X, y, L, 8); ctx.fillRect(X, y + d + 8, L, 8);
      const V = m === 'v' ? 1 : 1 / (1 + (e - 1) * x); ctx.strokeStyle = col.naranja; for (let i = 0; i < 12; i++) { const px = X + L * (i + .5) / 12; ctx.lineWidth = .6 + 2.4 * V; ctx.beginPath(); ctx.moveTo(px, y + 10); ctx.lineTo(px, y + d + 6); ctx.stroke(); }
      const Y = 146, A = Wd - 70, h = H - Y - 34, mx = Math.max(e, 1.2) * 1.05; ejes(ctx, 46, Y, A, h, col);
      graf(ctx, 46, Y, A, h, t => W(m, t, e), 0, 1, 0, mx, col.acc, 2.4); graf(ctx, 46, Y, A, h, t => F(m, t, e), 0, 1, 0, mx, col.naranja, 2.4);
      ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(46 + A * x, Y + h - h * W(m, x, e) / mx, 5, 0, 7); ctx.fill(); ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(46 + A * x, Y + h - h * F(m, x, e) / mx, 5, 0, 7); ctx.fill();
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'left'; ctx.fillText('x / L', 46 + A - 26, Y + h + 22); ctx.fillText('0', 40, Y + h + 22);
      lec.innerHTML = lineas([['energía del campo', fmt(W(m, x, e), 3) + ' W₀'], ['fuerza hacia adentro', fmt(F(m, x, e), 3) + ' W₀/L'], ['entregó la batería', fmt(m === 'v' ? 2 * (e - 1) * x : 0, 3) + ' W₀'], ['trabajo de la fuerza', fmt(m === 'v' ? (e - 1) * x : 1 - W(m, x, e), 3) + ' W₀']]);
    });
  });
  montar('liq', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['v', 'q-v', 1], ['d', 'q-d', 2], ['e', 'q-e', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, Wd, H, col) => {
      const h = alt(c.v(), c.d(), c.e()), base = 178, esc = 50, X = Wd / 2, g = 10 + 14 * c.d(), hp = Math.min(150, h * esc);
      ctx.fillStyle = col.acc; ctx.globalAlpha = .25; ctx.fillRect(14, base, Wd - 28, 34); ctx.fillRect(X - g / 2, base - hp, g, hp); ctx.globalAlpha = 1;
      ctx.fillStyle = col['ink-2']; ctx.fillRect(X - g / 2 - 6, 20, 6, base - 6); ctx.fillRect(X + g / 2, 20, 6, base - 6);
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col.ink; ctx.textAlign = 'left'; ctx.fillText('h = ' + fmt(h, 2) + ' cm', X + g / 2 + 16, Math.max(34, base - hp));
      const Y = 228, A = Wd - 70, Hh = H - Y - 30, M = Math.max(1, 2.2 * h), f = t => t * t - 2 * h * t, mn = -Math.max(h * h, .02), mx = M * M - 2 * h * M; ejes(ctx, 46, Y, A, Hh, col); graf(ctx, 46, Y, A, Hh, f, 0, M, 1.15 * mn, Math.max(mx, -mn * .4), col.acc, 2.4);
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(46 + A * h / M, Y + Hh - Hh * (f(h) - 1.15 * mn) / (Math.max(mx, -mn * .4) - 1.15 * mn), 5, 0, 7); ctx.fill(); ctx.fillStyle = col['ink-2']; ctx.fillText('altura', 46 + A - 40, Y + Hh + 20);
      const E = c.v() / (c.d() / 10); lec.innerHTML = lineas([['campo', fmt(E, 1) + ' kV/cm' + (E > 30.01 ? ' (el aire se rompe)' : '')], ['altura', fmt(h, 3) + ' cm'], ['presión eléctrica', fmt(h * .9 * 980.7, 0) + ' dyn/cm²']]);
    });
  });
})();
