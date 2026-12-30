/* Clase 05 · #sim-tap y #sim-dis.  MF.c05 deja las cuentas a la vista. Longitudes en unidades de a. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, rotulo, lineas, horizontal, vertical, montar, mandos, plano, grilla, relleno, niveles, J, I, cero, elip } = T, PI = Math.PI;
  const coef = (t, n) => { const x = cero(0, n), j = J(1, x); return t === 'd' ? J(1, x / 2) / (x * j * j) : 2 / (x * j); };
  /* z medido desde el centro; h altura */
  const zeta = (t, k, z, h) => { const e = Math.exp(k * (Math.abs(z) - h / 2)), s = t === 'p' ? 1 : -1; return (t === 'p' || z >= 0 ? 1 : -1) * e * (1 + s * Math.exp(-2 * k * Math.abs(z))) / (1 + s * Math.exp(-k * h)); };
  const tapas = (t, N, h, r, z) => { let s = 0; for (let n = 1; n <= N; n++) { const x = cero(0, n); s += coef(t, n) * J(0, x * r) * zeta(t, x, z, h); } return s; };
  const lateral = (h, r, z) => { let s = 0; for (let n = 1; n < 60; n += 2) { const k = n * PI / h; if (k * (1 - r) > 40) break; s += 4 / (PI * n) * I(0, k * r) / I(0, k) * Math.sin(k * (z + h / 2)); } return s; };
  /* disco de carga 1 y radio 1 */
  const nucleo = (k, r, z) => (k < 1e-6 ? 1 : 2 * J(1, k) / k) * J(0, k * r) * Math.exp(-k * z);
  const integral = (r, z, K) => { const N = 2 * Math.ceil(K * 4), h = K / N; let s = nucleo(0, r, z) + nucleo(K, r, z); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * nucleo(i * h, r, z); return s * h / 3; };
  const anillo = (b, r, z) => { const d = (r + b) ** 2 + z * z; return 2 * elip(Math.min(4 * r * b / d, 1 - 1e-14))[0] / (PI * Math.sqrt(d)); };
  const directo = (r, z, N) => { N = N || 60; let s = 0; const tr = r < 1 ? [[0, r], [r, 1]] : [[0, 1]]; tr.forEach(([a, b]) => { if (b - a < 1e-9) return; for (let i = 0; i < N; i++) { const u = PI * (i + .5) / N, x = a + (b - a) * (1 - Math.cos(u)) / 2; s += 2 * x * anillo(x, r, z) * (b - a) / 2 * Math.sin(u) * PI / N; } }); return s; };
  MF.c05 = { tapas, lateral, integral, directo };
  montar('tap', 520, (r, z, lec) => {
    let dib, g, cl; const c = mandos(r, [['n', 't-n', 0], ['h', 't-h', 1]], { t: 't-t' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const t = c.t(), N = c.n(), h = c.h(), L = Math.max(1.25, h / 2 * 1.08), p = plano(ctx, col, W, H, { a: -L, b: L, c: -L, d: L, etX: 'ρ / a', etY: 'z / a' });
      if (cl !== t + N + '/' + h) { const F = [], n = 48, m = 48; for (let j = 0; j <= m; j++) F.push([]); const B = []; for (let i = 0; i <= n / 2; i++) { const rr = i / (n / 2), J0 = []; for (let q = 1; q <= N; q++) J0.push(coef(t, q) * J(0, cero(0, q) * rr)); B.push(J0); }
        for (let j = 0; j <= m; j++) { const zz = -h / 2 + h * j / m, Z = []; for (let q = 1; q <= N; q++) Z.push(zeta(t, cero(0, q), zz, h)); for (let i = 0; i <= n; i++) F[j].push(B[Math.abs(i - n / 2)].reduce((s, v, q) => s + v * Z[q], 0)); } g = { v: F, n, m, a: -1, b: 1, c: -h / 2, d: h / 2 }; cl = t + N + '/' + h; }
      relleno(ctx, p, g, 1, col, .7); niveles(ctx, p, g, [-.9, -.7, -.5, -.3, -.2, -.1, -.05, -.01, .01, .05, .1, .2, .3, .5, .7, .9], col.ink, 1);
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 2; ctx.strokeRect(p.X(-1), p.Y(h / 2), p.X(1) - p.X(-1), p.Y(-h / 2) - p.Y(h / 2));
      const b = t === 'd' ? .5 : 1; ctx.lineWidth = 5; [[1, col.naranja], [-1, t === 'p' ? col.naranja : col.acc]].forEach(([s, k]) => { ctx.strokeStyle = k; ctx.beginPath(); ctx.moveTo(p.X(-b), p.Y(s * h / 2)); ctx.lineTo(p.X(b), p.Y(s * h / 2)); ctx.stroke(); });
      lec.innerHTML = lineas([['primer modo, amplitud', fmt(coef(t, 1), 3) + ' V'], ['en el eje, z = h/4', fmt(tapas(t, N, h, 0, h / 4), 4) + ' V'], ['con 30 modos', fmt(tapas(t, 30, h, 0, h / 4), 4) + ' V']].concat(t === 'p' ? [['centro', fmt(tapas(t, N, h, 0, 0), 4) + ' V'], ['centro, por la pared (I4)', fmt(1 - lateral(h, 0, 0), 4) + ' V']] : t === 'o' ? [['capacitor plano en z = h/4', '0,5 V']] : []));
    });
  });
  montar('dis', 640, (r, z, lec) => {
    let dib, g; const c = mandos(r, [['r', 'd-r', 2], ['z', 'd-z', 2], ['k', 'd-k', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const Hs = H * .64, p = plano(ctx, col, W, Hs, { a: -3, b: 3, c: -2.2, d: 2.6, etX: 'ρ / a', etY: 'z / a' }), R = c.r(), Z = c.z(), K = c.k(); g = g || grilla(p, (x, y) => directo(Math.abs(x), y, 12), 70);
      niveles(ctx, p, g, [.35, .4, .5, .6, .7, .85, 1, 1.2, 1.4, 1.6, 1.8], col.ink, 1); ctx.strokeStyle = col.naranja; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(p.X(-1), p.Y(0)); ctx.lineTo(p.X(1), p.Y(0)); ctx.stroke(); punto(ctx, p, R, Z, col.ej, 6);
      const S = []; for (let i = 0; i <= 400; i++) S.push([60 * i / 400, nucleo(60 * i / 400, R, Z)]); const M = Math.max(...S.map(q => q[1])), m = Math.min(-.1, ...S.map(q => q[1])), q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: Hs + 28, a: 0, b: 60, c: m, d: M, tx: [0, 20, 40, 60], ty: [0, 1], etX: 'ka', etY: 'lo que se integra' });
      ctx.fillStyle = col.acc; ctx.globalAlpha = .15; ctx.fillRect(q.X(0), q.m.y1, q.X(K) - q.X(0), q.m.y0 - q.m.y1); ctx.globalAlpha = 1; horizontal(ctx, q.Y(0), 46, W - 14, col['ink-2']); linea(ctx, q, S, col.acc, 2); vertical(ctx, q.X(K), q.m.y1, q.m.y0, col.naranja);
      const e = directo(R, Z), s = integral(R, Z, K);
      lec.innerHTML = lineas([['integral cortada', fmt(s, 4) + ' Q/a'], ['suma de anillos', fmt(e, 4) + ' Q/a'], ['error', fmt(100 * Math.abs(s / e - 1), 2) + ' %']].concat(R < .001 ? [['fórmula en el eje', fmt(2 * (Math.sqrt(1 + Z * Z) - Z), 4) + ' Q/a']] : [['carga puntual, Q/r', fmt(1 / Math.hypot(R, Z), 4) + ' Q/a']]));
    });
  });
})();
