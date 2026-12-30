/* Integración 3 · #sim-rug y #sim-con.  MF.i3 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.panel) return;
  const { fmt, lineas, montar, mandos } = T, PI = Math.PI;
  /* K2(x)=∫ e^{-x ch t} ch 2t dt */
  const K2 = x => { let s = 0; const M = Math.acosh(1 + 45 / x), n = 1500, h = M / n; for (let i = 0; i <= n; i++) { const t = i * h; s += (i === 0 || i === n ? .5 : 1) * Math.exp(-x * Math.cosh(t)) * Math.cosh(2 * t); } return s * h; };
  const fac = k => k * k * K2(k) / 2;                       /* k=kd; tiende a 1 */
  /* integral directa de C4: (4 d^4 /2pi) ∫ cos(kx0+k s cos φ)/(s²+1)³ d²s */
  const num = (k, p) => { let S = 0; const N = 160, M = 48; for (let i = 0; i < N; i++) { const u = (i + .5) / N, s = u / (1 - u), w = s / (s * s + 1) ** 3 / (1 - u) ** 2 / N; let a = 0; for (let j = 0; j < M; j++) a += Math.cos(p + k * s * Math.cos(2 * PI * (j + .5) / M)); S += w * a / M; } return 4 * S; };
  const MAT = { mar: [3.595e10, 80], sue: [9e7, 15], sil: [9e11, 11.7] }, c = 2.99792458e10;
  const ate = (m, f) => { const [s, e] = MAT[m], w = 2 * PI * f, Q = 4 * PI * s / e / w, k = w / c * Math.sqrt(e / 2) * Math.sqrt(Q * Q / (Math.sqrt(1 + Q * Q) + 1)); return { Q, L: 1 / k, buen: c / Math.sqrt(2 * PI * s * w), mal: c * Math.sqrt(e) / 2 / PI / s }; };
  MF.i3 = { K2, fac, num, ate };
  montar('rug', 370, (r, z, lec) => {
    let dib; const g = mandos(r, [['k', 'p-k', 1], ['x', 'p-x', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const k = g.k(), x = g.x(), X = 40, A = W - 60, px = u => X + A * (u + 2.2) / 4.4, y0 = 118, F = fac(k);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.6; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const u = -2.2 + 4.4 * i / 200; ctx.lineTo(px(u), y0 - 11 * Math.cos(PI * u)); } ctx.stroke();
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(px(x), 46, 7, 0, 7); ctx.fill();
      const f = -Math.sin(PI * x) * k * F, L = 60 * Math.tanh(1.2 * f); if (Math.abs(L) > 3) { const s = Math.sign(L), e = px(x) + 9 * s + L; ctx.strokeStyle = col.naranja; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(px(x) + 9 * s, 46); ctx.lineTo(e, 46); ctx.moveTo(e - 7 * s, 41); ctx.lineTo(e, 46); ctx.lineTo(e - 7 * s, 51); ctx.stroke(); }
      const Y = 158, h = H - Y - 34, py = v => Y + h / 2 - h / 2 * v / 1.1; ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + h); ctx.moveTo(X, py(0)); ctx.lineTo(X + A, py(0)); ctx.stroke();
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.3; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const u = -2.2 + 4.4 * i / 200; ctx.lineTo(px(u), py(-F * Math.cos(PI * u))); } ctx.stroke(); ctx.fillStyle = col['ink-2']; for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.arc(px(i / 4), py(-num(k, PI * i / 4)), 3.2, 0, 7); ctx.fill(); }
      ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(px(x), py(-F * Math.cos(PI * x)), 6, 0, 7); ctx.fill(); ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right'; ctx.fillText('1', X - 6, py(1) + 4); ctx.fillText('−1', X - 6, py(-1) + 4); ctx.textAlign = 'center'; for (const u of [-2, -1, 0, 1, 2]) ctx.fillText(String(u).replace('-', '−'), px(u), Y + h + 17);
      lec.innerHTML = lineas([['corrección, fórmula', fmt(-F * Math.cos(PI * x), 4)], ['corrección, integral', fmt(-num(k, PI * x), 4)], ['fuerza lateral', Math.abs(Math.sin(PI * x)) < 1e-6 ? 'cero' : f > 0 ? 'hacia la derecha' : 'hacia la izquierda']]);
    });
  });
  montar('con', 340, (r, z, lec) => {
    let dib; const g = mandos(r, [['f', 'n-f', 2]], { m: 'n-m' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const m = g.m(), lf = g.f(), X = 52, Y = 18, A = W - 70, h = H - 56, v = [], lg = Math.log10; for (let i = 0; i <= 160; i++) v.push(lg(ate(m, 10 ** (4 + i / 20)).L)); const a = Math.floor(Math.min(...v)) - .3, b = Math.max(...v) + .3, px = l => X + A * (l - 4) / 8, py = q => Y + h - h * (q - a) / (b - a);
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X, Y + h); ctx.lineTo(X + A, Y + h); ctx.stroke(); ctx.save(); ctx.beginPath(); ctx.rect(X, Y, A, h); ctx.clip();
      ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; for (const q of ['buen', 'mal']) { ctx.beginPath(); for (let i = 0; i <= 8; i++) ctx.lineTo(px(4 + i), py(lg(ate(m, 10 ** (4 + i))[q]))); ctx.stroke(); } ctx.setLineDash([]); ctx.strokeStyle = col.acc; ctx.lineWidth = 2.6; ctx.beginPath(); v.forEach((q, i) => ctx.lineTo(px(4 + i / 20), py(q))); ctx.stroke(); ctx.restore();
      const o = ate(m, 10 ** lf); ctx.fillStyle = col.naranja; ctx.beginPath(); ctx.arc(px(lf), py(lg(o.L)), 6, 0, 7); ctx.fill(); ctx.font = '13px Inter, sans-serif'; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center'; const sup = q => String(q).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); for (const l of [4, 6, 8, 10, 12]) ctx.fillText('10' + sup(l) + (l === 12 ? ' Hz' : ''), px(l) - (l === 12 ? 14 : 0), Y + h + 19); ctx.textAlign = 'right'; for (let q = Math.ceil(a); q <= b; q++) ctx.fillText('10' + sup(q), X - 6, py(q) + 4); ctx.textAlign = 'left'; ctx.fillText('cm', X + 8, Y + 8);
      const e = q => q >= 1e5 ? fmt(q / 1e5, 2) + ' km' : q >= 100 ? fmt(q / 100, 2) + ' m' : fmt(q, 3) + ' cm'; lec.innerHTML = lineas([['Q', o.Q > 1e4 ? '> 10 000' : fmt(o.Q, 3)], ['completa', e(o.L)], ['buen conductor', e(o.buen)], ['mal conductor', e(o.mal)]]);
    });
  });
})();
