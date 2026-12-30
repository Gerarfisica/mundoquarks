/* Clase 23 · #sim-lob y #sim-far.  MF.c23 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, linea, horizontal, panel, lineas, montar, mandos } = T, PI = Math.PI;
  const F = (k, b, t) => { const q = 1 - b * Math.cos(t), s = Math.sin(t) ** 2; return k ? (1 - s * (1 - b * b) / q / q) / q ** 3 : s / q ** 5; };
  const maxi = (k, b) => { let m = 0, M = -1; for (let i = 0; i <= 18000; i++) { const t = i * PI / 18000, f = F(k, b, t); if (f > M) { M = f; m = t; } } return [m, M]; };
  const E = (b, f) => (b + Math.sin(f)) / (1 + b * Math.sin(f)) ** 3, tau = (b, f) => (f - b * Math.cos(f)) / 2 / PI;
  MF.c23 = { F, maxi, E, tau };
  montar('lob', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'l-b', 2]], { k: 'l-k' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const k = +c.k(), b = c.b(), X = W / 2, Y = H / 2, R = Math.min(W, H) / 2 - 26;
      const tr = (bb, cc, w, d) => { const M = maxi(k, bb)[1]; ctx.strokeStyle = cc; ctx.lineWidth = w; ctx.setLineDash(d); ctx.beginPath(); for (let i = 0; i <= 1440; i++) { const t = i * PI / 720, f = F(k, bb, t) / M * R; ctx.lineTo(X + f * Math.cos(t), Y - f * Math.sin(t)); } ctx.stroke(); ctx.setLineDash([]); };
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X - R, Y); ctx.lineTo(X + R, Y); ctx.moveTo(X, Y - R); ctx.lineTo(X, Y + R); ctx.stroke();
      tr(0, col['ink-2'], 1.4, [5, 4]); tr(b, col.acc, 2.4, []); T.flecha && T.flecha(ctx, X, Y, X + 46, Y, col.naranja);
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fill(); ctx.font = '14px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.fillText('v →', X + R - 26, Y - 8);
      const g = 1 / Math.sqrt(1 - b * b), m = maxi(k, b); lec.innerHTML = lineas([['γ', fmt(g, 3)], ['ángulo del máximo', fmt(m[0] * 180 / PI, 1) + '°'], ['1/γ', fmt(180 / PI / g, 1) + '°'], ['máximo, contra β = 0', fmt(m[1], 2)], ['potencia total, contra β = 0', fmt(g ** (k ? 4 : 6), 2)]]);
    });
  });
  montar('far', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'f-b', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), M = 1 / (1 - b) ** 2, p = panel(ctx, col, { x0: 44, x1: W - 14, y0: H - 42, y1: 24, a: -.5, b: 1.5, c: -.8, d: 1.1, tx: [-.5, 0, .5, 1, 1.5], ty: [-.5, 0, .5, 1], dx: 1, dy: 1, etX: 't / período', etY: 'E / máximo' }), P = [];
      horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col.line); let w = 0, mx = 0; for (let i = 0; i <= 6000; i++) { const f = -1.5 * PI + 5 * PI * i / 6000, t = tau(b, f), e = -E(b, f) / M; mx = Math.max(mx, Math.abs(e)); if (t >= -.5 && t <= 1.5) P.push([t, e]); } linea(ctx, p, P.map(q => [q[0], q[1] / mx]), col.acc, 2.2);
      const a = Math.asin(b), t0 = tau(b, -PI + a), t1 = tau(b, -a); lec.innerHTML = lineas([['γ', fmt(1 / Math.sqrt(1 - b * b), 3)], ['campo máximo, contra β ≪ 1', fmt(M, 2)], ['duración del pulso', fmt(t1 - t0, 4) + ' períodos'], ['frecuencia típica / de giro', fmt(1 / (2 * (t1 - t0)), 2)]]);
    });
  });
})();
