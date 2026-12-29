/* Clase 07 · simulaciones: #sim-vef, #sim-casi, #sim-dos.  MF.centrales deja las cuentas a la vista.
   Unidades: μ = 1 y constantes del potencial iguales a 1. Se integra en cartesianas con Verlet: conserva ℓ y acota el error de E. */
(function () {
  'use strict';
  const MF = window.MF, T = MF && MF.sim;
  if (!T) return;
  const { fmt, panel, curva, linea, punto, horizontal, vertical, rotulo, controles, lineas } = T;

  /* V, V′ y rangos: l y e = [mín, máx, paso, inicial]; r = rango de radios; y = rango de energías */
  const POT = {
    osc: { V: r => r * r / 2, d: r => r, l: [0.05, 2, 0.01, 1], e: [0, 3, 0.001, 1.5], r: 2.6, y: [0, 3.2], raz: () => 4 },
    kep: { V: r => -1 / r, d: r => 1 / (r * r), l: [0.3, 1.5, 0.01, 1], e: [-1, 0.5, 0.001, -0.3], r: 6, y: [-1.2, 0.6], raz: () => 1 },
    cua: { V: r => r ** 4, d: r => 4 * r ** 3, l: [0.1, 2, 0.01, 1], e: [0, 3, 0.001, 1.5], r: 1.8, y: [0, 3.2], raz: () => 6 },
    log: { V: r => Math.log(r), d: r => 1 / r, l: [0.1, 2, 0.01, 1], e: [-1, 2, 0.001, 1], r: 6, y: [-1.2, 2.2], raz: () => 2 },
    expo: { V: r => -Math.exp(-r), d: r => Math.exp(-r), l: [0.6, 1.6, 0.01, 0.95], e: [-0.2, 0.15, 0.001, -0.005], r: 8, y: [-0.25, 0.2], raz: r => 3 - r },
    yuk: { V: r => -Math.exp(-r / 3) / r, d: r => Math.exp(-r / 3) * (1 + r / 3) / (r * r), l: [0.3, 2.2, 0.01, 1], e: [-1, 0.4, 0.001, -0.1], r: 8, y: [-1.2, 0.5], raz: r => { const x = r / 3; return 1 - x * x / (1 + x); } },
    r4: { V: r => -1 / r ** 4, d: r => 4 / r ** 5, l: [0.5, 3, 0.01, 2], e: [-0.5, 1.6, 0.001, 0.6], r: 4, y: [-0.7, 1.8], raz: () => -2 }
  };
  const vef = (P, l) => r => P.V(r) + l * l / (2 * r * r);
  function raiz(f, a, b) { let fa = f(a); for (let i = 0; i < 90; i++) { const c = (a + b) / 2, fc = f(c); if ((fa < 0) === (fc < 0)) { a = c; fa = fc; } else b = c; } return (a + b) / 2; }
  /* todas las raíces de f en [a, b], con malla logarítmica */
  function raices(f, a, b) { const n = 1200, q = Math.pow(b / a, 1 / n), R = []; let x = a, y = f(a); for (let i = 1; i <= n; i++) { const z = a * Math.pow(q, i), w = f(z); if ((y < 0) !== (w < 0)) R.push(raiz(f, x, z)); x = z; y = w; } return R; }
  const RMIN = 0.004, RMAX = 60;
  /* radios circulares para un ℓ: ℓ² = r³ V′ */
  const circulares = (P, l) => raices(r => l * l - r ** 3 * P.d(r), RMIN, RMAX);
  /* tramo permitido que se dibuja: primero un pozo, después el que llega a infinito, después el que llega al centro */
  function tramo(P, l, E) {
    const f = r => E - vef(P, l)(r), M = [RMIN, ...circulares(P, l), RMAX], R = [], I = []; for (let i = 1; i < M.length; i++) if ((f(M[i - 1]) < 0) !== (f(M[i]) < 0)) R.push(raiz(f, M[i - 1], M[i])); /* entre dos radios circulares V ef es monótono: a lo sumo una raíz */ let dentro = f(RMIN) >= 0, a = RMIN;
    R.forEach(x => { if (dentro) I.push([a, x]); a = x; dentro = !dentro; }); if (dentro) I.push([a, RMAX]);
    return I.find(t => t[0] > RMIN && t[1] < RMAX) || I.find(t => t[1] === RMAX) || I[0] || null;
  }
  /* un paso de Verlet en cartesianas; e = [x, y, vx, vy] */
  function verlet(e, d, h) {
    let r = Math.hypot(e[0], e[1]), a = -d(r) / r; e[2] += h / 2 * a * e[0]; e[3] += h / 2 * a * e[1];
    e[0] += h * e[2]; e[1] += h * e[3]; r = Math.hypot(e[0], e[1]); a = -d(r) / r; e[2] += h / 2 * a * e[0]; e[3] += h / 2 * a * e[1]; return r;
  }
  const energia = (P, e) => (e[2] * e[2] + e[3] * e[3]) / 2 + P.V(Math.hypot(e[0], e[1]));
  /* ángulos (sin cortes) de los pericentros, con una parábola por los tres últimos radios */
  function vigia() { let r1 = 0, r2 = 0, f = 0, f1 = 0, ang = null; const P = []; return { P, ver(e, r) { const a = Math.atan2(e[1], e[0]); if (ang !== null) { let q = a - ang; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; f1 = f; f += q; } else f = f1 = 0; ang = a; if (r2 && r1 < r2 && r1 <= r) { const c = r2 - 2 * r1 + r, k = c ? (r2 - r) / (2 * c) : 0; P.push(f1 + k * (f - f1)); } r2 = r1; r1 = r; return f; } }; }
  function medir(P, l, E, veces) {
    const t = tramo(P, l, E); if (!t || t[1] === RMAX || t[0] === RMIN) return null;
    const e = [t[1], 0, 0, l / t[1]], h = 0.004 * Math.min(1, t[0] * t[0] / l), w = vigia(), E0 = energia(P, e); let i = 0;
    while (w.P.length < veces + 1 && i++ < 4e6) w.ver(e, verlet(e, P.d, h));
    return { angulo: (w.P[veces] - w.P[0]) / veces, deriva: energia(P, e) - E0, tramo: t };
  }
  /* K2: V′ = r^(s−1), círculo r = 1 con ℓ = v = 1 y un empujón radial d */
  function perturbar(s, d, vueltas) {
    const P = { V: r => Math.abs(s) < 1e-9 ? Math.log(r) : r ** s / s, d: r => r ** (s - 1) }, e = [1, 0, d, 1], h = 0.004, w = vigia(), pts = [[0, 1]], xy = [[1, 0]], E0 = energia(P, e);
    let f = 0, r = 1, fin = 'vueltas'; w.ver(e, 1);
    for (let i = 1; f < 2 * Math.PI * vueltas && i < 2e5; i++) { r = verlet(e, P.d, h); f = w.ver(e, r); if (i % 4 === 0) { pts.push([f, r]); xy.push([e[0], e[1]]); } if (r < 0.12) { fin = 'cae'; break; } if (r > 4) { fin = 'escapa'; break; } }
    const n = w.P.length; return { pts, xy, fin, vueltas: f / (2 * Math.PI), razon: n > 1 ? 2 * Math.PI * (n - 1) / (w.P[n - 1] - w.P[0]) : NaN, deriva: energia(P, e) - E0 };
  }
  MF.centrales = { POT, vef, circulares, tramo, medir, perturbar };

  const alto = (raiz, h) => { const z = raiz.querySelector('.lienzo'); z.style.minHeight = h + 'px'; return z; };
  function camino(ctx, xy, X, Y, color, ancho) { ctx.strokeStyle = color; ctx.lineWidth = ancho || 1.6; ctx.lineJoin = 'round'; ctx.beginPath(); xy.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); ctx.stroke(); }
  function disco(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); }
  function aro(ctx, x, y, r, color) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }

  const A = document.getElementById('sim-vef');
  if (A) {
    const lec = A.querySelector('#vef-lectura'), sel = A.querySelector('#v-pot'), iL = A.querySelector('#v-l'), iE = A.querySelector('#v-e'), bIr = A.querySelector('#v-ir');
    let P = POT.osc, exacta = null, t = null, e = null, E0 = 0, xy = [], w = null, fin = '', h = 0.004, pausa = T.quieto, nPaso = 0;
    const c = controles(A, [['l', 'v-l', 2], ['E', 'v-e', 3]], () => { exacta = null; nuevo(); });
    const Ea = () => exacta === null ? c.E() : exacta, rVista = () => Math.max(P.r * 0.35, !t ? P.r : t[1] === RMAX ? P.r : Math.min(t[1], 14));
    const dib = MF.lienzo(alto(A, 600), (ctx, W, H, col) => {
      const l = c.l(), E = Ea(), f = vef(P, l), h1 = Math.round(H * 0.44), R = Math.max(P.r, rVista() * 1.08), [ya, yb] = P.y, paso = R > 10 ? 2 : R > 3 ? 1 : 0.5, tx = []; for (let x = paso; x <= R; x += paso) tx.push(x);
      const med = (ya + yb) / 2, p = panel(ctx, col, { x0: 52, x1: W - 14, y0: h1 - 40, y1: 30, a: 0, b: R, c: ya, d: yb, tx, dx: paso < 1 ? 1 : 0, ty: [ya, med, yb], dy: 2, etX: 'r', etY: 'energía' });
      if (ya < 0) horizontal(ctx, p.Y(0), p.m.x0, p.m.x1, col['ink-2']);
      curva(ctx, p, P.V, R / 400, R, col.ej, true, 1.4); curva(ctx, p, f, R / 400, R, col.acc, false, 2.2);
      if (t) linea(ctx, p, [[Math.max(t[0], 0), E], [Math.min(t[1], R), E]], col.warn, 2.4);
      rotulo(ctx, 'V efectivo', p.m.x1, 14, col.acc, 'right'); rotulo(ctx, 'V', p.m.x1 - 78, 14, col.ej, 'right');
      const cy = h1 + (H - h1) / 2, rad = Math.min(W, H - h1) / 2 - 12, k = rad / rVista(), X = x => W / 2 + k * x, Y = y => cy - k * y;
      if (t) t.forEach(r => { if (r > RMIN && r < RMAX && r * k < rad * 1.6) aro(ctx, W / 2, cy, r * k, col['ink-2']); });
      ctx.save(); ctx.beginPath(); ctx.rect(0, h1 + 4, W, H - h1 - 4); ctx.clip(); if (xy.length > 1) camino(ctx, xy, X, Y, col.acc, 1.5);
      disco(ctx, W / 2, cy, 3.5, col.ink); if (e) disco(ctx, X(e[0]), Y(e[1]), 6, col.warn); ctx.restore();
      if (e) { const r = Math.hypot(e[0], e[1]); if (r < R) punto(ctx, p, r, E, col.warn, 6); }
    });
    function avanzar(n) {
      for (let i = 0; i < n && !fin; i++) {
        const r = verlet(e, P.d, h); w.ver(e, r); if (++nPaso % Math.max(1, Math.round(0.02 / h)) === 0) { xy.push([e[0], e[1]]); if (xy.length > 5000) xy.shift(); }
        if (r < 0.03) fin = 'llegó al centro'; else if (r > P.r * 1.25 && t[1] === RMAX && e[0] * e[2] + e[1] * e[3] > 0) fin = 'se va para siempre';
      }
    }
    const reloj = T.reloj(() => { if (pausa || !e || fin) return false; avanzar(Math.min(400, Math.max(1, Math.round(0.035 * ritmo() / h)))); mostrar(); return !fin; });
    const ritmo = () => ({ osc: 1, cua: 0.7, kep: 1.8, log: 1.4, expo: 4, yuk: 2.2, r4: 0.8 })[sel.value];
    function nuevo() {
      const l = c.l(), E = Ea(); reloj.parar(); fin = ''; xy = []; nPaso = 0; w = vigia(); t = tramo(P, l, E); e = null;
      if (t) { let r = t[1] === RMAX ? P.r * 1.2 : t[1]; if (exacta !== null) { const q = circulares(P, l); r = q[0]; t = [r, r]; } const v2 = exacta !== null ? 0 : Math.max(0, 2 * (E - vef(P, l)(r))); e = [r, 0, t[1] === RMAX ? -Math.sqrt(v2) : 0, l / r]; E0 = energia(P, e); const rm = Math.max(t[0], 0.03); h = Math.min(0.004, 0.02 * rm * rm / l); xy = [[e[0], e[1]]]; if (T.quieto || pausa) avanzar(6000); }
      mostrar(); reloj.andar();
    }
    function mostrar() {
      const l = c.l(), E = Ea(), q = circulares(P, l), z = [], n = w.P.length;
      q.forEach((r, i) => { const s = P.raz(r); z.push([(q.length > 1 ? 'circular ' + (i + 1) : 'órbita circular') + ', radio', fmt(r, 3) + (s > 0 ? ' (estable)' : ' (inestable)')], ['  su energía', fmt(vef(P, l)(r), 3)]); });
      if (!q.length) z.push(['órbita circular', 'no hay con este ℓ']);
      if (!t) z.push(['movimiento', 'imposible con esta E']);
      else {
        z.push(['r mínimo', t[0] > RMIN ? fmt(t[0], 3) : 'llega al centro'], ['r máximo', t[1] < RMAX ? fmt(t[1], 3) : 'no tiene']);
        if (n > 1) z.push(['ángulo entre pericentros', fmt((w.P[n - 1] - w.P[0]) / (n - 1) * 180 / Math.PI, 1) + '°']);
        if (q.length && P.raz(q[0]) > 0 && t[0] > RMIN && t[1] < RMAX) z.push(['  si fuera casi circular', fmt(360 / Math.sqrt(P.raz(q[0])), 1) + '°']);
        z.push(['deriva de E', (energia(P, e) - E0).toExponential(1).replace('.', ',').replace(/-/g, '−')]); if (fin) z.push(['la partícula', fin]);
      }
      lec.innerHTML = lineas(z); dib.redibujar();
    }
    function rango(i, a) { i.min = a[0]; i.max = a[1]; i.step = a[2]; i.value = a[3]; }
    const aviso = () => { iL.dispatchEvent(new Event('input')); iE.dispatchEvent(new Event('input')); };
    sel.addEventListener('change', () => { P = POT[sel.value]; rango(iL, P.l); rango(iE, P.e); aviso(); });
    A.querySelector('#v-circ').addEventListener('click', () => { const q = circulares(P, c.l()); if (!q.length) return; const x = vef(P, c.l())(q[0]); iE.value = x; A.querySelector('#v-e-o').textContent = fmt(x, 3); exacta = x; nuevo(); });
    A.querySelector('#v-cero').addEventListener('click', nuevo);
    bIr.addEventListener('click', () => { pausa = !pausa; bIr.textContent = pausa ? 'Seguir' : 'Pausa'; if (!pausa) reloj.andar(); });
    if (pausa) bIr.textContent = 'Seguir';
    rango(iL, P.l); rango(iE, P.e); aviso();
  }

  const B = document.getElementById('sim-casi');
  if (B) {
    const lec = B.querySelector('#casi-lectura'), c = controles(B, [['s', 'p-s', 2], ['d', 'p-d', 3], ['n', 'p-n', 0]], () => correr()); let D = null;
    const pred = (s, d) => { const q = s + 2, k = Math.sqrt(Math.abs(q)); return f => 1 + (Math.abs(q) < 1e-9 ? d * f : q > 0 ? d / k * Math.sin(k * f) : d / k * Math.sinh(k * f)); };
    const dib = MF.lienzo(alto(B, 560), (ctx, W, H, col) => {
      if (!D) return; const h1 = Math.round(H * 0.56), M = Math.min(2.2, Math.max(1.15, ...D.pts.map(q => q[1]))), k = (Math.min(W, h1) / 2 - 14) / M, X = x => W / 2 + k * x, Y = y => h1 / 2 - k * y;
      aro(ctx, W / 2, h1 / 2, k, col['ink-2']); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, h1); ctx.clip(); camino(ctx, D.xy, X, Y, col.acc, 1.6); ctx.restore(); disco(ctx, W / 2, h1 / 2, 3.5, col.ink); disco(ctx, X(1), Y(0), 5, col.warn);
      const n = c.n(), a = Math.min(...D.pts.map(q => q[1])), m = Math.max(0.05, Math.min(1.2, Math.max(M > 2 ? 1.2 : 0, ...D.pts.map(q => Math.abs(q[1] - 1))))) * 1.15, tx = []; for (let i = 0; i <= n; i += n > 10 ? 4 : n > 5 ? 2 : 1) tx.push(i);
      const p = panel(ctx, col, { x0: 52, x1: W - 14, y0: H - 42, y1: h1 + 34, a: 0, b: n, c: Math.max(0, 1 - m), d: 1 + m, tx, ty: [Math.max(0, 1 - m), 1, 1 + m], dy: 2, etX: 'vueltas (φ/2π)', etY: 'r/r₀' });
      horizontal(ctx, p.Y(1), p.m.x0, p.m.x1, col['ink-2']); linea(ctx, p, D.pts.map(q => [q[0] / (2 * Math.PI), q[1]]), col.acc, 2); const g = pred(c.s(), c.d()); curva(ctx, p, x => Math.max(-9, Math.min(9, g(x * 2 * Math.PI))), 0, n, col.warn, true, 1.6); void a;
      rotulo(ctx, 'integrada', p.m.x1 - 86, h1 + 22, col.acc, 'right'); rotulo(ctx, 'primer orden', p.m.x1, h1 + 22, col.warn, 'right');
    });
    function correr() {
      const s = c.s(), q = s + 2; D = perturbar(s, c.d(), c.n());
      const z = [['(ω_r/ω_φ)² = s + 2', fmt(q, 2)]];
      if (q > 1e-9) z.push(['razón, fórmula', fmt(Math.sqrt(q), 4)], ['razón, medida', isFinite(D.razon) ? fmt(D.razon, 4) : 'faltan vueltas'], ['ángulo entre pericentros', fmt(360 / Math.sqrt(q), 1) + '°']);
      else z.push(['órbita circular', 'inestable']);
      z.push(['resultado', D.fin === 'cae' ? 'cae hacia el centro' : D.fin === 'escapa' ? 'se aleja sin volver' : 'sigue cerca del círculo'], ['vueltas dibujadas', fmt(D.vueltas, 1)], ['deriva de E', D.deriva.toExponential(1).replace('.', ',').replace(/-/g, '−')]);
      lec.innerHTML = lineas(z).replace('ω_r/ω_φ', 'ω<sub>r</sub>/ω<sub>φ</sub>'); dib.redibujar();
    }
    correr();
  }

  const G = document.getElementById('sim-dos');
  if (G) {
    const lec = G.querySelector('#dos-lectura'), bIr = G.querySelector('#d-ir'), c = controles(G, [['q', 'd-m', 2], ['e', 'd-e', 2], ['v', 'd-v', 2]], () => nuevo()); let s, t, tr, pausa = T.quieto; const K1 = POT.kep;
    const lugar = () => { const q = c.q(), m1 = 1 / (1 + q), m2 = q / (1 + q), V = c.v(), X = V ? -1.7 + V * t : 0; return { m1, m2, X, a: [X + m2 * s[0], m2 * s[1]], b: [X - m1 * s[0], -m1 * s[1]] }; };
    const dib = MF.lienzo(alto(G, 420), (ctx, W, H, col) => {
      if (!s) return; const L0 = lugar(), k = c.v() ? Math.min(W / 4.2, H / 3.4) : (Math.min(W, H) / 2 - 24) / (L0.m1 * (1 + c.e())), X = x => W / 2 + k * x, Y = y => H / 2 - k * y, L = lugar();
      camino(ctx, tr.map(q => q.a), X, Y, col.acc, 1.6); camino(ctx, tr.map(q => q.b), X, Y, col.warn, 1.6); if (c.v()) camino(ctx, tr.map(q => [q.X, 0]), X, Y, col['ink-2'], 1);
      ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = col['ink-2']; ctx.beginPath(); ctx.moveTo(X(L.a[0]), Y(L.a[1])); ctx.lineTo(X(L.b[0]), Y(L.b[1])); ctx.stroke(); ctx.restore();
      disco(ctx, X(L.X), Y(0), 3.5, col.ink); disco(ctx, X(L.a[0]), Y(L.a[1]), 6 + 6 * Math.cbrt(L.m1), col.acc); disco(ctx, X(L.b[0]), Y(L.b[1]), 6 + 6 * Math.cbrt(L.m2) - 2, col.warn);
      rotulo(ctx, 'm₁', 14, 22, col.acc); rotulo(ctx, 'm₂', 40, 22, col.warn); rotulo(ctx, 'centro de masa', 66, 22, col.ink);
    });
    function avanzar(n) { for (let i = 0; i < n; i++) { verlet(s, K1.d, 0.001); t += 0.001; if (i % 20 === 19) { const L = lugar(); tr.push({ a: L.a, b: L.b, X: L.X }); if (tr.length > 700) tr.shift(); } } if (c.v() && -1.7 + c.v() * t > 1.9) nuevo(true); }
    const reloj = T.reloj(() => { if (pausa) return false; avanzar(40); mostrar(); return true; });
    function nuevo(sigue) { const e = c.e(); s = [1 + e, 0, 0, Math.sqrt((1 - e) / (1 + e))]; t = 0; tr = []; if (sigue === true) return; if (pausa) avanzar(c.v() ? 5000 : 6300); mostrar(); reloj.andar(); }
    function mostrar() {
      const L = lugar(), mu = L.m1 * L.m2, l = s[0] * s[3] - s[1] * s[2], l1 = L.m1 * L.m2 * L.m2 * l, l2 = L.m2 * L.m1 * L.m1 * l;
      lec.innerHTML = lineas([['m₁, m₂', fmt(L.m1, 3) + ', ' + fmt(L.m2, 3)], ['masa reducida μ', fmt(mu, 4)], ['distancia entre los cuerpos', fmt(Math.hypot(s[0], s[1]), 3)], ['del CM a m₁', fmt(Math.hypot(L.a[0] - L.X, L.a[1]), 3)], ['del CM a m₂', fmt(Math.hypot(L.b[0] - L.X, L.b[1]), 3)], ['ℓ₁/L en el CM', fmt(l1 / (l1 + l2), 4)], ['m₂/M', fmt(L.m2, 4)], ['tiempo, en períodos', fmt(t / (2 * Math.PI), 2)]]); dib.redibujar();
    }
    G.querySelector('#d-cero').addEventListener('click', () => nuevo()); bIr.addEventListener('click', () => { pausa = !pausa; bIr.textContent = pausa ? 'Seguir' : 'Pausa'; if (!pausa) reloj.andar(); });
    if (pausa) bIr.textContent = 'Seguir';
    nuevo();
  }
})();
