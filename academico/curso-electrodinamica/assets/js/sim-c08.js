/* Clase 08 · #sim-pla y #sim-esf.  MF.c08 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, linea, punto, rotulo, lineas, montar, mandos, plano, grilla, relleno, niveles, linCampo, leg } = T, PI = Math.PI;
  /* q = 1, d = 1 */
  const campo = (e1, e2) => { const R = (e1 - e2) / (e1 + e2), c = (x, z, s, q) => { const d = Math.hypot(x, z - s) ** 3 || 1e-9; return [q * x / d, q * (z - s) / d]; }; return (x, z) => { if (z >= 0) { const a = c(x, z, 1, 1 / e1), b = c(x, z, -1, R / e1); return [a[0] + b[0], a[1] + b[1]]; } return c(x, z, 1, 2 / (e1 + e2)); }; };
  const N = 40;
  /* radio 1, carga 1 en (0, rp) */
  const esfera = (e, rp, x, z) => { const r = Math.hypot(x, z) || 1e-9, P = leg(N, z / r); let s = 0; for (let l = 0; l <= N; l++) { const D = e * l + l + 1; s += P[l] * (r < 1 ? (2 * l + 1) / D * Math.pow(r / rp, l) / rp : -l * (e - 1) / D * Math.pow(1 / (r * rp), l + 1)); } return r < 1 ? s : s + 1 / (Math.hypot(x, z - rp) || 1e-6); };
  const conductor = (rp, x, z) => Math.hypot(x, z) < 1 ? 1 / rp : 1 / Math.hypot(x, z - rp) - 1 / rp / Math.hypot(x, z - 1 / rp) + 1 / rp / Math.hypot(x, z);
  MF.c08 = { campo, esfera, conductor };
  montar('pla', 420, (r, z, lec) => {
    let dib; const c = mandos(r, [['a', 'p-1', 1], ['b', 'p-2', 1], ['x', 'p-x', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const e1 = c.a(), e2 = c.b(), p = plano(ctx, col, W, H, { a: -3, b: 3, c: -2.6, d: 3, etX: 'x / d', etY: 'z / d' }), F = campo(e1, e2);
      ctx.fillStyle = col.acc; ctx.globalAlpha = .1 + .02 * Math.min(e2, 10); ctx.fillRect(p.X(-3), p.Y(0), p.X(3) - p.X(-3), p.Y(-2.6) - p.Y(0)); ctx.globalAlpha = 1; ctx.strokeStyle = col.acc; ctx.beginPath(); ctx.moveTo(p.X(-3), p.Y(0)); ctx.lineTo(p.X(3), p.Y(0)); ctx.stroke();
      const fin = (x, y) => Math.abs(x) > 3 || y > 3 || y < -2.6; for (let k = 0; k < 24; k++) { const t = PI * (k + .5) / 12; linCampo(ctx, p, F, .06 * Math.cos(t), 1 + .06 * Math.sin(t), col.ink, { fin, en: .35, n: 900, h: .02 }); }
      punto(ctx, p, 0, 1, col.naranja, 7); punto(ctx, p, c.x(), 0, col.ej, 5); rotulo(ctx, 'ε₁', p.X(-2.7), p.Y(2.6), col.ink); rotulo(ctx, 'ε₂', p.X(-2.7), p.Y(-2.2), col.ink);
      const u = F(c.x(), 0), v = F(c.x(), -1e-9), R = (e1 - e2) / (e1 + e2);
      lec.innerHTML = lineas([['imagen vista de arriba', fmt(R, 3) + ' q'], ['carga vista de abajo', fmt(2 * e1 / (e1 + e2), 3) + ' q'], ['fuerza sobre q', fmt(R / 4 / e1, 3) + ' q²/d²' + (R < 0 ? ' (atrae)' : R > 0 ? ' (repele)' : '')], ['E_z arriba y abajo', fmt(u[1], 3) + ' y ' + fmt(v[1], 3)], ['D_z arriba', fmt(e1 * u[1], 4) + ' q/d²'], ['D_z abajo', fmt(e2 * v[1], 4) + ' q/d²']]);
    });
  });
  montar('esf', 460, (r, z, lec) => {
    let dib; const c = mandos(r, [['e', 'e-e', 0], ['r', 'e-r', 1]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const e = c.e(), rp = c.r(), p = plano(ctx, col, W, H, { a: -3, b: 3, c: -2, d: 4.4, etX: 'x / a', etY: 'z / a' }), g = grilla(p, (x, y) => esfera(e, rp, Math.abs(x), y), 72);
      niveles(ctx, p, g, [.2, .25, .3, .35, .4, .45, .5, .55, .6, .7, .8, 1, 1.3, 1.8, 2.6], col.ink, 1); ctx.strokeStyle = col.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.X(0), p.Y(0), p.X(1) - p.X(0), 0, 7); ctx.stroke(); punto(ctx, p, 0, rp, col.naranja, 6);
      lec.innerHTML = lineas([['dipolo inducido', fmt(-(e - 1) / (e + 2) / rp / rp, 4) + ' qa'], ['conductor aislado', fmt(-1 / rp / rp, 4) + ' qa'], ['campo en el centro', fmt(-3 / (e + 2) / rp / rp, 4) + ' q/a²'], ['sin la esfera', fmt(-1 / rp / rp, 4) + ' q/a²'], ['Φ en (0, −a)', fmt(esfera(e, rp, 0, -1), 4) + ' q/a'], ['conductor aislado', fmt(1 / rp, 4) + ' q/a']]);
    });
  });
})();
