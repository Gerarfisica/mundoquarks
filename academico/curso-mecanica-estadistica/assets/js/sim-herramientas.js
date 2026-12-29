/* Clase 00 · simulaciones.
   1) #sim-laplace: integrando de N! y su gaussiana.
   2) #sim-suma: suma gaussiana contra integral.
   3) #sim-esfera: choques al azar que conservan la energía; histograma de una coordenada.
   MF.herramientas deja las cuentas a la vista para poder contrastarlas. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';

  const lnFact = N => { let s = 0; for (let i = 2; i <= N; i++) s += Math.log(i); return s; };
  const dosTerminos = N => N * Math.log(N) - N;
  const conRaiz = N => dosTerminos(N) + 0.5 * Math.log(2 * Math.PI * N);
  const suma = th => { let s = 1; for (let n = 1; n < 100000; n++) { const t = 2 * Math.exp(-th * n * n); s += t; if (t < 1e-17) break; } return s; };
  const integral = th => Math.sqrt(Math.PI / th);
  const conParedes = th => 0.5 * (suma(th / 4) - 1);
  function azar(s) { // mulberry32
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  /* n variables con suma de cuadrados n; cada choque rota un par al azar un ángulo al azar */
  function choques(n, semilla, medidas) {
    const r = azar(semilla), x = new Float64Array(n).fill(1), vals = [];
    const choque = () => {
      const i = Math.floor(r() * n); let j = Math.floor(r() * (n - 1)); if (j >= i) j++;
      const a = 2 * Math.PI * r(), c = Math.cos(a), s = Math.sin(a), u = x[i], v = x[j];
      x[i] = c * u - s * v; x[j] = s * u + c * v;
    };
    for (let k = 0; k < 50 * n; k++) choque();
    while (vals.length < medidas) { for (let k = 0; k < n; k++) choque(); for (let i = 0; i < n; i++) vals.push(x[i]); }
    let m2 = 0, m4 = 0; vals.forEach(v => { m2 += v * v; m4 += v * v * v * v; });
    return { vals, m2: m2 / vals.length, m4: m4 / vals.length };
  }
  /* densidad de una coordenada sobre la esfera de radio raíz de n; la norma se integra con x = √n sen(φ) */
  function densidadEsfera(n) {
    let I = 0; const M = 4000;
    for (let k = 0; k < M; k++) I += Math.pow(Math.cos(-Math.PI / 2 + (k + 0.5) * Math.PI / M), n - 2) * Math.PI / M;
    const c = 1 / (Math.sqrt(n) * I);
    return x => x * x >= n ? 0 : c * Math.pow(1 - x * x / n, (n - 3) / 2);
  }
  const normal = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
  MF.herramientas = { lnFact, dosTerminos, conRaiz, suma, integral, conParedes, choques, densidadEsfera };

  function ejes(ctx, x0, y0, x1, y1, col, etX, etY, tx, ty, X, Y, dx, dy) {
    ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.font = fuente; ctx.fillStyle = col['ink-2'];
    ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
    ctx.textAlign = 'center'; tx.forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), y0); ctx.lineTo(X(v), y0 + 4); ctx.stroke(); ctx.fillText(fmt(v, dx), X(v), y0 + 17); });
    ctx.textAlign = 'right'; ty.forEach(v => { ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 - 4, Y(v)); ctx.stroke(); ctx.fillText(fmt(v, dy), x0 - 7, Y(v) + 4); });
    ctx.fillText(etX, x1, y0 + 34);
    ctx.textAlign = 'left'; ctx.fillText(etY, x0 - 30, y1 - 12);
  }
  function curva(ctx, f, a, b, X, Y, color, trazo) {
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(trazo ? [7, 5] : []);
    ctx.beginPath();
    for (let i = 0; i <= 300; i++) { const x = a + (b - a) * i / 300; if (i) ctx.lineTo(X(x), Y(f(x))); else ctx.moveTo(X(x), Y(f(x))); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  function controles(raiz, ids, alCambiar) {
    const c = {};
    ids.forEach(([n, id, d]) => { const e = raiz.querySelector('#' + id), s = raiz.querySelector('#' + id + '-o'); c[n] = () => +e.value; const m = () => { s.textContent = fmt(+e.value, d); }; m(); e.addEventListener('input', () => { m(); alCambiar(); }); });
    return c;
  }
  const lineas = l => l.map(([a, b]) => a + ': <b>' + b + '</b>').join('<br>');
  const paso = a => { const p = Math.pow(10, Math.floor(Math.log10(a))); return a / p > 5 ? 2 * p : a / p > 2 ? p : p / 2; };
  const marcas = (a, b) => { const p = paso(b - a), l = []; for (let v = Math.ceil(a / p) * p; v <= b + 1e-9; v += p) l.push(Math.abs(v) < 1e-12 ? 0 : v); return l; };
  const porciento = e => { const p = 100 * Math.abs(e); return p === 0 ? '0 %' : p < 1e-12 ? 'menor que 10<sup>−12</sup> %' : p >= 0.001 ? fmt(p, p >= 1 ? 1 : 3) + ' %' : (() => { const k = Math.floor(Math.log10(p)); return fmt(p / Math.pow(10, k), 1) + '·10<sup>' + fmt(k, 0) + '</sup> %'; })(); };

  /* ---------- 1. Laplace y Stirling ---------- */
  const A = document.getElementById('sim-laplace');
  if (A) {
    const lec = A.querySelector('#laplace-lectura');
    const c = controles(A, [['N', 'l-n', 0]], () => correr());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, Hp, col) => {
      const N = c.N(), s = Math.sqrt(N), a = Math.min(0, N - 5 * s) < 0 ? (N < 4 ? -2 : 0) : N - 5 * s, b = N + 6 * s;
      const x0 = 46, x1 = W - 14, y0 = Hp - 44, y1 = 44, X = v => x0 + (v - a) / (b - a) * (x1 - x0), Y = v => y0 - v / 1.05 * (y0 - y1);
      const p = paso(b - a);
      ejes(ctx, x0, y0, x1, y1, col, 'x', 'integrando / máximo', marcas(a, b), [0, 0.5, 1], X, Y, p < 1 ? 1 : 0, 1);
      curva(ctx, x => x <= 0 ? 0 : Math.exp(N * Math.log(x / N) - x + N), a, b, X, Y, col.acc);
      curva(ctx, x => Math.exp(-(x - N) * (x - N) / (2 * N)), a, b, X, Y, col.warn, true);
    });
    function correr() {
      const N = c.N(), e = lnFact(N);
      lec.innerHTML = lineas([['ln N! exacto', fmt(e, 4)], ['N ln N − N', fmt(dosTerminos(N), 4)], ['con ½ ln(2πN)', fmt(conRaiz(N), 4)], ['error de N! con la raíz', porciento(Math.exp(conRaiz(N) - e) - 1)], ['1/(12N)', porciento(1 / (12 * N))]]);
      dib.redibujar();
    }
    correr();
  }

  /* ---------- 2. Suma e integral ---------- */
  const B = document.getElementById('sim-suma');
  if (B) {
    const lec = B.querySelector('#suma-lectura');
    const c = controles(B, [['l', 's-t', 2]], () => correr());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, Hp, col) => {
      const th = Math.pow(10, c.l()), b = Math.max(2.5, 2.6 / Math.sqrt(th));
      const x0 = 46, x1 = W - 14, y0 = Hp - 44, y1 = 44, X = v => x0 + (v + b) / (2 * b) * (x1 - x0), Y = v => y0 - v / 1.05 * (y0 - y1);
      const an = X(1) - X(0), sep = an > 8 ? 1 : 0;
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.38;
      for (let n = -Math.floor(b - 0.5); n <= b - 0.5; n++) { const h = Math.exp(-th * n * n); ctx.fillRect(X(n - 0.5) + sep, Y(h), an - 2 * sep, y0 - Y(h)); }
      ctx.globalAlpha = 1;
      ejes(ctx, x0, y0, x1, y1, col, 'n', 'exp(−θn²)', marcas(-b, b).filter(v => Number.isInteger(v)), [0, 0.5, 1], X, Y, 0, 1);
      curva(ctx, x => Math.exp(-th * x * x), -b, b, X, Y, col.warn);
    });
    function correr() {
      const th = Math.pow(10, c.l()), f = suma(th), I = integral(th), p = conParedes(th);
      const d = Math.abs(f / I - 1) < 1e-14 ? 2 * Math.exp(-Math.PI * Math.PI / th) : f / I - 1;
      lec.innerHTML = lineas([['θ', fmt(th, 3)], ['suma f(θ)', fmt(f, 5)], ['integral √(π/θ)', fmt(I, 5)], ['error respecto de la integral', porciento(d)], ['2 exp(−π²/θ)', porciento(2 * Math.exp(-Math.PI * Math.PI / th))], ['con paredes, suma', fmt(p, 4)], ['con paredes, √(π/θ) − ½', fmt(I - 0.5, 4)]]);
      dib.redibujar();
    }
    correr();
  }

  /* ---------- 3. Choques al azar ---------- */
  const E = document.getElementById('sim-esfera');
  if (E) {
    let sem = 7, r, dens, pend = 0;
    const lec = E.querySelector('#esfera-lectura');
    const c = controles(E, [['n', 'e-n', 0]], () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; correr(); }); });
    const dib = MF.lienzo(E.querySelector('.lienzo'), (ctx, W, Hp, col) => {
      if (!r) return;
      const L = 3.6, M = 48, h = new Float64Array(M), an = 2 * L / M;
      r.vals.forEach(v => { const k = Math.floor((v + L) / an); if (k >= 0 && k < M) h[k]++; });
      const x0 = 46, x1 = W - 14, y0 = Hp - 44, y1 = 44, techo = 0.5, X = v => x0 + (v + L) / (2 * L) * (x1 - x0), Y = v => y0 - Math.min(v, techo) / techo * (y0 - y1);
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.5;
      for (let k = 0; k < M; k++) { const d = h[k] / r.vals.length / an; ctx.fillRect(X(-L + k * an) + 0.5, Y(d), (x1 - x0) / M - 1, y0 - Y(d)); }
      ctx.globalAlpha = 1;
      ejes(ctx, x0, y0, x1, y1, col, 'valor de una variable', 'densidad de probabilidad', [-3, -2, -1, 0, 1, 2, 3], [0, 0.25, 0.5], X, Y, 0, 2);
      curva(ctx, normal, -L, L, X, Y, col['ink-2'], true);
      curva(ctx, dens, -L, L, X, Y, col.warn);
    });
    function correr() {
      const n = c.n(); r = choques(n, sem, 60000); dens = densidadEsfera(n);
      lec.innerHTML = lineas([['⟨x²⟩ medido', fmt(r.m2, 4)], ['⟨x⁴⟩ medido', fmt(r.m4, 3)], ['⟨x⁴⟩ exacto, 3n/(n+2)', fmt(3 * n / (n + 2), 3)], ['⟨x⁴⟩ de la gaussiana', '3']]);
      dib.redibujar();
    }
    E.querySelector('#e-otra').addEventListener('click', () => { sem++; correr(); });
    correr();
  }
})();
