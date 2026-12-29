/* Clase 20 · #sim-fre y #sim-der.  MF.c20 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, punto, horizontal, rotulo } = T, P = Math.PI;
  /* rama de subida. py(y): momento; w(y): integral de py desde y0; y(t): altura; arranca en y0 y llega a ym en tm */
  function rama(v, E, a) {
    const e2 = 2 * E - a * a;
    if (v === 'lib') { const k = Math.sqrt(e2); return { y0: 0, ym: 3, tm: 3 / k, py: () => k, w: y => k * y, y: t => k * t }; }
    if (v === 'uni') { const ym = e2 / 2, tm = Math.sqrt(2 * ym) * 1.4, y0 = ym - tm * tm / 2, f = y => Math.sqrt(Math.max(0, 2 * (ym - y))); return { y0, ym, tm, py: f, w: y => (f(y0) ** 3 - f(y) ** 3) / 3, y: t => ym - (tm - t) ** 2 / 2 }; }
    const r = Math.sqrt(e2), g = y => (y * Math.sqrt(Math.max(0, r * r - y * y)) + r * r * Math.asin(Math.max(-1, Math.min(1, y / r)))) / 2; return { y0: -r, ym: r, tm: P, py: y => Math.sqrt(Math.max(0, r * r - y * y)), w: y => g(y) - g(-r), y: t => -r * Math.cos(t) };
  }
  const cruz = (t, y, u) => [y[2], y[3], y[3], u - y[2]];
  MF.c20 = { rama, cruz };
  M.armar({
    id: 'fre', alto: 440, ids: [['e', 'fre-e', 2], ['a', 'fre-a', 2]], elige: { v: 'fre-v' }, h: .01, ritmo: .6, previo: 1, inicio: () => [0], f: () => [1], fin: () => '',
    pinta: (ctx, W, H, col, S, c) => {
      const a = c.a(), E = c.e(), R = rama(c.v(), E, a), k = Math.min((H - 80) / ((R.ym - R.y0) * 1.12), (W - 60) / 2.5), L = (W - 60) / k, p = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 40, y1: H - 40 - k * (R.ym - R.y0) * 1.12, a: 0, b: (W - 54) / k, c: R.y0, d: R.y0 + (R.ym - R.y0) * 1.12, tx: [1, 2, 3, 4, 5, 6, 7, 8].filter(v => v < L), ty: [Math.ceil(R.y0), Math.floor(R.ym)], etX: 'x', etY: 'y' });
      const fr = C => { const Q = []; for (let i = 0; i <= 80; i++) { const y = R.y0 + (R.ym - R.y0) * i / 80; Q.push([(C - R.w(y)) / a, y]); } return Q; }, max = a * L + R.w(R.ym), n = 12;
      for (let i = 0; i <= n; i++) linea(ctx, p, fr(max * i / n), col['ink-2'], .9);
      const t = S.t % R.tm; for (let x0 = -Math.ceil(a * R.tm / .8) * .8; x0 < L; x0 += .8) { const Q = []; for (let i = 0; i <= 60; i++) { const s = R.tm * i / 60; Q.push([x0 + a * s, R.y(s)]); } linea(ctx, p, Q, col.acc, 1.6); const x = x0 + a * t; if (x > 0 && x < L) punto(ctx, p, x, R.y(t), col.acc, 5); }
      if (c.v() !== 'lib') horizontal(ctx, p.Y(R.ym), p.m.x0, p.m.x1, col.warn); linea(ctx, p, fr((E * S.t) % max), col.warn, 2.6); rotulo(ctx, 'frente S = cte', W - 12, 18, col.warn, 'right');
    },
    lee: (S, c) => { const a = c.a(), E = c.e(), R = rama(c.v(), E, a), t = S.t % R.tm, v = Math.hypot(a, R.py(R.y(t))); return [['rapidez de las partículas', fmt(v, 2)], ['rapidez del frente ahí', fmt(E / v, 2)], ['constantes', 'E = ' + fmt(E, 2) + ', pₓ = ' + fmt(a, 2)]]; }
  });
  M.armar({
    id: 'der', alto: 400, ids: [['u', 'der-u', 2], ['v', 'der-v', 2]], h: .01, cada: 3, ritmo: 2, previo: 18, largo: 3000, inicio: c => [0, 0, c.v(), 0], f: (t, y, c) => cruz(t, y, c.u()), guarda: y => [y[0], y[1]], fin: (y, t) => t > 25 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const u = c.u(), r = Math.abs(c.v() - u), largo = Math.max(4, Math.abs(u) * 25 + 2 * r), k = Math.min((W - 60) / largo, (H - 80) / Math.max(1, 2.3 * r)), cx = u * 12.5, cy = u - c.v(), X = v => W / 2 + k * (v - cx), Y = v => H / 2 - k * (v - cy); M.seg(ctx, X(0), Y(cy), X(u * 25), Y(cy), col['ink-2'], 1, true); M.camino(ctx, S.tr, X, Y, col.acc, 2); M.disco(ctx, X(0), Y(0), 4, col['ink-2']); M.disco(ctx, X(S.y[0]), Y(S.y[1]), 7, col.acc); if (Math.abs(u) > .02) { const q = X(u * S.t); M.disco(ctx, q, Y(cy), 4, col.warn); } rotulo(ctx, 'centro del giro', W - 12, 18, col.warn, 'right'); rotulo(ctx, 'E hacia arriba si E₀/B₀ > 0; B hacia vos', 12, H - 12, col['ink-2']);
    },
    lee: (S, c) => { const r = Math.abs(c.v() - c.u()), u = Math.abs(c.u()); return [['radio del giro', fmt(r, 2)], ['velocidad de deriva', fmt(c.u(), 2)], ['forma', u < .02 ? (r < .02 ? 'quieta' : 'círculo') : r < .02 ? 'recta' : Math.abs(r - u) < .02 ? 'cicloide' : r < u ? 'ondulada' : 'con rulos'], ['deriva de H', M.cient((S.y[2] ** 2 + S.y[3] ** 2) / 2 - c.u() * S.y[1] - c.v() ** 2 / 2)]]; }
  });
})();
