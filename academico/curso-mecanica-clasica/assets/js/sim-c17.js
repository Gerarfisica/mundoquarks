/* Clase 17 · #sim-lio y #sim-fas.  MF.c17 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, curva, horizontal, rotulo } = T, P = Math.PI, N = 240;
  const paso = (Q, h, g) => { for (let i = 0; i < Q.length; i++) Q[i] = M.rk4((t, y) => [y[1], -Math.sin(y[0]) - g * y[1]], 0, Q[i], h); };
  const area = Q => { let s = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s) / 2; };
  const mancha = (q, p, r, n) => Array.from({ length: n || N }, (_, k) => [q + r * Math.cos(2 * P * k / (n || N)), p + r * Math.sin(2 * P * k / (n || N))]);
  const s2 = x => Math.sin(x) ** 2, pp = 1.1, lam = pp * pp / 2;
  /* V, intervalo de q, masa 1; sep: energía de la separatriz */
  const sis = {
    pen: { V: q => -Math.cos(q), a: -4, b: 4, lo: -1, hi: 2, sep: 1, q: 'θ', tx: [-P, 0, P], d: 2 },
    kep: { V: r => 1 / (2 * r * r) - 1 / r, a: .3, b: 9, lo: -.5, hi: .5, sep: 0, q: 'r', tx: [1, 3, 5, 7], d: 0 },
    osc: { V: r => 1 / (2 * r * r) + r * r / 2, a: .15, b: 3.4, lo: 1, hi: 5, sep: null, q: 'r', tx: [1, 2, 3], d: 0 },
    dob: { V: q => q ** 4 / 4 - q * q / 2, a: -2.1, b: 2.1, lo: -.25, hi: .6, sep: 0, q: 'q', tx: [-1, 0, 1], d: 0 },
    tro: { V: q => lam * Math.tan(q / 2) ** 2 + Math.cos(q), a: -2.4, b: 2.4, lo: null, hi: 1.8, sep: 1, q: 'θ', tx: [-2, -1, 0, 1, 2], d: 0 }
  };
  for (const k in sis) { const s = sis[k]; if (s.lo === null) { s.lo = Infinity; for (let i = 0; i <= 4000; i++) s.lo = Math.min(s.lo, s.V(s.a + (s.b - s.a) * i / 4000)); } }
  MF.c17 = { paso, area, mancha, sis };
  M.armar({
    id: 'lio', alto: 440, ids: [['q', 'lio-q', 2], ['p', 'lio-p', 2], ['r', 'lio-r', 2], ['g', 'lio-g', 2]], h: .02, cada: 1, ritmo: 1, previo: 3, inicio: () => [0], f: () => [1], guarda: () => 0, largo: 2, fin: (y, t) => t >= 25 ? 'fin' : '',
    listo: (S, c) => { S.Q = mancha(c.q(), c.p(), c.r(), 1200); S.A0 = area(S.Q); S.ini = S.Q.map(x => x.slice()); S.hecho = 0; },
    pinta: (ctx, W, H, col, S, c) => {
      if (S.t < S.hecho) return; while (S.hecho < S.t - 1e-9) { paso(S.Q, .02, c.g()); S.hecho += .02; }
      const L = 3 * P / 1.0, p = panel(ctx, col, { x0: 40, x1: W - 12, y0: H - 40, y1: 30, a: -L / 2, b: L / 2, c: -3, d: 3, tx: [-P, 0, P], ty: [-2, 0, 2], dx: 2, etX: 'θ', etY: 'p' });
      const V = q => -Math.cos(q); for (const E of [-.7, 0, .6, 1, 1.8]) for (const s of [1, -1]) { const R = []; for (let i = 0; i <= 400; i++) { const q = -L / 2 + L * i / 400, u = 2 * (E - V(q)); if (u >= 0) R.push([q, s * Math.sqrt(u)]); else if (R.length) { linea(ctx, p, R.splice(0), col['ink-2'], .7); } } linea(ctx, p, R, E === 1 ? col.warn : col['ink-2'], E === 1 ? 1.3 : .7); }
      const dib = (Q, color, a) => { ctx.save(); ctx.beginPath(); ctx.rect(p.m.x0, p.m.y1, p.m.x1 - p.m.x0, p.m.y0 - p.m.y1); ctx.clip(); for (const k of [-3, -2, -1, 0, 1, 2, 3]) { ctx.beginPath(); Q.forEach((q, i) => i ? ctx.lineTo(p.X(q[0] + 2 * P * k), p.Y(q[1])) : ctx.moveTo(p.X(q[0] + 2 * P * k), p.Y(q[1]))); ctx.closePath(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke(); } ctx.restore(); };
      dib(S.ini, col['ink-2'], .12); dib(S.Q, col.acc, .4); S.A = area(S.Q);
    },
    lee: (S, c) => { while (S.hecho < S.t - 1e-9) { paso(S.Q, .02, c.g()); S.hecho += .02; } return [['tiempo', fmt(S.t, 1)], ['área inicial', fmt(S.A0, 4)], ['área ahora', fmt(area(S.Q), 4)], ['cociente', fmt(area(S.Q) / S.A0, 3)]]; }
  });
  M.armar({
    id: 'fas', alto: 520, ids: [['e', 'fas-e', 2]], elige: { s: 'fas-s' }, listo: (S, c) => { const s = sis[c.s()]; S.E = s.lo + (s.hi - s.lo) * c.e(); },
    pinta: (ctx, W, H, col, S, c) => {
      const s = sis[c.s()], h1 = H * .4, E = S.E, dV = s.hi - s.lo, pm = Math.sqrt(2 * dV) * 1.08, com = { x0: 44, x1: W - 12, a: s.a, b: s.b, tx: s.tx, dx: s.d };
      const p = panel(ctx, col, { ...com, y0: h1, y1: 28, c: s.lo - .1 * dV, d: s.hi + .1 * dV, ty: [], etY: 'V' }), q = panel(ctx, col, { ...com, y0: H - 38, y1: h1 + 46, c: -pm, d: pm, ty: [0], etX: s.q, etY: 'p' });
      const niv = (e, color, w) => { const n = 1500; for (const g of [1, -1]) { let R = []; for (let i = 0; i <= n; i++) { const x = s.a + (s.b - s.a) * i / n, u = 2 * (e - s.V(x)); if (u >= 0) { if (!R.length && i) R.push([x, 0]); R.push([x, g * Math.sqrt(u)]); } else if (R.length) { R.push([x, 0]); linea(ctx, q, R, color, w); R = []; } } if (R.length) linea(ctx, q, R, color, w); } };
      curva(ctx, p, s.V, s.a, s.b, col.eq, false, 2.2); horizontal(ctx, p.Y(E), p.m.x0, p.m.x1, col.acc); if (s.sep !== null) horizontal(ctx, p.Y(s.sep), p.m.x0, p.m.x1, col.warn); horizontal(ctx, q.Y(0), q.m.x0, q.m.x1, col['ink-2']);
      for (let i = 1; i < 8; i++) niv(s.lo + dV * i / 8, col['ink-2'], .8); if (s.sep !== null) niv(s.sep, col.warn, 1.8); niv(E, col.acc, 2.8);
      let k = 0, m = Infinity; for (let i = 1; i < 400; i++) { const x = s.a + (s.b - s.a) * i / 400, d = Math.abs(s.V(x) - s.lo); if (d < m) { m = d; k = x; } } punto(ctx, q, k, 0, col.ok, 4); if (c.s() === 'dob' || c.s() === 'tro') punto(ctx, q, -k, 0, col.ok, 4);
      rotulo(ctx, 'energía elegida', W - 12, 18, col.acc, 'right');
    },
    lee: (S, c) => { const s = sis[c.s()], E = S.E, R = M.raices(x => s.V(x) - E, s.a, s.b, 2000); return [['energía', fmt(E, 3)], ['puntos de retorno', R.length ? R.map(x => fmt(x, 2)).join(' · ') : 'ninguno a la vista'], ['separatriz', s.sep === null ? 'no hay' : 'E = ' + fmt(s.sep, 0)], ['movimiento', s.sep === null || E < s.sep ? 'acotado' : c.s() === 'pen' ? 'da vueltas' : c.s() === 'kep' ? 'escapa' : 'acotado, por encima del silla']]; }
  });
})();
