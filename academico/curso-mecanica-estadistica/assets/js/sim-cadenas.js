/* Clase 05 · simulaciones: #sim-cadena, #sim-racha, #sim-vecinos.  MF.cadenas deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, horizontal, rotulo, controles, lineas, lnGamma } = T;
  /* eslabones de longitud 1 o 2; u = f(b−a)/kT */
  const largo = u => 1.5 + 0.5 * Math.tanh(u / 2), pLargo = u => 1 / (1 + Math.exp(-u));
  /* pesos de cada longitud de racha, normalizados; x = ½ exp(ε/kT), en logaritmos para que no desborde */
  function racha(N, t) {
    const lx = 1 / t - Math.LN2, l = []; let m = -Infinity, s = 0, j1 = 0;
    for (let j = 0; j <= N; j++) { l.push(j * lx + (j === N ? 0 : -Math.LN2)); m = Math.max(m, l[j]); }
    const P = l.map(v => Math.exp(v - m)); P.forEach((v, j) => { s += v; j1 += j * v; });
    return { P: P.map(v => v / s), media: j1 / s };
  }
  /* sin dos ↑ seguidos: P(j) ∝ C(N+1−j, j) x^j; e = ε/kT */
  function vecinos(N, e) {
    const l = []; let m = -Infinity, s = 0, a = 0, b = 0;
    for (let j = 0; 2 * j <= N + 1; j++) { l.push(lnGamma(N + 2 - j) - lnGamma(j + 1) - lnGamma(N + 2 - 2 * j) - e * j); m = Math.max(m, l[j]); }
    const P = l.map(v => Math.exp(v - m)); P.forEach((v, j) => { s += v; a += j * v; b += j * j * v; });
    return { P: P.map(v => v / s), media: a / s, varianza: b / s - (a / s) * (a / s) };
  }
  const limite = e => { const x = Math.exp(-e); return { m: 0.5 * (1 - 1 / Math.sqrt(1 + 4 * x)), v: x / Math.pow(1 + 4 * x, 1.5) }; };
  MF.cadenas = { largo, pLargo, racha, vecinos, limite };

  const A = document.getElementById('sim-cadena');
  if (A) {
    const N = 40; let r = T.azar(5), est = [], n = 0, s1 = 0, s2 = 0, meta = 0;
    const lec = A.querySelector('#cadena-lectura'), c = controles(A, [['u', 'c-f', 1]], () => cero());
    const total = () => est.reduce((a, b) => a + b, 0);
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const x0 = 16, e = (W - 60) / (2 * N); let x = x0;
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, 22); ctx.lineTo(x0, 50); ctx.stroke();
      est.forEach(l => { ctx.strokeStyle = l > 1 ? col.warn : col.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + l * e / 2, 36, Math.max(1, l * e / 2 - 0.5), 5, 0, 0, 2 * Math.PI); ctx.stroke(); x += l * e; });
      vertical(ctx, x0 + 1.5 * N * e, 18, 58, col['ink-2']);
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 44, y1: 96, a: -5, b: 5, c: 1, d: 2, tx: [-4, -2, 0, 2, 4], ty: [1, 1.25, 1.5, 1.75, 2], dy: 2, etX: 'f(b − a)/kT', etY: 'longitud media por eslabón' });
      curva(ctx, p, u => 1.5 + u / 4, -5, 5, col['ink-2'], true, 1.4); curva(ctx, p, largo, -5, 5, col.acc);
      if (n) punto(ctx, p, c.u(), s1 / n / N, col.warn);
    });
    function paso() { const p = pLargo(c.u()); for (let i = 0; i < N; i++) est[i] = r() < p ? 2 : 1; const L = total(); n++; s1 += L; s2 += L * L; }
    function unos() { const p = pLargo(c.u()); for (let k = 0; k < 4; k++) est[Math.floor(r() * N)] = r() < p ? 2 : 1; const L = total(); n++; s1 += L; s2 += L * L; }
    const reloj = T.reloj(() => { unos(); for (let i = 0; i < 24 && n < meta; i++) paso(); mostrar(); return n < meta; });
    function mostrar() {
      const u = c.u(), q = pLargo(u);
      lec.innerHTML = lineas([['longitud ahora', fmt(total(), 0)], ['muestras', fmt(n, 0)], ['media medida, por eslabón', n ? fmt(s1 / n / N, 4) : '…'], ['fórmula exacta', fmt(largo(u), 4)], ['ley de Hooke', fmt(1.5 + u / 4, 4)], ['varianza de L medida', n > 1 ? fmt(s2 / n - (s1 / n) * (s1 / n), 2) : '…'], ['varianza exacta', fmt(N * q * (1 - q), 2)]]) + '<br><small>Longitudes en unidades de a, con b = 2a.</small>';
      dib.redibujar();
    }
    function cero() { reloj.parar(); r = T.azar(5); n = s1 = s2 = meta = 0; const p = pLargo(c.u()); est = Array.from({ length: N }, () => r() < p ? 2 : 1); mostrar(); }
    A.querySelector('#c-ir').addEventListener('click', () => { if (n >= 50000) return; meta = Math.min(50000, meta + 5000); if (T.quieto) { while (n < meta) paso(); mostrar(); } else reloj.andar(); });
    A.querySelector('#c-cero').addEventListener('click', cero);
    cero();
  }

  const B = document.getElementById('sim-racha');
  if (B) {
    const lec = B.querySelector('#racha-lectura'), c = controles(B, [['t', 'r-t', 2], ['N', 'r-n', 0]], () => correr()), tc = 1 / Math.LN2;
    let cur = [], nCur = 0;
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const N = c.N(), t = c.t(), d = racha(N, t), h = Math.floor(H / 2), top = Math.max(...d.P);
      const p = panel(ctx, col, { x0: 52, x1: W - 14, y0: h - 34, y1: 30, a: 0, b: 1, c: 0, d: top * 1.08, tx: [0, 0.25, 0.5, 0.75, 1], dx: 2, ty: [0, top], dy: 3, etX: 'j/N', etY: 'probabilidad de la racha j' });
      barras(ctx, p, d.P.map((v, j) => [j / N, v]), 0.9 / N, col.acc, 0.7); vertical(ctx, p.X(d.media / N), p.m.y1, p.m.y0, col.warn);
      const q = panel(ctx, col, { x0: 52, x1: W - 14, y0: H - 42, y1: h + 34, a: 0.4, b: 3, c: 0, d: 1.03, tx: [0.5, 1, 1.5, 2, 2.5, 3], dx: 1, ty: [0, 0.5, 1], dy: 1, etX: 'kT/ε', etY: '⟨j⟩/N' });
      if (nCur !== N) { cur = []; for (let i = 0; i <= 260; i++) { const x = 0.4 + i * 0.01; cur.push([x, racha(N, x).media / N]); } nCur = N; }
      vertical(ctx, q.X(tc), q.m.y1, q.m.y0, col['ink-2']); linea(ctx, q, cur, col.acc, 2); punto(ctx, q, t, d.media / N, col.warn);
    });
    function correr() {
      const N = c.N(), t = c.t(), d = racha(N, t);
      lec.innerHTML = lineas([['x = ½ exp(ε/kT)', fmt(0.5 * Math.exp(1 / t), 3)], ['⟨j⟩', fmt(d.media, 2)], ['⟨j⟩/N', fmt(d.media / N, 3)], ['probabilidad de j = 0', fmt(d.P[0], 4)], ['probabilidad de j = N', fmt(d.P[N], 4)], ['kT<sub>c</sub>/ε', fmt(tc, 3)]]);
      dib.redibujar();
    }
    correr();
  }

  const D = document.getElementById('sim-vecinos');
  if (D) {
    const lec = D.querySelector('#vecinos-lectura'), c = controles(D, [['e', 'v-e', 1], ['N', 'v-n', 0]], () => correr());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const N = c.N(), d = vecinos(N, c.e()), l = limite(c.e()), s = Math.sqrt(l.v / N), g = m => Math.exp(-(m - l.m) * (m - l.m) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
      const pts = d.P.map((v, j) => [j / N, v * N]), top = Math.max(...pts.map(q => q[1])) * 1.15;
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 44, y1: 34, a: -0.02, b: 0.55, c: 0, d: top, tx: [0, 0.1, 0.2, 0.3, 0.4, 0.5], dx: 1, ty: [0, top / 1.15], dy: 1, etX: 'fracción de ↑', etY: 'densidad de probabilidad' });
      barras(ctx, p, pts, 0.85 / N, col.acc, 0.6); curva(ctx, p, g, 0, 0.55, col.warn); vertical(ctx, p.X(l.m), p.m.y1, p.m.y0, col['ink-2']);
    });
    function correr() {
      const N = c.N(), d = vecinos(N, c.e()), l = limite(c.e());
      lec.innerHTML = lineas([['fracción media, N finito', fmt(d.media / N, 4)], ['N → ∞', fmt(l.m, 4)], ['N × varianza, N finito', fmt(d.varianza / N, 4)], ['N → ∞', fmt(l.v, 4)], ['j más probable', fmt(d.P.indexOf(Math.max(...d.P)), 0)]]);
      dib.redibujar();
    }
    correr();
  }
})();
