/* Clase 16 · #sim-dru y #sim-pla.  MF.c16 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, curva, punto, vertical, horizontal, rotulo, lineas, montar, mandos } = T;
  /* x = ω/ωp, g = ωp τ:  ε = 1 - 1/(x(x + i/g)) ; raíz con parte imaginaria positiva */
  const indice = (x, g) => { const d = x * x + 1 / g / g, a = 1 - 1 / d, b = 1 / (g * x * d), m = Math.hypot(a, b), u = Math.sqrt(Math.max(0, (m + a) / 2)), v = Math.sqrt(Math.max(0, (m - a) / 2)); return [u, v]; };
  const R = (x, g) => { const [u, v] = indice(x, g); return ((1 - u) ** 2 + v * v) / ((1 + u) ** 2 + v * v); };
  /* cosh y senh de (1-i)y ; y en unidades de δ */
  const ch = y => [Math.cosh(y) * Math.cos(y), -Math.sinh(y) * Math.sin(y)], sh = y => [Math.sinh(y) * Math.cos(y), -Math.cosh(y) * Math.sin(y)];
  const div = (a, b) => { const m = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; };
  const campo = (D, y) => div(ch(y), ch(D / 2)), corr = (D, y) => { const s = div(sh(y), ch(D / 2)); return [s[0] + s[1], s[1] - s[0]]; }; /* por (1-i) */
  const F = D => (Math.sinh(D) - Math.sin(D)) / (Math.cosh(D) + Math.cos(D));
  MF.c16 = { indice, R, F, campo };
  montar('dru', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['w', 'd-w', 2], ['g', 'd-g', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const x = c.w(), g = c.g(), n = indice(x, g), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 2, c: 0, d: 1.03, tx: [0, .5, 1, 1.5, 2], ty: [0, .5, 1], dx: 1, dy: 1, etX: 'ω / ωₚ', etY: 'R' });
      vertical(ctx, p.X(1), p.m.y1, p.m.y0, col.acc); curva(ctx, p, v => R(v, g), .02, 2, col.naranja, false, 2.4); punto(ctx, p, x, R(x, g), col.naranja);
      lec.innerHTML = lineas([['reflectividad', fmt(R(x, g), 4)], ['índice, parte real', fmt(n[0], 3)], ['índice, parte imaginaria', fmt(n[1], 3)], ['penetración', n[1] > 1e-4 ? fmt(1 / n[1] / x, 2) + ' c/ωₚ' : 'muy larga'], ['ωτ', fmt(x * g, 1)]]);
    });
  });
  montar('pla', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['d', 'p-d', 1], ['t', 'p-t', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const D = c.d(), t = c.t() * Math.PI / 180, p = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 42, y1: 34, a: -.5, b: .5, c: -1.5, d: 1.5, tx: [-.5, 0, .5], ty: [-1, 0, 1], dx: 1, etX: 'z / d', etY: '' });
      const re = f => { const P = []; for (let i = 0; i <= 200; i++) { const y = -.5 + i / 200, v = f(y * D); P.push([y, v[0] * Math.cos(t) + v[1] * Math.sin(t)]); } return P; }, env = s => { const P = []; for (let i = 0; i <= 200; i++) { const y = -.5 + i / 200, v = campo(D, y * D); P.push([y, s * Math.hypot(v[0], v[1])]); } return P; };
      horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']); linea(ctx, p, env(1), col.line, 1.4); linea(ctx, p, env(-1), col.line, 1.4); linea(ctx, p, re(y => campo(D, y)), col.acc, 2.4); linea(ctx, p, re(y => corr(D, y)), col.naranja, 2.2);
      rotulo(ctx, 'B / B₀', 44, 18, col.acc); rotulo(ctx, 'J, en cB₀/4πδ', 110, 18, col.naranja);
      const m = campo(D, 0); lec.innerHTML = lineas([['|B| en el centro', fmt(Math.hypot(m[0], m[1]), 4) + ' B₀'], ['potencia por área', fmt(F(D), 4) + ' ωδB₀²/8π'], ['placa fina: d³/6δ³', fmt(D ** 3 / 6, 3)], ['placa gruesa', '1']]);
    });
  });
})();
