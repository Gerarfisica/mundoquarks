/* Clase 00 · #sim-pozo y #sim-rizo.  MF.c00 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, linea, punto, horizontal, rotulo } = T;
  /* U, fuerza, rango de x para buscar y dibujar, rango de E */
  const POT = {
    g1: { U: x => x * x / 2 + 1 / (2 * x * x), F: x => -x + 1 / x ** 3, a: .15, b: 3, y: [0, 4], e: [1, 3.5, .01, 2] },
    osc: { U: x => x * x / 2, F: x => -x, a: -3, b: 3, y: [0, 4], e: [.05, 3.5, .01, 1.5] },
    pen: { U: x => 1 - Math.cos(x), F: x => -Math.sin(x), a: -4, b: 4, y: [0, 3], e: [.05, 2.6, .01, 1.5] },
    doble: { U: x => (x * x - 1) ** 2 / 4, F: x => -x * (x * x - 1), a: -2.2, b: 2.2, y: [0, 1], e: [.01, .9, .01, .15] },
    morse: { U: x => (1 - Math.exp(-x)) ** 2, F: x => -2 * (1 - Math.exp(-x)) * Math.exp(-x), a: -1, b: 5, y: [0, 1.6], e: [.05, 1.4, .01, .6] }
  };
  /* tramo permitido que contiene el arranque: el primero desde la derecha con un retorno */
  function retornos(P, E) { const R = M.raices(x => E - P.U(x), P.a, P.b, 1600); return R; }
  function tramo(P, E) { const R = retornos(P, E); if (!R.length) return null; const x2 = R[R.length - 1], dentro = P.U(x2 - 1e-4) < E; if (!dentro) return { x1: x2, x2: Infinity }; return { x1: R.length > 1 ? R[R.length - 2] : -Infinity, x2 }; }
  function periodo(P, t, E) { if (!t || !isFinite(t.x1) || !isFinite(t.x2)) return NaN; const c = (t.x1 + t.x2) / 2, d = (t.x2 - t.x1) / 2, n = 4000; let s = 0; for (let i = 0; i < n; i++) { const q = Math.PI * (i + .5) / n, x = c - d * Math.cos(q); s += d * Math.sin(q) / Math.sqrt(2 * (E - P.U(x))); } return 2 * s * Math.PI / n; }
  MF.c00 = { POT, tramo, periodo };
  const eU = document.getElementById('pozo-u'), P = () => POT[eU.value];
  M.armar({
    id: 'pozo', alto: 560, ids: [['E', 'pozo-e', 2]], elige: { u: 'pozo-u' }, h: .002, ritmo: 1.6, cada: 10, largo: 2000, previo: 14,
    al: (n, c, r) => { if (n === 'u') M.rango(r, 'pozo-e', ...P().e); },
    inicio: c => { const E = c.E(), t = tramo(P(), E); if (!t) return [P().a, 0, 0]; const x = isFinite(t.x2) ? t.x2 : isFinite(t.x1) ? t.x1 : 0; return [x, isFinite(t.x2) || isFinite(t.x1) ? 0 : Math.sqrt(2 * (E - P().U(x)))]; },
    f: (t, y) => [y[1], P().F(y[0])], guarda: (y, t) => [t, y[0]], fin: y => y[0] > P().b + 1 || y[0] < P().a - 6 ? 'se va para siempre' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const Q = P(), E = c.E(), h1 = Math.round(H * .55), tx = []; for (let x = Math.ceil(Q.a); x <= Q.b; x++) tx.push(x);
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: h1 - 40, y1: 28, a: Q.a, b: Q.b, c: Q.y[0], d: Q.y[1], tx, ty: [0, Q.y[1] / 2, Q.y[1]], dy: 1, etX: 'x', etY: 'energía' });
      curva(ctx, p, Q.U, Q.a, Q.b, col.acc, false, 2.2); horizontal(ctx, p.Y(E), p.m.x0, p.m.x1, col.warn);
      const x = S.y[0], u = Q.U(x); if (x < Q.b && x > Q.a) { M.seg(ctx, p.X(x), p.Y(u), p.X(x), p.Y(E), col.ej, 3); punto(ctx, p, x, u, col.warn, 6); }
      rotulo(ctx, 'U(x)', p.m.x1, 14, col.acc, 'right'); rotulo(ctx, 'energía cinética', p.m.x1 - 50, 14, col.ej, 'right');
      const t1 = Math.max(14, S.t), q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 40, y1: h1 + 26, a: t1 - 14, b: t1, c: Q.a, d: Q.b, tx: [Math.ceil(t1 - 14), Math.ceil(t1 - 7)], ty: [Math.ceil(Q.a), Math.floor(Q.b)], etX: 'tiempo', etY: 'x' });
      linea(ctx, q, S.tr, col.acc, 2); punto(ctx, q, S.t, x, col.warn, 5);
    },
    lee: (S, c) => { const E = c.E(), t = tramo(P(), E), z = []; if (!t) { const x = 0; void x; }
      if (t) z.push(['retorno izquierdo', isFinite(t.x1) ? fmt(t.x1, 3) : 'no tiene'], ['retorno derecho', isFinite(t.x2) ? fmt(t.x2, 3) : 'no tiene']); else z.push(['retornos', E > P().U(P().a) ? 'no hay: no vuelve' : E > P().U(0) ? 'no hay: no vuelve' : 'movimiento imposible']);
      const q = periodo(P(), t, E); if (isFinite(q)) z.push(['período, por la integral', fmt(q, 3)], ['  dividido π', fmt(q / Math.PI, 3)]);
      z.push(['tiempo', fmt(S.t, 1)], ['deriva de E', M.cient(S.y[1] ** 2 / 2 + P().U(S.y[0]) - (S.y0[1] ** 2 / 2 + P().U(S.y0[0])))]); if (S.fin) z.push(['la partícula', S.fin]); return z; }
  });
  /* rizo: a = g = m = 1; estado [modo, s, v, x, y, vx, vy]; modo 0 vía recta, 1 aro (s = ángulo), 2 vuelo, 3 salida */
  const norm = (v2, q) => v2 + Math.cos(q); /* N/mg en el ángulo q */
  MF.c00.despega = w => w > 2 && w < 5 ? Math.acos((2 - w) / 3) : NaN;
  M.armar({
    id: 'rizo', alto: 330, ids: [['w', 'rizo-v', 2]], h: .002, ritmo: 1.6, cada: 8, largo: 2500, previo: 5,
    inicio: c => [0, -2.2, Math.sqrt(c.w()), -2.2, 0, 0, 0],
    f: (t, y) => y[0] === 0 || y[0] === 3 ? [0, y[2], 0, y[2], 0, 0, 0] : y[0] === 1 ? [0, y[2], -Math.sin(y[1]), 0, 0, 0, 0] : [0, 0, 0, y[5], y[6], 0, -1],
    guarda: y => [y[3], y[4]],
    fin: y => {
      if (y[0] === 0 && y[1] >= 0) { y[0] = 1; y[1] = 0; }
      if (y[0] === 1) { y[3] = Math.sin(y[1]); y[4] = 1 - Math.cos(y[1]); if (y[1] > 2 * Math.PI) { y[0] = 3; y[1] = 0; y[3] = 0; y[4] = 0; return ''; } if (y[1] < 0) { y[0] = 0; y[1] = 0; return ''; } if (y[1] > Math.PI / 2 && norm(y[2] ** 2, y[1]) < 0) { y[0] = 2; y[5] = y[2] * Math.cos(y[1]); y[6] = y[2] * Math.sin(y[1]); } }
      if (y[0] === 2 && y[6] < 0 && Math.hypot(y[3], y[4] - 1) > 1.0005) return 'vuelve a tocar el aro';
      if (y[0] === 3 && y[3] > 2.2) return 'dio la vuelta y sigue'; if (y[0] === 0 && y[2] < 0 && y[3] < -2.3) return 'volvió por la vía'; return '';
    },
    pinta: (ctx, W, H, col, S) => {
      const k = Math.min(W / 4.6, (H - 50) / 2.15), X = x => W / 2 + k * x, Y = y => H - 34 - k * y, y = S.y;
      M.seg(ctx, X(-2.3), Y(0), X(2.3), Y(0), col['ink-2'], 2); M.aro(ctx, X(0), Y(1), k, col['ink-2'], false, 2); M.camino(ctx, S.tr, X, Y, col.ej, 1.6);
      const px = X(y[3]), py = Y(y[4]); if (y[0] === 1) { const N = norm(y[2] ** 2, y[1]); MF.flecha(ctx, px, py, px - Math.sin(y[1]) * N * 13, py - Math.cos(y[1]) * N * 13, col.acc, 2.4); } M.disco(ctx, px, py, 7, col.warn);
    },
    lee: (S, c) => { const w = c.w(), q = MF.c00.despega(w), y = S.y, z = [['caso', w <= 2 ? 'oscila: v se anula antes que N' : w < 5 ? 'se despega' : 'da la vuelta completa']];
      if (isFinite(q)) z.push(['se despega en θ', fmt(q * 180 / Math.PI, 1) + '°']); else if (w <= 2) z.push(['altura máxima', fmt(w / 2, 3) + ' a']); else z.push(['v² arriba', fmt(w - 4, 2) + ' ga']);
      z.push(['N/mg abajo', fmt(1 + w, 2)], ['N/mg ahora', y[0] === 1 ? fmt(norm(y[2] ** 2, y[1]), 2) : y[0] === 2 ? '0 (en el aire)' : '1']); if (S.fin) z.push(['la partícula', S.fin]); return z; }
  });
})();
