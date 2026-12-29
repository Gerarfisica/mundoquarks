/* Clase 02 · simulaciones: #sim-cumple, #sim-sillas, #sim-binom.  MF.azar deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, horizontal, rotulo, controles, lineas, lnGamma } = T;
  function coincide(n, D) { if (n > D) return 1; let l = 0; for (let k = 1; k < n; k++) l += Math.log1p(-k / D); return -Math.expm1(l); }
  const aprox = (n, D) => -Math.expm1(-n * (n - 1) / (2 * D));
  /* sienta a n personas; devuelve [la última acertó, cuántas de 2 a n quedaron en silla ajena] */
  function sentar(n, r) {
    let tomada = Math.floor(r() * n) + 1, ajenas = 0, ultima = 1; /* tomada: la silla ajena que ocupa quien se sentó al azar */
    for (let k = 2; k <= n; k++) {
      if (tomada === k) { ajenas++; if (k === n) ultima = 0; const i = Math.floor(r() * (n - k + 1)); tomada = i === 0 ? 1 : k + i; } /* quedan la 1 y las k+1…n */
    }
    return [ultima, ajenas];
  }
  const armonico = n => { let s = 0; for (let j = 1; j <= n; j++) s += 1 / j; return s; };
  const lnB = (N, n) => lnGamma(N + 1) - lnGamma(n + 1) - lnGamma(N - n + 1);
  const binomial = (N, n, p) => Math.exp(lnB(N, n) + n * Math.log(p) + (N - n) * Math.log(1 - p));
  const poisson = (l, n) => Math.exp(n * Math.log(l) - l - lnGamma(n + 1));
  MF.azar = { coincide, aprox, sentar, armonico, binomial, poisson };

  const A = document.getElementById('sim-cumple');
  if (A) {
    const lec = A.querySelector('#cumple-lectura'), c = controles(A, [['n', 'u-n', 0], ['D', 'u-d', 0]], () => correr());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const n = c.n(), D = c.D(), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 44, y1: 34, a: 0, b: 80, c: 0, d: 1.03, tx: [0, 20, 40, 60, 80], ty: [0, 0.25, 0.5, 0.75, 1], dy: 2, etX: 'personas n', etY: 'probabilidad de coincidencia' });
      horizontal(ctx, p.Y(0.5), p.m.x0, p.m.x1, col['ink-2']);
      const pts = []; for (let i = 1; i <= 80; i++) pts.push([i, coincide(i, D)]);
      curva(ctx, p, x => aprox(x, D), 1, 80, col.warn, true); linea(ctx, p, pts, col.acc, 2.2);
      vertical(ctx, p.X(n), p.m.y1, p.m.y0, col['ink-2']); punto(ctx, p, n, coincide(n, D), col.warn);
    });
    function correr() {
      const n = c.n(), D = c.D(); let m = 2; while (coincide(m, D) <= 0.5) m++;
      lec.innerHTML = lineas([['probabilidad exacta', fmt(coincide(n, D), 4)], ['aproximación', fmt(aprox(n, D), 4)], ['pares de personas', fmt(n * (n - 1) / 2, 0)], ['supera 1/2 desde', m + ' personas'], ['√(2D ln 2)', fmt(Math.sqrt(2 * D * Math.LN2), 1)]]);
      dib.redibujar();
    }
    correr();
  }

  const B = document.getElementById('sim-sillas');
  if (B) {
    let r = T.azar(7), R = 0, ok = 0, aj = 0, h = [], meta = 0;
    const lec = B.querySelector('#sillas-lectura'), c = controles(B, [['n', 's-n', 0]], () => cero());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 44, y1: 34, a: 0, b: 5, c: 0, d: 1, tx: [0, 1, 2, 3, 4, 5], ty: [0, 0.25, 0.5, 0.75, 1], dy: 2, etX: 'log₁₀ de las repeticiones', etY: 'fracción en la que la última acierta' });
      ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = col.acc; ctx.beginPath();
      for (let i = 0; i <= 100; i++) { const x = i / 20; ctx.lineTo(p.X(x), p.Y(Math.min(1, 0.5 + Math.pow(10, -x / 2)))); }
      for (let i = 100; i >= 0; i--) { const x = i / 20; ctx.lineTo(p.X(x), p.Y(Math.max(0, 0.5 - Math.pow(10, -x / 2)))); }
      ctx.fill(); ctx.restore();
      horizontal(ctx, p.Y(0.5), p.m.x0, p.m.x1, col['ink-2']);
      if (h.length) { linea(ctx, p, h, col.warn, 1.8); punto(ctx, p, h[h.length - 1][0], h[h.length - 1][1], col.warn); }
    });
    const reloj = T.reloj(() => { const n = c.n(); for (let i = 0; i < 400 && R < meta; i++) uno(n); mostrar(); return R < meta; });
    function uno(n) { const s = sentar(n, r); R++; ok += s[0]; aj += s[1]; if (R < 50 || R % Math.ceil(R / 50) === 0) h.push([Math.log10(R), ok / R]); }
    function mostrar() {
      const n = c.n();
      lec.innerHTML = lineas([['repeticiones', fmt(R, 0)], ['la última acertó', R ? fmt(ok / R, 4) : '…'], ['valor exacto', '0,5'], ['desplazadas en promedio', R ? fmt(aj / R, 3) : '…'], ['valor exacto, H<sub>n</sub> − 1', fmt(armonico(n) - 1, 3)]]);
      dib.redibujar();
    }
    function cero() { reloj.parar(); r = T.azar(7); R = ok = aj = meta = 0; h = []; mostrar(); }
    B.querySelector('#s-ir').addEventListener('click', () => { if (R >= 100000) return; meta = Math.min(100000, meta + 20000); if (T.quieto) { while (R < meta) uno(c.n()); mostrar(); } else reloj.andar(); });
    B.querySelector('#s-cero').addEventListener('click', cero);
    mostrar();
  }

  const E = document.getElementById('sim-binom');
  if (E) {
    const lec = E.querySelector('#binom-lectura'), c = controles(E, [['N', 'b-n', 0], ['p', 'b-p', 2]], () => correr());
    const dib = MF.lienzo(E.querySelector('.lienzo'), (ctx, W, H, col) => {
      const N = c.N(), p0 = c.p(), m = N * p0, s = Math.sqrt(N * p0 * (1 - p0)), L = 4.5 * s + 2;
      const a = Math.max(-0.5, Math.floor(m - L)), b = Math.min(N + 0.5, Math.ceil(m + L)); let top = 0;
      const pts = []; for (let n = Math.max(0, Math.ceil(a)); n <= b; n++) { const y = binomial(N, n, p0); pts.push([n, y]); top = Math.max(top, y, poisson(m, n)); }
      const g = x => Math.exp(-(x - m) * (x - m) / (2 * s * s)) / Math.sqrt(2 * Math.PI) / s; top = Math.max(top, g(m)) * 1.08;
      const paso = Math.max(1, Math.ceil((b - a) / 8)), tx = []; for (let v = Math.ceil(a); v <= b; v += paso) tx.push(v);
      const p = panel(ctx, col, { x0: 50, x1: W - 14, y0: H - 44, y1: 34, a, b, c: 0, d: top, tx, ty: [0, top / 2.16, top / 1.08], dy: 3, etX: 'número de éxitos n', etY: 'probabilidad' });
      barras(ctx, p, pts, 0.8, col.acc); curva(ctx, p, g, a, b, col.warn);
      for (const [n] of pts) punto(ctx, p, n, poisson(m, n), col.pr, 2.6);
    });
    function correr() {
      const N = c.N(), p = c.p(), m = N * p, s = Math.sqrt(m * (1 - p)); let dg = 0, dp = 0;
      for (let n = 0; n <= N; n++) { const y = binomial(N, n, p); dg += Math.abs(y - Math.exp(-(n - m) * (n - m) / (2 * s * s)) / Math.sqrt(2 * Math.PI) / s); dp += Math.abs(y - poisson(m, n)); }
      lec.innerHTML = lineas([['⟨n⟩ = Np', fmt(m, 2)], ['σ', fmt(s, 2)], ['σ/⟨n⟩', fmt(s / m, 3)], ['diferencia con la gaussiana', fmt(dg / 2, 3)], ['diferencia con Poisson', fmt(dp / 2, 3)]]) + '<br><small>Diferencia: la mitad de la suma de |ΔP|, entre 0 y 1.</small>';
      dib.redibujar();
    }
    correr();
  }
})();
