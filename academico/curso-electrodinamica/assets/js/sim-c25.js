/* Clase 25 · #sim-ant y #sim-alt.  MF.c25 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T, PI = Math.PI;
  const F = (l, t) => { const s = Math.sin(t); if (Math.abs(s) < 1e-7) return 0; const a = PI * l; return ((Math.cos(a * Math.cos(t)) - Math.cos(a)) / s) ** 2; };
  const inte = (f, a, b) => { let s = 0; const n = 2000, h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
  const Pt = l => inte(t => F(l, t) * Math.sin(t), 0, PI);                               /* I0²/c */
  /* sobre el plano, contra el dipolo libre; φ integrado para el total */
  const G = (o, h, t) => o === 'v' ? 4 * Math.sin(t) ** 2 * Math.cos(2 * PI * h * Math.cos(t)) ** 2 : 4 * Math.sin(2 * PI * h * Math.cos(t)) ** 2;
  const rel = (o, h) => .75 * inte(t => Math.sin(t) * (o === 'v' ? G(o, h, t) : G(o, h, t) * (1 - Math.sin(t) ** 2 / 2)), 0, PI / 2);
  MF.c25 = { F, Pt, G, rel };
  const polar = (ctx, X, Y, R, g, M, a, b, c, w, d) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(d); ctx.beginPath(); for (let i = 0; i <= 900; i++) { const t = a + (b - a) * i / 900, v = g(t) / M * R; ctx.lineTo(X + v * Math.sin(t), Y - v * Math.cos(t)); } ctx.stroke(); ctx.setLineDash([]); };
  const mx = (g, a, b) => { let M = 0, m = 0; for (let i = 0; i <= 6000; i++) { const t = a + (b - a) * i / 6000, v = g(t); if (v > M * (1 + 1e-9)) { M = v; m = t; } } return [M, m]; };
  const lob = (g, a, b) => { let n = 0; const N = 6000, v = i => g(a + (b - a) * i / N), M = mx(g, a, b)[0]; for (let i = 0; i <= N; i++) if (v(i) > .001 * M && (i === 0 || v(i) > v(i - 1)) && (i === N || v(i) >= v(i + 1))) n++; return n; };
  montar('ant', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['l', 'a-l', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const l = c.l(), Y = H / 2, x0 = W * .13, h = Math.min(H / 2 - 24, 20 + 50 * l), X = W * .62, R = Math.min(W * .36, H / 2 - 20), g = t => F(l, Math.abs(t)), [M, m] = mx(g, 0, PI / 2);
      ctx.strokeStyle = col.naranja; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, Y - h); ctx.lineTo(x0, Y + h); ctx.stroke();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i <= 300; i++) { const s = i / 150 - 1; ctx.lineTo(x0 + W * .09 * Math.sin(PI * l * (1 - Math.abs(s))), Y - s * h); } ctx.stroke();
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y - R); ctx.lineTo(X, Y + R); ctx.stroke();
      polar(ctx, X, Y, R, t => Math.sin(t) ** 2, 1, -PI, PI, col['ink-2'], 1.3, [5, 4]); polar(ctx, X, Y, R, g, M, -PI, PI, col.acc, 2.4, []);
      const P = Pt(l); lec.innerHTML = lineas([['potencia', fmt(P, 3) + ' I₀²/c'], ['resistencia, contra I₀', fmt(2 * P * 29.979, 1) + ' Ω'], ['corriente en el centro', fmt(Math.sin(PI * l), 3) + ' I₀'], ['ángulo del máximo', fmt(m * 180 / PI, 1) + '°'], ['directividad', fmt(2 * M / P, 2)], ['lóbulos en el corte', '' + 2 * lob(g, 1e-4, PI - 1e-4)]]);
    });
  });
  montar('alt', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['h', 'h-h', 2]], { o: 'h-o' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const o = c.o(), h = c.h(), X = W / 2, Y = H - 44, R = Math.min(W / 2 - 16, H - 70), g = t => G(o, h, t), [M, m] = mx(g, 0, PI / 2);
      ctx.fillStyle = col.line; ctx.fillRect(12, Y, W - 24, 6); polar(ctx, X, Y, R, g, M, -PI / 2, PI / 2, col.acc, 2.4, []);
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X, Y, 4, 0, 7); ctx.fill(); ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.fillText('plano conductor', 14, Y + 24);
      lec.innerHTML = lineas([['ángulo del máximo', fmt(m * 180 / PI, 1) + '° de la vertical'], ['máximo, contra libre', fmt(M, 2)], ['potencia, contra libre', fmt(rel(o, h), 3)], ['lóbulos en el corte', '' + lob(g, -PI / 2, PI / 2)]]);
    });
  });
})();
