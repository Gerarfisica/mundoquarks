/* Clase 06 · #sim-cun y #sim-cor.  MF.c06 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T || !T.plano) return;
  const { fmt, panel, linea, punto, rotulo, lineas, horizontal, vertical, montar, mandos, plano, niveles, J, I, K, cero } = T, PI = Math.PI;
  const cuna = (r, f, rp, fp, al) => { if (f <= 0 || f >= al) return 0; const w = Math.pow(Math.min(r, rp) / Math.max(r, rp), PI / al), c = PI / al; return Math.log((1 - 2 * w * Math.cos(c * (f + fp)) + w * w) / (1 - 2 * w * Math.cos(c * (f - fp)) + w * w)); };
  const serie = (r, f, rp, fp, al, N) => { const w = Math.pow(Math.min(r, rp) / Math.max(r, rp), PI / al), c = PI / al; let s = 0; for (let n = 1; n <= N; n++) s += 4 * Math.pow(w, n) / n * Math.sin(n * c * f) * Math.sin(n * c * fp); return s; };
  /* cilindro radio 1, 0<z<2, carga 1 en z=1 ; d = |z-1| */
  const enZ = (r, d, N) => { let s = 0; for (let n = 1; n <= N; n++) { const k = cero(0, n), j = J(1, k); s += 2 * J(0, k * r) / (j * j * k) * Math.exp(-k * d) * (1 - Math.exp(-2 * k * (1 - d))) / (1 + Math.exp(-2 * k)); } return s; };
  const enR = (r, d, N) => { let s = 0; for (let n = 1; n <= N; n++) { const k = n * PI / 2; if (k * r > 60) break; s += 2 * Math.sin(k * (1 + d)) * Math.sin(k) * (K(0, k * r) - (k > 40 ? 0 : K(0, k) / I(0, k) * I(0, k * r))); } return s; };
  const exacto = (r, d) => d > r ? enZ(r, d, 60) : enR(r, d, 400);
  MF.c06 = { cuna, serie, enZ, enR };
  montar('cun', 460, (r, z, lec) => {
    let dib; const c = mandos(r, [['a', 'c-a', 0], ['f', 'c-f', 2], ['n', 'c-n', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const al = c.a() * PI / 180, fp = c.f() * al, p = plano(ctx, col, W, H, { a: -2, b: 2, c: -2, d: 2, etX: 'x / ρ′', etY: 'y / ρ′' }), F = (x, y) => { let f = Math.atan2(y, x); if (f < 0) f += 2 * PI; return f < al ? cuna(Math.hypot(x, y) || 1e-9, f, 1, fp, al) : -.001; };
      const g = T.grilla(p, F, 110); niveles(ctx, p, g, [.05, .1, .2, .4, .7, 1, 1.5, 2, 3, 4], col.ink, 1);
      ctx.save(); ctx.beginPath(); ctx.rect(p.X(-2), p.Y(2), p.X(2) - p.X(-2), p.Y(-2) - p.Y(2)); ctx.clip(); ctx.strokeStyle = col.acc; ctx.lineWidth = 4; [0, al].forEach(t => { ctx.beginPath(); ctx.moveTo(p.X(0), p.Y(0)); ctx.lineTo(p.X(3 * Math.cos(t)), p.Y(3 * Math.sin(t))); ctx.stroke(); }); ctx.restore();
      punto(ctx, p, Math.cos(fp), Math.sin(fp), col.naranja, 6); const ft = al / 2; punto(ctx, p, .6 * Math.cos(ft), .6 * Math.sin(ft), col.ej, 5);
      const N = 180 / c.a(), e = cuna(.6, ft, 1, fp, al);
      lec.innerHTML = lineas([['carga en φ = 0', fmt(-(1 - c.f()), 2) + ' λ'], ['carga en φ = α', fmt(-c.f(), 2) + ' λ'], ['campo en el vértice', '∝ ρ^(' + fmt(PI / al - 1, 2) + ')'], ['imágenes', Math.abs(N - Math.round(N)) < 1e-9 ? String(2 * Math.round(N) - 1) : 'no alcanzan'], ['punto verde, exacto', fmt(e, 4) + ' λ'], ['punto verde, serie', fmt(serie(.6, ft, 1, fp, al, c.n()), 4) + ' λ']]);
    });
  });
  montar('cor', 600, (r, z, lec) => {
    let dib, g; const c = mandos(r, [['r', 'o-r', 2], ['z', 'o-z', 2], ['n', 'o-n', 0]], {}, () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const h1 = H * .56, p = plano(ctx, col, W, h1, { a: -1.15, b: 1.15, c: -1.1, d: 1.1, etX: 'ρ / a', etY: '(z − z′) / a' }), R = c.r(), D = c.z(), N = c.n();
      if (!g) { const n = 44, v = []; for (let j = 0; j <= n; j++) { v.push([]); for (let i = 0; i <= n; i++) { const x = Math.max(Math.abs(-1 + 2 * i / n), .02), y = Math.abs(-1 + 2 * j / n); v[j].push(x >= 1 || y >= 1 ? 0 : y > x ? enZ(x, y, 24) : enR(x, y, 24)); } } g = { v, n, m: n, a: -1, b: 1, c: -1, d: 1 }; }
      niveles(ctx, p, g, [.03, .1, .2, .4, .7, 1.2, 2, 3.5, 6], col.ink, 1); ctx.strokeStyle = col.acc; ctx.lineWidth = 3; ctx.strokeRect(p.X(-1), p.Y(1), p.X(1) - p.X(-1), p.Y(-1) - p.Y(1));
      punto(ctx, p, 0, 0, col.naranja, 5); punto(ctx, p, R, D, col.ej, 6);
      const e = exacto(R, D), A = [], B = [], L = v => Math.max(-6, Math.min(1, Math.log10(Math.abs(v) + 1e-9))); for (let n = 1; n <= 30; n++) { A.push([n, L((enZ(R, D, n) - e) / e)]); B.push([n, L((enR(R, D, n) - e) / e)]); }
      const q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: h1 + 34, a: 1, b: 30, c: -6, d: 1, tx: [1, 10, 20, 30], ty: [-6, -4, -2, 0], etX: 'términos', etY: 'log₁₀ del error relativo' });
      linea(ctx, q, A, col.acc, 2); linea(ctx, q, B, col.naranja, 2); vertical(ctx, q.X(N), q.m.y1, q.m.y0, col['ink-2']);
      lec.innerHTML = lineas([['corte en z (celeste)', fmt(enZ(R, D, N), 4) + ' q/a'], ['corte en ρ (naranja)', fmt(enR(R, D, N), 4) + ' q/a'], ['valor de referencia', fmt(e, 4) + ' q/a'], ['carga sin cilindro', fmt(1 / Math.hypot(R, D), 4) + ' q/a']]);
    });
  });
})();
