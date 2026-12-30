/* Clase 15 · #sim-lam y #sim-fru.  MF.c15 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, curva, punto, vertical, horizontal, lineas, montar, mandos } = T, G = Math.PI / 180;
  /* incidencia normal desde el vacío: reflectividad de la lámina n2, espesor x = d/λ, medio final n3 */
  const Rl = (n2, n3, x) => { const a = (1 - n2) / (1 + n2), b = (n2 - n3) / (n2 + n3), c = Math.cos(4 * Math.PI * n2 * x); return (a * a + b * b + 2 * a * b * c) / (1 + a * a * b * b + 2 * a * b * c); };
  /* espacio vacío entre dos medios n, TE */
  const Tf = (n, a, x) => { const s = n * Math.sin(a * G), q = n * Math.cos(a * G), g = s * s - 1, w = Math.sqrt(Math.abs(g)) || 1e-9, u = 2 * Math.PI * x * w; if (g > 0) return 1 / (1 + ((q / w + w / q) * Math.sinh(u) / 2) ** 2); return 1 / (1 + ((q / w - w / q) * Math.sin(u) / 2) ** 2); };
  MF.c15 = { Rl, Tf };
  montar('lam', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'l-n', 2], ['m', 'l-m', 2], ['d', 'l-d', 3]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), m = c.m(), d = c.d(), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 1, c: 0, d: 1.03, tx: [0, .25, .5, .75, 1], ty: [0, .5, 1], dx: 2, dy: 1, etX: 'd / λ', etY: 'transmisión' });
      horizontal(ctx, p.Y(1 - Rl(1, m, 0)), p.m.x0, p.m.x1, col.acc); curva(ctx, p, x => 1 - Rl(n, m, x), 0, 1, col.naranja, false, 2.4); vertical(ctx, p.X(d), p.m.y1, p.m.y0, col['ink-2']); punto(ctx, p, d, 1 - Rl(n, m, d), col.naranja);
      lec.innerHTML = lineas([['transmitida', fmt(1 - Rl(n, m, d), 4)], ['reflejada', fmt(Rl(n, m, d), 4)], ['sin lámina', fmt(1 - Rl(1, m, 0), 4)], ['√n₃', fmt(Math.sqrt(m), 3)], ['d / λ₂', fmt(d * n, 3)], ['cuarto de onda en d/λ', fmt(1 / 4 / n, 3)]]);
    });
  });
  montar('fru', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'u-n', 2], ['a', 'u-a', 0], ['d', 'u-d', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), a = c.a(), d = c.d(), g = (n * Math.sin(a * G)) ** 2 - 1, L = g > 0 ? 1 / (2 * Math.PI * Math.sqrt(g)) : 0, p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 1.5, c: 0, d: 1.03, tx: [0, .5, 1, 1.5], ty: [0, .5, 1], dx: 1, dy: 1, etX: 'd / λ', etY: 'transmisión' });
      if (L && L < 1.5) vertical(ctx, p.X(L), p.m.y1, p.m.y0, col.acc); curva(ctx, p, x => Tf(n, a, x), 0, 1.5, col.naranja, false, 2.4); punto(ctx, p, d, Tf(n, a, d), col.naranja);
      lec.innerHTML = lineas([['transmitida', fmt(Tf(n, a, d), 4)], ['reflejada', fmt(1 - Tf(n, a, d), 4)], ['ángulo crítico', fmt(Math.asin(1 / n) / G, 1) + '°'], ['1/κ', L ? fmt(L, 3) + ' λ' : 'la onda se propaga'], ['κ d', L ? fmt(d / L, 2) : '—']]);
    });
  });
})();
