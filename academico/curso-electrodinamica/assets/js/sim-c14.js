/* Clase 14 · #sim-fre y #sim-eli.  MF.c14 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, curva, punto, vertical, rotulo, lineas, montar, mandos } = T, G = Math.PI / 180;
  /* n = n2/n1, µ = 1 */
  const R = (n, a, te) => { const c = Math.cos(a * G), s = Math.sin(a * G) / n, q = 1 - s * s; if (q <= 0) return 1; const t = Math.sqrt(q), r = te ? (c - n * t) / (c + n * t) : (n * c - t) / (n * c + t); return r * r; };
  /* desfasaje TE - TM en una reflexión total, en grados */
  const fase = (n, a) => { const s = Math.sin(a * G) ** 2; return s * n * n <= 1 ? 0 : 2 * Math.atan(Math.cos(a * G) / s * Math.sqrt(s - 1 / n / n)) / G; };
  MF.c14 = { R, fase };
  montar('fre', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'f-n', 2], ['a', 'f-a', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), a = c.a(), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 90, c: 0, d: 1.03, tx: [0, 30, 60, 90], ty: [0, .5, 1], dy: 1, etX: 'ángulo (°)', etY: 'R' });
      curva(ctx, p, x => R(n, x, 1), 0, 90, col.acc, false, 2.4); curva(ctx, p, x => R(n, x, 0), 0, 90, col.naranja, false, 2.4); vertical(ctx, p.X(a), p.m.y1, p.m.y0, col['ink-2']); punto(ctx, p, a, R(n, a, 1), col.acc); punto(ctx, p, a, R(n, a, 0), col.naranja);
      rotulo(ctx, 'TE', W - 60, 20, col.acc); rotulo(ctx, 'TM', W - 34, 20, col.naranja);
      const s = Math.sin(a * G) / n;
      lec.innerHTML = lineas([['R (TE)', fmt(R(n, a, 1), 4)], ['R (TM)', fmt(R(n, a, 0), 4)], ['luz natural', fmt((R(n, a, 1) + R(n, a, 0)) / 2, 4)], ['Brewster', fmt(Math.atan(n) / G, 1) + '°'], ['ángulo crítico', n < 1 ? fmt(Math.asin(n) / G, 1) + '°' : 'no hay'], ['θₜ', s < 1 ? fmt(Math.asin(s) / G, 1) + '°' : 'reflexión total']]);
    });
  });
  montar('eli', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['n', 'e-n', 2], ['a', 'e-a', 1], ['m', 'e-m', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const n = c.n(), a = c.a(), m = c.m(), tot = Math.sin(a * G) * n > 1, f = fase(n, a), D = f * m, L = Math.min(W, H) - 70, x0 = (W - L) / 2, p = panel(ctx, col, { x0, x1: x0 + L, y0: H - 40, y1: 30, a: -1.2, b: 1.2, c: -1.2, d: 1.2, tx: [-1, 0, 1], ty: [-1, 0, 1], etX: 'TM', etY: 'TE' });
      const P = []; for (let i = 0; i <= 120; i++) { const t = i * Math.PI / 60; P.push([Math.cos(t), Math.cos(t - D * G)]); }
      linea(ctx, p, [[-1, -1], [1, 1]], col['ink-2'], 1.2); if (tot) linea(ctx, p, P, col.naranja, 2.6);
      const e = Math.min(Math.abs(Math.tan(D * G / 2)), Math.abs(1 / Math.tan(D * G / 2)));
      lec.innerHTML = lineas([['ángulo crítico', fmt(Math.asin(1 / n) / G, 1) + '°'], ['desfasaje por reflexión', tot ? fmt(f, 2) + '°' : 'no hay reflexión total'], ['desfasaje total', tot ? fmt(D, 2) + '°' : '—'], ['cociente de ejes', tot ? fmt(D % 180 === 0 ? 0 : e, 3) : '—'], ['estado', !tot ? '—' : e > .99 ? 'circular' : e < .01 ? 'lineal' : 'elíptica']]);
    });
  });
})();
