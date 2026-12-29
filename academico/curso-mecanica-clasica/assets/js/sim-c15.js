/* Clase 15 · #sim-lib y #sim-pol.  MF.c15 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec, R = MF && MF.tri; if (!R) return;
  const { fmt, panel, rotulo } = T, rad = Math.PI / 180, LD = [3, 13, 20], IP = [569, 409, 178].map(x => x / 409);
  const eu = (I, w) => [(I[1] - I[2]) * w[1] * w[2] / I[0], (I[2] - I[0]) * w[2] * w[0] / I[1], (I[0] - I[1]) * w[0] * w[1] / I[2]];
  /* y = ω en el cuerpo (3) y dos versores del cuerpo en ejes fijos (6) */
  const fl = I => (t, y) => { const w = y.slice(0, 3), a = y.slice(3, 6), b = y.slice(6, 9), c = R.cruz(a, b), W = R.mas(R.por(w[0], a), R.por(w[1], b), R.por(w[2], c)); return [...eu(I, w), ...R.cruz(W, a), ...R.cruz(W, b)]; };
  const Lv = (I, y) => { const a = y.slice(3, 6), b = y.slice(6, 9), c = R.cruz(a, b); return R.mas(R.por(I[0] * y[0], a), R.por(I[1] * y[1], b), R.por(I[2] * y[2], c)); };
  const I3 = [3, 2, 1], ini = D => { const z = Math.sqrt(Math.max(0, (1 / D - 1 / 3) * 1.5)), x = Math.sqrt(Math.max(0, 1 - z * z)); return [x, 0, z]; };
  const fL = (t, L) => eu(I3, L.map((v, i) => v / I3[i])).map((v, i) => v * I3[i]);
  MF.c15 = { eu, fl, Lv, IP, ini, fL };
  M.armar({
    id: 'lib', alto: 540, ids: [['d', 'lib-d', 1]], elige: { e: 'lib-e' }, h: .005, ritmo: 2.2, cada: 6, largo: 900, previo: 9, guarda: (y, t) => [t, y[0], y[1], y[2]],
    inicio: c => { const k = +c.e(), d = c.d() * rad, w = [0, 0, 0]; w[k] = Math.cos(d); w[(k + 1) % 3] = Math.sin(d) * .8; w[(k + 2) % 3] = Math.sin(d) * .6; const E = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; E[k] = [0, 0, 1]; E[(k + 1) % 3] = [1, 0, 0]; E[(k + 2) % 3] = [0, 1, 0]; return [...w, ...E[0], ...E[1]]; }, f: (t, y) => fl(IP)(t, y),
    pinta: (ctx, W, H, col, S, c) => {
      const h1 = H * .6, P = R.vista(W / 2, h1 * .53, Math.min(W, h1) / 2.9, 30, 18), y = S.y, a = y.slice(3, 6), b = y.slice(6, 9), E = [a, b, R.cruz(a, b)], L = Lv(IP, y), n = 1.25 / R.mod(L);
      R.seg(ctx, P, R.por(-n, L), [0, 0, 0], col.warn, 1.4, true); R.caja(ctx, P, [0, 0, 0], E, LD.map(x => x / 14), [col.acc, col.ej, col.eq], col.ink); R.flecha(ctx, P, [0, 0, 0], R.por(n, L), col.warn, 2.6); R.letra(ctx, P, R.por(1.1 * n, L), 'L', col.warn);
      const t1 = Math.max(20, S.t), t0 = t1 - 20, p = panel(ctx, col, { x0: 40, x1: W - 14, y0: H - 34, y1: h1 + 26, a: t0, b: t1, c: -1.1, d: 1.1, tx: [], ty: [-1, 0, 1], etX: 'tiempo', etY: 'ω / ω₀' }); [col.acc, col.ej, col.eq].forEach((z, i) => M.camino(ctx, S.tr.filter(q => q[0] >= t0).map(q => [q[0], q[i + 1]]), p.X, p.Y, z, i === +c.e() ? 2.4 : 1.4)); ['máx', 'int', 'mín'].forEach((s, i) => rotulo(ctx, s, W - 110 + 38 * i, h1 + 14, [col.acc, col.ej, col.eq][i], 'center'));
    },
    lee: (S, c) => { const y = S.y, w = y.slice(0, 3), l = Math.hypot(...w.map((v, i) => v * IP[i])), k = +c.e(); return [['ángulo entre L y el eje elegido', fmt(Math.acos(Math.max(-1, Math.min(1, w[k] * IP[k] / l))) / rad, 1) + '°'], ['vueltas', fmt(S.t / 2 / Math.PI, 1)], ['deriva de |L|', M.cient(l / Math.hypot(...S.y0.slice(0, 3).map((v, i) => v * IP[i])) - 1)]]; }
  });
  let curvas = null;
  M.armar({
    id: 'pol', alto: 440, ids: [['D', 'pol-d', 2]], h: .02, ritmo: 3, cada: 2, largo: 900, previo: 40, inicio: c => ini(c.D()), f: fL, guarda: y => y.slice(),
    pinta: (ctx, W, H, col, S, c) => {
      const P = R.vista(W / 2, H / 2 + 6, Math.max(5, Math.min(W, H) / 2 - 44), 38, 24), O = [0, 0, 0]; const [cx, cy] = P(O), rr = Math.max(5, Math.min(W, H) / 2 - 44); ctx.save(); ctx.globalAlpha = .07; M.disco(ctx, cx, cy, rr, col['ink-2']); ctx.restore(); M.aro(ctx, cx, cy, rr, col['ink-2'], false, 1.2);
      if (!curvas) { curvas = []; for (const D of [1.08, 1.25, 1.5, 1.8, 2.00001, 2.2, 2.45, 2.7, 2.92]) for (const s of [1, -1]) { let y = ini(D).map(v => s * v); if (D < 2 && s < 0) y = [y[0], y[1], y[2]]; const L = [y]; for (let i = 0; i < 1700; i++) { y = M.rk4(fL, 0, y, .02); if (i % 3 === 0) L.push(y); } curvas.push([D, L]); } }
      const tr = (L, z, w) => { let q = []; const s = () => { if (q.length > 1) R.linea(ctx, P, q, z, w); q = []; }; for (const v of L) { if (P.prof(v) >= -.02) q.push(v); else s(); } s(); };
      curvas.forEach(([D, L]) => tr(L, Math.abs(D - 2) < .01 ? col.bad : col['ink-2'], Math.abs(D - 2) < .01 ? 1.8 : .9)); R.linea(ctx, P, S.tr, col.acc, 1, true); tr(S.tr, col.acc, 3);
      ['x₁', 'x₂', 'x₃'].forEach((t, i) => { const v = [0, 0, 0]; v[i] = 1; const w = R.por(1.22, v); R.flecha(ctx, P, v, w, col.ink, 1.6); R.letra(ctx, P, R.por(1.31, v), t, col.ink); }); const q = P(S.y); if (P.prof(S.y) >= 0) M.disco(ctx, ...q, 7, col.warn); else M.aro(ctx, ...q, 7, col.warn, false, 2);
    },
    lee: (S, c) => { const D = c.D(); return [['L / |L|', '(' + S.y.map(v => fmt(v, 2)).join('; ') + ')'], ['la curva rodea al eje', Math.abs(D - 2) < .005 ? 'ninguno: separatriz' : D > 2 ? '1, momento máximo' : '3, momento mínimo'], ['deriva de |L|', M.cient(Math.hypot(...S.y) - 1)]]; }
  });
})();
