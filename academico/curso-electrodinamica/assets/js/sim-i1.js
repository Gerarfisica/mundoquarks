/* Integración 1 · #sim-cua y #sim-sem.  MF.i1 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, lineas, montar, mandos, plano, grilla, niveles } = T;
  const pot = (a, b) => (x, y) => Math.log((((x + a) ** 2 + (y - b) ** 2) * ((x - a) ** 2 + (y + b) ** 2)) / Math.max(1e-12, ((x - a) ** 2 + (y - b) ** 2) * ((x + a) ** 2 + (y + b) ** 2)));
  /* σ en y = 0, con λ = 1: -(1/4π)∂yΦ */
  const borde = (a, b) => x => -b / Math.PI * (1 / ((x - a) ** 2 + b * b) - 1 / ((x + a) ** 2 + b * b));
  const carga = (a, b) => { const f = borde(a, b), N = 4000; let s = 0; for (let i = 0; i < N; i++) { const t = (i + .5) / N * Math.PI / 2, x = a * Math.tan(t); s += f(x) * a / Math.cos(t) ** 2; } return s * Math.PI / 2 / N; };
  /* semicilindro: a = q = 1, densidad por unidad de ángulo = -(2/π) Im[w/(1+w²)], w = t e^{iφ} */
  const ang = (t, n) => f => { let s = 0; for (let j = 0; j < n; j++) s += (j % 2 ? -1 : 1) * Math.sin((2 * j + 1) * f) * t ** (2 * j + 1); return -2 / Math.PI * s; };
  const cerrada = t => f => { const c = Math.cos(f), s = Math.sin(f), re = 1 + t * t * Math.cos(2 * f), im = t * t * Math.sin(2 * f), d = re * re + im * im; return -2 / Math.PI * (t * s * re - t * c * im) / d; };
  const integral = f => { const N = 2000; let s = 0; for (let i = 0; i < N; i++) s += f((i + .5) / N * Math.PI); return s * Math.PI / N; };
  MF.i1 = { pot, carga, ang, cerrada, integral };
  montar('cua', 420, (r, z, lec) => {
    let dib; const c = mandos(r, [['a', 'q-a', 1], ['b', 'q-b', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const a = c.a(), b = c.b(), p = plano(ctx, col, W, H, { a: 0, b: 4, c: 0, d: 4, etX: 'x', etY: 'y' }), g = grilla(p, pot(a, b), 110), L = []; for (let i = -4; i <= 6; i++) L.push(2 ** (i * .75)); niveles(ctx, p, g, L.filter(v => v < 7), col.acc, 1.3);
      punto(ctx, p, a, b, col.naranja, 6); const al = Math.atan2(b, a), q1 = carga(a, b), q2 = carga(b, a);
      lec.innerHTML = lineas([['en y = 0, integrada', fmt(q1, 4) + ' λ'], ['en y = 0, por C1', fmt(-(1 - 2 * al / Math.PI), 4) + ' λ'], ['en x = 0, integrada', fmt(q2, 4) + ' λ'], ['en x = 0, por C1', fmt(-2 * al / Math.PI, 4) + ' λ'], ['suma', fmt(q1 + q2, 4) + ' λ']]);
    });
  });
  montar('sem', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['d', 's-d', 2], ['n', 's-n', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const t = 1 / c.d(), n = c.n(), F = cerrada(t), S = ang(t, n), m = Math.min(F(Math.PI / 2), S(Math.PI / 2)) * 1.15, pts = f => { const P = []; for (let i = 0; i <= 240; i++) P.push([i * .75, f(i * .75 * Math.PI / 180)]); return P; };
      const p = panel(ctx, col, { x0: 52, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 180, c: m, d: -m * .12, tx: [0, 45, 90, 135, 180], ty: [0, m / 2, m], dy: 2, etX: 'φ en grados', etY: 'densidad / q' });
      linea(ctx, p, pts(S), col.naranja, 2.4); ctx.save(); ctx.setLineDash([6, 4]); linea(ctx, p, pts(F), col.acc, 2); ctx.restore();
      lec.innerHTML = lineas([['integral, ' + n + (n > 1 ? ' términos' : ' término'), fmt(integral(S), 4) + ' q'], ['integral exacta', fmt(integral(F), 4) + ' q'], ['−(4/π) arctan(a/d)', fmt(-4 / Math.PI * Math.atan(t), 4) + ' q'], ['en el plano', fmt(-1 + 4 / Math.PI * Math.atan(t), 4) + ' q']]);
    });
  });
})();
