/* Clase 13 · simulaciones de difusión de vorticidad y capa límite.
   1) #sim-stokes: primer problema de Stokes, u = U erfc(y/2√(νt)) y ω, en variables dimensionales o de semejanza.
   2) #sim-vortice: vórtice de Lamb-Oseen, v_θ = Γ0/(2πr)(1 − e^{−r²/4νt}) y ω_z = Γ0/(4πνt) e^{−r²/4νt}.
   3) #sim-blasius: capa límite de Blasius, 2f''' + f f'' = 0 integrada por tiro (RK4); espesores y fricción.
   4) #sim-singular: problema modelo ε y'' + y' = a, y(0) = 0, y(1) = 1 (teórica 14-11): exacta, exterior e interior.
   5) #sim-espectro: espectro turbulento ilustrativo con rango inercial K^{-5/3} y l/ℓ_K = Re^{3/4}. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt, PI = Math.PI;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const chica = '12px "IBM Plex Sans", system-ui, sans-serif';
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const sup = s => String(s).split('').map(c => SUP[c] || c).join('');
  function sci(x, d) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -2 && e <= 3) return fmt(x, Math.max(0, (d == null ? 3 : d) - Math.max(0, e)));
    const m = x / Math.pow(10, e);
    return fmt(m, d == null ? 2 : d) + '×10' + sup(e);
  }
  function curva(ctx, pts, color, ancho, guiones) {
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(guiones || []);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
  }
  /* erfc con aproximación de Chebyshev (Numerical Recipes, error relativo < 1,2e-7) */
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  /* ejes lineales con marcas */
  function ejes(ctx, box, xr, yr, col, tx, ty, xt, yt) {
    const [X0, Y0, X1, Y1] = box;
    const X = v => X0 + (X1 - X0) * (v - xr[0]) / (xr[1] - xr[0]);
    const Y = v => Y1 - (Y1 - Y0) * (v - yr[0]) / (yr[1] - yr[0]);
    ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    ctx.font = chica; ctx.fillStyle = col['ink-2'];
    ctx.textAlign = 'center'; (xt || []).forEach(([v, s]) => { ctx.fillText(s, X(v), Y1 + 15); });
    ctx.textAlign = 'right'; (yt || []).forEach(([v, s]) => { ctx.fillText(s, X0 - 5, Y(v) + 4); });
    ctx.textAlign = 'center'; ctx.fillText(tx, (X0 + X1) / 2, Y1 + 31);
    ctx.save(); ctx.translate(X0 - 40, (Y0 + Y1) / 2); ctx.rotate(-PI / 2); ctx.fillText(ty, 0, 0); ctx.restore();
    ctx.textAlign = 'left';
    return { X, Y };
  }
  function marcas(max, n) {
    const paso = Math.pow(10, Math.floor(Math.log10(max / n)));
    const m = [1, 2, 2.5, 5, 10].map(k => k * paso).find(p => max / p <= n) || paso * 10;
    const r = []; for (let v = 0; v <= max * 1.0001; v += m) r.push(+v.toPrecision(6));
    return r;
  }
  const num = (v, d) => v === 0 ? '0' : fmt(v, d).replace('.', ',');

  /* ---------- 1. Placa que arranca ---------- */
  const K1 = document.getElementById('sim-stokes');
  if (K1) {
    const q = s => K1.querySelector(s);
    const FL = { agua: [1000, 1e-6], aire: [1.2, 1.5e-5], aceite: [900, 1e-4] };
    const ctl = { f: q('#st-fl'), t: q('#st-t') }, sal = q('#sto-t'), lect = q('#st-lectura'), btn = q('#st-sem');
    const U = 0.1; let sem = false;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const [rho, nu] = FL[ctl.f.value], t = Math.pow(10, +ctl.t.value), s = Math.sqrt(nu * t);
      const box = [70, 22, W - 20, H - 46];
      const wref = U / Math.sqrt(PI * nu * 1), w0 = U / Math.sqrt(PI * nu * t);
      if (!sem) {
        const ymax = 0.04;
        const { X, Y } = ejes(ctx, box, [0, 1], [0, ymax], col, 'u/U (celeste) · ω/ω₀(t = 1 s) (naranja)', 'y (cm)',
          [[0, '0'], [0.5, '0,5'], [1, '1']], [0, 0.01, 0.02, 0.03, 0.04].map(v => [v, String(v * 100)]));
        ctx.save(); ctx.beginPath(); ctx.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]); ctx.clip();
        const pu = [], pw = [];
        for (let i = 0; i <= 300; i++) { const y = ymax * i / 300; pu.push([X(erfc(y / (2 * s))), Y(y)]); pw.push([X(Math.min(1.02, w0 * Math.exp(-y * y / (4 * nu * t)) / wref)), Y(y)]); }
        curva(ctx, pw, col.warn, 1.8); curva(ctx, pu, col.acc, 2.4);
        const d99 = 3.6428 * s;
        if (d99 < ymax) { curva(ctx, [[X(0), Y(d99)], [X(1), Y(d99)]], col['ink-2'], 1, [4, 4]); ctx.font = chica; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right'; ctx.fillText('δ₉₉', X(1) - 4, Y(d99) - 5); ctx.textAlign = 'left'; }
        ctx.restore();
        if (w0 / wref > 1.02) { ctx.font = chica; ctx.fillStyle = col.warn; ctx.fillText('ω fuera de escala cerca de la placa', box[0] + 8, box[1] + 16); }
      } else {
        const { X, Y } = ejes(ctx, box, [0, 1], [0, 2.5], col, 'u/U', 'η = y/(2√(νt))',
          [[0, '0'], [0.5, '0,5'], [1, '1']], [0, 0.5, 1, 1.5, 2, 2.5].map(v => [v, num(v, 1)]));
        const pu = []; for (let i = 0; i <= 250; i++) { const e = 2.5 * i / 250; pu.push([X(erfc(e)), Y(e)]); }
        curva(ctx, pu, col.acc, 2.4);
        curva(ctx, [[X(0), Y(1.8214)], [X(1), Y(1.8214)]], col['ink-2'], 1, [4, 4]);
        ctx.font = chica; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right'; ctx.fillText('η = 1,82 (u = 0,01 U)', X(1) - 4, Y(1.8214) - 5); ctx.textAlign = 'left';
        ctx.fillStyle = col.ink; ctx.font = fuente; ctx.fillText('la misma curva para todo t y todo ν', box[0] + 10, box[1] + 18);
      }
      if (lect) {
        const mu = rho * nu;
        lect.textContent = 'ν = ' + sci(nu, 2) + ' m²/s, U = 0,1 m/s, t = ' + sci(t, 3) + ' s' +
          '\n√(νt) = ' + sci(s * 1000, 3) + ' mm,  δ₉₉ = 3,64√(νt) = ' + sci(3.6428 * s * 1000, 3) + ' mm' +
          '\nω en la pared = U/√(πνt) = ' + sci(w0, 3) + ' 1/s' +
          '\n|τ₀| = μU/√(πνt) = ' + sci(mu * w0, 3) + ' Pa';
      }
    });
    function act() { sal.textContent = sci(Math.pow(10, +ctl.t.value), 3) + ' s'; dib.redibujar(); }
    ctl.t.addEventListener('input', act); ctl.f.addEventListener('change', act);
    btn.addEventListener('click', () => { sem = !sem; btn.textContent = sem ? 'Ver en variables dimensionales' : 'Ver en variable de semejanza'; dib.redibujar(); });
    act();
  }

  /* ---------- 2. Vórtice de Lamb-Oseen ---------- */
  const K2 = document.getElementById('sim-vortice');
  if (K2) {
    const q = s => K2.querySelector(s);
    const ctl = { t: q('#vo-t'), nu: q('#vo-nu') }, sal = q('#voo-t'), lect = q('#vo-lectura');
    const G = 1e-3;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const t = Math.pow(10, +ctl.t.value), nu = +ctl.nu.value, s = Math.sqrt(nu * t);
      const rmx = 2.2418 * s, vmx = 0.319086 * G / (2 * PI * s), Om = G / (8 * PI * nu * t), w0 = G / (4 * PI * nu * t);
      const R = 4 * rmx, rmk = marcas(R * 100, 5);
      const h1 = (H - 40) * 0.58;
      const b1 = [70, 18, W - 20, 18 + h1 - 34], b2 = [70, 18 + h1 + 6, W - 20, H - 42];
      const vtop = 1.6 * vmx;
      const e1 = ejes(ctx, b1, [0, R], [0, vtop], col, '', 'v_θ (mm/s)', [], marcas(vtop * 1000, 4).map(v => [v / 1000, num(v, v < 1 ? 2 : 1)]));
      ctx.save(); ctx.beginPath(); ctx.rect(b1[0], b1[1], b1[2] - b1[0], b1[3] - b1[1]); ctx.clip();
      const pv = [], pi = [];
      for (let i = 1; i <= 300; i++) { const r = R * i / 300; pv.push([e1.X(r), e1.Y(G / (2 * PI * r) * (1 - Math.exp(-r * r / (4 * nu * t))))]); pi.push([e1.X(r), e1.Y(G / (2 * PI * r))]); }
      curva(ctx, pi, col['ink-2'], 1.4, [6, 4]);
      curva(ctx, [[e1.X(0), e1.Y(0)], [e1.X(R), e1.Y(Om * R)]], col.eq, 1.6, [3, 4]);
      curva(ctx, [[e1.X(0), e1.Y(0)]].concat(pv), col.acc, 2.4);
      ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(e1.X(rmx), e1.Y(vmx), 4, 0, 2 * PI); ctx.fill();
      ctx.restore();
      const e2 = ejes(ctx, b2, [0, R], [0, 1.1 * w0], col, 'r (cm)', 'ω_z (1/s)', rmk.map(v => [v / 100, num(v, v < 1 ? 1 : 0)]), [[0, '0'], [w0, sci(w0, 2)]]);
      const pw = []; for (let i = 0; i <= 300; i++) { const r = R * i / 300; pw.push([e2.X(r), e2.Y(w0 * Math.exp(-r * r / (4 * nu * t)))]); }
      curva(ctx, pw, col.warn, 2.2);
      if (lect) {
        lect.textContent = 'Γ₀ = 10⁻³ m²/s, ν = ' + sci(nu, 2) + ' m²/s, t = ' + sci(t, 3) + ' s' +
          '\nr_max = 2,24√(νt) = ' + sci(rmx * 100, 3) + ' cm,  v_max = ' + sci(vmx * 1000, 3) + ' mm/s' +
          '\nnúcleo: Ω = Γ₀/(8πνt) = ' + sci(Om, 3) + ' rad/s,  ω_z(0) = 2Ω = ' + sci(w0, 3) + ' 1/s';
      }
    });
    function act() { sal.textContent = sci(Math.pow(10, +ctl.t.value), 3) + ' s'; dib.redibujar(); }
    ctl.t.addEventListener('input', act); ctl.nu.addEventListener('change', act);
    act();
  }

  /* ---------- 3. Blasius ---------- */
  const K3 = document.getElementById('sim-blasius');
  if (K3) {
    const q = s => K3.querySelector(s);
    /* integración: 2f''' + f f'' = 0, f(0) = f'(0) = 0, f''(0) por tiro */
    function integrar(s0) {
      const h = 0.005, n = 2000; let y = [0, 0, s0]; const tab = [[0, 0, 0]];
      const F = v => [v[1], v[2], -0.5 * v[0] * v[2]];
      for (let i = 0; i < n; i++) {
        const k1 = F(y), k2 = F(y.map((v, j) => v + h / 2 * k1[j])), k3 = F(y.map((v, j) => v + h / 2 * k2[j])), k4 = F(y.map((v, j) => v + h * k3[j]));
        y = y.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
        tab.push([(i + 1) * h, y[0], y[1]]);
      }
      return tab;
    }
    let a = 0.3, b = 0.36;
    for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (integrar(m)[2000][2] > 1) b = m; else a = m; }
    const s0 = (a + b) / 2, TAB = integrar(s0);
    const eta99 = TAB.find(r => r[2] >= 0.99)[0];
    let dstar = 0, theta = 0;
    for (let i = 1; i < TAB.length; i++) { const u0 = TAB[i - 1][2], u1 = TAB[i][2]; dstar += 0.005 * ((1 - u0) + (1 - u1)) / 2; theta += 0.005 * (u0 * (1 - u0) + u1 * (1 - u1)) / 2; }
    const vinf = 0.5 * (TAB[2000][0] * TAB[2000][2] - TAB[2000][1]);
    const FL = { aire: [1.2, 1.5e-5], agua: [1000, 1e-6] };
    const ctl = { f: q('#bl-fl'), U: q('#bl-U'), x: q('#bl-x') }, sal = { U: q('#blo-U'), x: q('#blo-x') }, lect = q('#bl-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const [rho, nu] = FL[ctl.f.value], U = +ctl.U.value, xs = +ctl.x.value;
      const esc = Math.sqrt(nu * 1 / U), dmax = eta99 * esc * 1.25;
      const h1 = (H - 40) * 0.5;
      const b1 = [70, 18, W - 20, 18 + h1 - 30];
      const e1 = ejes(ctx, b1, [0, 1], [0, dmax], col, '', 'espesor (mm)', [], marcas(dmax * 1000, 3).map(v => [v / 1000, num(v, v < 1 ? 2 : (v < 10 ? 1 : 0))]));
      const xcr = 1e6 * nu / U;
      if (xcr < 1) { ctx.fillStyle = col.warn; ctx.globalAlpha = 0.13; ctx.fillRect(e1.X(xcr), b1[1], e1.X(1) - e1.X(xcr), b1[3] - b1[1]); ctx.globalAlpha = 1; ctx.font = chica; ctx.fillStyle = col.warn; ctx.fillText('Re_x > 10⁶', e1.X(xcr) + 5, b1[1] + 14); }
      const p99 = [], pds = [];
      for (let i = 0; i <= 200; i++) { const x = i / 200; p99.push([e1.X(x), e1.Y(eta99 * Math.sqrt(nu * x / U))]); pds.push([e1.X(x), e1.Y(dstar * Math.sqrt(nu * x / U))]); }
      curva(ctx, pds, col.eq, 1.8, [6, 4]); curva(ctx, p99, col.acc, 2.4);
      ctx.strokeStyle = col.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e1.X(0), e1.Y(0)); ctx.lineTo(e1.X(1), e1.Y(0)); ctx.stroke();
      curva(ctx, [[e1.X(xs), b1[1]], [e1.X(xs), b1[3]]], col.warn, 1.2, [3, 3]);
      ctx.font = chica; ctx.fillStyle = col.acc; ctx.fillText('δ₉₉', e1.X(0.9), e1.Y(eta99 * Math.sqrt(nu * 0.9 / U)) - 6);
      ctx.fillStyle = col.eq; ctx.fillText('δ*', e1.X(0.9), e1.Y(dstar * Math.sqrt(nu * 0.9 / U)) - 6);
      ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center'; ctx.fillText('x (m), de 0 a 1', (b1[0] + b1[2]) / 2, b1[3] + 15); ctx.textAlign = 'left';
      const b2 = [70, 18 + h1 + 8, W - 20, H - 42];
      const dl = eta99 * Math.sqrt(nu * xs / U), ytop = 1.6 * dl;
      const e2 = ejes(ctx, b2, [0, 1.05], [0, ytop], col, 'u/U en la posición x elegida', 'y (mm)', [[0, '0'], [0.5, '0,5'], [1, '1']], marcas(ytop * 1000, 3).map(v => [v / 1000, num(v, v < 1 ? 2 : (v < 10 ? 1 : 0))]));
      const g = Math.sqrt(nu * xs / U), pp = [];
      TAB.forEach(r => { if (r[0] * g <= ytop) pp.push([e2.X(r[2]), e2.Y(r[0] * g)]); });
      curva(ctx, pp, col.acc, 2.4);
      curva(ctx, [[e2.X(0), e2.Y(dl)], [e2.X(1.05), e2.Y(dl)]], col['ink-2'], 1, [4, 4]);
      if (lect) {
        const Rex = U * xs / nu, sr = Math.sqrt(Rex);
        const tau = s0 * rho * U * U / sr, D1 = 2 * s0 * 2 * rho * U * U * xs / sr / 2;
        lect.textContent = 'f″(0) = ' + num(s0, 4) + ' (tiro),  η₉₉ = ' + num(eta99, 2) +
          '\nRe_x = ' + sci(Rex, 3) + (Rex > 1e6 ? '  ✗ pasó 10⁶: probablemente turbulenta' : (Rex < 1e3 ? '  ✗ Re_x chico: la capa no es delgada' : '  ✓ laminar (Blasius)')) +
          '\nδ₉₉ = ' + sci(dl * 1000, 3) + ' mm,  δ* = ' + sci(dstar * g * 1000, 3) + ' mm,  θ = ' + sci(theta * g * 1000, 3) + ' mm' +
          '\nτ₀ = ' + sci(tau, 3) + ' Pa,  C_f = ' + sci(2 * s0 / sr, 3) +
          '\nfuerza de una cara hasta x: ' + sci(D1, 3) + ' N/m;  v en el borde = ' + sci(vinf * U / sr * 1000, 3) + ' mm/s';
      }
    });
    function act() { sal.U.textContent = num(+ctl.U.value, 1) + ' m/s'; sal.x.textContent = num(+ctl.x.value, 2) + ' m'; dib.redibujar(); }
    ctl.U.addEventListener('input', act); ctl.x.addEventListener('input', act); ctl.f.addEventListener('change', act);
    act();
  }

  /* ---------- 4. Perturbación singular ---------- */
  const K4 = document.getElementById('sim-singular');
  if (K4) {
    const q = s => K4.querySelector(s);
    const ctl = { e: q('#sg-e'), a: q('#sg-a') }, sal = { e: q('#sgo-e'), a: q('#sgo-a') }, lect = q('#sg-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const e = Math.pow(10, +ctl.e.value), a = +ctl.a.value;
      const ex = x => (1 - a) / (1 - Math.exp(-1 / e)) * (1 - Math.exp(-x / e)) + a * x;
      const box = [70, 20, W - 20, H - 46];
      const { X, Y } = ejes(ctx, box, [0, 1], [0, 1.1], col, 'x', 'y', [0, 0.25, 0.5, 0.75, 1].map(v => [v, num(v, 2)]), [0, 0.5, 1].map(v => [v, num(v, 1)]));
      const pe = [], pi = [];
      for (let i = 0; i <= 600; i++) { const x = i / 600; pe.push([X(x), Y(ex(x))]); pi.push([X(x), Y((1 - a) * (1 - Math.exp(-x / e)))]); }
      curva(ctx, [[X(0), Y(1 - a)], [X(1), Y(1)]], col.warn, 1.8, [6, 4]);
      curva(ctx, pi, col.eq, 1.6, [3, 4]);
      curva(ctx, pe, col.acc, 2.4);
      if (e < 0.3) { ctx.fillStyle = col.acc; ctx.globalAlpha = 0.12; ctx.fillRect(X(0), box[1], X(e) - X(0), box[3] - box[1]); ctx.globalAlpha = 1; }
      if (lect) {
        let err = 0; for (let i = 0; i <= 200; i++) { const x = i / 200; err = Math.max(err, Math.abs(ex(x) - ((1 - a) * (1 - Math.exp(-x / e)) + a * x))); }
        lect.textContent = 'ε = ' + sci(e, 3) + ',  a = ' + num(a, 2) + '\nespesor de la capa ~ ε = ' + sci(e, 3) +
          '\nsalto que corrige la capa: 1 − a = ' + num(1 - a, 2) +
          '\nmáx |exacta − compuesta| = ' + sci(err, 2) + (e > 0.2 ? '\nε no es chico: no hay separación de escalas' : '');
      }
    });
    function act() { sal.e.textContent = sci(Math.pow(10, +ctl.e.value), 3); sal.a.textContent = num(+ctl.a.value, 2); dib.redibujar(); }
    ctl.e.addEventListener('input', act); ctl.a.addEventListener('input', act);
    act();
  }

  /* ---------- 5. Espectro ilustrativo ---------- */
  const K5 = document.getElementById('sim-espectro');
  if (K5) {
    const q = s => K5.querySelector(s);
    const ctl = q('#es-re'), sal = q('#eso-re'), lect = q('#es-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const lre = +ctl.value, Re = Math.pow(10, lre), lk = Math.pow(Re, -0.75);
      const S = K => Math.pow(K, 4) / Math.pow(1 + K * K, 17 / 6) * Math.exp(-5.2 * K * lk);
      const box = [70, 20, W - 20, H - 46];
      const kx = [-1, 7], sy = [-14, 1];
      const [X0, Y0, X1, Y1] = box;
      const X = v => X0 + (X1 - X0) * (v - kx[0]) / (kx[1] - kx[0]), Y = v => Y1 - (Y1 - Y0) * (v - sy[0]) / (sy[1] - sy[0]);
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
      ctx.font = chica; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center';
      for (let e = kx[0]; e <= kx[1]; e++) ctx.fillText('10' + sup(e), X(e), Y1 + 15);
      ctx.fillText('K l (número de onda por la escala grande)', (X0 + X1) / 2, Y1 + 31);
      ctx.save(); ctx.translate(X0 - 22, (Y0 + Y1) / 2); ctx.rotate(-PI / 2); ctx.fillText('S(K), escala log', 0, 0); ctx.restore();
      ctx.textAlign = 'left';
      ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();
      const pts = [];
      for (let i = 0; i <= 500; i++) { const l = kx[0] + (kx[1] - kx[0]) * i / 500, v = S(Math.pow(10, l)); if (v > 0 && Math.log10(v) > sy[0] - 1) pts.push([X(l), Y(Math.log10(v))]); }
      curva(ctx, pts, col.acc, 2.4);
      const l1 = 0.5, l2 = Math.max(l1 + 0.3, Math.log10(1 / lk) - 0.7);
      curva(ctx, [[X(l1), Y(Math.log10(S(Math.pow(10, l1))) + 0.8)], [X(l2), Y(Math.log10(S(Math.pow(10, l1))) + 0.8 - 5 / 3 * (l2 - l1))]], col.eq, 1.6, [6, 4]);
      [[0, '1/l'], [Math.log10(1 / lk), '1/ℓ_K']].forEach(([v, s]) => { curva(ctx, [[X(v), Y0], [X(v), Y1]], col.warn, 1, [4, 4]); ctx.font = chica; ctx.fillStyle = col.warn; ctx.fillText(s, X(v) + 4, Y0 + 14); });
      ctx.restore();
      ctx.font = chica; ctx.fillStyle = col.eq; ctx.fillText('−5/3', X(l1) + 8, Y(Math.log10(S(Math.pow(10, l1))) + 0.8) - 6);
      if (lect) {
        const r = 1 / lk;
        lect.textContent = 'Re = ' + sci(Re, 2) + ',  l/ℓ_K = Re^(3/4) = ' + sci(r, 2) +
          '\ndécadas entre inyección y disipación: ' + num(Math.log10(r), 1) +
          '\npuntos para resolver un cubo de lado l: (l/ℓ_K)³ ≈ ' + sci(r * r * r, 1);
      }
    });
    function act() { sal.textContent = sci(Math.pow(10, +ctl.value), 2); dib.redibujar(); }
    ctl.addEventListener('input', act);
    act();
  }
})();
