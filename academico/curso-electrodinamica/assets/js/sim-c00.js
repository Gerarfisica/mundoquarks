/* Clase 00 · #sim-bas y #sim-gre.  MF.c00 deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim; if (!T) return;
  const { fmt, panel, linea, curva, punto, rotulo, controles, lineas, horizontal, vertical } = T;
  /* J_n entera por la integral de Bessel: la regla del trapecio converge exponencialmente si hay más nodos que x */
  const J = (n, x) => { const N = Math.ceil(Math.abs(x) / 2 + 24 + n); let s = 0; for (let k = 0; k < N; k++) { const t = Math.PI * (k + .5) / N; s += Math.cos(n * t - x * Math.sin(t)); } return s / N; };
  const ceros = (() => { const z = []; return n => { while (z.length < n) { const m = z.length + 1, b = (m - .25) * Math.PI; let x = b + 1 / (8 * b); for (let i = 0; i < 6; i++) x += J(0, x) / J(1, x); z.push(x); } return z[n - 1]; }; })();
  const leg = (L, x) => { const p = [1, x]; for (let l = 1; l < L; l++) p.push(((2 * l + 1) * x * p[l] - l * p[l - 1]) / (l + 1)); return p; };
  /* coeficientes de un escalón que vale 1 hasta c; en Legendre, x va de -1 a 1 y el salto está en 2c-1 */
  const coef = (b, N, c) => {
    const a = [];
    if (b === 's') for (let n = 1; n <= N; n++) a.push(2 / (n * Math.PI) * (1 - Math.cos(n * Math.PI * c)));
    if (b === 'j') for (let n = 1; n <= N; n++) { const x = ceros(n); a.push(2 * c * J(1, x * c) / (x * J(1, x) ** 2)); }
    if (b === 'p') { const p = leg(N + 1, 2 * c - 1); a.push(c); for (let l = 1; l < N; l++) a.push((p[l + 1] - p[l - 1]) / 2); }
    return a;
  };
  const suma = (b, a, u) => { let s = 0; if (b === 'p') { const p = leg(Math.max(2, a.length), 2 * u - 1); a.forEach((v, i) => { s += v * p[i]; }); } else a.forEach((v, i) => { s += v * (b === 's' ? Math.sin((i + 1) * Math.PI * u) : J(0, ceros(i + 1) * u)); }); return s; };
  const g = (z, zp, k) => { const m = Math.min(z, zp), M = Math.max(z, zp); return 4 * Math.PI * Math.sinh(k * m) * Math.sinh(k * (1 - M)) / (k * Math.sinh(k)); };
  const libre = (z, zp, k) => 2 * Math.PI / k * Math.exp(-k * Math.abs(z - zp));
  const salto = (zp, k) => { const h = 1e-5; return (g(zp + h, zp, k) + g(zp - h, zp, k) - 2 * g(zp, zp, k)) / h; };
  MF.c00 = { J, ceros, coef, suma, g, libre, salto };
  const montar = (id, alto, f) => { const r = document.getElementById('sim-' + id); if (!r) return; const z = r.querySelector('.lienzo'); z.style.minHeight = alto + 'px'; f(r, z, r.querySelector('#' + id + '-lectura')); };
  montar('bas', 500, (r, z, lec) => {
    const sel = r.querySelector('#b-b'); let dib; const c = controles(r, [['n', 'b-n', 0], ['c', 'b-c', 2]], () => dib.redibujar()); sel.addEventListener('change', () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const b = sel.value, N = c.n(), s = c.c(), a = coef(b, N, s), Hs = H * .62, L = b === 'p', S = [], X = u => L ? 2 * u - 1 : u;
      for (let i = 0; i <= 400; i++) S.push([X(i / 400), suma(b, a, i / 400)]);
      const alto = Math.min(2.6, Math.max(1.4, ...S.map(q => q[1] + .1))), p = panel(ctx, col, { x0: 48, x1: W - 16, y0: Hs - 40, y1: 34, a: X(0), b: 1, c: -.5, d: alto, tx: L ? [-1, -.5, 0, .5, 1] : [0, .25, .5, .75, 1], ty: [-.5, 0, .5, 1], dx: L ? 1 : 2, dy: 1, etX: L ? 'x = cos θ' : b === 's' ? 'x / a' : 'ρ / a', etY: 'suma' });
      horizontal(ctx, p.Y(0), 48, W - 16, col['ink-2']); linea(ctx, p, [[X(0), 1], [X(s), 1], [X(s), 0], [1, 0]], col['ink-2'], 4); linea(ctx, p, S, col.acc, 2);
      const m = Math.max(...a.map(Math.abs)) * 1.1, q = panel(ctx, col, { x0: 48, x1: W - 16, y0: H - 40, y1: Hs + 34, a: .3, b: N + .7, c: 0, d: m, tx: N < 12 ? a.map((_, i) => i + 1) : [1, Math.round(N / 2), N], ty: [0, +(m / 2).toFixed(1), +m.toFixed(1)], dy: 1, etX: 'número de término', etY: 'tamaño del coeficiente' });
      ctx.fillStyle = col.acc; a.forEach((v, i) => ctx.fillRect(q.X(i + .7), q.Y(Math.abs(v)), Math.max(1, q.X(i + 1.3) - q.X(i + .7)), q.Y(0) - q.Y(Math.abs(v))));
      let e = 0, M = 0; for (let i = 0; i < 400; i++) { const u = (i + .5) / 400, d = suma(b, a, u) - (u < s ? 1 : 0); e += d * d * (b === 'j' ? 2 * u : 1) / 400; M = Math.max(M, Math.abs(d)); }
      lec.innerHTML = lineas([['error medio cuadrático', fmt(Math.sqrt(e), 4)], ['mayor diferencia', fmt(M, 3)], ['suma en la mitad de la meseta', fmt(suma(b, a, s / 2), 4)], ['valor exacto ahí', '1'], ['suma en el salto', s < 1 ? fmt(suma(b, a, s), 3) + ' (tiende a 1/2)' : 'está en el borde']]);
    });
  });
  montar('gre', 440, (r, z, lec) => {
    let dib; const c = controles(r, [['z', 'g-z', 2], ['k', 'g-k', 1]], () => dib.redibujar());
    dib = MF.lienzo(z, (ctx, W, H, col) => {
      const zp = c.z(), k = c.k(), t = Math.max(g(zp, zp, k), Math.min(libre(zp, zp, k), 2.2 * g(zp, zp, k))) * 1.15, e = 10 ** Math.floor(Math.log10(t / 2)), u = [1, 2, 5, 10].map(v => v * e).find(v => t / v < 5) || t, ty = []; for (let v = 0; v <= t; v += u) ty.push(v);
      const p = panel(ctx, col, { x0: 52, x1: W - 16, y0: H - 44, y1: 40, a: 0, b: 1, c: 0, d: t, tx: [0, .25, .5, .75, 1], dx: 2, ty, dy: Math.max(0, -Math.floor(Math.log10(u) + 1e-9)), etX: 'z / a', etY: 'g / a' });
      vertical(ctx, p.X(zp), p.Y(t), p.Y(0), col['ink-2']); const A = [], B = []; for (let i = 0; i <= 200; i++) { const q = i < 100 ? zp * i / 100 : zp + (1 - zp) * (i - 100) / 100; A.push([q, g(q, zp, k)]); B.push([q, libre(q, zp, k)]); }
      linea(ctx, p, B, col['ink-2'], 1.6); linea(ctx, p, A, col.acc, 2.6); punto(ctx, p, zp, g(zp, zp, k), col.ej, 5); rotulo(ctx, 'con los planos', W - 18, 22, col.acc, 'right'); rotulo(ctx, 'sin planos', W - 18, 40, col['ink-2'], 'right');
      lec.innerHTML = lineas([['altura del pico, g/a', fmt(g(zp, zp, k), 4)], ['sin planos, 2π/ka', fmt(libre(zp, zp, k), 4)], ['salto medido', fmt(salto(zp, k), 3)], ['salto exacto, −4π', fmt(-4 * Math.PI, 3)]]);
    });
  });
})();
