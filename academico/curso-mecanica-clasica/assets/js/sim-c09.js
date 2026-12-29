/* Clase 09 · #sim-haz y #sim-aba.  MF.c09 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim, M = MF && MF.mec; if (!M) return;
  const { fmt, panel, curva, barras, rotulo, azar } = T, P = Math.PI, gr = 180 / P;
  /* k/E = 1, R = 1, n = 2: ángulo de cada s, y sección diferencial */
  const ang = { e: s => s < 1 ? 2 * Math.acos(s) : 0, r: s => 2 * Math.atan2(1, 2 * s), 2: s => P * (1 - s / Math.sqrt(s * s + 1)), p: s => s < 1 ? 2 * (Math.asin(s) - Math.asin(s / 2)) : 0 };
  const sec = { e: () => .25, r: x => 1 / 16 / Math.sin(x / 2) ** 4, 2: x => x > P - 1e-6 ? 1 / P / P : P * P * (P - x) / (x * (2 * P - x)) ** 2 / Math.sin(x), p: x => { const c = Math.cos(x / 2); return c > .5 ? (2 * c - 1) * (2 - c) / c / (5 - 4 * c) ** 2 : 0; } };
  function cuenta(v, N, sm, sem) { const a = azar(sem), n = 36, H = new Array(n).fill(0); let d = 0; for (let i = 0; i < N; i++) { const x = ang[v](sm * Math.sqrt(a())); if (x > 1e-9) { d++; H[Math.min(n - 1, Math.floor(x / P * n))]++; } } const A = P * sm * sm / N; return { d, S: d * A, H: H.map((h, i) => [(i + .5) * 180 / n, h * A / (2 * P * (Math.cos(i * P / n) - Math.cos((i + 1) * P / n)))]) }; }
  let sem = 1;
  M.armar({
    id: 'haz', alto: 460, ids: [['n', 'haz-n', 0], ['s', 'haz-s', 1]], elige: { v: 'haz-v' }, listo: (S, c) => { S.q = cuenta(c.v(), 1000 * c.n(), c.s(), sem); },
    conecta: (r, S, c, nuevo) => r.querySelector('#haz-otra').addEventListener('click', () => { sem++; nuevo(); }),
    pinta: (ctx, W, H, col, S, c) => {
      const v = c.v(), mx = { e: .5, r: 4, 2: 1.2, p: 1.6 }[v], p = panel(ctx, col, { x0: 54, x1: W - 14, y0: H - 42, y1: 34, a: 0, b: 180, c: 0, d: mx, tx: [0, 45, 90, 135, 180], ty: [0, mx / 2, mx], dy: 2, etX: 'ángulo χ (grados)', etY: 'dσ/dΩ' });
      barras(ctx, p, S.q.H, 4.6, col.acc, .5); curva(ctx, p, d => sec[v](Math.max(d, .01) / gr), .5, 180, col.warn, false, 2.2); rotulo(ctx, 'fórmula', W - 16, 20, col.warn, 'right'); rotulo(ctx, 'conteo', W - 80, 20, col.acc, 'right');
    },
    lee: (S, c) => { const N = 1000 * c.n(), q = S.q.d / N; return [['partículas', fmt(N, 0)], ['desviadas', fmt(100 * q, 1) + ' %'], ['sección total medida', c.v() === 'e' || c.v() === 'p' ? fmt(S.q.S, 3) + ' ± ' + fmt(P * c.s() ** 2 * Math.sqrt(q * (1 - q) / N), 3) : 'crece con el ancho del haz'], ['sección total exacta', c.v() === 'e' || c.v() === 'p' ? 'π = 3,142' : 'infinita']]; }
  });
  /* fuerza radial por unidad de r, para V = signo·1/r^n */
  const fza = v => { const n = Math.abs(v), g = Math.sign(v); return (t, y) => { const r2 = y[0] * y[0] + y[1] * y[1], a = g * n / r2 ** ((n + 2) / 2); return [y[2], y[3], a * y[0], a * y[1]]; }; };
  function tray(v, E, s) { const f = fza(v), v0 = Math.sqrt(2 * E), D = 14, V = r => Math.sign(v) / r ** Math.abs(v); let fi = 0; for (let i = 0; i < 40; i++) { const u = (i + .5) / 40 / D; fi += s / 40 / D / Math.sqrt(1 - V(1 / u) / E - s * s * u * u); }
    const vr = -Math.sqrt(2 * (E - V(D)) - (s * v0 / D) ** 2), vt = -s * v0 / D, C = -Math.cos(fi), Z = Math.sin(fi); let y = [D * C, D * Z, vr * C - vt * Z, vr * Z + vt * C]; const Q = [[y[0], y[1]]]; let t = 0, giro = 0, a = Math.atan2(y[1], y[0]), cae = false; for (let i = 0; i < 40000; i++) { const r = Math.hypot(y[0], y[1]), u = Math.hypot(y[2], y[3]), h = Math.min(.02, .012 * r / u); y = M.rk4(f, t, y, h); t += h; const b = Math.atan2(y[1], y[0]); let d = b - a; if (d > P) d -= 2 * P; if (d < -P) d += 2 * P; giro += d; a = b; Q.push([y[0], y[1]]); if (Math.hypot(y[0], y[1]) < .04) { cae = true; break; } if (y[0] * y[2] + y[1] * y[3] > 0 && Math.hypot(y[0], y[1]) > D) break; } return { Q, cae, giro: Math.abs(giro) + 2 * Math.abs(fi) }; }
  const desv = (v, E, s) => v === 1 ? 2 * Math.atan(1 / (2 * E * s)) : v === -1 ? -2 * Math.atan(1 / (2 * E * s)) : v === 2 ? P * (1 - 1 / Math.sqrt(1 + 1 / E / s / s)) : v === -2 ? (E * s * s > 1 ? P * (1 - 1 / Math.sqrt(1 - 1 / E / s / s)) : NaN) : NaN;
  MF.c09 = { ang, sec, cuenta, tray, desv };
  let memo = {};
  M.armar({
    id: 'aba', alto: 460, ids: [['e', 'aba-e', 2], ['s', 'aba-s', 3]], elige: { v: 'aba-v' },
    listo: (S, c) => { const k = c.v() + '|' + c.e(); if (memo.k !== k) { memo = { k, L: [] }; for (let i = -7; i <= 7; i++) if (i) memo.L.push(tray(+c.v(), c.e(), i * .4)); } S.L = memo.L; S.r = tray(+c.v(), c.e(), Math.max(c.s(), 1e-4)); },
    pinta: (ctx, W, H, col, S) => { const k = Math.min(W / 9, H / 7), cx = W / 2, cy = H / 2, X = v => cx + k * v, Y = v => cy - k * v; S.L.forEach(l => { ctx.save(); ctx.globalAlpha = l.cae ? .9 : .5; M.camino(ctx, l.Q, X, Y, l.cae ? col.warn : col['ink-2'], 1.1); ctx.restore(); }); M.camino(ctx, S.r.Q, X, Y, col.acc, 2.4); M.disco(ctx, cx, cy, 5, col.warn); rotulo(ctx, 'en naranja, las que caen', 8, 18, col.warn); },
    lee: (S, c) => { const v = +c.v(), s = c.s(), d = desv(v, c.e(), s), cr = v === -2 ? 1 / Math.sqrt(c.e()) : v === -4 ? (4 / c.e()) ** .25 : 0; return [['resultado', S.r.cae ? 'cae al centro' : 'sale'], ['ángulo barrido', S.r.cae ? 'no sale' : fmt(Math.abs(S.r.giro) * gr, 1) + '°'], ['χ de la fórmula', isNaN(d) ? 'no hay' : fmt(d * gr, 1) + '°'], ...(cr ? [['s crítico', fmt(cr, 3)]] : [])]; }
  });
})();
