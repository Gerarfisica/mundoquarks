/* Clase 10 · #sim-cal y #sim-fou.  MF.c10 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, rotulo } = T, rad = Math.PI / 180;
  const fr = w => (t, y) => [y[2], y[3], w * w * y[0] + 2 * w * y[3], w * w * y[1] - 2 * w * y[2]];
  const ff = wz => (t, y) => [y[2], y[3], -y[0] + 2 * wz * y[3], -y[1] - 2 * wz * y[2]];
  const lab = (y, w, t) => { const c = Math.cos(w * t), s = Math.sin(w * t); return [y[0] * c - y[1] * s, y[0] * s + y[1] * c]; };
  MF.c10 = { fr, ff, lab };
  M.armar({
    id: 'cal', alto: 430, ids: [['w', 'cal-w', 2], ['v', 'cal-v', 2], ['b', 'cal-b', 0]], h: .004, ritmo: 1, cada: 5, largo: 1500, previo: 3,
    inicio: c => [-1, 0, c.v() * Math.cos(c.b() * rad), c.v() * Math.sin(c.b() * rad) + c.w()], f: (t, y, c) => fr(c.w())(t, y), guarda: (y, t, c) => [...lab(y, c.w(), t), y[0], y[1]],
    fin: (y, t) => Math.hypot(y[0], y[1]) > 1.03 ? 'salió de la plataforma' : t > 25 ? 'fin' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const v = W < 520, w = v ? W : W / 2, h = v ? H / 2 : H, R = Math.max(5, Math.min(w, h - 30) / 2 - 12), C = [[w / 2, h / 2 + 10], v ? [w / 2, h * 1.5 + 10] : [w * 1.5, h / 2 + 10]];
      ['desde el laboratorio', 'desde la plataforma'].forEach((n, i) => { const [cx, cy] = C[i], X = q => cx + R * q, Y = q => cy - R * q, a = i ? 0 : c.w() * S.t; M.aro(ctx, cx, cy, R, col['ink-2'], false, 1.6); for (let k = 0; k < 6; k++) { const g = a + k * Math.PI / 3; M.seg(ctx, cx, cy, X(Math.cos(g)), Y(Math.sin(g)), k ? col['ink-2'] : col.warn, k ? .6 : 2); } M.camino(ctx, S.tr.map(q => [q[2 * i], q[2 * i + 1]]), X, Y, col.acc, 2.4); const p = i ? S.y : lab(S.y, c.w(), S.t); M.disco(ctx, X(p[0]), Y(p[1]), 7, col.acc); rotulo(ctx, n, cx, cy - R - 8, col.ink, 'center'); });
    },
    lee: (S, c) => { const y = S.y, w = c.w(), r = Math.hypot(y[0], y[1]), u = Math.hypot(y[2], y[3]); return [['distancia al centro', fmt(r, 3)], ['centrífuga/m', fmt(w * w * r, 3)], ['Coriolis/m', fmt(2 * Math.abs(w) * u, 3)], ['h/m', fmt(u * u / 2 - w * w * r * r / 2, 4)], ...(S.fin ? [['', S.fin]] : [])]; }
  });
  M.armar({
    id: 'fou', alto: 440, ids: [['l', 'fou-l', 1], ['w', 'fou-w', 3]], h: .01, ritmo: 5, cada: 5, largo: 2400, previo: 60, inicio: () => [1, 0, 0, 0], f: (t, y, c) => ff(c.w() * Math.sin(c.l() * rad))(t, y), guarda: y => [y[0], y[1]],
    pinta: (ctx, W, H, col, S, c) => { const R = Math.max(5, Math.min(W, H) / 2 - 26), cx = W / 2, cy = H / 2, X = q => cx + R * q, Y = q => cy - R * q, a = -c.w() * Math.sin(c.l() * rad) * S.t; M.aro(ctx, cx, cy, R, col['ink-2'], false, 1.2); [['N', 0, 1], ['S', 0, -1], ['E', 1, 0], ['O', -1, 0]].forEach(([t, x, y]) => rotulo(ctx, t, cx + (R + 13) * x, cy - (R + 13) * y + 4, col['ink-2'], 'center')); M.camino(ctx, S.tr, X, Y, col.acc, 1); M.seg(ctx, X(-Math.cos(a)), Y(-Math.sin(a)), X(Math.cos(a)), Y(Math.sin(a)), col.warn, 1.4, true); M.disco(ctx, X(S.y[0]), Y(S.y[1]), 8, col.acc); },
    lee: (S, c) => { const s = Math.sin(c.l() * rad), a = -c.w() * s * S.t / rad; return [['giro del plano', fmt(a, 0) + '°'], ['sentido, desde arriba', Math.abs(s) < 1e-3 || !c.w() ? 'no gira' : s > 0 ? 'horario' : 'antihorario'], ['período real a esa latitud', Math.abs(s) < 1e-3 ? 'infinito' : fmt(23.934 / Math.abs(s), 1) + ' h']]; }
  });
})();
