/* Clase 06 · simulaciones: #sim-trampa, #sim-molecula, #sim-mitades.  MF.gases deja las cuentas a la vista. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, barras, punto, vertical, horizontal, rotulo, controles, lineas, lnGamma } = T;
  const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  /* gas en una trampa: M partículas, 3 osciladores cada una, masa 1; choques al azar con el baño que renuevan la velocidad */
  function trampa(M, kT, w, r, frac) {
    const x = new Float64Array(3 * M), v = new Float64Array(3 * M), s = Math.sqrt(kT * (frac || 1));
    for (let i = 0; i < 3 * M; i++) { x[i] = s / w * normal(r); v[i] = s * normal(r); }
    return {
      x, v,
      paso(dt, kT, w, tasa) {
        const c = Math.cos(w * dt), n = Math.sin(w * dt);
        for (let i = 0; i < 3 * M; i++) { const a = x[i]; x[i] = a * c + v[i] / w * n; v[i] = v[i] * c - a * w * n; }
        for (let i = 0; i < M; i++) if (r() < tasa * dt) for (let k = 0; k < 3; k++) v[3 * i + k] = Math.sqrt(kT) * normal(r);
      },
      energia(w) { let e = 0; for (let i = 0; i < 3 * M; i++) e += v[i] * v[i] + w * w * x[i] * x[i]; return e / 2 / M; },
      r2() { let e = 0; for (let i = 0; i < 3 * M; i++) e += x[i] * x[i]; return e / M; }
    };
  }
  function rotacion(t) { /* t = T/Θr */
    if (t > 60) return { C: 1 + 1 / (45 * t * t), P: null };
    let Z = 0, a = 0, b = 0; const P = [];
    for (let l = 0; l < 90; l++) { const e = l * (l + 1), w = (2 * l + 1) * Math.exp(-e / t); P.push(w); Z += w; a += e * w; b += e * e * w; }
    return { C: (b / Z - (a / Z) * (a / Z)) / (t * t), P: P.map(q => q / Z) };
  }
  const vibracion = t => { const x = 1 / t; return x > 300 ? 0 : x * x * Math.exp(-x) / Math.pow(1 - Math.exp(-x), 2); }; /* t = T/Θv */
  const binomial = (N, n, p) => Math.exp(lnGamma(N + 1) - lnGamma(n + 1) - lnGamma(N - n + 1) + n * Math.log(p) + (N - n) * Math.log(1 - p));
  MF.gases = { trampa, rotacion, vibracion, binomial };

  const A = document.getElementById('sim-trampa');
  if (A) {
    const M = 200, dt = 0.04; let r, g, t, h, sE, sR, n;
    const lec = A.querySelector('#trampa-lectura'), c = controles(A, [['kT', 't-t', 1], ['w', 't-w', 1]], () => { sE = sR = n = 0; mostrar(); });
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = H * 0.56, esc = Math.min(W, h0) / 13, cx = W / 2, cy = h0 / 2, R = Math.sqrt(3 * c.kT()) / c.w();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(cx, cy, R * esc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col.acc; for (let i = 0; i < M; i++) { const X = cx + g.x[3 * i] * esc, Y = cy + g.x[3 * i + 1] * esc; if (Y < h0) { ctx.beginPath(); ctx.arc(X, Y, 2.4, 0, 2 * Math.PI); ctx.fill(); } }
      const a = Math.max(0, t - 40), p = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 42, y1: h0 + 26, a, b: a + 40, c: 0, d: 7, tx: [a, a + 10, a + 20, a + 30, a + 40], ty: [0, 3, 6], etX: 'tiempo', etY: 'energía por partícula' });
      horizontal(ctx, p.Y(3 * c.kT()), p.m.x0, p.m.x1, col['ink-2']); linea(ctx, p, h, col.warn, 1.8);
    });
    function avanzar() { g.paso(dt, c.kT(), c.w(), 0.4); t += dt; const e = g.energia(c.w()); h.push([t, e]); if (h.length > 1100) h.shift(); n++; sE += e; sR += g.r2(); }
    const reloj = T.reloj(() => { avanzar(); avanzar(); mostrar(); return true; });
    function mostrar() {
      const k = c.kT(), w = c.w();
      lec.innerHTML = lineas([['tiempo', fmt(t, 1)], ['energía por partícula', fmt(g.energia(w), 2)], ['promedio desde el último cambio', n ? fmt(sE / n, 2) : '…'], ['3kT', fmt(3 * k, 2)], ['⟨r²⟩ promedio', n ? fmt(sR / n, 2) : '…'], ['3kT/mω²', fmt(3 * k / w / w, 2)]]) + '<br><small>m = 1. El círculo tiene radio √(3kT/mω²).</small>';
      dib.redibujar();
    }
    const boton = A.querySelector('#t-ir');
    function parar() { reloj.parar(); boton.textContent = 'Andar'; }
    function cero() { parar(); r = T.azar(11); g = trampa(M, c.kT(), c.w(), r, 0.5); t = sE = sR = n = 0; h = [[0, g.energia(c.w())]]; mostrar(); }
    boton.addEventListener('click', () => { if (T.quieto) { for (let i = 0; i < 250; i++) avanzar(); mostrar(); } else if (reloj.activo()) parar(); else { reloj.andar(); boton.textContent = 'Pausa'; } });
    A.querySelector('#t-cero').addEventListener('click', cero);
    /* arranca con un tramo ya recorrido, para que se vea la relajación */
    cero(); for (let i = 0; i < 300; i++) avanzar(); mostrar();
  }

  const B = document.getElementById('sim-molecula');
  if (B) {
    const lec = B.querySelector('#molecula-lectura'), c = controles(B, [['l', 'm-t', 2], ['q', 'm-c', 0]], () => correr());
    const total = (l, q) => 1.5 + rotacion(Math.pow(10, l)).C + vibracion(Math.pow(10, l) / q);
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.62), q = c.q(), t = Math.pow(10, c.l());
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: h0 - 36, y1: 30, a: -1, b: 4, c: 0, d: 4, tx: [-1, 0, 1, 2, 3, 4], ty: [0, 1.5, 2.5, 3.5], dy: 1, etX: 'log₁₀(T/Θr)', etY: 'C/Nk' });
      [1.5, 2.5, 3.5].forEach(v => horizontal(ctx, p.Y(v), p.m.x0, p.m.x1, col['ink-2']));
      curva(ctx, p, l => total(l, q), -1, 4, col.acc); punto(ctx, p, c.l(), total(c.l(), q), col.warn);
      const P = [], x = Math.exp(-q / t); for (let n = 0; n < 12; n++) P.push([n, (1 - x) * Math.pow(x, n)]);
      const m = (W - 14 - 46) / 2 + 46, a = panel(ctx, col, { x0: 46, x1: m - 24, y0: H - 40, y1: h0 + 30, a: -0.6, b: 11.6, c: 0, d: 1.05, tx: [0, 5, 10], ty: [0, 1], etX: 'l', etY: 'niveles de rotación' });
      const R = []; let Z = 0; for (let l = 0; l < 400; l++) { const w = (2 * l + 1) * Math.exp(-l * (l + 1) / t); Z += w; if (l < 12) R.push([l, w]); }
      barras(ctx, a, R.map(([l, w]) => [l, w / Z]), 0.8, col.acc, 0.7);
      const b = panel(ctx, col, { x0: m + 20, x1: W - 14, y0: H - 40, y1: h0 + 30, a: -0.6, b: 11.6, c: 0, d: 1.05, tx: [0, 5, 10], ty: [0, 1], etX: 'n', etY: 'de vibración' });
      barras(ctx, b, P, 0.8, col.warn, 0.7);
    });
    function correr() {
      const t = Math.pow(10, c.l()), q = c.q(), a = rotacion(t).C, b = vibracion(t / q);
      lec.innerHTML = lineas([['T/Θ<sub>r</sub>', fmt(t, 2)], ['T/Θ<sub>v</sub>', fmt(t / q, 3)], ['traslación', '1,5'], ['rotación', fmt(a, 3)], ['vibración', fmt(b, 3)], ['C<sub>V</sub>/Nk', fmt(1.5 + a + b, 3)], ['probabilidad de n = 0', fmt(1 - Math.exp(-q / t), 3)]]);
      dib.redibujar();
    }
    correr();
  }

  const D = document.getElementById('sim-mitades');
  if (D) {
    let r = T.azar(21), pts = [];
    const lec = D.querySelector('#mitades-lectura'), c = controles(D, [['e', 'd-e', 1], ['N', 'd-n', 0]], () => sortear());
    const p2 = () => { const x = Math.exp(-c.e()); return x / (1 + x); };
    function sortear() { const p = p2(); pts = Array.from({ length: c.N() }, () => [r(), r(), r() < p]); correr(); }
    const dib = MF.lienzo(D.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h0 = Math.floor(H * 0.5), x0 = 46, x1 = W - 14, m = (x0 + x1) / 2, s = 6 * c.e();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, 14); ctx.lineTo(x0, h0 - 4); ctx.lineTo(m, h0 - 4); ctx.lineTo(m, h0 - 4 - s); ctx.lineTo(x1, h0 - 4 - s); ctx.lineTo(x1, 14); ctx.stroke();
      rotulo(ctx, 'U = 0', x0 + 8, 28, col['ink-2']); rotulo(ctx, 'U = ε', x1 - 8, 28, col['ink-2'], 'right');
      pts.forEach(([a, b, arriba]) => { ctx.fillStyle = arriba ? col.warn : col.acc; const X = arriba ? m + 6 + a * (x1 - m - 12) : x0 + 6 + a * (m - x0 - 12), base = arriba ? h0 - 10 - s : h0 - 10; ctx.beginPath(); ctx.arc(X, 38 + b * (base - 38), 3, 0, 2 * Math.PI); ctx.fill(); });
      const N = c.N(), p = p2(), P = []; let top = 0; for (let n = 0; n <= N; n++) { const y = binomial(N, n, p); P.push([n, y]); top = Math.max(top, y); }
      const q = panel(ctx, col, { x0, x1, y0: H - 42, y1: h0 + 32, a: -0.6, b: N + 0.6, c: 0, d: top * 1.1, tx: [0, 0.25, 0.5, 0.75, 1].map(v => Math.round(v * N)), ty: [0, top], dy: 2, etX: 'partículas arriba', etY: 'probabilidad' });
      barras(ctx, q, P, 0.85, col.acc, 0.6); vertical(ctx, q.X(pts.filter(v => v[2]).length), q.m.y1, q.m.y0, col.warn);
    });
    function correr() {
      const N = c.N(), p = p2();
      lec.innerHTML = lineas([['arriba ahora', fmt(pts.filter(v => v[2]).length, 0)], ['media', fmt(N * p, 2)], ['fracción media arriba', fmt(p, 3)], ['varianza', fmt(N * p * (1 - p), 2)], ['cociente de presiones P₂/P₁', fmt(Math.exp(-c.e()), 3)]]);
      dib.redibujar();
    }
    D.querySelector('#d-otra').addEventListener('click', sortear);
    sortear();
  }
})();
