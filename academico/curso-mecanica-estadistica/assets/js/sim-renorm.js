/* Clase 18 · simulaciones: #sim-flujo, #sim-mapa, #sim-lejos.  MF.renorm deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, punto, controles, lineas } = T;
  const paso = ([e, t]) => [e * (e + t) / (1 + e * t), e + t > 0 ? t * (1 + e) * (1 + e) / ((e + t) * (1 + e * t)) : 0];
  const mag = ([e, t]) => { const s = Math.sinh(-Math.log(e) / 2); return s / Math.sqrt(s * s + t); }, xi = ([e, t]) => { const b = -Math.log(e) / 2, r = Math.sqrt(Math.sinh(b) ** 2 + t); return 1 / Math.log((Math.cosh(b) + r) / (Math.cosh(b) - r)); };
  const cadena = K => Math.log(Math.cosh(2 * K)) / 2, rombo = K => Math.log(Math.cosh(2 * K));
  const mayoria = (s, L) => { const M = L / 3, o = new Int8Array(M * M); for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { let a = 0; for (let k = 0; k < 9; k++) a += s[(3 * i + (k / 3 | 0)) * L + 3 * j + k % 3]; o[i * M + j] = a > 0 ? 1 : -1; } return o; };
  MF.renorm = { paso, mag, xi, cadena, rombo, mayoria };

  const A = document.getElementById('sim-flujo');
  if (A) {
    const lec = A.querySelector('#flujo-lectura'), c = controles(A, [['k', 'f-k', 2], ['b', 'f-b', 3]], () => mostrar());
    const tray = () => { const p = [[Math.exp(-2 * c.b()), Math.exp(-4 * c.k())]]; for (let i = 0; i < 20 && p[i][1] < 0.9999; i++) p.push(paso(p[i])); return p; };
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => { const P = panel(ctx, col, { x0: 46, x1: W - 18, y0: H - 40, y1: 24, a: 0, b: 1, c: 0, d: 1, tx: [0, 0.5, 1], ty: [0, 0.5, 1], dx: 1, dy: 1, etX: 'η = exp(−2b)', etY: 'τ = exp(−4K)' }), p = tray(); linea(ctx, P, [[0, 1], [1, 1]], col['ink-2'], 4); linea(ctx, P, p, col.acc, 1.8); p.forEach((q, i) => punto(ctx, P, q[0], q[1], i ? col.acc : col.warn)); });
    function mostrar() { const p = tray(), u = p[p.length - 1], x = xi(p[0]); lec.innerHTML = lineas([['longitud de correlación', isFinite(x) ? fmt(x, 2) : 'infinita'], ['pasos hasta τ = 0,99', fmt(p.findIndex(q => q[1] > 0.99), 0)], ['magnetización, inicio', fmt(mag(p[0]), 4)], ['magnetización, final', fmt(mag(u), 4)], ['campo efectivo final', fmt(-Math.log(u[0]) / 2, 3)]]); dib.redibujar(); }
    mostrar();
  }

  const B = document.getElementById('sim-mapa');
  if (B) {
    let red = 1; const lec = B.querySelector('#mapa-lectura'), c = controles(B, [['k', 'p-k', 3]], () => mostrar()), F = () => red ? rombo : cadena;
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => { const X = 1.6, P = panel(ctx, col, { x0: 46, x1: W - 18, y0: H - 40, y1: 24, a: 0, b: X, c: 0, d: X, tx: [0, 0.5, 1, 1.5], ty: [0, 0.5, 1, 1.5], dx: 1, dy: 1, etX: 'K', etY: 'K siguiente' }), f = F(); curva(ctx, P, k => k, 0, X, col['ink-2'], true, 1.4); curva(ctx, P, k => Math.min(X, f(k)), 0, X, col.acc, false, 2.4); let k = c.k(); const l = [[k, 0]]; for (let i = 0; i < 40; i++) { const n = Math.min(X, f(k)); l.push([k, n]); if (n >= X) break; l.push([n, n]); k = n; } linea(ctx, P, l, col.warn, 1.6); if (red) punto(ctx, P, 0.609378, 0.609378, col.ink); });
    function mostrar() { const f = F(), v = [c.k()]; for (let i = 0; i < 60 && v[i] > 1e-3 && v[i] < 5; i++) v.push(f(v[i])); lec.innerHTML = lineas([['red', red ? 'rombos' : 'cadena'], ...[1, 2, 3, 4].map(i => ['paso ' + i, v[i] === undefined ? '…' : fmt(v[i], 3)]), ['destino', v[v.length - 1] < 1 ? 'K = 0, desorden' : 'K infinito, orden'], ['pasos', fmt(v.length - 1, 0)]]); dib.redibujar(); }
    B.querySelector('#p-red').addEventListener('click', () => { red = 1 - red; mostrar(); }); mostrar();
  }

  const D = document.getElementById('sim-lejos');
  if (D) {
    const L = 81; let r, s = new Int8Array(L * L).fill(1), n = 0, meta = 0; const lec = D.querySelector('#lejos-lectura'), c = controles(D, [['t', 'l-t', 2]], () => mostrar()), m = a => { let v = 0; for (const x of a) v += x; return v / a.length; };
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => { const a = mayoria(s, L), b = mayoria(a, L / 3), d = Math.max(30, Math.min(W * 0.6, H - 44)), e = Math.max(15, Math.min(W * 0.32, d * 0.47)); [[s, 81, 10, 26, d, 'original'], [a, 27, 24 + d, 26, e, 'un paso'], [b, 9, 24 + d, 26 + d - e, e, 'dos pasos']].forEach(([q, M, x, y, w, t]) => { const h = w / M; for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) if (q[i * M + j] > 0) { ctx.fillStyle = col.acc; ctx.fillRect(x + j * h, y + i * h, h + 0.3, h + 0.3); } ctx.strokeStyle = col['ink-2']; ctx.strokeRect(x, y, w, w); T.rotulo(ctx, t, x, y - 7, col['ink-2']); }); });
    function paso1() { const K = 1 / c.t(); for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) { const h = K * (s[((i + 1) % L) * L + j] + s[((i + L - 1) % L) * L + j] + s[i * L + (j + 1) % L] + s[i * L + (j + L - 1) % L]); s[i * L + j] = r() < 1 / (1 + Math.exp(-2 * h)) ? 1 : -1; } n++; }
    const reloj = T.reloj(() => { for (let i = 0; i < 4 && n < meta; i++) paso1(); mostrar(); return n < meta; });
    function mostrar() { const a = mayoria(s, L), b = mayoria(a, L / 3); lec.innerHTML = lineas([['pasos', fmt(n, 0)], ['|m| original', fmt(Math.abs(m(s)), 3)], ['|m| un paso', fmt(Math.abs(m(a)), 3)], ['|m| dos pasos', fmt(Math.abs(m(b)), 3)], ['T crítica', '2,269']]); dib.redibujar(); }
    function cero() { reloj.parar(); r = T.azar(7); s = new Int8Array(L * L).fill(1); n = meta = 0; mostrar(); }
    D.querySelector('#l-ir').addEventListener('click', () => { if (meta >= 8000) return; meta += 200; if (T.quieto) { while (n < meta) paso1(); mostrar(); } else reloj.andar(); });
    D.querySelector('#l-cero').addEventListener('click', cero); cero();
  }
})();
