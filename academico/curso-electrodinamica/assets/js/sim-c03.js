/* Clase 03 · #sim-caj y #sim-ala.  MF.c03 deja las cuentas a la vista. Longitudes en unidades de a. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, rotulo, lineas, horizontal, vertical, montar, mandos, plano, grilla, relleno, niveles } = T, PI = Math.PI;
  /* cociente de senos hiperbólicos sin desbordar */
  const sh = (g, z) => Math.exp(g * (z - 1)) * (1 - Math.exp(-2 * g * z)) / (1 - Math.exp(-2 * g));
  const caja = (tipo, N, x, z) => { let s = 0; const e = tipo === '1' ? 0 : tipo === '2' ? 1 : -1; for (let n = 1; n <= N; n += 2) { const X = Math.sin(n * PI * x) / n; for (let m = 1; m <= N; m += 2) { const g = PI * Math.hypot(n, m); s += X * (m % 4 === 1 ? 1 : -1) / m * (sh(g, z) + (e ? e * sh(g, 1 - z) : 0)); } } return 16 / PI ** 2 * s; };
  const exacto = (x, y) => Math.log((Math.cosh(PI * x) + Math.sin(PI * y)) / (Math.cosh(PI * x) - Math.sin(PI * y)));
  const suma = (x, y, N) => { let s = 0; for (let j = 0; j < N; j++) { const n = 2 * j + 1; s += 4 / n * (j % 2 ? -1 : 1) * Math.sin(n * PI * y) * Math.exp(-n * PI * Math.abs(x)); } return s; };
  const integral = (x, y, K) => { const m = Math.min(y, .5), M = Math.max(y, .5), N = 2 * Math.ceil(K * (4 + 6 * x)), h = K / N; const f = k => k < 1e-6 ? m * (1 - M) : Math.exp(-k * (M - m)) * (1 - Math.exp(-2 * k * m)) * (1 - Math.exp(-2 * k * (1 - M))) / (2 * k * (1 - Math.exp(-2 * k))) * Math.cos(k * x); let s = f(0) + f(K); for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * f(i * h); return 4 * s * h / 3; };
  MF.c03 = { caja, exacto, suma, integral };
  montar('caj', 640, (r, z, lec) => {
    let dib, g, cl; const c = mandos(r, [['n', 'j-n', 0], ['z', 'j-z', 2]], { t: 'j-t' }, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const t = c.t(), N = c.n(), Z = c.z(), Hs = H * .6, p = plano(ctx, col, W, Hs, { a: 0, b: 1, c: 0, d: 1, etX: 'x / a', etY: 'z / a' });
      if (cl !== t + N) { g = grilla(p, (x, y) => caja(t, N, x, y), 60); cl = t + N; }
      relleno(ctx, p, g, 1, col, .7); niveles(ctx, p, g, [-.8, -.6, -.4, -.2, -.1, -.05, .05, .1, .2, .3, .4, .6, .8], col.ink, 1); horizontal(ctx, p.Y(Z), p.X(0), p.X(1), col.ej);
      const S = [], E = []; for (let i = 0; i <= 160; i++) { S.push([i / 160, caja(t, N, i / 160, Z)]); if (Z < .97) E.push([i / 160, caja(t, 41, i / 160, Z)]); }
      const d = Math.max(.25, ...S.map(q => q[1])) * 1.1, b = Math.min(0, ...S.map(q => q[1])) * 1.1, my = T.marcas(b, d), q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: Hs + 28, a: 0, b: 1, c: b, d, tx: [0, .25, .5, .75, 1], dx: 2, ty: my.l, dy: my.d, etX: 'x / a', etY: 'Φ / V en la línea verde' });
      linea(ctx, q, E, col['ink-2'], 4); linea(ctx, q, S, col.acc, 2);
      const v = t === '1' ? 1 / 6 : t === '2' ? 1 / 3 : 0;
      lec.innerHTML = lineas([['centro, suma', fmt(caja(t, N, .5, .5), 4) + ' V'], ['centro, exacto', fmt(v, 4) + ' V'], ['términos sumados', String(((N + 1) / 2) ** 2)], ['en la línea, x = a/2', fmt(caja(t, N, .5, Z), 4) + ' V']]);
    });
  });
  montar('ala', 340, (r, z, lec) => {
    let dib, g; const c = mandos(r, [['x', 'l-x', 2], ['y', 'l-y', 2], ['n', 'l-n', 0], ['k', 'l-k', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const p = plano(ctx, col, W, H, { a: -1.5, b: 1.5, c: 0, d: 1, etX: 'x / a', etY: 'y / a' }); g = g || grilla(p, exacto, 150);
      relleno(ctx, p, g, 5, col, .7); niveles(ctx, p, g, [.05, .1, .2, .4, .7, 1, 1.5, 2, 3, 4], col.ink, 1);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 4; [0, 1].forEach(v => { ctx.beginPath(); ctx.moveTo(p.X(-1.5), p.Y(v)); ctx.lineTo(p.X(1.5), p.Y(v)); ctx.stroke(); });
      vertical(ctx, p.X(0), p.Y(1), p.Y(0), col.naranja); horizontal(ctx, p.Y(.5), p.X(-1.5), p.X(1.5), col.naranja); punto(ctx, p, 0, .5, col.naranja, 5);
      const x = c.x(), y = c.y(), en = x < .001 && Math.abs(y - .5) < .001; punto(ctx, p, x, y, col.ej, 6);
      const e = exacto(x, y), s = suma(x, y, c.n()), i = integral(x, y, c.k()), er = v => fmt(100 * Math.abs(v / e - 1), 2) + ' %';
      lec.innerHTML = en ? 'El punto está sobre el alambre: el potencial diverge.' : lineas([['exacto', fmt(e, 4) + ' λ'], ['suma', fmt(s, 4) + ' λ'], ['error de la suma', er(s)], ['integral', fmt(i, 4) + ' λ'], ['error de la integral', er(i)]]);
    });
  });
})();
