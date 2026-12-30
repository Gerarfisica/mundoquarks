/* Clase 20 · #sim-esm y #sim-fre.  MF.c20 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, linea, vertical, panel, lineas, montar, mandos } = T, PI = Math.PI;
  const eco = (b, t) => { const c = Math.cos(t), w = (1 - 2 * b * c + b * b) / (1 - b * b); return { w, t: Math.acos(Math.max(-1, Math.min(1, ((1 + b * b) * c - 2 * b) / (1 - 2 * b * c + b * b)))), llega: c > b }; };
  const pr = (b, t) => { const s = Math.sin(t); return (s - b) / (1 - b * s); };
  const R = (n, b, t) => { const s = pr(b, t), c = Math.sqrt(Math.max(0, 1 - s * s)), q = Math.sqrt(n * n - s * s); return [((c - q) / (c + q)) ** 2, ((n * n * c - q) / (n * n * c + q)) ** 2]; };
  const brew = (n, b) => { const s = n / Math.hypot(1, n), f = x => Math.asin((x + b) / (1 + b * x)) * 180 / PI; return [f(s), f(-s)]; };
  MF.c20 = { eco, R, brew, pr };
  montar('esm', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'e-b', 2], ['t', 'e-t', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), t = c.t() * PI / 180, e = eco(b, t), X = W * .72, Y = H / 2, L = W * .62;
      ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = col['ink-2']; ctx.fillRect(X, 12, 22, H - 24); ctx.restore(); ctx.strokeStyle = col.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X, 12); ctx.lineTo(X, H - 12); ctx.stroke();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(20, Y); ctx.lineTo(X, Y); ctx.stroke(); ctx.setLineDash([]);
      const rayo = (ux, uy, lam, cc, va) => { ctx.strokeStyle = ctx.fillStyle = cc; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + L * ux, Y + L * uy); ctx.stroke(); ctx.lineWidth = 1.3; ctx.globalAlpha = .7; for (let q = lam; q < L; q += Math.max(2, lam)) { ctx.beginPath(); ctx.moveTo(X + q * ux - 13 * uy, Y + q * uy + 13 * ux); ctx.lineTo(X + q * ux + 13 * uy, Y + q * uy - 13 * ux); ctx.stroke(); } ctx.globalAlpha = 1; const q = L * .5, a = Math.atan2(uy, ux) + (va ? 0 : PI); ctx.save(); ctx.translate(X + q * ux, Y + q * uy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, 6); ctx.lineTo(-6, -6); ctx.fill(); ctx.restore(); };
      rayo(-Math.cos(t), -Math.sin(t), 20, col.acc, false); if (e.llega) rayo(-Math.cos(e.t), Math.sin(e.t), 20 / e.w, col.naranja, true);
      if (Math.abs(b) > .01) { const s = Math.sign(b), l = 14 + 46 * Math.abs(b), x0 = X + (b > 0 ? 30 : 30 + l); ctx.strokeStyle = ctx.fillStyle = col.ej; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, 30); ctx.lineTo(x0 + s * l, 30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x0 + s * (l + 8), 30); ctx.lineTo(x0 + s * l, 24); ctx.lineTo(x0 + s * l, 36); ctx.fill(); }
      const g = e.t * 180 / PI;
      lec.innerHTML = e.llega ? lineas([['ωr / ωi', fmt(e.w, 3)], ['θr', fmt(g, 1) + '°'], ['|Er / Ei|', fmt(e.w, 3)], ['Ir / Ii', fmt(e.w * e.w, 3)], ['ángulo en el espejo', fmt(Math.acos((Math.cos(t) - b) / (1 - b * Math.cos(t))) * 180 / PI, 1) + '°']]) : 'La luz no alcanza al espejo: cos θi < β.';
    });
  });
  montar('fre', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'f-n', 2], ['b', 'f-b', 2], ['t', 'f-t', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), b = c.b(), g = c.t(), p = panel(ctx, col, { x0: 44, x1: W - 14, y0: H - 42, y1: 30, a: -90, b: 90, c: 0, d: 1, tx: [-90, -60, -30, 0, 30, 60, 90], ty: [0, .5, 1], dx: 0, dy: 1, etX: 'θ (grados)', etY: 'fracción reflejada' });
      for (const [k, cc] of [[0, col.acc], [1, col.naranja]]) { const P = []; for (let i = 0; i <= 720; i++) { const q = -90 + i / 4; P.push([q, R(n, b, q * PI / 180)[k]]); } linea(ctx, p, P, cc, 2.4); }
      vertical(ctx, p.X(g), p.m.y1, p.m.y0, col['ink-2']); const [u, v] = R(n, b, g * PI / 180), B = brew(n, b); for (const q of B) { ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(p.X(q), p.Y(0), 4.5, 0, 7); ctx.fill(); }
      ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = col.acc; ctx.fillText('TE', p.X(0) - 40, 50); ctx.fillStyle = col.naranja; ctx.fillText('TM', p.X(0) - 14, 50);
      lec.innerHTML = lineas([['θ′ para el líquido', fmt(Math.asin(pr(b, g * PI / 180)) * 180 / PI, 1) + '°'], ['R en TE', fmt(u, 4)], ['R en TM', fmt(v, 4)], ['Brewster a favor', fmt(B[0], 1) + '°'], ['Brewster en contra', fmt(B[1], 1) + '°'], ['se cruzan en', fmt(Math.asin(b) * 180 / PI, 1) + '°']]);
    });
  });
})();
