/* Clase 08 · #sim-pre y #sim-sat.  MF.c08 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, rotulo } = T, gr = 180 / Math.PI;
  const fp = (k, c) => (t, y) => { const r = Math.hypot(y[0], y[1]), a = (-k / (r * r) + c / r ** 3) / r; return [y[2], y[3], a * y[0], a * y[1]]; };
  const ini = e => [1, 0, 0, Math.sqrt(1 + e)], alfa = (e, c) => Math.sqrt(Math.max(0, 1 + c / (1 + e)));
  const elem = (y, k) => { const r = Math.hypot(y[0], y[1]), l = y[0] * y[3] - y[1] * y[2], E = (y[2] ** 2 + y[3] ** 2) / 2 - k / r, ex = (y[3] * l) / k - y[0] / r, ey = (-y[2] * l) / k - y[1] / r; return { r, l, E, e: Math.hypot(ex, ey), w: Math.atan2(ey, ex), p: l * l / k }; };
  MF.c08 = { fp, ini, alfa, elem };
  let per = [], prev = null;
  M.armar({
    id: 'pre', alto: 520, ids: [['e', 'pre-e', 2], ['c', 'pre-c', 2]], h: .002, ritmo: 5, cada: 8, largo: 4200, previo: 60,
    inicio: c => { per = []; prev = null; return ini(c.e()); }, f: (t, y, c) => fp(1, c.c())(t, y),
    guarda: (y, t) => { const r = Math.hypot(y[0], y[1]); if (prev && prev[1] < prev[0] - 1e-9 && r > prev[1] && t > .5) per.push(Math.atan2(prev[3], prev[2])); prev = [prev ? prev[1] : r, r, y[0], y[1]]; if (per.length > 12) per.shift(); return [y[0], y[1]]; },
    fin: (y, t) => { const r = Math.hypot(y[0], y[1]); return r < .06 ? 'cae al centro' : r > 60 ? 'se aleja' : ''; },
    pinta: (ctx, W, H, col, S, c) => {
      const R = Math.max(1.2, Math.min(24, Math.max(...S.tr.map(q => Math.hypot(q[0], q[1]))))), k = Math.min(W, H) * .46 / R, cx = W / 2, cy = H / 2, X = v => cx + k * v, Y = v => cy - k * v;
      per.forEach((a, i) => M.seg(ctx, cx, cy, cx + k * Math.cos(a), cy - k * Math.sin(a), col.ej, 1.2, i < per.length - 1)); M.camino(ctx, S.tr, X, Y, col.acc, 1.5); M.disco(ctx, cx, cy, 6, col.warn); M.disco(ctx, X(S.y[0]), Y(S.y[1]), 7, col.ink); rotulo(ctx, 'perihelios', W - 10, 18, col.ej, 'right');
    },
    lee: (S, c) => { const a = alfa(c.e(), c.c()), E = y => (y[2] ** 2 + y[3] ** 2) / 2 - 1 / Math.hypot(y[0], y[1]) + c.c() / 2 / (y[0] ** 2 + y[1] ** 2), n = per.length; let d = n > 1 ? (per[n - 1] - per[n - 2]) * gr : NaN; if (d > 180) d -= 360; if (d < -180) d += 360; return [['α', fmt(a, 4)], ['corrimiento de la fórmula', fmt(360 * (1 / a - 1), 1) + '° por vuelta'], ['corrimiento medido', isNaN(d) ? 'esperando' : fmt(d, 1) + '°'], ['deriva de E', M.cient(E(S.y) - E(S.y0))], ...(S.fin ? [['final', S.fin]] : [])]; }
  });
  M.armar({
    id: 'sat', alto: 520, ids: [['d', 'sat-d', 2], ['k', 'sat-k', 2]], h: .002, ritmo: 1.6, cada: 10, largo: 900, previo: 1.5, sigue: ['d', 'k'],
    inicio: () => [1, 0, 0, 1], f: (t, y, c) => fp(c.k(), 0)(t, y), guarda: y => [y[0], y[1]],
    fin: y => { const r = Math.hypot(y[0], y[1]); return r < .15 ? 'chocó con el planeta' : r > 14 ? 'se escapó' : ''; },
    conecta: (r, S, c, nuevo, mostrar) => { const f = (id, rad, tan) => r.querySelector('#' + id).addEventListener('click', () => { const y = S.y, q = Math.hypot(y[0], y[1]), ux = y[0] / q, uy = y[1] / q, v = Math.hypot(y[2], y[3]), d = c.d(); y[2] += d * (rad * ux + tan * y[2] / v); y[3] += d * (rad * uy + tan * y[3] / v); mostrar(); }); f('sat-ad', 0, 1); f('sat-at', 0, -1); f('sat-af', 1, 0); f('sat-de', -1, 0); },
    pinta: (ctx, W, H, col, S, c) => {
      const q = elem(S.y, c.k()), ra = q.e < .97 ? q.p / (1 - q.e) : 6, R = Math.min(14, Math.max(1.5, ra, q.r)) * 1.08, k = Math.min(W, H) * .48 / R, cx = W / 2, cy = H / 2, X = v => cx + k * v, Y = v => cy - k * v, P = [];
      for (let i = 0; i <= 240; i++) { const a = -Math.PI + i * Math.PI / 120, d = 1 + q.e * Math.cos(a); if (d > .03) { const r = q.p / d; if (r < 3 * R) P.push([r * Math.cos(a + q.w), r * Math.sin(a + q.w)]); } }
      M.camino(ctx, P, X, Y, col['ink-2'], 1.4, true); M.camino(ctx, S.tr, X, Y, col.acc, 1.8); M.disco(ctx, cx, cy, Math.max(4, .15 * k), col.warn); M.disco(ctx, X(S.y[0]), Y(S.y[1]), 7, col.ink); const v = .35 * R; M.seg(ctx, X(S.y[0]), Y(S.y[1]), X(S.y[0] + v * S.y[2]), Y(S.y[1] + v * S.y[3]), col.ej, 2);
    },
    lee: (S, c) => { const q = elem(S.y, c.k()), l = q.E < -1e-3; return [['distancia', fmt(q.r, 2)], ['velocidad', fmt(Math.hypot(S.y[2], S.y[3]), 3)], ['excentricidad', fmt(q.e, 3)], ['perigeo', fmt(q.p / (1 + q.e), 2)], ['apogeo', l ? fmt(q.p / (1 - q.e), 2) : 'no vuelve'], ['período', l ? fmt(2 * Math.PI * Math.sqrt((c.k() / -2 / q.E) ** 3 / c.k()), 1) : 'no hay'], ...(S.fin ? [['final', S.fin]] : [])]; }
  });
})();
