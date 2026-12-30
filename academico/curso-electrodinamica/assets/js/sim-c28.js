/* Clase 28 · #sim-cot y #sim-acc.  MF.c28 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T, PI = Math.PI;
  const no0 = s => Math.abs(s) < 1e-4 ? 1e-4 : s;
  const phi = (r, s, b) => { s = no0(s); return (r ** -s - b ** -s) / (1 - b ** -s); };
  const cota = (s, b) => { s = no0(s); const e = 1 - 2 * s, I = Math.abs(e) < 1e-6 ? Math.log(b) : (b ** e - 1) / e; return s * s * I / (1 - b ** -s) ** 2; };   /* en unidades de a */
  /* m=T=1; trayectoria sen(wt)/w; el cambio es exacto porque L es cuadrática */
  const dS = (a, n, w) => a * a / 4 * (n * n * PI * PI - w * w);
  const x0 = (t, w) => w < 1e-3 ? t : Math.sin(w * t) / w;
  MF.c28 = { phi, cota, dS, x0 };
  const eje = (ctx, X, Y, A, H, c) => { ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + H); ctx.lineTo(X + A, Y + H); ctx.stroke(); };
  const cur = (ctx, f, n, c, w, d) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(d || []); ctx.beginPath(); for (let i = 0; i <= n; i++) ctx.lineTo(...f(i / n)); ctx.stroke(); ctx.setLineDash([]); };
  montar('cot', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['s', 'v-s', 2], ['b', 'v-b', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const s = c.s(), b = c.b(), X = 46, A = W - 70, h = (H - 100) / 2, Y = 18, Y2 = Y + h + 48, ex = b / (b - 1), C = cota(s, b);
      eje(ctx, X, Y, A, h, col['ink-2']); cur(ctx, u => [X + A * u, Y + h - h * phi(1 + (b - 1) * u, 1, b)], 120, col['ink-2'], 1.6, [5, 4]); cur(ctx, u => [X + A * u, Y + h - h * phi(1 + (b - 1) * u, s, b)], 120, col.acc, 2.5);
      let M = 0; for (let i = 0; i <= 50; i++) M = Math.max(M, cota(-1 + i / 10, b)); const lo = ex * .9, py = v => Y2 + h - h * (v - lo) / (M * 1.03 - lo);
      eje(ctx, X, Y2, A, h, col['ink-2']); cur(ctx, u => [X + A * u, py(ex)], 1, col['ink-2'], 1.4, [5, 4]); cur(ctx, u => [X + A * u, py(cota(-1 + 5 * u, b))], 200, col.acc, 2.4);
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X + A * (s + 1) / 5, py(C), 6, 0, 7); ctx.fill();
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center'; ctx.fillText('a', X, Y + h + 17); ctx.fillText('b', X + A, Y + h + 17); ctx.fillText('Φ/V', X - 22, Y + 12); for (const k of [-1, 0, 1, 2, 3, 4]) ctx.fillText(k === 4 ? 's = 4' : String(k), X + A * (k + 1) / 5 - (k === 4 ? 10 : 0), Y2 + h + 17); ctx.textAlign = 'left'; ctx.fillText('cota de C', X + 8, Y2 + 6);
      lec.innerHTML = lineas([['cota', fmt(C, 4) + ' a'], ['exacta', fmt(ex, 4) + ' a'], ['exceso', fmt(100 * (C / ex - 1), 2) + ' %']]);
    });
  });
  montar('acc', 320, (r, z, lec) => {
    let dib; const c = mandos(r, [['a', 's-a', 2], ['n', 's-n', 0], ['w', 's-w', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const a = c.a(), n = c.n(), w = c.w() * PI, X = 34, A = W * .5 - 30, h = H - 60, Y = 22, esc = h / 3.2, m = Y + h * .55;
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, m); ctx.lineTo(X + A, m); ctx.stroke(); eje(ctx, X, Y, A, h, col['ink-2']);
      cur(ctx, u => [X + A * u, m - esc * (x0(u, w) + a * Math.sin(n * PI * u))], 120, col.naranja, 2, [6, 4]); cur(ctx, u => [X + A * u, m - esc * x0(u, w)], 120, col.acc, 2.6);
      const X2 = W * .5 + 30, A2 = W * .5 - 50, k = n * n * PI * PI, py = v => Y + h * .55 - h * .5 * v / (k / 4); ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(X2, py(0)); ctx.lineTo(X2 + A2, py(0)); ctx.stroke(); eje(ctx, X2, Y, A2, h, col['ink-2']);
      ctx.save(); ctx.beginPath(); ctx.rect(X2, Y, A2, h); ctx.clip(); cur(ctx, u => [X2 + A2 * u, py(dS(2 * u - 1, n, w))], 120, col.acc, 2.4); ctx.restore(); ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X2 + A2 * (a + 1) / 2, Math.min(Y + h, py(dS(a, n, w))), 6, 0, 7); ctx.fill();
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center'; ctx.fillText('tiempo', X + A / 2, Y + h + 20); ctx.fillText('η', X2 + A2 / 2, Y + h + 20); ctx.fillText('x', X - 14, Y + 8); ctx.fillText('ΔS', X2 - 16, Y + 8);
      const q = n * n * PI * PI - w * w; lec.innerHTML = lineas([['ΔS', fmt(dS(a, n, w), 3)], ['en esta dirección', Math.abs(q) < 1e-6 ? 'plana' : q > 0 ? 'mínimo' : 'máximo']]);
    });
  });
})();
