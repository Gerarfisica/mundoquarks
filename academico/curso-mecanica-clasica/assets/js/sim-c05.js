/* Clase 05 · #sim-acc y #sim-car.  MF.c05 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, linea, punto, horizontal, rotulo } = T, P = Math.PI;
  /* exacta con x(0)=0 y x(T)=1 */
  const real = { c: (t, D) => t / D + t * (D - t) / 2, o: (t, D) => Math.sin(t) / Math.sin(D) };
  const vel = { c: (t, D) => 1 / D + D / 2 - t, o: (t, D) => Math.cos(t) / Math.sin(D) };
  function acc(v, a, b, D) { const n = 800, h = D / n; let s = 0; for (let i = 0; i < n; i++) { const t = (i + .5) * h, x = real[v](t, D) + a * Math.sin(P * t / D) + b * Math.sin(2 * P * t / D), u = vel[v](t, D) + a * P / D * Math.cos(P * t / D) + 2 * b * P / D * Math.cos(2 * P * t / D); s += h * (u * u / 2 - (v === 'c' ? x : x * x / 2)); } return s; }
  function rampa(D, p) { const n = 1500, Q = [[0, 0, 0]]; let t = 0; for (let i = 0; i < n; i++) { const a = (i / n) ** 6, b = ((i + 1) / n) ** 6, y0 = D * a ** p, y1 = D * b ** p; t += 2 * Math.hypot(b - a, y1 - y0) / (Math.sqrt(2 * y0) + Math.sqrt(2 * y1)); Q.push([t, b, y1]); } return Q; }
  function cicloide(D) { const th = M.raiz(a => (1 - Math.cos(a)) / (a - Math.sin(a)) - D, 1e-3, 2 * P - 1e-6), R = 1 / (th - Math.sin(th)), Q = []; for (let i = 0; i <= 300; i++) { const a = th * i / 300; Q.push([a * Math.sqrt(R), R * (a - Math.sin(a)), R * (1 - Math.cos(a))]); } return Q; }
  MF.c05 = { acc, rampa, cicloide };
  M.armar({
    id: 'acc', alto: 540, ids: [['a', 'acc-a', 2], ['b', 'acc-b', 2], ['t', 'acc-t', 2]], elige: { v: 'acc-v' }, listo: (S, c) => { let D = c.t(); if (Math.abs(D - P) < .02) D = P + .03; S.D = D; S.S0 = acc(c.v(), 0, 0, D); S.S = acc(c.v(), c.a(), c.b(), D); },
    pinta: (ctx, W, H, col, S, c) => {
      const v = c.v(), D = S.D, h1 = H * .52, f = (a, b) => t => real[v](t, D) + a * Math.sin(P * t / D) + b * Math.sin(2 * P * t / D); let lo = 0, hi = 1; for (let i = 0; i <= 60; i++) for (const g of [f(0, 0), f(c.a(), c.b())]) { const x = g(D * i / 60); lo = Math.min(lo, x); hi = Math.max(hi, x); } const e = .08 * (hi - lo);
      const p = panel(ctx, col, { x0: 46, x1: W - 12, y0: h1 - 34, y1: 30, a: 0, b: D, c: lo - e, d: hi + e, tx: [0, D / 2, D], ty: [0, 1], dx: 2, etX: 'tiempo', etY: 'q' }); curva(ctx, p, f(0, 0), 0, D, col.acc, false, 2.4); curva(ctx, p, f(c.a(), c.b()), 0, D, col.warn, true, 2); punto(ctx, p, 0, 0, col.ink, 4); punto(ctx, p, D, 1, col.ink, 4); rotulo(ctx, 'real', W - 100, 18, col.acc, 'right'); rotulo(ctx, 'deformada', W - 14, 18, col.warn, 'right');
      const w = v === 'o' ? 1 : 0, k1 = D / 4 * ((P / D) ** 2 - w), k2 = D / 4 * ((2 * P / D) ** 2 - w), M_ = Math.max(Math.abs(k1), Math.abs(k2), 1e-3), q = panel(ctx, col, { x0: 46, x1: W - 12, y0: H - 38, y1: h1 + 26, a: -1, b: 1, c: Math.min(0, k1, k2) * 1.1 - .04 * M_, d: M_ * 1.08, tx: [-1, 0, 1], ty: [0], etX: 'a₁ o a₂', etY: 'S − S real' });
      horizontal(ctx, q.Y(0), q.m.x0, q.m.x1, col['ink-2']); curva(ctx, q, a => k1 * a * a, -1, 1, col.ej, false, 2.2); curva(ctx, q, a => k2 * a * a, -1, 1, col.eq, false, 2.2); punto(ctx, q, c.a(), k1 * c.a() ** 2, col.ej, 5); punto(ctx, q, c.b(), k2 * c.b() ** 2, col.eq, 5); rotulo(ctx, 'a₁', W - 50, h1 + 22, col.ej, 'right'); rotulo(ctx, 'a₂', W - 18, h1 + 22, col.eq, 'right');
    },
    lee: (S, c) => [['S real', fmt(S.S0, 4)], ['S deformada', fmt(S.S, 4)], ['diferencia', fmt(S.S - S.S0, 4)], ['la real es', c.v() === 'o' && S.D > P ? 'un punto silla' : 'un mínimo']]
  });
  const en = (Q, t) => { let a = 0, b = Q.length - 1; if (t >= Q[b][0]) return Q[b]; while (b - a > 1) { const m = (a + b) >> 1; Q[m][0] < t ? a = m : b = m; } const u = (t - Q[a][0]) / (Q[b][0] - Q[a][0]); return [t, Q[a][1] + u * (Q[b][1] - Q[a][1]), Q[a][2] + u * (Q[b][2] - Q[a][2])]; };
  M.armar({
    id: 'car', alto: 440, ids: [['d', 'car-d', 2], ['p', 'car-p', 2]], h: .01, ritmo: .7, inicio: () => [0], f: () => [1], listo: (S, c) => { S.A = cicloide(c.d()); S.B = rampa(c.d(), c.p()); },
    fin: (y, t, c, S) => false,
    pinta: (ctx, W, H, col, S, c) => {
      const fondo = Math.max(c.d(), ...S.A.map(q => q[2])), k = Math.min((W - 60) / 1.05, (H - 60) / fondo), x0 = (W - k) / 2, X = v => x0 + k * v, Y = v => 30 + k * v, t = S.t % (Math.max(S.A[S.A.length - 1][0], S.B[S.B.length - 1][0]) + .8);
      M.camino(ctx, S.A.map(q => [q[1], q[2]]), X, Y, col.acc, 2.4); M.camino(ctx, S.B.map(q => [q[1], q[2]]), X, Y, col.warn, 2.4); const a = en(S.A, t), b = en(S.B, t); M.disco(ctx, X(b[1]), Y(b[2]), 8, col.warn); M.disco(ctx, X(a[1]), Y(a[2]), 8, col.acc); rotulo(ctx, 'cicloide', W - 14, 18, col.acc, 'right'); rotulo(ctx, 'y = D xᵖ', W - 90, 18, col.warn, 'right');
    },
    lee: S => { const a = S.A[S.A.length - 1][0], b = S.B[S.B.length - 1][0]; return [['tiempo por la cicloide', fmt(a, 3)], ['tiempo por la otra', fmt(b, 3)], ['de más', fmt(100 * (b / a - 1), 1) + ' %']]; }
  });
})();
