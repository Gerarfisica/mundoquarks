/* Clase 19 · #sim-cam y #sim-inv.  MF.c19 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T, PI = Math.PI;
  const E = (b, s) => (1 - b * b) / Math.pow(1 - b * b * Math.sin(s) ** 2, 1.5), B = (b, s) => b * Math.sin(s) * E(b, s);
  const flujo = b => { let s = 0; const N = 4000; for (let i = 0; i < N; i++) { const p = (i + .5) * PI / N; s += E(b, p) * Math.sin(p) * PI / N; } return s / 2; };
  /* E según x, B a un ángulo t; movimiento según la normal saliente */
  const campos = (r, t, b) => { const g = 1 / Math.sqrt(1 - b * b), Bx = r * Math.cos(t), By = r * Math.sin(t); return { E: [g * (1 - b * By), g * b * Bx], B: [g * Bx, g * (By - b)] }; };
  const alinea = (r, t) => { const s = r * Math.sin(t) / (1 + r * r); return s < 1e-12 ? 0 : (1 - Math.sqrt(Math.max(0, 1 - 4 * s * s))) / (2 * s); };
  MF.c19 = { E, B, flujo, campos, alinea };
  const flecha = (ctx, x, y, u, v, c, w, d) => { const n = Math.hypot(u, v); if (n < 1) return; ctx.save(); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.setLineDash(d || []); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + u, y - v); ctx.stroke(); ctx.setLineDash([]); const a = Math.atan2(-v, u); ctx.translate(x + u, y - v); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(-9, 4.5); ctx.lineTo(-9, -4.5); ctx.fill(); ctx.restore(); };
  montar('cam', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'q-b', 2], ['p', 'q-p', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), s = c.p() * PI / 180, X = W / 2, Y = H / 2, R = Math.min(W, H) * .32, L = Math.min(W, H) / 2 - 10, g = 1 / Math.sqrt(1 - b * b), n = 24;
      for (let i = 0; i < n; i++) { const t = (i + .5) * 2 * PI / n; let x = Math.cos(t) / g, y = Math.sin(t); const m = Math.hypot(x, y); x /= m; y /= m; ctx.save(); ctx.globalAlpha = .75; flecha(ctx, X + 9 * x, Y - 9 * y, (L - 9) * x, (L - 9) * y, col.acc, 1.5); ctx.restore(); }
      ctx.strokeStyle = col['ink-2']; ctx.setLineDash([4, 5]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X, Y, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const px = X + R * Math.cos(s), py = Y - R * Math.sin(s), e = E(b, s), k = 34 * Math.min(e, 3.2); flecha(ctx, px, py, k * Math.cos(s), k * Math.sin(s), col.naranja, 3);
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill(); ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 7); ctx.fill(); if (b > 0) flecha(ctx, X, Y, 30 + 40 * b, 0, col.ej, 3);
      lec.innerHTML = lineas([['γ', fmt(g, 3)], ['E / Coulomb', fmt(e, 3)], ['B / Coulomb', fmt(B(b, s), 3)], ['adelante, 1/γ²', fmt(1 - b * b, 3)], ['de costado, γ', fmt(g, 3)], ['flujo / 4πq', fmt(flujo(b), 3)]]);
    });
  });
  montar('inv', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['r', 'i-r', 2], ['t', 'i-t', 0], ['b', 'i-b', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const q = c.r(), t = c.t() * PI / 180, b = c.b(), F = campos(q, t, b), a = campos(q, t, 0), m = Math.max(1, q, Math.hypot(...F.E), Math.hypot(...F.B)), k = (Math.min(W, H) / 2 - 22) / m, X = W / 2, Y = H / 2, dib1 = (v, cc, w, d) => flecha(ctx, X, Y, k * v[0], k * v[1], cc, w, d);
      dib1(a.E, col.acc, 1.5, [5, 5]); dib1(a.B, col.naranja, 1.5, [5, 5]); dib1(F.E, col.acc, 3); dib1(F.B, col.naranja, 3);
      ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(X, Y, 4, 0, 7); ctx.fill(); ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = col.acc; ctx.fillText('E', 12, 20); ctx.fillStyle = col.naranja; ctx.fillText('B', 30, 20);
      const e = Math.hypot(...F.E), h = Math.hypot(...F.B), p = F.E[0] * F.B[0] + F.E[1] * F.B[1], s0 = q * Math.sin(t) / (1 + q * q);
      lec.innerHTML = lineas([['E′ / E', fmt(e, 3)], ['B′ / E', fmt(h, 3)], ['ángulo', e * h > 1e-6 ? fmt(Math.acos(Math.max(-1, Math.min(1, p / e / h))) * 180 / PI, 1) + '°' : '—'], ['β que los alinea', s0 > .4999 ? 'no hay' : fmt(alinea(q, t), 3)], ['B′² − E′²', fmt(h * h - e * e, 3)], ['E′·B′', fmt(p, 3)]]);
    });
  });
})();
