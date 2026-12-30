/* Clase 09 · #sim-nuc y #sim-lam.  MF.c09 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, rotulo, lineas, montar, mandos, plano, linCampo } = T, PI = Math.PI;
  /* esferas concéntricas, b = 1; (x, z) en un plano con el eje */
  const nucleo = (M1, M2, a) => (x, z, H) => {
    const r = Math.hypot(x, z) || 1e-9, dip = m => { const c = z / r; return [3 * m * c * x / r ** 4, m * (3 * c * c - 1) / r ** 3]; };
    if (r < a) return [0, (H ? -4 : 8) * PI / 3 * M1]; const m1 = 4 * PI / 3 * a ** 3 * (M1 - M2);
    if (r < 1) { const d = dip(m1); return [d[0], d[1] + (H ? -4 : 8) * PI / 3 * M2]; } return dip(m1 + 4 * PI / 3 * M2);
  };
  /* lámina 0 < z < 1, m0 = 1 */
  const lamina = (p, q) => {
    const Z = z => z > 1 ? (1 - p) * (Math.exp(q) - 1) * Math.exp(-q * z) : z < 0 ? -(1 + p) * (1 - Math.exp(-q)) * Math.exp(q * z) : Math.exp(-q * (1 - z)) * (1 + p) - Math.exp(-q * z) * (1 - p) - 2 * p,
      dZ = z => z > 1 ? -q * (1 - p) * (Math.exp(q) - 1) * Math.exp(-q * z) : z < 0 ? -q * (1 + p) * (1 - Math.exp(-q)) * Math.exp(q * z) : q * Math.exp(-q * (1 - z)) * (1 + p) + q * Math.exp(-q * z) * (1 - p), k = 2 * PI / q;
    return (x, z, H) => { const d = z > 0 && z < 1 && !H ? 4 * PI : 0; return [k * q * Math.sin(q * x) * Z(z) + d * p * Math.sin(q * x), -k * Math.cos(q * x) * dZ(z) + d * Math.cos(q * x)]; };
  };
  MF.c09 = { nucleo, lamina };
  montar('nuc', 440, (r, z, lec) => {
    let dib; const c = mandos(r, [['m', 'n-1', 1], ['n', 'n-2', 1], ['a', 'n-a', 2]], { c: 'n-c' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const M1 = c.m(), M2 = c.n(), a = c.a(), h = c.c() === 'H', G = nucleo(M1, M2, a), F = (x, y) => G(x, y, h), p = plano(ctx, col, W, H, { a: -2.4, b: 2.4, c: -2.2, d: 2.2, etX: 'x / b', etY: 'z / b' }), disco = (R, M, t) => { ctx.fillStyle = col.acc; ctx.globalAlpha = .06 + .08 * Math.abs(M); ctx.beginPath(); ctx.arc(p.X(0), p.Y(0), p.X(R) - p.X(0), 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = t; ctx.lineWidth = 1.6; ctx.stroke(); };
      disco(1, M2, col.acc); disco(a, M1, col.naranja);
      const fin = (x, y) => Math.abs(x) > 2.4 || Math.abs(y) > 2.2;
      for (const s of [-1, 1]) for (const x of [.05, .17, .3, .43, .57, .72, .87, .98]) for (const y0 of h ? [1.0, a, -a, -1.0].map(R => Math.abs(R) > x ? Math.sign(R) * Math.sqrt(R * R - x * x) + .004 : null) : [0]) { if (y0 === null) continue; for (const at of [false, true]) linCampo(ctx, p, F, s * x, y0, col.ink, { fin, n: 700, h: .015, atras: at, en: .4 }); }
      const t = .6, sn = Math.sin(t), cs = Math.cos(t), rad = R => { const v = G(R * sn, R * cs, false); return v[0] * sn + v[1] * cs; };
      const m = 4 * PI / 3 * (a ** 3 * M1 + (1 - a ** 3) * M2);
      lec.innerHTML = lineas([['momento total', fmt(m, 3) + ' b³M'], ['B en el centro', fmt(8 * PI / 3 * M1, 3)], ['H en el centro', fmt(-4 * PI / 3 * M1, 3)], ['B_r en r = b, adentro', fmt(rad(1 - 1e-9), 4)], ['B_r en r = b, afuera', fmt(rad(1 + 1e-9), 4)]]);
    });
  });
  montar('lam', 420, (r, z, lec) => {
    let dib; const c = mandos(r, [['p', 'l-p', 1], ['q', 'l-q', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const p = c.p(), q = c.q(), F = lamina(p, q), g = plano(ctx, col, W, H, { a: -3, b: 3, c: -1.6, d: 2.6, etX: 'x / d', etY: 'z / d' });
      ctx.fillStyle = col.acc; ctx.globalAlpha = .13; ctx.fillRect(g.X(-3), g.Y(1), g.X(3) - g.X(-3), g.Y(0) - g.Y(1)); ctx.globalAlpha = 1;
      const fin = (x, y) => Math.abs(x) > 3.02 || y > 2.6 || y < -1.6 || (y > 1 && Math.abs(1 - p) < .02);
      for (let i = -14; i <= 14; i++) for (const y of [-.02, 1.02]) for (const at of [false, true]) { const x = i * .21; if (Math.hypot(...F(x, y)) > .05) linCampo(ctx, g, F, x, y, col.ink, { fin, n: 420, h: .015, atras: at, en: .5 }); }
      ctx.strokeStyle = col.naranja; for (let x = -2.75; x < 3; x += .5) { const u = p * Math.sin(q * x), v = Math.cos(q * x), X = g.X(x), Y = g.Y(.5), L = 14; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X - L * u, Y + L * v); ctx.lineTo(X + L * u, Y - L * v); ctx.stroke(); ctx.beginPath(); ctx.arc(X + L * u, Y - L * v, 3, 0, 7); ctx.fillStyle = col.naranja; ctx.fill(); }
      lec.innerHTML = lineas([['amplitud arriba, z = d', fmt(2 * PI * Math.abs(1 - p) * (1 - Math.exp(-q)), 3) + ' m₀'], ['amplitud abajo, z = 0', fmt(2 * PI * Math.abs(1 + p) * (1 - Math.exp(-q)), 3) + ' m₀'], ['máximo posible', fmt(4 * PI, 3) + ' m₀'], ['B_z en x = 0, z = 0⁺', fmt(F(0, 1e-9)[1], 3)], ['B_z en x = 0, z = 0⁻', fmt(F(0, -1e-9)[1], 3)]]);
    });
  });
})();
