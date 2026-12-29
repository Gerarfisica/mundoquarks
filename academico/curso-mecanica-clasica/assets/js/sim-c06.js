/* Clase 06 · #sim-cam y #sim-dos.  MF.c06 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, linea, rotulo } = T, P = Math.PI, PASO = 3;
  const V = {
    esf: (x, y, z) => -1 / Math.sqrt(x * x + y * y + z * z + .02), cil: (x, y) => .5 * Math.log(x * x + y * y + .02), pla: (x, y, z) => .6 * Math.sqrt(z * z + .05),
    hel: (x, y, z) => { const a = 2 * P * z / PASO, u = x - .45 * Math.cos(a), v = y - .45 * Math.sin(a); return .5 * Math.log(u * u + v * v + .1); },
    red: (x, y, z) => { const r = x * x + y * y; return .5 * Math.log(r + .02) - .5 * Math.cos(2 * P * z / PASO) * Math.exp(-r / 2); },
    tor: (x, y, z) => { const r = Math.sqrt(x * x + y * y + .001) - .8; return -1 / Math.sqrt(r * r + z * z + .3); }, eli: (x, y, z) => -1 / Math.sqrt(x * x + 1.6 * y * y + 2.4 * z * z + .1)
  };
  const fc = v => { const U = V[v], e = 1e-4; return (t, s) => { const [x, y, z] = s; return [s[3], s[4], s[5], (U(x - e, y, z) - U(x + e, y, z)) / 2 / e, (U(x, y - e, z) - U(x, y + e, z)) / 2 / e, (U(x, y, z - e) - U(x, y, z + e)) / 2 / e]; }; };
  const can = (v, s) => { const [x, y, z, a, b, c] = s; return [a, b, c, y * c - z * b, z * a - x * c, x * b - y * a, (a * a + b * b + c * c) / 2 + V[v](x, y, z)]; };
  const O = 1, vb = (x, y, t) => { const a = .5 * Math.cos(O * t), b = .5 * Math.sin(O * t); return -.5 / Math.sqrt((x - a) ** 2 + (y - b) ** 2 + .003) - .5 / Math.sqrt((x + a) ** 2 + (y + b) ** 2 + .003); };
  const fb = (t, s) => { const [x, y] = s, a = .5 * Math.cos(O * t), b = .5 * Math.sin(O * t), p = -.5 / ((x - a) ** 2 + (y - b) ** 2 + .003) ** 1.5, q = -.5 / ((x + a) ** 2 + (y + b) ** 2 + .003) ** 1.5; return [s[2], s[3], p * (x - a) + q * (x + a), p * (y - b) + q * (y + b)]; };
  const eb = (s, t) => [(s[2] ** 2 + s[3] ** 2) / 2 + vb(s[0], s[1], t), s[0] * s[3] - s[1] * s[2]];
  MF.c06 = { fc, can, fb, eb, PASO };
  const lim = (S, i) => S.tr.reduce((a, q) => [Math.min(a[0], q[i]), Math.max(a[1], q[i])], [1e9, -1e9]);
  const graf = (ctx, W, H, col, S, h1, vent, ser, et) => { const b = Math.max(vent, S.t); let lo = 1e9, hi = -1e9; ser.forEach(([i]) => { const l = lim(S, i); lo = Math.min(lo, l[0]); hi = Math.max(hi, l[1]); }); const e = Math.max(.1, .1 * (hi - lo)); lo -= e; hi += e; const p = panel(ctx, col, { x0: 50, x1: W - 12, y0: H - 38, y1: h1 + 26, a: b - vent, b, c: lo, d: hi, tx: [Math.ceil(b - vent), Math.round(b - vent / 2)], ty: [lo + e, hi - e], dy: 2, etX: 'tiempo' }); ser.forEach(([i, c, n], k) => { linea(ctx, p, S.tr.map(q => [q[0], q[i]]), c, 2); rotulo(ctx, n, W - 14 - k * et, h1 + 16, c, 'right'); }); };
  const nom = ['p_x', 'p_y', 'p_z', 'L_x', 'L_y', 'L_z'];
  M.armar({
    id: 'cam', alto: 560, ids: [['u', 'cam-u', 2], ['w', 'cam-w', 2]], elige: { v: 'cam-v' }, h: .004, ritmo: 2.4, cada: 8, largo: 1300, previo: 24,
    inicio: c => [1.2, 0, .3, .1, c.u(), c.w()], f: (t, y, c) => fc(c.v())(t, y), guarda: (y, t, c) => { const q = can(c.v(), y); return [t, q[5], q[2], q[5] + PASO / 2 / P * q[2], y[0], y[1], ...q]; }, fin: y => Math.hypot(y[0], y[1], y[2]) > 60 ? 'se alejó' : '',
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .56, R = Math.max(1.6, ...S.tr.map(q => Math.max(Math.abs(q[4]), Math.abs(q[5])))) * 1.12, k = Math.min(W, h1) / 2 / R, cx = W / 2, cy = h1 / 2, X = v => cx + k * v, Y = v => cy - k * v, v = c.v();
      if (v === 'tor') M.aro(ctx, cx, cy, .8 * k, col.warn, false, 3); else if (v === 'hel') { M.aro(ctx, cx, cy, .45 * k, col.warn, true, 1.4); const a = 2 * P * S.y[2] / PASO; M.disco(ctx, X(.45 * Math.cos(a)), Y(.45 * Math.sin(a)), 5, col.warn); } else if (v === 'eli') { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, .4 * k, .28 * k, 0, 0, 7); ctx.fillStyle = col.warn; ctx.fill(); ctx.restore(); } else if (v !== 'pla') M.disco(ctx, cx, cy, 7, col.warn);
      M.camino(ctx, S.tr.map(q => [q[4], q[5]]), X, Y, col.acc, 1.6); M.disco(ctx, X(S.y[0]), Y(S.y[1]), 7, col.acc); graf(ctx, W, H, col, S, h1, 24, [[2, col.ej, 'p_z'], [1, col.eq, 'L_z'], ...(v === 'hel' ? [[3, col.warn, 'combinación']] : [])], 40);
    },
    lee: (S, c) => { const n = nom.map((s, i) => { const l = lim(S, 6 + i); return [s, l[1] - l[0] < 2e-3 * Math.max(1, Math.abs(l[0]))]; }), si = n.filter(q => q[1]).map(q => q[0]); if (c.v() === 'hel') si.push('L_z + (h/2π) p_z'); return [['se conservan', si.length ? si.join(', ') : 'ninguna'], ['L_z', fmt(S.tr[S.tr.length - 1][1], 3)], ['p_z', fmt(S.tr[S.tr.length - 1][2], 3)], ['deriva de E', M.cient(can(c.v(), S.y)[6] - can(c.v(), S.y0)[6])]]; }
  });
  M.armar({
    id: 'dos', alto: 560, ids: [['x', 'dos-x', 2], ['v', 'dos-v', 2]], h: .002, ritmo: 3, cada: 20, largo: 2600, previo: 50,
    inicio: c => [c.x(), 0, 0, c.v()], f: fb, guarda: (y, t) => { const q = eb(y, t); return [t, q[0], q[1], q[0] - O * q[1], y[0], y[1]]; }, fin: y => Math.hypot(y[0], y[1]) > 25 ? 'escapó' : '',
    pinta: (ctx, W, H, col, S) => {
      const h1 = H * .58, R = Math.min(9, Math.max(2.2, ...S.tr.map(q => Math.hypot(q[4], q[5])))) * 1.1, k = Math.min(W, h1) / 2 / R, cx = W / 2, cy = h1 / 2, X = v => cx + k * v, Y = v => cy - k * v, a = O * S.t;
      M.aro(ctx, cx, cy, .5 * k, col['ink-2'], true, 1); [0, P].forEach(d => M.disco(ctx, X(.5 * Math.cos(a + d)), Y(.5 * Math.sin(a + d)), 8, col.warn)); M.camino(ctx, S.tr.map(q => [q[4], q[5]]), X, Y, col.acc, 1.4); M.disco(ctx, X(S.y[0]), Y(S.y[1]), 6, col.acc);
      graf(ctx, W, H, col, S, h1, 50, [[1, col.ej, 'E'], [2, col.eq, 'L_z'], [3, col.warn, 'E − ΩL_z']], 40);
    },
    lee: S => { const q = S.tr[S.tr.length - 1], z = S.tr[0], n = eb(S.y, S.t), m = eb(S.y0, 0); return [['E', fmt(q[1], 4)], ['L_z', fmt(q[2], 4)], ['E − ΩL_z', fmt(q[3], 4)], ['deriva de E − ΩL_z', M.cient(n[0] - O * n[1] - m[0] + O * m[1])], ...(S.fin ? [['', S.fin]] : [])]; }
  });
})();
