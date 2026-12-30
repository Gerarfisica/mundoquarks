/* Clase 27 · #sim-cie y #sim-cer.  MF.c27 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T, PI = Math.PI;
  /* camino libre en km, con N y n-1 proporcionales a la densidad relativa p */
  const libre = (nm, p) => { const k = 2 * PI / (nm * 1e-7); return 3 * PI * 2.7e19 / (2 * k ** 4 * 2.8e-4 ** 2) / 1e5 / (p || 1); };
  const pasa = (nm, m, p) => Math.exp(-8 * m / libre(nm, p));
  const cono = (b, n) => b * n > 1 ? Math.acos(1 / (b * n)) * 180 / PI : null;
  MF.c27 = { libre, pasa, cono };
  const banda = [[610, 700], [500, 590], [420, 490]];
  const color = (f, e) => { const v = banda.map(([a, b]) => { let s = 0; for (let i = 0; i < 20; i++) s += f(a + (b - a) * (i + .5) / 20) / 20; return s; }), M = e || Math.max(...v, 1e-9); return 'rgb(' + v.map(x => Math.round(255 * Math.min(1, x / M) ** (1 / 2.2))).join(',') + ')'; };
  montar('cie', 330, (r, z, lec) => {
    let dib; const c = mandos(r, [['m', 'c-m', 0], ['p', 'c-p', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const m = c.m(), p = c.p(), X = 46, Y = 20, A = W - 66, h = H - 128, f = l => pasa(l, m, p), g = l => 1 - f(l), px = l => X + A * (l - 380) / 340, py = v => Y + h - h * v;
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + h); ctx.lineTo(X + A, Y + h); ctx.stroke();
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center'; for (const l of [400, 500, 600, 700]) ctx.fillText(l + (l === 700 ? ' nm' : ''), Math.min(px(l), W - 26), Y + h + 18); ctx.textAlign = 'right'; ctx.fillText('1', X - 7, Y + 6); ctx.fillText('0', X - 7, Y + h);
      for (const [q, k] of [[f, 'naranja'], [g, 'acc']]) { ctx.strokeStyle = col[k]; ctx.lineWidth = 2.4; ctx.beginPath(); for (let l = 380; l <= 720; l += 4) ctx.lineTo(px(l), py(q(l))); ctx.stroke(); }
      const y = Y + h + 34, w = (A - 16) / 2; ctx.fillStyle = color(f); ctx.fillRect(X, y, w, 34); ctx.fillStyle = color(g, Math.max(.35, g(450))); ctx.fillRect(X + w + 16, y, w, 34); ctx.fillStyle = col.ink; ctx.textAlign = 'center'; ctx.fillText('luz directa', X + w / 2, y + 52); ctx.fillText('luz del cielo', X + 1.5 * w + 16, y + 52);
      lec.innerHTML = lineas([['llega a 650 nm', fmt(100 * f(650), 1) + ' %'], ['llega a 410 nm', fmt(100 * f(410), 1) + ' %'], ['camino libre, 650 nm', fmt(libre(650, p), 0) + ' km'], ['camino libre, 410 nm', fmt(libre(410, p), 0) + ' km']]);
    });
  });
  montar('cer', 340, (r, z, lec) => {
    let dib, fase = 0; const c = mandos(r, [['b', 'r-b', 2], ['n', 'r-n', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = c.b(), n = c.n(), s = b * n, Y = H / 2, X = W * .8, d = 34, N = Math.ceil(W / d * 1.4), t = cono(b, n);   /* d: avance de la carga entre círculos */
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; for (let i = 0; i < N; i++) { const a = (i + fase) * d, R = s > .02 ? a / s : 0; ctx.globalAlpha = Math.max(.12, .9 - i / N); ctx.beginPath(); ctx.arc(X - a, Y, R, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
      if (t !== null) { const q = Math.asin(1 / s), L = W * 1.2; ctx.strokeStyle = col.acc; ctx.lineWidth = 2.6; for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X - L * Math.cos(q), Y + e * L * Math.sin(q)); ctx.stroke(); } }
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X, Y, 6, 0, 7); ctx.fill();
      lec.innerHTML = lineas([['β n', fmt(s, 3)], ['ángulo de la luz', t === null ? 'no hay' : fmt(t, 1) + '°'], ['semiángulo del frente', t === null ? 'no hay' : fmt(90 - t, 1) + '°'], ['1 − 1/(β n)²', t === null ? '0' : fmt(1 - 1 / s / s, 3)]]);
    });
    let t0 = 0; const ir = r.querySelector('#r-a-ir'), rel = T.reloj(() => { const t = performance.now(), v = r.getBoundingClientRect(); if (v.bottom > 0 && v.top < innerHeight) { fase = (fase + Math.min(.1, (t - t0) / 1000) * .9) % 1; dib.redibujar(); } t0 = t; return true; });
    const pon = on => { if (on) { t0 = performance.now(); rel.andar(); } else rel.parar(); ir.textContent = on ? 'Pausa' : 'Seguir'; };
    ir.addEventListener('click', () => pon(!rel.activo())); r.querySelector('#r-a-cero').addEventListener('click', () => { fase = 0; dib.redibujar(); });
    pon(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  });
})();
