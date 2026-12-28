/* Clase 03 · simulaciones de hidrostática.
   1) #sim-compuerta: presión manométrica sobre una compuerta plana inclinada; fuerza y centro de presiones (C5).
   2) #sim-flotacion: prisma rectangular flotante inclinado; línea de flotación por bisección, centro de carena,
      metacentro y curva del brazo restaurador GZ(θ) (C8).
   3) #sim-relativo: superficie libre e isobaras con aceleración horizontal o rotación (C9).
   4) #sim-atmosfera: atmósfera con gradiente de temperatura constante, comparada con la isotérmica y la adiabática; N² (C10, C11).
   5) #sim-tapon: empuje sobre el tapón esférico de G3 en función de la altura del agua, comparado con su peso. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt, PI = Math.PI;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const chica = '12px "IBM Plex Sans", system-ui, sans-serif';
  const RHO = 1000, G = 9.81;
  const $ = id => document.getElementById(id);
  function curva(ctx, pts, color, ancho, guiones) {
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(guiones || []);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
  }
  function flecha(ctx, x0, y0, x1, y1, color, ancho) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 2) return;
    const ux = dx / L, uy = dy / L, t = Math.min(8, 0.5 * L);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = ancho || 1.5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - t * ux, y1 - t * uy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - t * ux - 0.45 * t * uy, y1 - t * uy + 0.45 * t * ux); ctx.lineTo(x1 - t * ux + 0.45 * t * uy, y1 - t * uy - 0.45 * t * ux); ctx.closePath(); ctx.fill();
  }
  function punto(ctx, x, y, color, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r || 4, 0, 2 * PI); ctx.fill(); }
  function texto(ctx, s, x, y, color, al, f) { ctx.fillStyle = color; ctx.font = f || fuente; ctx.textAlign = al || 'left'; ctx.fillText(s, x, y); }
  function marco(ctx, x0, y0, x1, y1, col) { ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); }
  function deslizador(id, out, f) { const e = $(id), o = $(out); const v = () => { const x = +e.value; if (o) o.textContent = f(x); return x; }; return { e, v }; }

  /* ---------- 1) compuerta ---------- */
  (function () {
    const sc = $('sim-compuerta'); if (!sc) return;
    const sd = deslizador('cp-d', 'cpo-d', x => fmt(x, 1) + ' m');
    const sL = deslizador('cp-L', 'cpo-L', x => fmt(x, 1) + ' m');
    const sa = deslizador('cp-a', 'cpo-a', x => x + '°');
    const lec = $('cp-lectura');
    const lz = MF.lienzo(sc.querySelector('.lienzo'), (ctx, W, H, col) => {
      const d = sd.v(), L = sL.v(), al = sa.v() * PI / 180;
      const s = (H - 50) / 9, X0 = Math.min(W * 0.42, 260), Y0 = 30;
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.1; ctx.fillRect(0, Y0, W, H - Y0); ctx.globalAlpha = 1;
      curva(ctx, [[0, Y0], [W, Y0]], col.acc, 1.5);
      texto(ctx, 'superficie libre', 8, Y0 - 8, col['ink-2'], 'left', chica);
      const tx = Math.cos(al), ty = Math.sin(al);
      const xs = X0 - (d / Math.tan(al)) * s * (al < PI / 2 - 1e-6 ? 1 : 0);
      const A = [X0, Y0 + d * s], B = [X0 + L * tx * s, Y0 + (d + L * ty) * s];
      const nx = ty, ny = -tx; // normal que sale del agua hacia la compuerta (el agua está a la izquierda/arriba)
      const pmax = RHO * G * (d + L * ty), esc = 70 / Math.max(pmax, 1);
      for (let k = 0; k <= 14; k++) {
        const f = k / 14, x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f;
        const p = RHO * G * (d + L * ty * f), l = p * esc;
        flecha(ctx, x - nx * l, y - ny * l, x, y, col.eq, 1.2);
      }
      ctx.strokeStyle = col.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      // centroide y centro de presiones
      const yc = d / ty + L / 2, off = L * L / (12 * yc);
      const C = [A[0] + tx * s * L / 2, A[1] + ty * s * L / 2], P = [A[0] + tx * s * (L / 2 + off), A[1] + ty * s * (L / 2 + off)];
      punto(ctx, C[0], C[1], col.acc, 5); texto(ctx, 'C', C[0] + 10, C[1] + 4, col.acc);
      punto(ctx, P[0], P[1], col.warn, 5); texto(ctx, 'P', P[0] + 10, P[1] + 16, col.warn);
      const F = RHO * G * (d + L * ty / 2) * L;
      flecha(ctx, P[0] - nx * 60, P[1] - ny * 60, P[0], P[1], col.warn, 2.5);
      // escala de profundidad
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      for (let z = 0; z <= 9; z++) { const y = Y0 + z * s; ctx.beginPath(); ctx.moveTo(W - 12, y); ctx.lineTo(W - 4, y); ctx.stroke(); if (z % 2 === 0) texto(ctx, z + ' m', W - 16, y + 4, col['ink-2'], 'right', chica); }
      lec.innerHTML = 'Fuerza por metro de ancho: <b>' + fmt(F / 1000, 1) + ' kN</b><br>Centroide a ' + fmt(d + L * ty / 2, 2) + ' m de profundidad; centro de presiones a ' + fmt((yc + off) * ty, 2) + ' m.<br>$P$ está ' + fmt(off, 3) + ' m debajo de $C$ sobre la compuerta.';
      if (MF.renderFormulas) MF.renderFormulas(lec);
    });
    [sd, sL, sa].forEach(x => x.e.addEventListener('input', lz.redibujar));
  })();

  /* ---------- 2) flotación ---------- */
  const Flot = (function () {
    function recorte(pol, c) { // parte del polígono con y <= c
      const out = [];
      for (let i = 0; i < pol.length; i++) {
        const P = pol[i], Q = pol[(i + 1) % pol.length], pin = P[1] <= c, qin = Q[1] <= c;
        if (pin) out.push(P);
        if (pin !== qin) { const t = (c - P[1]) / (Q[1] - P[1]); out.push([P[0] + t * (Q[0] - P[0]), c]); }
      }
      return out;
    }
    function areaCentroide(pol) {
      let A = 0, cx = 0, cy = 0;
      for (let i = 0; i < pol.length; i++) { const P = pol[i], Q = pol[(i + 1) % pol.length], k = P[0] * Q[1] - Q[0] * P[1]; A += k; cx += (P[0] + Q[0]) * k; cy += (P[1] + Q[1]) * k; }
      A /= 2; return A === 0 ? { A: 0, x: 0, y: 0 } : { A: A, x: cx / (6 * A), y: cy / (6 * A) };
    }
    function estado(w, h, s, th) { // cuerpo con G en el origen; rotado θ antihorario
      const c0 = Math.cos(th), s0 = Math.sin(th);
      const rot = p => [p[0] * c0 - p[1] * s0, p[0] * s0 + p[1] * c0];
      const pol = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(rot);
      const objetivo = s * w * h;
      let lo = Math.min(...pol.map(p => p[1])), hi = Math.max(...pol.map(p => p[1]));
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (areaCentroide(recorte(pol, m)).A < objetivo) lo = m; else hi = m; }
      const c = (lo + hi) / 2, sub = recorte(pol, c), ac = areaCentroide(sub);
      return { pol, c, sub, B: [ac.x, ac.y], GZ: -ac.x, rot };
    }
    return { estado };
  })();
  MF.flotacion = Flot;
  (function () {
    const sc = $('sim-flotacion'); if (!sc) return;
    const sw = deslizador('fl-w', 'flo-w', x => fmt(x, 2) + ' m');
    const ss = deslizador('fl-s', 'flo-s', x => fmt(x, 2));
    const st = deslizador('fl-t', 'flo-t', x => x + '°');
    const lec = $('fl-lectura');
    const lz = MF.lienzo(sc.querySelector('.lienzo'), (ctx, W, H, col) => {
      const w = sw.v(), s = ss.v(), th = st.v() * PI / 180, h = 1;
      const e = Flot.estado(w, h, s, th);
      const Hs = H * 0.55, sca = Math.min((W - 40) / 3.4, (Hs - 30) / 2.2), cx = W / 2, cy = Hs / 2 + 10;
      const T = p => [cx + p[0] * sca, cy - (p[1] - e.c) * sca * 1 - 0];
      const Tw = p => [cx + p[0] * sca, cy - (p[1] - e.c) * sca];
      // agua
      const yw = Tw([0, e.c])[1];
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.12; ctx.fillRect(10, yw, W - 20, Hs - yw); ctx.globalAlpha = 1;
      curva(ctx, [[10, yw], [W - 10, yw]], col.acc, 1.5);
      // bloque
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.3; ctx.beginPath(); e.pol.forEach((p, i) => { const q = Tw(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.stroke();
      const Gp = Tw([0, 0]), Bp = Tw(e.B);
      // eje del cuerpo
      const ax1 = Tw(e.rot([0, -h / 2])), ax2 = Tw(e.rot([0, h / 2 + 0.6]));
      curva(ctx, [ax1, ax2], col['ink-2'], 1, [4, 4]);
      flecha(ctx, Bp[0], Bp[1], Bp[0], Bp[1] - 60, col.warn, 2);
      flecha(ctx, Gp[0], Gp[1], Gp[0], Gp[1] + 60, col.ink, 2);
      punto(ctx, Gp[0], Gp[1], col.ink, 5); texto(ctx, 'G', Gp[0] - 16, Gp[1] - 6, col.ink);
      punto(ctx, Bp[0], Bp[1], col.acc, 5); texto(ctx, 'B', Bp[0] + 8, Bp[1] + 16, col.acc);
      const d = s * h, BM = w * w / (12 * d), GM = BM - (h - d) / 2;
      if (th > 0.01) { const Mb = e.rot([0, -h / 2 + d / 2 + BM]), Mp = Tw(Mb); if (Mp[1] > 4 && Mp[1] < Hs) { punto(ctx, Mp[0], Mp[1], col.eq, 4); texto(ctx, 'M', Mp[0] + 8, Mp[1] - 4, col.eq); } }
      // curva GZ
      const X0 = 60, X1 = W - 20, Y0 = Hs + 20, Y1 = H - 30;
      marco(ctx, X0, Y0, X1, Y1, col);
      const datos = []; let mx = 0.05;
      for (let k = 0; k <= 90; k++) { const g = Flot.estado(w, h, s, k * PI / 180).GZ; datos.push(g); mx = Math.max(mx, Math.abs(g)); }
      const xf = k => X0 + (X1 - X0) * k / 90, yf = g => (Y0 + Y1) / 2 - g / mx * (Y1 - Y0) / 2 * 0.9;
      curva(ctx, [[X0, yf(0)], [X1, yf(0)]], col.line, 1);
      curva(ctx, datos.map((g, k) => [xf(k), yf(g)]), col.acc, 2.2);
      curva(ctx, [[xf(0), yf(0)], [xf(20), yf(GM * 20 * PI / 180)]], col.eq, 1.2, [5, 4]);
      punto(ctx, xf(st.v()), yf(e.GZ), col.warn, 4.5);
      ctx.font = chica; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center';
      for (let k = 0; k <= 90; k += 15) ctx.fillText(k + '°', xf(k), Y1 + 15);
      texto(ctx, 'GZ', X0 - 8, Y0 + 12, col['ink-2'], 'right', chica);
      texto(ctx, '+' + fmt(mx, 2) + ' m', X0 - 8, Y0 + 28, col['ink-2'], 'right', chica);
      texto(ctx, 'GM·θ', xf(20) + 4, yf(GM * 20 * PI / 180) - 4, col.eq, 'left', chica);
      // equilibrio: primer cero con pendiente negativa
      let eq = null; for (let k = 1; k <= 90; k++) if (datos[k - 1] > 0 && datos[k] <= 0) { eq = k; break; }
      let msg = GM > 0 ? '<b>Estable derecho</b> (GM &gt; 0).' : '<b>Vuelca</b> desde la posición derecha (GM &lt; 0)' + (eq === null ? '.' : ''), eqTxt = '';
      if (GM <= 0) { let k0 = null; for (let k = 1; k <= 90; k++) if (datos[k - 1] < -1e-9 && datos[k] >= -1e-9) { k0 = (k - 1) + (-datos[k - 1]) / (datos[k] - datos[k - 1]); break; } if (k0 !== null) eqTxt = ' y se estabiliza cerca de ' + Math.round(k0) + '°.'; msg += eqTxt; }
      lec.innerHTML = 'Calado $d=' + fmt(d, 3) + '$ m, $\\overline{BM}=' + fmt(BM, 4) + '$ m, $\\overline{GM}=' + fmt(GM, 4) + '$ m.<br>' + msg + '<br>A ' + st.v() + '°: $\\overline{GZ}=' + fmt(e.GZ, 4) + '$ m' + (st.v() > 0 ? ' (' + (e.GZ > 0 ? 'endereza' : 'vuelca') + ').' : '.');
      if (MF.renderFormulas) MF.renderFormulas(lec);
    });
    [sw, ss, st].forEach(x => x.e.addEventListener('input', lz.redibujar));
  })();

  /* ---------- 3) equilibrio relativo ---------- */
  (function () {
    const sc = $('sim-relativo'); if (!sc) return;
    const sm = $('re-m'), sv = $('re-v'), ov = $('reo-v'), lec = $('re-lectura');
    const H0 = 0.4, Hm = 0.6, Lh = 1;
    const val = () => sm.value === 'a' ? 3 * (+sv.value) : 4 * (+sv.value);
    const lz = MF.lienzo(sc.querySelector('.lienzo'), (ctx, W, H, col) => {
      const v = val(); ov.textContent = sm.value === 'a' ? fmt(v, 2) + ' m/s²' : fmt(v, 2) + ' rad/s';
      const sca = Math.min((W - 60) / 2.2, (H - 40) / 0.8), cx = W / 2, yb = H - 25;
      const X = x => cx + x * sca, Y = z => yb - z * sca;
      let zs;
      if (sm.value === 'a') zs = x => H0 - (v / G) * x;
      else { const z0 = H0 - v * v * Lh * Lh / (4 * G); zs = x => z0 + v * v * x * x / (2 * G); }
      const pts = []; for (let k = 0; k <= 100; k++) { const x = -Lh + 2 * Lh * k / 100; pts.push([x, Math.max(0, Math.min(zs(x), Hm + 0.15))]); }
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(X(-Lh), Y(0)); pts.forEach(p => ctx.lineTo(X(p[0]), Y(p[1]))); ctx.lineTo(X(Lh), Y(0)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      curva(ctx, pts.map(p => [X(p[0]), Y(p[1])]), col.acc, 2.2);
      // isobaras cada 1 kPa
      const dz = 1000 / (RHO * G);
      for (let k = 1; k < 8; k++) { const q = []; for (let j = 0; j <= 100; j++) { const x = -Lh + 2 * Lh * j / 100, z = zs(x) - k * dz; if (z > 0 && z < Hm) q.push([X(x), Y(z)]); else if (q.length) break; } if (q.length > 1) curva(ctx, q, col['ink-2'], 1, [3, 3]); }
      // recipiente
      ctx.strokeStyle = col.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(-Lh), Y(Hm)); ctx.lineTo(X(-Lh), Y(0)); ctx.lineTo(X(Lh), Y(0)); ctx.lineTo(X(Lh), Y(Hm)); ctx.stroke();
      curva(ctx, [[X(-Lh), Y(H0)], [X(Lh), Y(H0)]], col.line, 1, [6, 4]);
      if (sm.value === 'a') { flecha(ctx, X(0.3), Y(Hm + 0.1), X(0.7), Y(Hm + 0.1), col.warn, 2); texto(ctx, 'a', X(0.75), Y(Hm + 0.1) + 4, col.warn); }
      else { curva(ctx, [[X(0), Y(-0.02)], [X(0), Y(Hm + 0.12)]], col.warn, 1.2, [6, 4]); texto(ctx, 'Ω', X(0) + 8, Y(Hm + 0.1), col.warn); }
      let txt;
      if (sm.value === 'a') {
        const atr = zs(-Lh), ade = zs(Lh), amax = (Hm - H0) / Lh * G;
        txt = 'Inclinación ' + fmt(Math.atan(v / G) * 180 / PI, 1) + '°; profundidad atrás ' + fmt(atr, 3) + ' m, adelante ' + fmt(ade, 3) + ' m.<br>Presión en el fondo atrás: ' + fmt(RHO * G * Math.min(atr, Hm), 0) + ' Pa.<br>' + (atr > Hm ? '<b>Se derrama</b>: la fórmula supone recipiente lleno sin pérdidas (límite ' + fmt(amax, 2) + ' m/s²).' : 'Sin derrame hasta ' + fmt(amax, 2) + ' m/s².');
      } else {
        const zc = zs(0), zp = zs(Lh), wd = Math.sqrt(4 * G * (Hm - H0)) / Lh, wseco = Math.sqrt(4 * G * H0) / Lh;
        txt = 'Profundidad en el eje ' + fmt(zc, 3) + ' m, en la pared ' + fmt(zp, 3) + ' m (bajó y subió ' + fmt(v * v * Lh * Lh / (4 * G), 3) + ' m).<br>' + (zp > Hm ? '<b>Se derrama</b> desde ' + fmt(wd, 2) + ' rad/s; la figura sigue la fórmula sin derrame.' : 'Sin derrame hasta ' + fmt(wd, 2) + ' rad/s.') + (zc < 0 ? '<br>El fondo queda seco en el centro (desde ' + fmt(wseco, 2) + ' rad/s): la fórmula ya no vale.' : '');
      }
      lec.innerHTML = txt;
    });
    sm.addEventListener('change', lz.redibujar); sv.addEventListener('input', lz.redibujar);
  })();

  /* ---------- 4) atmósfera ---------- */
  (function () {
    const sc = $('sim-atmosfera'); if (!sc) return;
    const sG = deslizador('at-G', 'ato-G', x => fmt(x, 1) + ' K/km');
    const lec = $('at-lectura');
    const T0 = 288, p0 = 101325, Ra = 287, cp = 1004.5, Ga = G / cp; // K/m
    const perfil = Gm => z => { // z en m, Gm en K/m (positivo: T baja)
      const T = T0 - Gm * z;
      if (T <= 0) return { T: NaN, p: NaN };
      const p = Math.abs(Gm) < 1e-9 ? p0 * Math.exp(-G * z / (Ra * T0)) : p0 * Math.pow(T / T0, G / (Ra * Gm));
      return { T, p };
    };
    const lz = MF.lienzo(sc.querySelector('.lienzo'), (ctx, W, H, col) => {
      const Gk = sG.v(), Gm = Gk / 1000;
      const zmax = 15000, X0 = 50, Xm = W / 2 - 10, X2 = W / 2 + 40, X1 = W - 15, Y0 = 15, Y1 = H - 35;
      const yf = z => Y1 - (Y1 - Y0) * z / zmax;
      const Tmin = 140, Tmax = 380, tf = T => X0 + (Xm - X0) * (T - Tmin) / (Tmax - Tmin), pf = p => X2 + (X1 - X2) * p / p0;
      marco(ctx, X0, Y0, Xm, Y1, col); marco(ctx, X2, Y0, X1, Y1, col);
      const mods = [[0, col['ink-2'], [5, 4]], [Ga, col.warn, []], [Gm, col.acc, []]];
      mods.forEach(([g, c, dsh]) => { const f = perfil(g), A = [], B = []; for (let k = 0; k <= 150; k++) { const z = zmax * k / 150, r = f(z); if (!isFinite(r.T)) break; A.push([tf(r.T), yf(z)]); B.push([pf(r.p), yf(z)]); } curva(ctx, A, c, 2, dsh); curva(ctx, B, c, 2, dsh); });
      ctx.font = chica; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right';
      for (let z = 0; z <= 15; z += 5) { ctx.fillText(z + ' km', X0 - 4, yf(z * 1000) + 4); }
      ctx.textAlign = 'center';
      [150, 250, 350].forEach(T => ctx.fillText(T + ' K', tf(T), Y1 + 15));
      [0, 0.5, 1].forEach(q => ctx.fillText(q === 1 ? 'p₀' : fmt(q, 1) + ' p₀', pf(q * p0), Y1 + 15));
      texto(ctx, 'temperatura', (X0 + Xm) / 2, Y1 + 30, col['ink-2'], 'center', chica);
      texto(ctx, 'presión', (X2 + X1) / 2, Y1 + 30, col['ink-2'], 'center', chica);
      const N2 = (G / T0) * (-Gm + Ga);
      let est;
      if (Math.abs(N2) < 2e-6) est = '<b>Neutra</b>: prácticamente la adiabática ($g/c_p=9{,}77$ K/km).';
      else if (N2 > 0) est = '<b>Estable</b>: $N=' + fmt(Math.sqrt(N2), 4) + '$ s⁻¹, período ' + fmt(2 * PI / Math.sqrt(N2), 0) + ' s.';
      else est = '<b>Inestable</b> (convección): crecimiento en $1/|N|=' + fmt(1 / Math.sqrt(-N2), 0) + '$ s.';
      const r5 = perfil(Gm)(5000), r10 = perfil(Gm)(10000);
      lec.innerHTML = 'Cerca del suelo, $N^2=' + fmt(N2 * 1e4, 3) + '\\times10^{-4}$ s⁻². ' + est + '<br>A 5 km: $T=' + fmt(r5.T, 1) + '$ K, $p/p_0=' + fmt(r5.p / p0, 3) + '$. A 10 km: $T=' + fmt(r10.T, 1) + '$ K, $p/p_0=' + fmt(r10.p / p0, 3) + '$.';
      if (MF.renderFormulas) MF.renderFormulas(lec);
    });
    sG.e.addEventListener('input', lz.redibujar);
  })();

  /* ---------- 5) tapón ---------- */
  const tapon = h => h <= 5 / 3 ? (2 / 3) * PI * h * h * (1 - h / 2) : (5 / 9) * PI * (20 / 9 - h); // en unidades de ρgR³, h = H/R
  MF.tapon = tapon;
  (function () {
    const sc = $('sim-tapon'); if (!sc) return;
    const ss = deslizador('tp-s', 'tpo-s', x => fmt(x, 3));
    const lec = $('tp-lectura');
    const lz = MF.lienzo(sc.querySelector('.lienzo'), (ctx, W, H, col) => {
      const s = ss.v(), Wp = (4 / 3) * PI * s;
      const X0 = 55, X1 = W - 15, Y0 = 15, Y1 = H - 35, hm = 3, emin = -1, emax = 1.6;
      const xf = h => X0 + (X1 - X0) * h / hm, yf = e => Y1 - (Y1 - Y0) * (e - emin) / (emax - emin);
      marco(ctx, X0, Y0, X1, Y1, col);
      curva(ctx, [[X0, yf(0)], [X1, yf(0)]], col.line, 1);
      curva(ctx, [[xf(5 / 3), Y0], [xf(5 / 3), Y1]], col.line, 1, [4, 4]);
      texto(ctx, 'cubierto', xf(5 / 3) + 4, Y0 + 12, col['ink-2'], 'left', chica);
      const pts = []; for (let k = 0; k <= 300; k++) { const h = hm * k / 300; pts.push([xf(h), yf(tapon(h))]); }
      ctx.fillStyle = col.warn; ctx.globalAlpha = 0.15; ctx.beginPath(); let dentro = false;
      for (let k = 0; k <= 300; k++) { const h = hm * k / 300, e = tapon(h); if (e > Wp) { if (!dentro) { ctx.moveTo(xf(h), yf(Wp)); dentro = true; } ctx.lineTo(xf(h), yf(e)); } else if (dentro) { ctx.lineTo(xf(h), yf(Wp)); dentro = false; } }
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      curva(ctx, pts, col.acc, 2.2);
      curva(ctx, [[X0, yf(Wp)], [X1, yf(Wp)]], col.warn, 2, [6, 4]);
      ctx.font = chica; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center';
      for (let h = 0; h <= 3; h += 0.5) ctx.fillText(fmt(h, 1) + 'R', xf(h), Y1 + 15);
      texto(ctx, 'altura del agua H', (X0 + X1) / 2, Y1 + 30, col['ink-2'], 'center', chica);
      ctx.textAlign = 'right'; [-1, 0, 1].forEach(e => ctx.fillText(String(e), X0 - 5, yf(e) + 4));
      texto(ctx, 'E/ρgR³', X0 - 5, Y0 + 10, col['ink-2'], 'right', chica);
      // raíces
      const raices = []; let prev = tapon(0) - Wp;
      for (let k = 1; k <= 3000; k++) { const h = hm * k / 3000, v = tapon(h) - Wp; if (prev * v < 0) { let a = h - hm / 3000, b = h; for (let j = 0; j < 50; j++) { const m = (a + b) / 2; if ((tapon(a) - Wp) * (tapon(m) - Wp) <= 0) b = m; else a = m; } raices.push((a + b) / 2); } prev = v; }
      const Emax = 32 * PI / 81;
      lec.innerHTML = 'Peso del tapón: ' + fmt(Wp, 3) + ' ρgR³; empuje máximo ' + fmt(Emax, 3) + ' ρgR³ en $H=4R/3$.<br>' + (raices.length >= 2 ? '<b>Se levanta</b> para $' + fmt(raices[0], 2) + 'R&lt;H&lt;' + fmt(raices[1], 2) + 'R$.' : '<b>No se levanta</b> para ninguna altura: $\\sigma/\\rho&gt;8/27=0{,}296$.');
      if (MF.renderFormulas) MF.renderFormulas(lec);
    });
    ss.e.addEventListener('input', lz.redibujar);
  })();
})();
