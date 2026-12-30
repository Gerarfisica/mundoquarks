/* Clase 11 · #sim-pel y #sim-cap.  MF.c11 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, lineas, montar, mandos, J } = T;
  /* curva y = f(x) en [0, 1], con trazo opcional; eje en y = 0 */
  const linea = (ctx, p, f, color, ancho, trazo) => { ctx.save(); ctx.setLineDash(trazo || []); const P = []; for (let i = 0; i <= 200; i++) P.push([i / 200, f(i / 200)]); T.linea(ctx, p, P, color, ancho); ctx.restore(); };
  const horizontal = (ctx, p, y, color) => T.horizontal(ctx, p.Y(y), p.X(0), p.X(1), color);
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const n = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };
  /* J_n((1+i)u) por serie: x²/4 = i u²/2.  Alcanza hasta u = 12 con doble precisión y error relativo menor que 1e-6 */
  const bes = (n, u) => { let t = [1, 0], s = [1, 0]; for (let k = 1; k < 90; k++) { t = mul(t, [0, -u * u / 2 / (k * (k + n))]); s = [s[0] + t[0], s[1] + t[1]]; } return n ? mul(s, [u / 2, u / 2]) : s; };
  /* densidad compleja en unidades de I0/(pi a²): (ka/2) J0(k rho)/J1(ka) */
  const dens = u => { const d = bes(1, u); return x => div(mul([u / 2, u / 2], bes(0, u * x)), d); };
  const resist = u => dens(u)(1)[0];
  const suma = (n, x) => { let t = 1, s = 1; for (let k = 1; k < n; k++) { t *= -x * x / 4 / k / k; s += t; } return s; };
  MF.c11 = { dens, resist, suma };
  montar('pel', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['u', 'p-u', 1], ['t', 'p-t', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const u = c.u(), t = c.t() * Math.PI / 180, f = dens(u), re = x => { const v = f(x); return v[0] * Math.cos(t) + v[1] * Math.sin(t); }, ab = x => Math.hypot(...f(x)), m = Math.max(1.4, ab(1) * 1.12);
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 1, c: -m, d: m, tx: [0, .5, 1], dx: 1, ty: [-1, 0, 1], etX: 'ρ / a', etY: 'J' }); horizontal(ctx, p, 0, col.line);
      linea(ctx, p, ab, col.acc, 1.6, [5, 4]); linea(ctx, p, x => -ab(x), col.acc, 1.6, [5, 4]); linea(ctx, p, re, col.naranja, 2.6);
      let I = 0; for (let i = 0; i < 400; i++) { const x = (i + .5) / 400; I += re(x) * 2 * x / 400; }
      lec.innerHTML = lineas([['resistencia / continua', fmt(resist(u), 3)], ['límite a/(2δ)', fmt(u / 2, 3)], ['1 + (a/δ)⁴/48', fmt(1 + u ** 4 / 48, 3)], ['|J| en el centro', fmt(ab(0), 3)], ['|J| en la superficie', fmt(ab(1), 3)], ['corriente total', fmt(I, 3) + ' I₀'], ['cos ωt', fmt(Math.cos(t), 3)]]);
    });
  });
  montar('cap', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['w', 'c-w', 1], ['n', 'c-n', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const w = c.w(), n = c.n(), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 1, c: -1.3, d: 1.3, tx: [0, .5, 1], dx: 1, ty: [-1, 0, 1], etX: 'ρ / a', etY: 'E / E(0)' }); horizontal(ctx, p, 0, col.line);
      linea(ctx, p, x => suma(n, w * x), col.naranja, 2.4); linea(ctx, p, x => J(0, w * x), col.acc, 2, [6, 4]);
      lec.innerHTML = lineas([['serie en el borde', fmt(suma(n, w), 4)], ['J₀ en el borde', fmt(J(0, w), 4)], ['diferencia', fmt(Math.abs(suma(n, w) - J(0, w)), 4)], ['orden más alto', 'ω' + String(2 * n - 2).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')]]);
    });
  });
})();
