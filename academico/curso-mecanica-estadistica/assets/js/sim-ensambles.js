/* Clase 04 · simulaciones.
   1) #sim-bano: Metropolis para N elementos con un nivel 0 y g estados de energía ε. El calor específico se mide con las fluctuaciones.
   2) #sim-maximo: binomial por factor de Boltzmann, suma exacta y término máximo.
   3) #sim-reparto: dos sólidos de Einstein, distribución exacta de los cuantos.
   MF.ensambles deja las cuentas a la vista para poder contrastarlas. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';

  // ln m! exacto, acumulado
  const LF = [0];
  const lf = m => { for (let i = LF.length; i <= m; i++) LF.push(LF[i - 1] + Math.log(i)); return LF[m]; };
  const lC = (n, k) => lf(n) - lf(k) - lf(n - k);
  // media, desviación y ln de la suma para pesos dados por su logaritmo
  function estadistica(lp) {
    const max = lp.reduce((a, b) => Math.max(a, b), -Infinity);
    let Z = 0, a = 0, b = 0;
    lp.forEach((l, i) => { const w = Math.exp(l - max); Z += w; a += i * w; b += i * i * w; });
    a /= Z; b /= Z;
    return { media: a, sigma: Math.sqrt(Math.max(0, b - a * a)), lnZ: max + Math.log(Z), max, Z };
  }
  const calor = (t, g) => { const u = 1 / t, e = Math.exp(-u); return u * u * g * e / ((1 + g * e) * (1 + g * e)); };
  const fraccion = (t, g) => { const e = g * Math.exp(-1 / t); return e / (1 + e); };
  function azar(s) { // mulberry32
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function metropolis(N, t, g, semilla, medir) {
    const r = azar(semilla), est = new Uint8Array(N), sube = Math.exp(-1 / t), eq = 300;
    let n = 0, a = 0, b = 0;
    for (let s = 0; s < eq + medir; s++) {
      for (let k = 0; k < N; k++) {
        const i = Math.floor(r() * N), nuevo = Math.floor(r() * (g + 1)); // 0 es el fundamental; 1..g, los de arriba
        const antes = est[i] > 0, desp = nuevo > 0;
        if (desp && !antes && r() >= sube) continue;
        est[i] = nuevo; n += (desp ? 1 : 0) - (antes ? 1 : 0);
      }
      if (s >= eq) { a += n; b += n * n; }
    }
    a /= medir; b /= medir;
    return { est, x: a / N, c: (b - a * a) / (N * t * t) };
  }
  const maximo = (N, t) => {
    const lp = []; for (let n = 0; n <= N; n++) lp.push(lC(N, n) - n / t);
    return Object.assign({ lp }, estadistica(lp));
  };
  const reparto = (A, B, q) => {
    const lp = []; for (let m = 0; m <= q; m++) lp.push(lC(m + A - 1, m) + lC(q - m + B - 1, q - m));
    return Object.assign({ lp }, estadistica(lp));
  };
  MF.ensambles = { calor, fraccion, metropolis, maximo, reparto };

  function ejes(ctx, x0, y0, x1, y1, col, etX, etY, tx, ty, X, Y, dx, dy) {
    ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.font = fuente; ctx.fillStyle = col['ink-2'];
    ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
    ctx.textAlign = 'center'; tx.forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), y0); ctx.lineTo(X(v), y0 + 4); ctx.stroke(); ctx.fillText(fmt(v, dx), X(v), y0 + 17); });
    ctx.textAlign = 'right'; ty.forEach(v => { ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 - 4, Y(v)); ctx.stroke(); ctx.fillText(fmt(v, dy), x0 - 7, Y(v) + 4); });
    ctx.textAlign = 'right'; ctx.fillText(etX, x1, y0 + 34);
    ctx.textAlign = 'left'; ctx.fillText(etY, x0 - 30, y1 - 10);
  }
  function curva(ctx, f, a, b, X, Y, color, trazo) {
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(trazo ? [7, 5] : []);
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) { const x = a + (b - a) * i / 240; if (i) ctx.lineTo(X(x), Y(f(x))); else ctx.moveTo(X(x), Y(f(x))); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  function controles(raiz, ids, alCambiar) {
    const c = {};
    ids.forEach(([n, id, d]) => { const e = raiz.querySelector('#' + id), s = raiz.querySelector('#' + id + '-o'); c[n] = () => +e.value; const m = () => { s.textContent = fmt(+e.value, d); }; m(); e.addEventListener('input', () => { m(); alCambiar(); }); });
    return c;
  }
  const lineas = l => l.map(([a, b]) => a + ': <b>' + b + '</b>').join('<br>');

  /* ---------- 1. Baño térmico ---------- */
  const B = document.getElementById('sim-bano');
  if (B) {
    let sem = 20, res, pend = 0;
    const lec = B.querySelector('#bano-lectura');
    const c = controles(B, [['t', 'b-t', 2], ['N', 'b-n', 0], ['g', 'b-g', 0]], () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; correr(); }); });
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, Hp, col) => {
      if (!res) return;
      const N = res.est.length, g = c.g(), t = c.t(), yA = 34, yB = Math.round(Hp * 0.27), x0 = 46, x1 = W - 14;
      ctx.font = fuente; ctx.textAlign = 'left'; ctx.lineWidth = 1.2; ctx.strokeStyle = col['ink-2'];
      [[yA, 'ε'], [yB, '0']].forEach(([y, r]) => { ctx.fillStyle = col['ink-2']; ctx.fillText(r, 24, y + 4); ctx.beginPath(); ctx.moveTo(x0, y + 7); ctx.lineTo(x1, y + 7); ctx.stroke(); });
      const rad = Math.min(5, Math.max(1.2, (x1 - x0) / N * 0.42));
      for (let i = 0; i < N; i++) { const a = res.est[i] > 0; ctx.fillStyle = a ? col.warn : col.acc; ctx.beginPath(); ctx.arc(x0 + (i + 0.5) * (x1 - x0) / N, a ? yA : yB, rad, 0, 7); ctx.fill(); }
      let cmax = 0; for (let v = 0.1; v <= 3; v += 0.01) cmax = Math.max(cmax, calor(v, g));
      const techo = Math.max(cmax, res.c) * 1.15, y0 = Hp - 44, y1 = Hp * 0.27 + 52;
      const X = v => x0 + v / 3 * (x1 - x0), Y = v => y0 - v / techo * (y0 - y1);
      const p = techo > 1.2 ? 0.5 : techo > 0.6 ? 0.25 : 0.1, ty = []; for (let v = 0; v <= techo; v += p) ty.push(v);
      ejes(ctx, x0, y0, x1, y1, col, 'kT/ε', 'c/k: curva exacta y punto medido', [0, 1, 2, 3], ty, X, Y, 0, p === 0.1 ? 1 : 2);
      curva(ctx, v => v < 0.03 ? 0 : calor(v, g), 0, 3, X, Y, col.acc);
      ctx.fillStyle = col.warn; ctx.beginPath(); ctx.arc(X(t), Y(res.c), 5.5, 0, 7); ctx.fill();
    });
    function correr() {
      const N = c.N(), t = c.t(), g = c.g();
      res = metropolis(N, t, g, sem, 3000);
      lec.innerHTML = lineas([['Fracción excitada medida', fmt(res.x, 4)], ['exacta', fmt(fraccion(t, g), 4)], ['c/k medido', fmt(res.c, 3)], ['c/k exacto', fmt(calor(t, g), 3)]]);
      dib.redibujar();
    }
    B.querySelector('#b-otra').addEventListener('click', () => { sem++; correr(); });
    correr();
  }

  /* ---------- 2. Término máximo ---------- */
  const M = document.getElementById('sim-maximo');
  if (M) {
    const lec = M.querySelector('#maximo-lectura');
    const c = controles(M, [['N', 'm-n', 0], ['t', 'm-t', 2]], () => correr());
    let r;
    const dib = MF.lienzo(M.querySelector('.lienzo'), (ctx, W, Hp, col) => {
      if (!r) return;
      const N = c.N(), t = c.t(), x0 = 46, x1 = W - 14, y0 = Hp - 44, y1 = 50;
      const X = v => x0 + v * (x1 - x0), Y = v => y0 - (v + 1) / 1.8 * (y0 - y1);
      ctx.fillStyle = col.warn; ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.moveTo(X(0), y0);
      r.lp.forEach((l, n) => ctx.lineTo(X(n / N), y0 - Math.exp(l - r.max) * (y0 - y1)));
      ctx.lineTo(X(1), y0); ctx.fill(); ctx.globalAlpha = 1;
      ejes(ctx, x0, y0, x1, y1, col, 'x = n/N', '', [0, 0.25, 0.5, 0.75, 1], [-1, -0.5, 0, 0.5], X, Y, 2, 1);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y1 - 4, x1 - x0, y0 - y1 + 4); ctx.clip();
      const porPuntos = (f, color) => { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); for (let n = 0; n <= N; n++) ctx.lineTo(X(n / N), Y(f(n))); ctx.stroke(); };
      porPuntos(n => lC(N, n) / N, col.acc);
      curva(ctx, x => -x / t, 0, 1, X, Y, col['ink-2'], true);
      porPuntos(n => r.lp[n] / N, col.warn);
      ctx.restore();
      ctx.font = fuente; ctx.textAlign = 'left';
      let px = 14; [[col.acc, 'ln Ω / N'], [col['ink-2'], '−βεx'], [col.warn, 'g(x)']].forEach(([k, s]) => { ctx.fillStyle = k; ctx.fillRect(px, 14, 16, 3); ctx.fillText(s, px + 21, 20); px += 40 + ctx.measureText(s).width; });
    });
    function correr() {
      const N = c.N(), t = c.t(); r = maximo(N, t);
      lec.innerHTML = lineas([['x medio exacto', fmt(r.media / N, 4)], ['1/(e^βε + 1)', fmt(fraccion(t, 1), 4)], ['ancho relativo σ/⟨n⟩', fmt(r.sigma / r.media, 4)], ['(1/N) ln Z exacto', fmt(r.lnZ / N, 4)], ['(1/N) ln del término máximo', fmt(r.max / N, 4)]]);
      dib.redibujar();
    }
    correr();
  }

  /* ---------- 3. Reparto de energía ---------- */
  const R = document.getElementById('sim-reparto');
  if (R) {
    const lec = R.querySelector('#reparto-lectura');
    const c = controles(R, [['A', 'r-a', 0], ['B', 'r-b', 0], ['q', 'r-q', 0]], () => correr());
    let r;
    const dib = MF.lienzo(R.querySelector('.lienzo'), (ctx, W, Hp, col) => {
      if (!r) return;
      const q = c.q(), x0 = 46, x1 = W - 14, y0 = Hp - 44, y1 = 44, eqm = q * c.A() / (c.A() + c.B());
      const X = m => x0 + (m + 0.5) / (q + 1) * (x1 - x0), pm = 1 / r.Z, Y = p => y0 - p / pm * (y0 - y1);
      const an = Math.max(1, (x1 - x0) / (q + 1) * 0.8);
      ctx.fillStyle = col.acc; r.lp.forEach((l, m) => { const p = Math.exp(l - r.max) * pm; ctx.fillRect(X(m) - an / 2, Y(p), an, y0 - Y(p)); });
      const paso = q > 200 ? 100 : q > 80 ? 25 : q > 30 ? 10 : q > 10 ? 5 : 1, tx = []; for (let m = 0; m <= q; m += paso) tx.push(m);
      ejes(ctx, x0, y0, x1, y1, col, 'm, cuantos en el sólido A', 'probabilidad', tx, [0, pm], X, Y, 0, 3);
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(X(eqm), y0); ctx.lineTo(X(eqm), y1 - 6); ctx.stroke(); ctx.setLineDash([]);
    });
    function correr() {
      const A = c.A(), Bn = c.B(), q = c.q(); r = reparto(A, Bn, q);
      const mp = r.lp.indexOf(r.max);
      lec.innerHTML = lineas([['Media exacta', fmt(r.media, 2)], ['reparto que iguala T, qN_A/(N_A+N_B)', fmt(q * A / (A + Bn), 2)], ['valor más probable', fmt(mp, 0)], ['desviación σ', fmt(r.sigma, 2)], ['probabilidad de que A tenga todo', Math.exp(r.lp[q] - r.lnZ) < 1e-4 ? (() => { const e = (r.lp[q] - r.lnZ) / Math.LN10; return '10<sup>' + fmt(e, 1) + '</sup>'; })() : fmt(Math.exp(r.lp[q] - r.lnZ), 4)]]);
      dib.redibujar();
    }
    correr();
  }
})();
