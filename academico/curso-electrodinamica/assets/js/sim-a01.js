/* Anexo 1 · #sim-alf y #sim-hal.  MF.a01 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T, PI = Math.PI;
  const M = { na: [.93, 760], hg: [13.6, 7600] };
  const vA = (m, kG) => kG * 1000 / Math.sqrt(4 * PI * M[m][0]);
  const razon = (m, kG, l) => M[m][1] * PI / l / vA(m, kG);              /* eta k / 2 vA */
  /* b'' + eta k² b' + k² vA² b = 0, b(0)=1; v(0)=0, así que b'(0)=-eta k² */
  const amp = (m, kG, l, t) => { const k = 2 * PI / l, g = M[m][1] * k * k / 2, w2 = (k * vA(m, kG)) ** 2 - g * g, w = Math.sqrt(Math.abs(w2)); if (w < 1e-6) return Math.exp(-g * t) * (1 - g * t); if (w2 > 0) return Math.exp(-g * t) * (Math.cos(w * t) - g / w * Math.sin(w * t)); return .5 * ((1 - g / w) * Math.exp((w - g) * t) + (1 + g / w) * Math.exp(-(w + g) * t)); };
  const RH = (f, m) => (f - (1 - f) * m * m) / (f + (1 - f) * m) ** 2;
  MF.a01 = { vA, razon, amp, RH };
  montar('alf', 380, (r, z, lec) => {
    let dib; const c = mandos(r, [['b', 'w-b', 1], ['l', 'w-l', 0], ['t', 'w-t', 1]], { m: 'w-m' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const m = c.m(), b = c.b(), l = c.l(), t = c.t(), h = H * .45, a = amp(m, b, l, t / 1000);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2; for (let j = 0; j < 5; j++) { const y = 28 + (h - 40) * (j + .5) / 5; ctx.beginPath(); for (let i = 0; i <= 160; i++) ctx.lineTo(16 + (W - 32) * i / 160, y + 13 * a * Math.cos(2 * PI * i / 160)); ctx.stroke(); }
      const X = 46, A = W - 66, Y = h + 24, Hh = H - Y - 30, py = v => Y + Hh / 2 - Hh / 2 * v; ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + Hh); ctx.moveTo(X, py(0)); ctx.lineTo(X + A, py(0)); ctx.stroke();
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.3; ctx.beginPath(); for (let i = 0; i <= 500; i++) ctx.lineTo(X + A * i / 500, py(amp(m, b, l, .02 * i / 500))); ctx.stroke(); ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X + A * t / 20, py(a), 6, 0, 7); ctx.fill();
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right'; ctx.fillText('20 ms', X + A, Y + Hh + 18); ctx.fillText('0', X + 4, Y + Hh + 18); ctx.fillText('1', X - 6, Y + 8); ctx.fillText('−1', X - 6, Y + Hh);
      const q = razon(m, b, l); lec.innerHTML = lineas([['velocidad de Alfvén', fmt(vA(m, b) / 100, 1) + ' m/s'], ['η k / 2 v_A', fmt(q, 3)], ['régimen', q < 1 ? 'oscila' : 'sólo decae'], ['deformación', fmt(a, 3)]]);
    });
  });
  montar('hal', 300, (r, z, lec) => {
    let dib; const c = mandos(r, [['f', 'y-f', 2], ['m', 'y-m', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const f = c.f(), m = c.m(), X = 46, Y = 18, A = W - 70, h = H - 54; let mx = 1; for (let i = 0; i <= 200; i++) mx = Math.max(mx, Math.abs(RH(i / 200, m))); mx *= 1.05; const py = v => Y + h / 2 - h / 2 * v / mx;
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + h); ctx.moveTo(X, py(0)); ctx.lineTo(X + A, py(0)); ctx.stroke();
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.4; ctx.beginPath(); for (let i = 0; i <= 300; i++) ctx.lineTo(X + A * i / 300, py(RH(i / 300, m))); ctx.stroke(); ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(X + A * f, py(RH(f, m)), 6, 0, 7); ctx.fill();
      ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right'; for (const v of [-1, 0, 1]) ctx.fillText(String(v).replace('-', '−'), X - 6, py(v) + 4); ctx.textAlign = 'center'; ctx.fillText('sólo electrones', X + 48, Y + h + 22); ctx.fillText('sólo huecos', X + A - 36, Y + h + 22);
      const v = RH(f, m); lec.innerHTML = lineas([['R_H (n+p) e c', fmt(v, 3)], ['parece haber', Math.abs(v) < 5e-4 ? 'ninguno' : v < 0 ? 'electrones' : 'huecos'], ['el signo cambia en f', fmt(m * m / (1 + m * m), 3)]]);
    });
  });
})();
