/* Clase 01 · simulaciones.
   1) #sim-equilibrio: dos subsistemas con S = α(NVU)^(1/3) que intercambian calor.
   2) #sim-legendre: U(S) = S³ con su tangente y F(T).
   3) #sim-fases: energía libre y tensión de un material elástico con dos fases.
   MF.termo deja las cuentas a la vista para poder contrastarlas. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* x = U_A/U, r = N_A V_A/(N_B V_B). Entropía en unidades de α(N_B V_B U)^(1/3); temperaturas, de la final */
  const entropia = (x, r) => Math.cbrt(r * x) + Math.cbrt(1 - x);
  const reparto = r => Math.sqrt(r) / (1 + Math.sqrt(r));
  const temperaturas = (x, r) => { const e = reparto(r); return [Math.pow(x / e, 2 / 3), Math.pow((1 - x) / (1 - e), 2 / 3)]; };
  /* conducción lineal dx/dt = T_B − T_A, Runge-Kutta de orden 4 */
  function avanzar(x, r, dt) {
    const g = y => { const t = temperaturas(Math.min(1, Math.max(0, y)), r); return t[1] - t[0]; };
    const a = g(x), b = g(x + dt * a / 2), c = g(x + dt * b / 2), d = g(x + dt * c);
    return x + dt * (a + 2 * b + 2 * c + d) / 6;
  }
  const helmholtz = T => -2 * Math.pow(T / 3, 1.5);
  const K1 = 4, K2 = 1, L1 = 1, L2 = 2;
  function fases(c) {
    const q = 1 / K2 - 1 / K1, D = L2 - L1, salto = Math.sqrt(D * D + 2 * c * q), tau = (salto - D) / q;
    return { tau, x1: L1 + tau / K1, x2: L2 + tau / K2, salto };
  }
  const a1 = x => K1 * (x - L1) * (x - L1) / 2, a2 = (x, c) => K2 * (x - L2) * (x - L2) / 2 + c;
  function estado(x, c) {
    const f = fases(c), y = Math.min(1, Math.max(0, (x - f.x1) / (f.x2 - f.x1)));
    const A = y === 0 ? a1(x) : y === 1 ? a2(x, c) : a1(f.x1) + f.tau * (x - f.x1);
    const tau = y === 0 ? K1 * (x - L1) : y === 1 ? K2 * (x - L2) : f.tau;
    return { fraccion: y, A, tau, puras: Math.min(a1(x), a2(x, c)) };
  }
  MF.termo = { entropia, reparto, temperaturas, avanzar, helmholtz, fases, estado };

  /* un panel con ejes; devuelve las funciones de escala */
  function panel(ctx, col, m) {
    const X = v => m.x0 + (v - m.a) / (m.b - m.a) * (m.x1 - m.x0), Y = v => m.y0 - (v - m.c) / (m.d - m.c) * (m.y0 - m.y1);
    ctx.strokeStyle = col['ink-2']; ctx.fillStyle = col['ink-2']; ctx.lineWidth = 1.2; ctx.font = fuente;
    ctx.beginPath(); ctx.moveTo(m.x0, m.y1); ctx.lineTo(m.x0, m.y0); ctx.lineTo(m.x1, m.y0); ctx.stroke();
    ctx.textAlign = 'center'; (m.tx || []).forEach(v => { ctx.beginPath(); ctx.moveTo(X(v), m.y0); ctx.lineTo(X(v), m.y0 + 4); ctx.stroke(); if (!m.mudo) ctx.fillText(fmt(v, m.dx || 0), X(v), m.y0 + 17); });
    ctx.textAlign = 'right'; (m.ty || []).forEach(v => { ctx.beginPath(); ctx.moveTo(m.x0, Y(v)); ctx.lineTo(m.x0 - 4, Y(v)); ctx.stroke(); ctx.fillText(fmt(v, m.dy || 0), m.x0 - 7, Y(v) + 4); });
    if (m.etX) ctx.fillText(m.etX, m.x1, m.y0 + 34);
    ctx.textAlign = 'left'; ctx.fillText(m.etY, m.x0 - 30, m.y1 - 10);
    return { X, Y, m };
  }
  function curva(ctx, p, f, a, b, color, trazo, ancho) {
    ctx.save(); ctx.beginPath(); ctx.rect(p.m.x0, p.m.y1, p.m.x1 - p.m.x0, p.m.y0 - p.m.y1); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(trazo ? [7, 5] : []);
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) { const x = a + (b - a) * i / 240; if (i) ctx.lineTo(p.X(x), p.Y(f(x))); else ctx.moveTo(p.X(x), p.Y(f(x))); }
    ctx.stroke(); ctx.restore();
  }
  function punto(ctx, p, x, y, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.X(x), p.Y(y), 5.5, 0, 2 * Math.PI); ctx.fill(); }
  function vertical(ctx, x, y0, y1, color) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.restore(); }
  function rotulo(ctx, t, x, y, color, lado) { ctx.fillStyle = color; ctx.font = fuente; ctx.textAlign = lado || 'left'; ctx.fillText(t, x, y); }
  function controles(raiz, ids, alCambiar) {
    const c = {};
    ids.forEach(([n, id, d]) => { const e = raiz.querySelector('#' + id), s = raiz.querySelector('#' + id + '-o'); c[n] = () => +e.value; const m = () => { s.textContent = fmt(+e.value, d); }; m(); e.addEventListener('input', () => { m(); alCambiar(); }); });
    return c;
  }
  const lineas = l => l.map(([a, b]) => a + ': <b>' + b + '</b>').join('<br>');

  /* ---------- 1. Dos subsistemas ---------- */
  const A = document.getElementById('sim-equilibrio');
  if (A) {
    let x, id = 0;
    const lec = A.querySelector('#equilibrio-lectura');
    const c = controles(A, [['l', 'q-r', 2], ['x', 'q-x', 2]], () => inicio());
    const r = () => Math.pow(10, c.l());
    const dib = MF.lienzo(A.querySelector('.lienzo'), (ctx, W, H, col) => {
      if (x === undefined) return;
      const R = r(), e = reparto(R), Sm = entropia(e, R), medio = 0.52 * H;
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: medio, y1: 34, a: 0, b: 1, c: 0.4, d: 1.05, tx: [0, 0.2, 0.4, 0.6, 0.8, 1], mudo: true, ty: [0.4, 0.6, 0.8, 1], dy: 1, etY: 'S total / máximo' });
      const q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 44, y1: medio + 40, a: 0, b: 1, c: 0, d: 2.2, tx: [0, 0.2, 0.4, 0.6, 0.8, 1], dx: 1, ty: [0, 1, 2], etX: 'fracción de la energía en A', etY: 'temperaturas / T final' });
      vertical(ctx, p.X(e), p.m.y1, q.m.y0, col['ink-2']);
      curva(ctx, p, y => entropia(y, R) / Sm, 0, 1, col.acc);
      curva(ctx, q, y => temperaturas(y, R)[0], 0, 1, col.acc);
      curva(ctx, q, y => temperaturas(y, R)[1], 0, 1, col.warn);
      const t = temperaturas(x, R);
      punto(ctx, p, x, entropia(x, R) / Sm, col.warn);
      punto(ctx, q, x, Math.min(2.2, t[0]), col.acc); punto(ctx, q, x, Math.min(2.2, t[1]), col.warn);
      rotulo(ctx, 'A', q.X(0.04), q.Y(temperaturas(0.04, R)[0]) - 8, col.acc);
      rotulo(ctx, 'B', q.X(0.96), q.Y(temperaturas(0.96, R)[1]) - 8, col.warn, 'right');
    });
    function mostrar() {
      const R = r(), e = reparto(R), t = temperaturas(x, R);
      lec.innerHTML = lineas([['U_A/U'.replace('_A', '<sub>A</sub>'), fmt(x, 3)], ['T<sub>A</sub>/T<sub>B</sub>', fmt(t[0] / t[1], 3)], ['S / S máxima', fmt(entropia(x, R) / entropia(e, R), 4)], ['equilibrio, U<sub>A</sub>/U', fmt(e, 3)], ['el calor va', Math.abs(x - e) < 5e-4 ? 'a ningún lado: T<sub>A</sub> = T<sub>B</sub>' : x < e ? 'de B a A' : 'de A a B']]);
      dib.redibujar();
    }
    function parar() { if (id) cancelAnimationFrame(id); id = 0; }
    function inicio() { parar(); x = c.x(); mostrar(); }
    function marchar() {
      const R = r(), e = reparto(R);
      for (let k = 0; k < 4; k++) x = avanzar(x, R, 0.002);
      if (Math.abs(x - e) < 2e-4) { x = e; id = 0; } else id = requestAnimationFrame(marchar);
      mostrar();
    }
    A.querySelector('#q-ir').addEventListener('click', () => { if (id) return; if (quieto) { x = reparto(r()); mostrar(); } else id = requestAnimationFrame(marchar); });
    A.querySelector('#q-ini').addEventListener('click', inicio);
    inicio();
  }

  /* ---------- 2. Legendre ---------- */
  const B = document.getElementById('sim-legendre');
  if (B) {
    const lec = B.querySelector('#legendre-lectura'), fam = B.querySelector('#l-fam');
    const c = controles(B, [['s', 'l-s', 2]], () => correr());
    const dib = MF.lienzo(B.querySelector('.lienzo'), (ctx, W, H, col) => {
      const s = c.s(), T = 3 * s * s, U = s * s * s, F = U - T * s, corte = 0.55 * W;
      const y0 = H - 44, y1 = 34;
      const p = panel(ctx, col, { x0: 40, x1: corte - 14, y0, y1, a: 0, b: 1.4, c: -3.6, d: 2.8, tx: [0, 0.5, 1], dx: 1, ty: [-3, -2, -1, 0, 1, 2], etX: 'S', etY: 'U(S) y su tangente' });
      const q = panel(ctx, col, { x0: corte + 30, x1: W - 12, y0, y1, a: 0, b: 4.6, c: -3.6, d: 2.8, tx: [0, 1, 2, 3, 4], ty: [-3, -2, -1, 0, 1, 2], etX: 'T', etY: 'F(T)' });
      if (fam.checked) for (let k = 1; k <= 24; k++) { const z = k * 0.05; curva(ctx, p, v => z * z * z + 3 * z * z * (v - z), 0, 1.4, col['ink-2'], false, 0.7); }
      else curva(ctx, p, v => v * v * v, 0, 1.4, col.acc);
      curva(ctx, p, v => F + T * v, 0, 1.4, col.warn, true);
      curva(ctx, q, helmholtz, 0, 4.4, col.acc);
      ctx.save(); ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(p.X(0), p.Y(F)); ctx.lineTo(q.X(T), q.Y(F)); ctx.stroke(); ctx.restore();
      punto(ctx, p, s, U, col.acc); punto(ctx, p, 0, F, col.warn); punto(ctx, q, T, F, col.warn);
    });
    function correr() {
      const s = c.s(), T = 3 * s * s;
      lec.innerHTML = lineas([['U = S³', fmt(s * s * s, 3)], ['T = 3S², pendiente', fmt(T, 3)], ['U − TS, ordenada al origen', fmt(s * s * s - T * s, 3)], ['F(T) = −2(T/3)<sup>3/2</sup>', fmt(helmholtz(T), 3)], ['pendiente de F', fmt(-Math.sqrt(T / 3), 3)]]);
      dib.redibujar();
    }
    fam.addEventListener('change', () => dib.redibujar());
    correr();
  }

  /* ---------- 3. Dos fases ---------- */
  const E = document.getElementById('sim-fases');
  if (E) {
    const lec = E.querySelector('#fases-lectura');
    const c = controles(E, [['x', 'f-x', 2], ['c', 'f-c', 2]], () => correr());
    const dib = MF.lienzo(E.querySelector('.lienzo'), (ctx, W, H, col) => {
      const x = c.x(), C = c.c(), f = fases(C), z = estado(x, C), medio = 0.52 * H;
      const p = panel(ctx, col, { x0: 46, x1: W - 14, y0: medio, y1: 34, a: 0.5, b: 3.3, c: 0, d: 2.2, tx: [1, 1.5, 2, 2.5, 3], mudo: true, ty: [0, 1, 2], etY: 'A/M' });
      const q = panel(ctx, col, { x0: 46, x1: W - 14, y0: H - 44, y1: medio + 40, a: 0.5, b: 3.3, c: -1, d: 1.6, tx: [1, 1.5, 2, 2.5, 3], dx: 1, ty: [-1, 0, 1], etX: 'x = L/M', etY: 'tensión' });
      [f.x1, f.x2].forEach(v => vertical(ctx, p.X(v), p.m.y1, q.m.y0, col['ink-2']));
      curva(ctx, p, a1, 0.5, 3.3, col.acc); curva(ctx, p, v => a2(v, C), 0.5, 3.3, col.eq);
      curva(ctx, p, v => a1(f.x1) + f.tau * (v - f.x1), f.x1, f.x2, col.warn, true, 2.6);
      curva(ctx, q, v => estado(v, C).tau, 0.5, 3.3, col.warn);
      rotulo(ctx, 'normal', p.X(2.1), p.Y(2.0), col.acc); rotulo(ctx, 'deformada', p.X(3.25), p.Y(Math.min(2.05, a2(3.25, C) + 0.12)), col.eq, 'right');
      punto(ctx, p, x, z.A, col.warn); punto(ctx, q, x, z.tau, col.warn);
    });
    function correr() {
      const x = c.x(), C = c.c(), f = fases(C), z = estado(x, C);
      lec.innerHTML = lineas([['tensión', fmt(z.tau, 3)], ['fase deformada', fmt(100 * z.fraccion, 0) + ' %'], ['A/M', fmt(z.A, 3)], ['la mejor fase pura', fmt(z.puras, 3)], ['meseta en τ*', fmt(f.tau, 3)], ['de x₁ a x₂', fmt(f.x1, 3) + ' a ' + fmt(f.x2, 3)], ['salto', fmt(f.salto, 3)]]);
      dib.redibujar();
    }
    correr();
  }
})();
