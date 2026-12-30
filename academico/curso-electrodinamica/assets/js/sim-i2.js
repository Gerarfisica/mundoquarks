/* Integración 2 · #sim-som y #sim-ele.  MF.i2 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, vertical, lineas, montar, mandos } = T;
  /* reflexión de un rayo que baja, en el espejo de normal x: ida, k'x → −k'x, vuelta */
  const rayo = b => { const g = 1 / Math.sqrt(1 - b * b), w1 = g, kx1 = g * b, w = g * (w1 + b * kx1), kx = g * (kx1 + b * w1); return { w, kx, ky: -1 }; };
  /* espejo en X al instante 0; pantalla en y = 0; reflejo a la altura y */
  const llega = (b, X, y) => { const r = rayo(b), t = y * r.w; return X - b * t + y * r.kx; };
  const sombra = (b, X, y) => X - b * y;
  const g = x => x < .02 ? x * x / 5 : 1 - 1.5 * (Math.sin(x) / x + Math.cos(x) / (x * x) - Math.sin(x) / (x ** 3));
  const dif = (a, m) => 16 * Math.sin(a) ** 2 * Math.sin(a * m) ** 2;                       /* plano perpendicular a E, en r_e² */
  const integ = a => { const N = 2000; let s = 0; for (let i = 0; i < N; i++) { const m = (i + .5) / N; s += (1 + m * m) * Math.sin(a * m) ** 2; } return 4 * Math.sin(a) ** 2 * 1.5 * s / N; };
  const sig = a => 4 * Math.sin(a) ** 2 * g(2 * a);
  MF.i2 = { rayo, llega, sombra, g, dif, integ, sig };
  montar('som', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 's-b', 2], ['x', 's-x', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), X = c.x(), h = .6, R = rayo(b), a = -3, B = 3;
      const p = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 42, y1: 26, a, b: B, c: 0, d: 2, tx: [-2, 0, 2], ty: [0, 1, 2], dx: 0, dy: 0, etX: 'x sobre la pantalla', etY: 'y' });
      ctx.globalAlpha = .5; for (let x = -2.75; x <= 2.8; x += .5) linea(ctx, p, [[x, 2], [x, 0]], col.ink2 || col.acc, 1); ctx.globalAlpha = 1;
      for (let i = 0; i <= 4; i++) { const y = h + i / 4, x1 = llega(b, X, y); if (b > 0) linea(ctx, p, [[x1 - y * R.kx, y], [x1, 0]], col.naranja, 1.4); }
      linea(ctx, p, [[X, h], [X, h + 1]], col.acc, 5);
      if (b > 0) { linea(ctx, p, [[llega(b, X, h), .03], [llega(b, X, h + 1), .03]], col.naranja, 7); linea(ctx, p, [[sombra(b, X, h), .03], [sombra(b, X, h + 1), .03]], col.ink, 7); }
      lec.innerHTML = lineas([['reflejada, trazada', b ? fmt(llega(b, X, h), 3) + ' a ' + fmt(llega(b, X, h + 1), 3) : 'no hay'], ['vt + βh a vt + β(h+L)', fmt(X + b * h, 3) + ' a ' + fmt(X + b * (h + 1), 3)], ['sombra', b ? fmt(sombra(b, X, h + 1), 3) + ' a ' + fmt(sombra(b, X, h), 3) : 'no hay'], ['ω reflejada / ω', fmt(R.w, 3)], ['flujo en la franja / directo', fmt(1 + (b ? R.w : 0), 3)]]);
    });
  });
  montar('ele', 400, (r, z, lec) => {
    let dib; const c = mandos(r, [['d', 'e-d', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const d = c.d(), a = 2 * Math.PI * d, cx = W / 2, cy = H * .47, Rm = Math.min(W * .42, H * .4);
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; [4, 8, 12, 16].forEach(v => { ctx.beginPath(); ctx.arc(cx, cy, Rm * v / 16, Math.PI, 2 * Math.PI); ctx.stroke(); });
      ctx.fillStyle = col.ink2 || col.ink; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('16', cx + 4, cy - Rm - 4); ctx.fillText('conductor', cx - Rm, cy + 16);
      ctx.strokeStyle = col.ink2 || col.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - Rm, cy); ctx.lineTo(cx + Rm, cy); ctx.stroke();
      ctx.strokeStyle = col.naranja; ctx.lineWidth = 2.4; ctx.beginPath(); for (let i = 0; i <= 720; i++) { const f = (i / 720 - .5) * Math.PI, R = Rm * dif(a, Math.cos(f)) / 16, x = cx + R * Math.sin(f), y = cy - R * Math.cos(f); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      const P = []; for (let i = 1; i <= 400; i++) P.push([i / 200, sig(2 * Math.PI * i / 200)]);
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: H * .47 + 48, a: 0, b: 2, c: 0, d: 6, tx: [0, .5, 1, 1.5, 2], ty: [0, 2, 4, 6], dx: 1, dy: 0, etX: 'd/λ', etY: 'σ/σ_T' });
      linea(ctx, p, P, col.acc, 2); punto(ctx, p, d, sig(a), col.naranja, 5);
      lec.innerHTML = lineas([['kd', fmt(a, 3)], ['σ/σ_T, fórmula', fmt(sig(a), 4)], ['σ/σ_T, integrando', fmt(integ(a), 4)], ['hacia la normal, en r_e²', fmt(dif(a, 1), 3)]]);
    });
  });
})();
