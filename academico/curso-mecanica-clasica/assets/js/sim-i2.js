/* Integración 2 · #sim-pla y #sim-pun.  MF.i2 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, linea, punto, horizontal, vertical } = T, P = Math.PI;
  /* placa: x desde la posición colgante, tiempo en 1/Ωc; energías en (4/3)ML²Ωc² */
  const Vp = (x, w) => -Math.cos(x) - w * w * Math.sin(x) ** 2 / 2, ap = (x, w) => -Math.sin(x) * (1 - w * w * Math.cos(x));
  const eq = w => w > 1 ? Math.acos(1 / (w * w)) : 0, frec = w => w > 1 ? w * Math.sin(eq(w)) : Math.sqrt(1 - w * w);
  /* puntas: V = |x| adentro, 1/|x| afuera */
  const Vq = x => { const u = Math.abs(x); return u <= 1 ? u : 1 / u; }, aq = x => { const u = Math.abs(x), s = Math.sign(x); return u <= 1 ? -s : s / (u * u); };
  /* período medido entre dos cruces hacia la derecha por x0 */
  function medir(a, x0, y, h, max) { let t = 0, u = null; while (t < max) { const z = M.rk4((s, q) => [q[1], a(q[0])], t, y, h); if (y[0] < x0 && z[0] >= x0) { const c = t + h * (x0 - y[0]) / (z[0] - y[0]); if (u !== null) return c - u; u = c; } y = z; t += h; } return null; }
  MF.i2 = { Vp, ap, eq, frec, Vq, aq, medir };
  M.armar({
    id: 'pla', alto: 540, ids: [['w', 'pla-w', 2], ['x', 'pla-x', 0]], h: .004, ritmo: 2.2, cada: 6, largo: 3, previo: 3,
    inicio: c => [c.x() * P / 180, 0], f: (t, y, c) => [y[1], ap(y[0], c.w())], guarda: y => [y[0]],
    listo: (S, c) => { const w = c.w(), x0 = c.x() * P / 180, h = Vp(x0, w), e = eq(w), cen = w > 1 && h < Vp(0, w) - 1e-6 ? e : 0; S.T = Math.abs(x0 - cen) < 1e-3 ? null : medir(x => ap(x, w), cen, [x0, 0], .004, 60); },
    pinta: (ctx, W, H, col, S, c) => {
      const w = c.w(), x = S.y[0], h1 = H * .5, cx = W / 2, cy = h1 * .5, R = Math.min(h1 * .42, W * .3), X = a => cx + R * Math.sin(a), Y = a => cy + R * Math.cos(a);
      M.seg(ctx, cx, 14, cx, h1 - 4, col['ink-2'], 1); if (w > 1) for (const s of [1, -1]) M.seg(ctx, cx, cy, X(s * eq(w)), Y(s * eq(w)), col.ej, 1.2);
      M.seg(ctx, cx, cy, X(x), Y(x), col.acc, 8); M.disco(ctx, cx, cy, 6, col.warn); M.disco(ctx, cx + R / 2 * Math.sin(x), cy + R / 2 * Math.cos(x), 4, col.ink);
      let a = 0, b = 0; for (let i = 0; i <= 90; i++) { const v = Vp(i * P / 90, w); a = Math.min(a, v); b = Math.max(b, v); } const d = b - a, x2 = ((x + P) % (2 * P) + 2 * P) % (2 * P) - P;
      const p = panel(ctx, col, { x0: 44, x1: W - 14, y0: H - 38, y1: h1 + 34, a: -180, b: 180, c: a - .08 * d, d: b + .1 * d, tx: [-180, -90, 0, 90, 180], ty: [], etX: 'ángulo desde la posición colgante (°)', etY: 'potencial efectivo' });
      curva(ctx, p, g => Vp(g * P / 180, w), -180, 180, col.ej, false, 2.2); horizontal(ctx, p.Y(Vp(c.x() * P / 180, w)), p.m.x0, p.m.x1, col.warn); punto(ctx, p, x2 * 180 / P, Vp(x, w), col.acc, 6);
    },
    lee: (S, c) => { const w = c.w(), [x, v] = S.y, h = v * v / 2 + Vp(x, w); return [['equilibrio estable', w > 1 ? '±' + fmt(eq(w) * 180 / P, 1) + '°' : '0°'], ['2π / ω₀', Math.abs(w - 1) < 1e-9 ? 'sin término cuadrático' : fmt(2 * P / frec(w), 2)], ['período medido', S.T ? fmt(S.T, 2) : 'no oscila'], ['h', fmt(h, 3)], ['energía', fmt(h + w * w * (Math.sin(x) ** 2 + .25), 3)]]; }
  });
  M.armar({
    id: 'pun', alto: 540, ids: [['e', 'pun-e', 2]], elige: { l: 'pun-l' }, h: .002, ritmo: 1.3, cada: 8, largo: 1500, previo: 1.3,
    inicio: c => { const E = c.e(); return c.l() === '0' ? [0, Math.sqrt(2 * E)] : [3.4, -Math.sqrt(2 * Math.max(0, E - 1 / 3.4))]; },
    f: (t, y) => [y[1], aq(y[0])], listo: (S, c) => { const E = c.e(); S.m = c.l() === '0' && E < 1 ? medir(aq, 0, [0, Math.sqrt(2 * E)], .0005, 14) : null; }, guarda: y => y.slice(0, 2), fin: (y, t, c) => Math.abs(y[0]) > 3.5 ? 'se fue' : c.l() === '1' && c.e() < 1 / 3.4 ? 'con esa energía no llega hasta aquí' : c.l() === '0' && Math.abs(c.e() - 1) < 1e-9 && t > Math.SQRT2 ? 'llegó a la punta con velocidad nula' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const E = c.e(), h1 = H * .36, tx = [-3, -2, -1, 0, 1, 2, 3], a = panel(ctx, col, { x0: 44, x1: W - 12, y0: h1, y1: 26, a: -3.5, b: 3.5, c: 0, d: 1.7, tx, ty: [0, 1], etY: 'V' }), b = panel(ctx, col, { x0: 44, x1: W - 12, y0: H - 38, y1: h1 + 52, a: -3.5, b: 3.5, c: -2, d: 2, tx, ty: [0], etX: 'x', etY: 'p' });
      curva(ctx, a, Vq, -3.5, 3.5, col.ej, false, 2.2); horizontal(ctx, a.Y(E), a.m.x0, a.m.x1, col.warn); punto(ctx, a, S.y[0], Vq(S.y[0]), col.acc, 6);
      const nivel = (e, color, g) => { for (const s of [1, -1]) { let L = []; for (let i = 0; i <= 700; i++) { const x = -3.5 + i / 100, u = e - Vq(x); if (u >= 0) L.push([x, s * Math.sqrt(2 * u)]); else if (L.length) { linea(ctx, b, L, color, g); L = []; } } if (L.length > 1) linea(ctx, b, L, color, g); } };
      for (const e of [.3, .6, 1.3]) nivel(e, col['ink-2'], .8); nivel(1, col.warn, 1.7); linea(ctx, b, S.tr, col.acc, 2.4); punto(ctx, b, S.y[0], S.y[1], col.acc, 6);
    },
    lee: (S, c) => { const E = c.e(), d = c.l() === '0' && E < 1, m = S.m; return [['región', d ? 'libración' : E < 1 ? 'rebota afuera' : E > 1 ? 'pasa por arriba' : 'separatriz'], ['J', d ? fmt(4 * Math.SQRT2 / (3 * P) * E ** 1.5, 4) : 'no definida'], ['T, teoría', d ? fmt(4 * Math.sqrt(2 * E), 3) : '–'], ['T, medido', m ? fmt(m, 3) : '–'], ['estado', S.fin || 'andando']]; }
  });
})();
