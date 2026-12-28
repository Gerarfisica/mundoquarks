/* Clase 15 · simulaciones de ondas de gravedad.
   1) #sim-disp: ω² = (gk + σk³/ρ) tanh kh; c = ω/k, c_g = dω/dk; órbitas con semiejes cosh k(z+h)/sinh kh y sinh k(z+h)/sinh kh (C2–C4, C8).
   2) #sim-paquete: suma de 240 modos con espectro gaussiano alrededor de k₀ = 1 y ω(k) = k^{1/2}, k o k^{3/2} (C5).
   3) #sim-capas: capa ρ₁ de espesor H con superficie libre sobre un fluido profundo ρ₂ (G4, Kundu 7.120–7.124).
   4) #sim-somera: rotura de un dique (G6) y resalto hidráulico (C12). */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const chica = '12px "IBM Plex Sans", system-ui, sans-serif';
  const $ = id => document.getElementById(id);
  const coma = s => String(s).replace('.', ',');
  const f2 = (x, d) => coma(fmt(x, d));
  function curva(ctx, pts, color, ancho, guiones) {
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(guiones || []);
    ctx.beginPath(); let pen = false;
    pts.forEach(p => { if (!p || !isFinite(p[0]) || !isFinite(p[1])) { pen = false; return; } if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; } });
    ctx.stroke(); ctx.setLineDash([]);
  }
  function punto(ctx, x, y, color, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r || 4, 0, 2 * Math.PI); ctx.fill(); }
  function texto(ctx, s, x, y, color, al, f) { ctx.fillStyle = color; ctx.font = f || fuente; ctx.textAlign = al || 'left'; ctx.fillText(s, x, y); }
  function deslizador(id, out, f) { const e = $(id), o = $(out); const v = () => { const x = +e.value; if (o) o.textContent = f(x); return x; }; return { e, v }; }
  /* ejes de un gráfico: devuelve la función de transformación */
  function grafico(ctx, col, X0, X1, Y0, Y1, x0, x1, y0, y1, opc) {
    opc = opc || {};
    const tx = x => X0 + (x - x0) / (x1 - x0) * (X1 - X0), ty = y => Y1 - (y - y0) / (y1 - y0) * (Y1 - Y0);
    ctx.strokeStyle = col.line; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0, Y1); ctx.lineTo(X1, Y1); ctx.stroke();
    (opc.tx || []).forEach(t => { const X = tx(t.v); ctx.beginPath(); ctx.moveTo(X, Y1); ctx.lineTo(X, Y1 + 4); ctx.stroke(); texto(ctx, t.s, X, Y1 + 16, col['ink-2'], 'center', chica); });
    (opc.ty || []).forEach(t => { const Y = ty(t.v); ctx.beginPath(); ctx.moveTo(X0 - 4, Y); ctx.lineTo(X0, Y); ctx.stroke(); texto(ctx, t.s, X0 - 6, Y + 4, col['ink-2'], 'right', chica); });
    if (opc.cero && y0 < 0 && y1 > 0) { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X0, ty(0)); ctx.lineTo(X1, ty(0)); ctx.stroke(); ctx.setLineDash([]); }
    if (opc.ex) texto(ctx, opc.ex, (X0 + X1) / 2, Y1 + 30, col['ink-2'], 'center', chica);
    if (opc.ey) texto(ctx, opc.ey, X0 + 4, Y0 - 6, col['ink-2'], 'left', chica);
    return { tx, ty };
  }
  function marcas(a, b, n) { // marcas "lindas" entre a y b
    const paso0 = (b - a) / (n || 5), e = Math.pow(10, Math.floor(Math.log10(paso0))), m = paso0 / e;
    const paso = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e, out = [];
    for (let v = Math.ceil(a / paso) * paso; v <= b + 1e-9 * paso; v += paso) out.push({ v, s: coma(+v.toPrecision(6)) });
    return out;
  }

  const g = 9.81;
  const largo = m => m >= 1000 ? f2(m / 1000, m >= 1e4 ? 0 : 1) + ' km' : m >= 1 ? f2(m, m >= 100 ? 0 : m >= 10 ? 1 : 2) + ' m' : m >= 0.01 ? f2(m * 100, m >= 0.1 ? 0 : 1) + ' cm' : f2(m * 1000, 1) + ' mm';
  const vel = v => f2(v, v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3) + ' m/s';
  const tiempo = t => t >= 3600 ? f2(t / 3600, 1) + ' h' : t >= 60 ? f2(t / 60, 1) + ' min' : t >= 1 ? f2(t, 2) + ' s' : f2(t * 1000, 0) + ' ms';
  function animador(boton, alPaso) { // botón Reproducir/Pausa con requestAnimationFrame
    let anim = null, ant = null;
    const parar = () => { if (anim) cancelAnimationFrame(anim); anim = null; boton.textContent = 'Reproducir'; };
    boton.addEventListener('click', () => {
      if (anim) { parar(); return; }
      boton.textContent = 'Pausa'; ant = null;
      const paso = ts => { const dt = ant == null ? 0 : Math.min(0.1, (ts - ant) / 1000); ant = ts; if (alPaso(dt) === false) { parar(); return; } anim = requestAnimationFrame(paso); };
      anim = requestAnimationFrame(paso);
    });
    return { parar };
  }

  /* ---------- 1) relación de dispersión y órbitas ---------- */
  (function () {
    const sm = $('sim-disp'); if (!sm) return;
    const sh = deslizador('di-h', 'dio-h', v => largo(Math.pow(10, v)));
    const sl = deslizador('di-l', 'dio-l', v => largo(Math.pow(10, v)));
    const cs = $('di-s'), lec = $('di-lectura');
    const sr = 0.074 / 1000;
    const disp = (k, h, s) => { // ω y c_g
      const th = Math.tanh(k * h), sech2 = k * h > 30 ? 0 : 1 / Math.pow(Math.cosh(k * h), 2);
      const w2 = (g * k + s * k * k * k) * th, w = Math.sqrt(w2);
      const cg = ((g + 3 * s * k * k) * th + (g * k + s * k * k * k) * h * sech2) / (2 * w);
      return { w, c: w / k, cg };
    };
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const h = Math.pow(10, sh.v()), lam = Math.pow(10, sl.v()), s = cs.checked ? sr : 0;
      const ancho = W >= 560;
      const gX1 = ancho ? Math.round(W * 0.62) : W - 14, gY1 = ancho ? H - 44 : Math.round(H * 0.58) - 30;
      const lmin = -3, lmax = 5, ymin = -1.6, ymax = 2.6;
      const G = grafico(ctx, col, 58, gX1, 22, gY1, lmin, lmax, ymin, ymax, {
        tx: [{ v: -3, s: '1 mm' }, { v: -1, s: '10 cm' }, { v: 1, s: '10 m' }, { v: 3, s: '1 km' }],
        ty: [{ v: -1, s: '0,1' }, { v: 0, s: '1' }, { v: 1, s: '10' }, { v: 2, s: '100' }], ex: 'longitud de onda λ', ey: 'velocidad (m/s)'
      });
      const P = (l, v) => [G.tx(l), G.ty(Math.log10(v))];
      const pc = [], pg = [], pd = [];
      for (let i = 0; i <= 400; i++) {
        const l = lmin + (lmax - lmin) * i / 400, L = Math.pow(10, l), k = 2 * Math.PI / L, d = disp(k, h, s);
        pc.push(P(l, d.c)); pg.push(P(l, d.cg));
        const cd = Math.sqrt(g / k); if (Math.log10(cd) < ymax) pd.push(P(l, cd));
      }
      ctx.save(); ctx.beginPath(); ctx.rect(58, 22, gX1 - 58, gY1 - 22); ctx.clip();
      curva(ctx, pd, col['ink-2'], 1, [2, 4]);
      const ys = G.ty(Math.log10(Math.sqrt(g * h)));
      ctx.strokeStyle = col['ink-2']; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(58, ys); ctx.lineTo(gX1, ys); ctx.stroke(); ctx.setLineDash([]);
      curva(ctx, pg, col.eq, 2, [6, 4]);
      curva(ctx, pc, col.acc, 2.4);
      ctx.restore();
      texto(ctx, '√(gh)', gX1 - 4, ys - 6, col['ink-2'], 'right', chica);
      texto(ctx, 'c', G.tx(lmin) + 8, 40, col.acc, 'left'); texto(ctx, 'c_g (a trazos)', G.tx(lmin) + 24, 40, col.eq, 'left', chica);
      const k = 2 * Math.PI / lam, d = disp(k, h, s), lx = Math.log10(lam);
      ctx.strokeStyle = col.warn; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(G.tx(lx), 22); ctx.lineTo(G.tx(lx), gY1); ctx.stroke(); ctx.globalAlpha = 1;
      punto(ctx, ...P(lx, d.c), col.warn, 4.5); punto(ctx, ...P(lx, d.cg), col.warn, 3.5);
      /* órbitas */
      const oX0 = ancho ? gX1 + 34 : 20, oX1 = W - 14, oY0 = ancho ? 30 : gY1 + 46, oY1 = H - 16;
      const kh = k * h, D = Math.min(h, lam);
      const zs = [0, 0.25, 0.5, 0.75, 1].map(f => -f * D);
      const semi = z => kh > 18 ? [Math.exp(k * z), Math.exp(k * z)] : [Math.cosh(k * (z + h)) / Math.sinh(kh), Math.sinh(k * (z + h)) / Math.sinh(kh)];
      const a0 = semi(0)[0], ty = z => oY0 + 18 + (-z / D) * (oY1 - oY0 - 30);
      const rmax = Math.min((oX1 - oX0) / 2 - 10, (oY1 - oY0) / 11);
      const cx = (oX0 + oX1) / 2;
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.07; ctx.fillRect(oX0, ty(0), oX1 - oX0, ty(-D) - ty(0)); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(oX0, ty(0)); ctx.lineTo(oX1, ty(0)); ctx.stroke();
      if (h <= lam) { ctx.strokeStyle = col.ink; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(oX0, ty(-h)); ctx.lineTo(oX1, ty(-h)); ctx.stroke(); texto(ctx, 'fondo', oX1, ty(-h) + 14, col['ink-2'], 'right', chica); }
      else texto(ctx, 'fondo a ' + largo(h) + ' (fuera de escala)', oX1, ty(-D) + 14, col['ink-2'], 'right', chica);
      zs.forEach(z => {
        const [A, B] = semi(z); const rx = rmax * A / a0, ry = rmax * B / a0;
        ctx.strokeStyle = col.ink; ctx.lineWidth = 1.4; ctx.beginPath();
        if (ry < 0.6) { ctx.moveTo(cx - rx, ty(z)); ctx.lineTo(cx + rx, ty(z)); } else ctx.ellipse(cx, ty(z), Math.max(rx, 0.5), ry, 0, 0, 2 * Math.PI);
        ctx.stroke();
        texto(ctx, z === 0 ? 'z = 0' : 'z = −' + largo(-z), oX0, ty(z) - 4, col['ink-2'], 'left', chica);
      });
      texto(ctx, 'órbitas (escala de la profundidad: ' + largo(D) + ')', (oX0 + oX1) / 2, oY0 + 4, col['ink-2'], 'center', chica);
      const reg = kh > 1.75 ? 'aguas profundas' : kh < 0.44 ? 'aguas poco profundas' : 'régimen intermedio';
      const rq = s * k * k / g, capi = s > 0 ? (rq > 1.15 ? ' Domina la tensión superficial (σk²/ρg = ' + f2(rq, 2) + ').' : rq < 0.87 ? ' Domina la gravedad (σk²/ρg = ' + f2(rq, 2) + ').' : ' Gravedad y tensión superficial comparables (σk²/ρg = ' + f2(rq, 2) + ').') : '';
      lec.innerHTML = 'k = ' + f2(k, k < 0.1 ? 5 : 3) + ' m⁻¹, kh = ' + f2(kh, kh < 10 ? 3 : 0) + ': ' + reg + '.' + capi + '<br>' +
        'c = ' + vel(d.c) + ', c_g = ' + vel(d.cg) + ', c_g/c = ' + f2(d.cg / d.c, 3) + ', T = ' + tiempo(2 * Math.PI / d.w) + '.<br>' +
        'Velocidad horizontal en el fondo / en la superficie: ' + (kh > 18 ? '≈ 0' : f2(1 / Math.cosh(kh), 3)) + '.';
    });
    [sh.e, sl.e].forEach(e => e.addEventListener('input', lz.redibujar)); cs.addEventListener('change', lz.redibujar);
  })();

  /* ---------- 2) paquete de ondas ---------- */
  (function () {
    const sm = $('sim-paquete'); if (!sm) return;
    const st = deslizador('pq-t', 'pqo-t', v => f2(v, 1));
    const sel = $('pq-m'), lec = $('pq-lectura'), bPlay = $('pq-play');
    const N = 240, k0 = 1, dk = 0.2, kk = [], A = [];
    for (let j = 0; j < N; j++) { const k = k0 - 4 * dk + 8 * dk * j / (N - 1); kk.push(k); A.push(Math.exp(-0.5 * Math.pow((k - k0) / dk, 2))); }
    const S0 = A.reduce((a, b) => a + b, 0);
    const medios = { prof: { w: k => Math.sqrt(k), cg: 0.5 }, som: { w: k => k, cg: 1 }, cap: { w: k => Math.pow(k, 1.5), cg: 1.5 } };
    const xmin = -20, xmax = 170, nx = 720;
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const t = st.v(), m = medios[sel.value], ww = kk.map(m.w);
      const G = grafico(ctx, col, 20, W - 14, 30, H - 40, xmin, xmax, -1.25, 1.25, { tx: marcas(xmin, xmax, 6).filter(q => q.v >= 0), ex: 'x (unidades de 1/k₀)', cero: true });
      const re = [], env = [];
      for (let i = 0; i <= nx; i++) {
        const x = xmin + (xmax - xmin) * i / nx; let sr = 0, si = 0;
        for (let j = 0; j < N; j++) { const f = kk[j] * x - ww[j] * t; sr += A[j] * Math.cos(f); si += A[j] * Math.sin(f); }
        re.push([x, sr / S0]); env.push([x, Math.hypot(sr, si) / S0]);
      }
      curva(ctx, env.map(p => [G.tx(p[0]), G.ty(p[1])]), col['ink-2'], 1.1, [5, 4]);
      curva(ctx, env.map(p => [G.tx(p[0]), G.ty(-p[1])]), col['ink-2'], 1.1, [5, 4]);
      curva(ctx, re.map(p => [G.tx(p[0]), G.ty(p[1])]), col.acc, 1.8);
      let im = 0; env.forEach((p, i) => { if (p[1] > env[im][1]) im = i; });
      const xg = env[im][0], amax = env[im][1];
      let i1 = im, i2 = im; while (i1 > 0 && env[i1][1] > amax / 2) i1--; while (i2 < nx && env[i2][1] > amax / 2) i2++;
      const ancho = env[i2][0] - env[i1][0];
      ctx.strokeStyle = col.eq; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(G.tx(xg), G.ty(1.2)); ctx.lineTo(G.tx(xg), G.ty(-1.2)); ctx.stroke();
      const xc = t; // cresta que estaba en x = 0: viaja con c = ω(k₀)/k₀ = 1
      if (xc <= xmax) { let sr = 0; for (let j = 0; j < N; j++) sr += A[j] * Math.cos(kk[j] * xc - ww[j] * t); punto(ctx, G.tx(xc), G.ty(sr / S0), col.warn, 5); }
      texto(ctx, 'centro del grupo', G.tx(xg) + 6, G.ty(1.15), col.eq, 'left', chica);
      lec.innerHTML = 'c = ω(k₀)/k₀ = 1; c_g teórica = ' + f2(m.cg, 1) + '.<br>' +
        (t > 2 ? 'Centro del grupo en x = ' + f2(xg, 1) + ': c_g medida = ' + f2(xg / t, 2) + '. ' : 'Avanzá el tiempo para medir c_g. ') +
        'Ancho de la envolvente (a media altura): ' + f2(ancho, 1) + ' (al comienzo, ' + f2(2.355 / dk, 1) + ').';
    });
    st.e.addEventListener('input', lz.redibujar); sel.addEventListener('change', lz.redibujar);
    animador(bPlay, dt => { if (+st.e.value >= 100) { if (dt === 0) { st.e.value = 0; } else return false; } st.e.value = Math.min(100, +st.e.value + dt * 10); st.v(); lz.redibujar(); });
  })();

  /* ---------- 3) superficie libre sobre una interfaz ---------- */
  (function () {
    const sm = $('sim-capas'); if (!sm) return;
    const sh = deslizador('ca-h', 'cao-h', v => f2(v, 1));
    const sd = deslizador('ca-d', 'cao-d', v => f2(Math.pow(10, v), 4));
    const sl = deslizador('ca-l', 'cao-l', v => f2(Math.pow(10, v), Math.pow(10, v) < 10 ? 2 : 1));
    const sel = $('ca-m'), lec = $('ca-lectura'), bPlay = $('ca-play');
    const r1 = 1000; let fase = 0;
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const Hc = sh.v(), D = Math.pow(10, sd.v()), lam = Math.pow(10, sl.v()), r2 = r1 * (1 + D), k = 2 * Math.PI / lam, kH = k * Hc;
      const wi2 = g * k * (r2 - r1) * Math.tanh(kH) / (r2 + r1 * Math.tanh(kH)), ws2 = g * k;
      const interno = sel.value === 'int';
      const w = Math.sqrt(interno ? wi2 : ws2);
      const razon = interno ? -(r2 - r1) / r1 * Math.exp(-kH) : Math.exp(kH); // ζ_sup / ζ_int
      const Am = 34, aSup = Math.abs(razon) >= 1 ? Am : Am * Math.abs(razon), aInt = Math.abs(razon) >= 1 ? Am / Math.abs(razon) : Am;
      const sgn = Math.sign(razon);
      const X0 = 16, X1 = W - 16, ySup = 70, yInt = Math.round(H * 0.55), yb = H - 14;
      const f = x => Math.cos(2 * Math.PI * 2 * (x - X0) / (X1 - X0) - fase);
      const ptsS = [], ptsI = [];
      for (let i = 0; i <= 300; i++) { const x = X0 + (X1 - X0) * i / 300; ptsS.push([x, ySup - sgn * aSup * f(x)]); ptsI.push([x, yInt - aInt * f(x)]); }
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.06; ctx.beginPath(); ptsS.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ptsI.slice().reverse().forEach(p => ctx.lineTo(...p)); ctx.fill();
      ctx.globalAlpha = 0.16; ctx.beginPath(); ptsI.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.lineTo(X1, yb); ctx.lineTo(X0, yb); ctx.fill(); ctx.globalAlpha = 1;
      curva(ctx, ptsS, col.acc, 2.4); curva(ctx, ptsI, col.eq, 2.4);
      texto(ctx, 'superficie', X1, ySup + 24, col.acc, 'right', chica); texto(ctx, 'interfaz', X1, yInt - 40, col.eq, 'right', chica);
      texto(ctx, 'ρ₁ = 1000 kg/m³, H = ' + f2(Hc, 1) + ' m', X0, (ySup + yInt) / 2 + 4, col['ink-2'], 'left', chica);
      texto(ctx, 'ρ₂ = ' + f2(r2, 1) + ' kg/m³ (profundo)', X0, yb - 6, col['ink-2'], 'left', chica);
      texto(ctx, 'dos longitudes de onda (' + f2(2 * lam, 1) + ' m); alturas fuera de escala', (X0 + X1) / 2, 22, col['ink-2'], 'center', chica);
      const gp = g * (r2 - r1) / r2;
      lec.innerHTML = 'kH = ' + f2(kH, 3) + '. Modo ' + (interno ? 'interno' : 'superficial') + ': ω = ' + f2(w, 4) + ' s⁻¹, c = ' + vel(w / k) + ', T = ' + tiempo(2 * Math.PI / w) + '.<br>' +
        'ζ_sup/ζ_int = ' + (Math.abs(razon) < 0.1 ? f2(razon, 5) : f2(razon, 3)) + (interno ? ' (contrafase)' : ' (en fase)') + '.<br>' +
        'Referencias: modo superficial c = ' + vel(Math.sqrt(ws2) / k) + '; modo interno c = ' + vel(Math.sqrt(wi2) / k) + '; ondas largas √(g′H) = ' + vel(Math.sqrt(gp * Hc)) + ' (g′ = ' + f2(gp, 4) + ' m/s²).';
    });
    [sh.e, sd.e, sl.e].forEach(e => e.addEventListener('input', lz.redibujar)); sel.addEventListener('change', lz.redibujar);
    animador(bPlay, dt => { fase += dt * 2.5; lz.redibujar(); });
  })();

  /* ---------- 4) dique y resalto ---------- */
  (function () {
    const sm = $('sim-somera'); if (!sm) return;
    const sel = $('so-m'), lec = $('so-lectura'), bPlay = $('so-play'), e = $('so-t'), o = $('soo-t');
    const h0 = 1, c0 = Math.sqrt(g * h0);
    const F1de = v => 0.5 + 0.475 * v;
    const esDique = () => sel.value === 'dique';
    const salida = () => { o.textContent = esDique() ? 't = ' + f2(+e.value, 2) + ' s' : 'F₁ = ' + f2(F1de(+e.value), 2); };
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      salida();
      if (esDique()) {
        const t = Math.max(+e.value, 1e-6), xmin = -70, xmax = 130;
        const hx = x => x <= -c0 * t ? h0 : x >= 2 * c0 * t ? 0 : Math.pow(2 * c0 - x / t, 2) / (9 * g);
        const ux = x => x <= -c0 * t ? 0 : x >= 2 * c0 * t ? NaN : 2 / 3 * (c0 + x / t);
        const yMid = Math.round(H * 0.56);
        const G = grafico(ctx, col, 52, W - 14, 22, yMid - 22, xmin, xmax, 0, 1.15, { ty: [{ v: 0, s: '0' }, { v: 0.5, s: '0,5' }, { v: 1, s: '1' }], ey: 'h (m)' });
        const pts = []; for (let i = 0; i <= 500; i++) { const x = xmin + (xmax - xmin) * i / 500; pts.push([G.tx(x), G.ty(hx(x))]); }
        ctx.fillStyle = col.acc; ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.moveTo(G.tx(xmin), G.ty(0)); pts.forEach(p => ctx.lineTo(...p)); ctx.lineTo(G.tx(xmax), G.ty(0)); ctx.fill(); ctx.globalAlpha = 1;
        curva(ctx, pts, col.acc, 2.2);
        ctx.strokeStyle = col['ink-2']; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(G.tx(0), 22); ctx.lineTo(G.tx(0), H - 40); ctx.stroke(); ctx.setLineDash([]);
        punto(ctx, G.tx(0), G.ty(4 / 9), col.warn, 4);
        const U = grafico(ctx, col, 52, W - 14, yMid + 6, H - 40, xmin, xmax, 0, 7, { tx: marcas(xmin, xmax, 6), ty: [{ v: 0, s: '0' }, { v: 3, s: '3' }, { v: 6, s: '6' }], ex: 'x (m)', ey: 'u (m/s)' });
        const pu = []; for (let i = 0; i <= 500; i++) { const x = xmin + (xmax - xmin) * i / 500; pu.push([U.tx(x), U.ty(ux(x))]); }
        curva(ctx, pu, col.eq, 2);
        lec.innerHTML = 'c₀ = √(gh₀) = ' + vel(c0) + '. Perturbación hacia atrás en x = −c₀t = ' + f2(-c0 * t, 1) + ' m; frente en x = 2c₀t = ' + f2(2 * c0 * t, 1) + ' m.<br>' +
          'En x = 0: h = 4h₀/9 = 0,444 m, u = 2c₀/3 = ' + vel(2 * c0 / 3) + ', caudal hu = ' + f2(8 / 27 * c0 * h0, 3) + ' m²/s (constante).';
      } else {
        const F1 = F1de(+e.value);
        const G = grafico(ctx, col, 52, W - 14, Math.round(H * 0.52), H - 40, 0.5, 10, 0, 1, { tx: [1, 2, 4, 6, 8, 10].map(v => ({ v, s: String(v) })), ty: [{ v: 0, s: '0' }, { v: 0.5, s: '50 %' }, { v: 1, s: '100 %' }], ex: 'F₁', ey: 'energía disipada / energía de entrada' });
        const r = F => 0.5 * (-1 + Math.sqrt(1 + 8 * F * F)), perd = F => F <= 1 ? NaN : Math.pow(r(F) - 1, 3) / (4 * r(F)) / (1 + F * F / 2);
        const pc = []; for (let i = 0; i <= 300; i++) { const F = 0.5 + 9.5 * i / 300; pc.push([G.tx(F), G.ty(perd(F))]); }
        curva(ctx, pc, col.acc, 2.2);
        if (F1 > 1) punto(ctx, G.tx(F1), G.ty(perd(F1)), col.warn, 4.5);
        // esquema
        const yb = Math.round(H * 0.44), X0 = 52, X1 = W - 14, xj = (X0 + X1) / 2, esc = (yb - 30) / 14;
        const h1 = esc * 1, h2 = F1 > 1 ? esc * r(F1) : h1;
        ctx.fillStyle = col.acc; ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.moveTo(X0, yb); ctx.lineTo(X0, yb - h1); ctx.lineTo(xj - 8, yb - h1); ctx.lineTo(xj + 8, yb - h2); ctx.lineTo(X1, yb - h2); ctx.lineTo(X1, yb); ctx.fill(); ctx.globalAlpha = 1;
        curva(ctx, [[X0, yb - h1], [xj - 8, yb - h1], [xj + 8, yb - h2], [X1, yb - h2]], col.acc, 2.2);
        ctx.strokeStyle = col.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0, yb); ctx.lineTo(X1, yb); ctx.stroke();
        texto(ctx, 'h₁', X0 + 4, yb - h1 - 6, col['ink-2'], 'left', chica);
        if (F1 > 1) {
          texto(ctx, 'h₂ = ' + f2(r(F1), 2) + ' h₁', X1, yb - h2 - 6, col['ink-2'], 'right', chica);
          const F2 = F1 / Math.pow(r(F1), 1.5);
          lec.innerHTML = 'h₂/h₁ = ½(−1 + √(1 + 8F₁²)) = ' + f2(r(F1), 3) + ', u₂/u₁ = ' + f2(1 / r(F1), 3) + ', F₂ = ' + f2(F2, 3) + '.<br>' +
            'Pérdida de carga (h₂ − h₁)³/(4h₁h₂) = ' + f2(Math.pow(r(F1) - 1, 3) / (4 * r(F1)), 3) + ' h₁: ' + f2(100 * perd(F1), 1) + ' % de la energía por unidad de peso que entra.';
        } else lec.innerHTML = 'Con F₁ ≤ 1 no hay resalto: el salto conservaría impulso pero crearía energía (C12).';
      }
    });
    e.addEventListener('input', lz.redibujar);
    sel.addEventListener('change', () => { e.value = esDique() ? 5 : 14; lz.redibujar(); });
    animador(bPlay, dt => { if (+e.value >= 20) { if (dt === 0) e.value = 0; else return false; } e.value = Math.min(20, +e.value + dt * (esDique() ? 2 : 1.5)); lz.redibujar(); });
  })();
})();
