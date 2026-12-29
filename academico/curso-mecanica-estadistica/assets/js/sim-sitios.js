/* Clase 07 · simulaciones: #sim-langmuir, #sim-bet, #sim-reticular.  MF.sitios deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, horizontal, rotulo, controles, lineas } = T;
  const kB = 1.380649e-23, h = 6.62607015e-34, eV = 1.602176634e-19, mAr = 39.948 * 1.66053907e-27;
  /* P₀(T) = kT/λ³ · exp(−ε/kT), en Pa; ε en eV */
  const p0 = (t, e, m) => { const k = kB * t; return k * Math.pow(2 * Math.PI * (m || mAr) * k, 1.5) / (h * h * h) * Math.exp(-e * eV / k); };
  const bet = (a, C) => ({ n: C * a / ((1 - a) * (1 + (C - 1) * a)), th: C * a / (1 + (C - 1) * a) });
  /* altura de una columna: 0 con prob. 1 − θ; si no, geométrica */
  const columna = (a, C, r) => { if (r() >= bet(a, C).th) return 0; return 1 + Math.floor(Math.log(1 - r()) / Math.log(a)); };
  /* gas reticular: fugacidad en función de c, sin restar números parecidos */
  function reticular(c, e) {
    const y = Math.exp(-e), A = y * (2 - c), s = Math.sqrt((1 - c) * (1 - c) + 4 * A * c), z = c >= 1 ? (c - 1 + s) / (2 * A) : 2 * c / (1 - c + s), xi = 1 + z + y * z * z;
    return { z, P: Math.log(xi), f: [1 / xi, z / xi, y * z * z / xi] };
  }
  MF.sitios = { p0, bet, columna, reticular };

  const A = document.getElementById('sim-langmuir');
  if (A) {
    const L = 20, M = L * L, eps = 0.5; let r = T.azar(3), oc = new Uint8Array(M), n = 0, s1 = 0, s2 = 0, meta = 0, cur;
    const lec = A.querySelector('#langmuir-lectura'), c = controles(A, [['p', 'l-p', 2], ['T', 'l-t', 0]], () => { n = s1 = s2 = 0; meta = 0; equilibrar(); mostrar(); });
    const teta = () => { const P = Math.pow(10, c.p()); return P / (P + p0(c.T(), eps)); };
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.52), d = Math.max(1, Math.min((h0 - 14) / L, (W - 28) / L)), x0 = (W - L * d) / 2;
      for (let i = 0; i < M; i++) { const X = x0 + (i % L + 0.5) * d, Y = 8 + (Math.floor(i / L) + 0.5) * d; ctx.beginPath(); ctx.arc(X, Y, d * 0.36, 0, 2 * Math.PI); if (oc[i]) { ctx.fillStyle = col.acc; ctx.fill(); } else { ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 0.8; ctx.stroke(); } }
      const t = c.T(), l0 = Math.log10(p0(t, eps)), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: h0 + 30, a: 0, b: 7, c: 0, d: 1.03, tx: [0, 1, 2, 3, 4, 5, 6, 7], ty: [0, 0.5, 1], dy: 1, etX: 'log₁₀ P (Pa)', etY: 'fracción ocupada' });
      horizontal(ctx, p.Y(0.5), p.m.x0, p.m.x1, col['ink-2']); if (l0 > 0 && l0 < 7) vertical(ctx, p.X(l0), p.m.y1, p.m.y0, col['ink-2']);
      curva(ctx, p, x => 1 / (1 + Math.pow(10, l0 - x)), 0, 7, col.acc); punto(ctx, p, c.p(), n ? s1 / n / M : teta(), col.warn);
    });
    function equilibrar() { const q = teta(); for (let i = 0; i < M; i++) oc[i] = r() < q ? 1 : 0; }
    function paso(k) { const q = teta(); for (let j = 0; j < k; j++) oc[Math.floor(r() * M)] = r() < q ? 1 : 0; let s = 0; for (let i = 0; i < M; i++) s += oc[i]; n++; s1 += s; s2 += s * s; }
    const reloj = T.reloj(() => { for (let i = 0; i < 10 && n < meta; i++) paso(i ? M : 20); mostrar(); return n < meta; });
    function mostrar() {
      const q = teta(), s = oc.reduce((a, b) => a + b, 0);
      lec.innerHTML = lineas([['P', Math.pow(10, c.p()).toExponential(2).replace('.', ',').replace(/e\+?(\d+)/, '·10<sup>$1</sup>') + ' Pa'], ['P₀(T)', p0(c.T(), eps).toExponential(2).replace('.', ',').replace(/e\+?(-?\d+)/, '·10<sup>$1</sup>') + ' Pa'], ['ocupados ahora', fmt(s, 0) + ' de ' + M], ['muestras', fmt(n, 0)], ['θ medida', n ? fmt(s1 / n / M, 4) : '…'], ['θ de Langmuir', fmt(q, 4)], ['varianza medida', n > 1 ? fmt(s2 / n - s1 / n * (s1 / n), 1) : '…'], ['Mθ(1 − θ)', fmt(M * q * (1 - q), 1)]]);
      dib.redibujar();
    }
    A.querySelector('#l-ir').addEventListener('click', () => { if (n >= 20000) return; meta = Math.min(20000, meta + 2000); if (T.quieto) { while (n < meta) paso(M); mostrar(); } else reloj.andar(); });
    A.querySelector('#l-cero').addEventListener('click', () => { reloj.parar(); r = T.azar(3); n = s1 = s2 = meta = 0; equilibrar(); mostrar(); });
    equilibrar(); mostrar();
  }

  const B = document.getElementById('sim-bet');
  if (B) {
    const lec = B.querySelector('#bet-lectura'), c = controles(B, [['a', 'b-a', 2], ['l', 'b-c', 1]], () => correr());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const a = c.a(), C = Math.pow(10, c.l()), h0 = Math.floor(H * 0.45), n = 30, d = Math.max(1, (W - 40) / n), r = T.azar(8), alto = Math.min(d, 9);
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, h0); ctx.lineTo(W - 20, h0); ctx.stroke();
      for (let i = 0; i < n; i++) { const k = columna(a, C, r); for (let j = 0; j < k; j++) { const Y = h0 - 2 - (j + 0.5) * alto; if (Y < 4) break; ctx.fillStyle = j ? col.warn : col.acc; ctx.beginPath(); ctx.arc(20 + (i + 0.5) * d, Y, alto * 0.42, 0, 2 * Math.PI); ctx.fill(); } }
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: h0 + 32, a: 0, b: 1, c: 0, d: 5, tx: [0, 0.25, 0.5, 0.75, 1], dx: 2, ty: [0, 1, 2, 3, 4, 5], etX: 'a = P/P₁', etY: 'partículas por sitio' });
      horizontal(ctx, p.Y(1), p.m.x0, p.m.x1, col['ink-2']);
      curva(ctx, p, x => bet(x, C).n, 0, 0.99, col.acc); curva(ctx, p, x => bet(x, C).th, 0, 1, col['ink-2'], true, 1.6); punto(ctx, p, a, bet(a, C).n, col.warn);
    });
    function correr() {
      const a = c.a(), C = Math.pow(10, c.l()), b = bet(a, C);
      lec.innerHTML = lineas([['C', fmt(C, 1)], ['partículas por sitio', fmt(b.n, 3)], ['fracción de sitios cubiertos', fmt(b.th, 3)], ['altura media de las columnas', fmt(1 / (1 - a), 2)], ['a para una capa por sitio', fmt(1 / (1 + Math.sqrt(C)), 3)]]) + '<br><small>Curva de trazos: fracción de sitios cubiertos.</small>';
      dib.redibujar();
    }
    correr();
  }

  const D = document.getElementById('sim-reticular');
  if (D) {
    const lec = D.querySelector('#reticular-lectura'), c = controles(D, [['c', 'g-c', 2], ['e', 'g-e', 1]], () => correr());
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const e = c.e(), y = Math.exp(-e), m = Math.floor(W * 0.68), g = reticular(c.c(), e), top = Math.max(4, Math.ceil(reticular(1.9, e).P * 1.1)), k = Math.max(1, Math.ceil(top / 5)), ty = []; for (let v = 0; v <= top; v += k) ty.push(v);
      const p = panel(ctx, col, { x0: 40, x1: m - 10, y0: H - 44, y1: 34, a: 0, b: 2, c: 0, d: top, tx: [0, 0.5, 1, 1.5, 2], dx: 1, ty, etX: 'c', etY: 'Pv/kT' });
      curva(ctx, p, x => x + (0.5 - y) * x * x, 0, 2, col.pr, true, 1.5); curva(ctx, p, x => e - 2 * Math.log(2 - x), 0.4, 1.999, col.warn, true, 1.5);
      curva(ctx, p, x => reticular(x, e).P, 0.001, 1.995, col.acc); punto(ctx, p, c.c(), g.P, col.warn);
      const q = panel(ctx, col, { x0: m + 26, x1: W - 10, y0: H - 44, y1: 34, a: -0.6, b: 2.6, c: 0, d: 1.02, tx: [0, 1, 2], ty: [0, 0.5, 1], dy: 1, etX: 'por celda', etY: 'fracción' });
      barras(ctx, q, g.f.map((v, i) => [i, v]), 0.75, col.acc, 0.7);
    });
    function correr() {
      const g = reticular(c.c(), c.e()), y = Math.exp(-c.e()), x = c.c();
      lec.innerHTML = lineas([['Pv/kT exacta', fmt(g.P, 3)], ['diluido, hasta c²', fmt(x + (0.5 - y) * x * x, 3)], ['casi lleno', fmt(c.e() - 2 * Math.log(2 - x), 3)], ['celdas con 0', fmt(g.f[0], 3)], ['celdas con 1', fmt(g.f[1], 3)], ['celdas con 2', fmt(g.f[2], 3)]]) + '<br><small>Trazos: violeta, diluido; naranja, casi lleno.</small>';
      dib.redibujar();
    }
    correr();
  }
})();
