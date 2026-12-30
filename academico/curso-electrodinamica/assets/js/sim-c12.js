/* Clase 12 · #sim-par y #sim-arr.  MF.c12 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, curva, punto, vertical, lineas, montar, mandos } = T;
  /* Par / (B0² a³) = (4π/3) Im α, con α = -(3/8π)[1 - 3/k² + 3 cot(k)/k], k = (1+i)u, u = a/δ */
  const par = q => {
    const u = Math.sqrt(q); if (u < .3) return q / 15 * (1 - 0);
    const d = Math.cosh(2 * u) - Math.cos(2 * u), cr = Math.sin(2 * u) / d, ci = -Math.sinh(2 * u) / d; /* cot((1+i)u) */
    /* 1/k = (1-i)/(2u);  1/k² = -i/(2u²) */
    return -.5 * (3 / (2 * u * u) + 3 * (ci - cr) / (2 * u));
  };
  const maximo = () => { let a = 1, b = 20; for (let i = 0; i < 80; i++) { const p = a + (b - a) * .382, r = a + (b - a) * .618; if (par(p) > par(r)) b = r; else a = p; } return (a + b) / 2; };
  const forma = (R, t) => R * (1 - Math.exp(-t));
  MF.c12 = { par, maximo, forma };
  montar('par', 340, (r, z, lec) => {
    let dib; const c = mandos(r, [['u', 'p-u', 1]], {}, () => dib.redibujar()), qm = maximo();
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const q = c.u(), p = panel(ctx, col, { x0: 52, x1: W - 14, y0: H - 42, y1: 30, a: 0, b: 40, c: 0, d: .25, tx: [0, 10, 20, 30, 40], ty: [0, .1, .2], dy: 1, etX: '(a/δ)² ∝ ω', etY: 'par' });
      curva(ctx, p, v => v / 15, 0, 40, col.line, true); curva(ctx, p, par, .001, 40, col.naranja, false, 2.4); vertical(ctx, p.X(qm), p.m.y1, p.m.y0, col.acc); punto(ctx, p, q, par(q), col.naranja, 5);
      lec.innerHTML = lineas([['par', fmt(par(q), 4)], ['a baja velocidad: (a/δ)²/15', fmt(q / 15, 4)], ['razón', fmt(par(q) * 15 / q, 3)], ['a/δ', fmt(Math.sqrt(q), 2)], ['máximo en a/δ', fmt(Math.sqrt(qm), 2)], ['par máximo', fmt(par(qm), 4)]]);
    });
  });
  montar('arr', 360, (r, z, lec) => {
    let dib; const c = mandos(r, [['R', 'a-r', 1], ['t', 'a-t', 2]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const R = c.R(), t = c.t(), A = forma(R, t), p = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 42, y1: 30, a: -10, b: 10, c: -Math.PI, d: Math.PI, tx: [-10, -5, 0, 5, 10], ty: [-3, 0, 3], etX: 'k x', etY: 'k z' });
      const L = (x0, a, color, w, tr) => { const P = []; for (let i = 0; i <= 160; i++) { const zz = -Math.PI + 2 * Math.PI * i / 160; P.push([x0 + a * Math.cos(zz), zz]); } ctx.save(); ctx.setLineDash(tr || []); linea(ctx, p, P, color, w); ctx.restore(); };
      for (let x = -20; x <= 20; x += 4) { L(x, R * t, col.naranja, 1.6, [5, 4]); L(x, A, col.acc, 2.2); }
      lec.innerHTML = lineas([['deformación de la línea', fmt(A, 3) + ' / k'], ['desplazamiento del medio', fmt(R * t, 3) + ' / k'], ['deslizamiento', fmt(R * t - A, 3) + ' / k'], ['deformación final', fmt(R, 1) + ' / k'], ['|Bx| máximo', fmt(A, 3) + ' B₀']]);
    });
  });
})();
