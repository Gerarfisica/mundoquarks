/* Clase 09 · simulaciones de transformaciones conformes.
   1) #sim-mapa: imagen de una grilla por tres mapeos: cuña z = ζ^(β/π) desde el semiplano, Joukowski z = ζ + 1/ζ
      sobre una grilla polar alrededor de un círculo que pasa por ζ = 1, y Möbius z = i(1 + ζ)/(1 − ζ) del disco al semiplano.
   2) #sim-perfil: perfil de Joukowski (c = 1, U = 1). Círculo de centro ζ0 = −λ + iκ que pasa por ζ = 1.
      ψ = Im W̃ con W̃ = U((ζ−ζ0)e^{−iα} + R²e^{iα}/(ζ−ζ0)) + Γ/(2πi) ln(ζ−ζ0), univaluada.
      Líneas de corriente por «marching squares» sobre una grilla polar del plano ζ (r = R e^s, θ), mapeadas a z.
      Kutta: Γ = −4πUR sen(α + β) con β = −arg(1 − ζ0). C_L = −2Γ/(Uℓ), con ℓ la cuerda medida.
   3) #sim-placa: velocidad u/U sobre las dos caras de la placa [−2c, 2c] (C7):
      u = (U sen(θ − α) − Γ/(4πc))/sen θ, x = 2c cos θ; arriba 0 < θ < π, abajo π < θ < 2π. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt, PI = Math.PI;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const chica = '12px "IBM Plex Sans", system-ui, sans-serif';
  const $ = id => document.getElementById(id);
  const C = (re, im) => ({ re: re, im: im || 0 });
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const sub = (a, b) => C(a.re - b.re, a.im - b.im);
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const expi = t => C(Math.cos(t), Math.sin(t));
  const sc = (a, s) => C(a.re * s, a.im * s);
  const abs = a => Math.hypot(a.re, a.im);
  const jouk = q => add(q, div(C(1, 0), q));
  function curva(ctx, pts, color, ancho, guiones) {
    ctx.strokeStyle = color; ctx.lineWidth = ancho || 2; ctx.setLineDash(guiones || []);
    ctx.beginPath(); let pen = false;
    pts.forEach(p => { if (!p || !isFinite(p[0]) || !isFinite(p[1])) { pen = false; return; } if (pen) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); pen = true; } });
    ctx.stroke(); ctx.setLineDash([]);
  }
  function punto(ctx, x, y, color, r) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r || 4, 0, 2 * PI); ctx.fill(); }
  function texto(ctx, s, x, y, color, al, f) { ctx.fillStyle = color; ctx.font = f || fuente; ctx.textAlign = al || 'left'; ctx.fillText(s, x, y); }
  function deslizador(id, out, f) { const e = $(id), o = $(out); const v = () => { const x = +e.value; if (o) o.textContent = f(x); return x; }; return { e, v }; }
  function vista(x0, x1, y0, y1, X0, X1, Y0, Y1) {
    const s = Math.min((X1 - X0) / (x1 - x0), (Y1 - Y0) / (y1 - y0));
    const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const f = (x, y) => [cx + (x - mx) * s, cy - (y - my) * s];
    f.s = s; f.dentro = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    return f;
  }
  function ejes(ctx, v, x0, x1, y0, y1, col) {
    ctx.strokeStyle = col.line; ctx.lineWidth = 1;
    ctx.beginPath(); let a = v(x0, 0), b = v(x1, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    a = v(0, y0); b = v(0, y1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }

  /* ---------- 1) mapas ---------- */
  (function () {
    const sm = $('sim-mapa'); if (!sm) return;
    const modo = $('ma-modo'), lec = $('ma-lectura');
    const s1 = deslizador('ma-p1', 'mao-p1', x => x), s2 = deslizador('ma-p2', 'mao-p2', x => x);
    const lab1 = $('mal-p1'), lab2 = $('mal-p2');
    function poner() {
      const m = modo.value;
      if (m === 'cuna') { lab1.textContent = 'ángulo de la cuña β (°)'; lab2.textContent = 'sin uso en este modo'; s2.e.disabled = true; }
      else if (m === 'jouk') { lab1.textContent = 'espesor: λ = −Re ζ₀ (×0,01)'; lab2.textContent = 'curvatura: κ = Im ζ₀ (×0,01)'; s2.e.disabled = false; }
      else { lab1.textContent = 'sin uso en este modo'; lab2.textContent = 'sin uso en este modo'; s2.e.disabled = true; }
      s1.e.disabled = (m === 'mob');
    }
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const m = modo.value, p1 = s1.v(), p2 = s2.v();
      const mitad = W / 2;
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(mitad, 10); ctx.lineTo(mitad, H - 10); ctx.stroke();
      texto(ctx, 'plano ζ', mitad / 2, H - 10, col['ink-2'], 'center', chica);
      texto(ctx, 'plano z', mitad * 1.5, H - 10, col['ink-2'], 'center', chica);
      const lineas = []; // {pts:[ζ...], col}
      let mapa, vL, vR, marcas = [];
      if (m === 'cuna') {
        const be = p1 * PI / 180;
        mapa = q => { const r = abs(q), t = Math.atan2(q.im, q.re); const k = be / PI; return C(Math.pow(r, k) * Math.cos(k * t), Math.pow(r, k) * Math.sin(k * t)); };
        for (let j = 1; j <= 8; j++) { const eta = 0.25 * j, p = []; for (let i = 0; i <= 160; i++) p.push(C(-2 + 4 * i / 160, eta)); lineas.push({ p, c: col.acc }); }
        for (let j = -8; j <= 8; j++) { const xi = 0.25 * j, p = []; for (let i = 0; i <= 80; i++) p.push(C(xi, 0.0005 + 2 * i / 80)); lineas.push({ p, c: col.eq }); }
        vL = vista(-2.2, 2.2, -0.4, 2.2, 10, mitad - 10, 15, H - 30);
        vR = vista(-2.2, 2.2, -2.2, 2.2, mitad + 10, W - 10, 15, H - 30);
        const pared = []; for (let i = 0; i <= 50; i++) pared.push(C(-2.2 + 4.4 * i / 50, 0));
        lineas.push({ p: pared, c: col.ink, w: 2.6 });
        marcas.push({ q: C(0, 0), c: col.warn });
        const ex = PI / be - 1;
        lec.innerHTML = 'Cuña de ' + p1 + '°: el flujo uniforme del semiplano (celeste) se convierte en el flujo en la cuña. Cerca del vértice |u| ∝ r<sup>' + fmt(ex, 2) + '</sup>: ' + (ex > 1e-9 ? 'estancamiento.' : ex < -1e-9 ? 'velocidad infinita.' : 'pared recta, velocidad finita.');
      } else if (m === 'jouk') {
        const z0 = C(-p1 / 100, p2 / 100), R = abs(sub(C(1, 0), z0));
        mapa = jouk;
        for (const f of [1, 1.15, 1.35, 1.65, 2.1, 2.8]) { const p = []; for (let i = 0; i <= 240; i++) p.push(add(z0, sc(expi(2 * PI * i / 240), R * f))); lineas.push({ p, c: f === 1 ? col.warn : col.acc, w: f === 1 ? 2.4 : 1.2 }); }
        for (let k = 0; k < 24; k++) { const t = 2 * PI * k / 24, p = []; for (let i = 0; i <= 60; i++) p.push(add(z0, sc(expi(t), R * (1 + 1.8 * i / 60)))); lineas.push({ p, c: col.eq, w: 1 }); }
        vL = vista(-3, 3, -3, 3, 10, mitad - 10, 15, H - 30);
        vR = vista(-4, 4, -3.2, 3.2, mitad + 10, W - 10, 15, H - 30);
        marcas.push({ q: C(1, 0), c: col.warn }, { q: C(-1, 0), c: col.ink }, { q: z0, c: col.eq, solo: 'L' });
        const beta = -Math.atan2(-z0.im, 1 - z0.re);
        lec.innerHTML = 'Centro ζ₀ = ' + fmt(z0.re, 2) + ' + ' + fmt(z0.im, 2) + 'i, R = ' + fmt(R, 3) + ', β = ' + fmt(beta * 180 / PI, 1) + '°. El círculo naranja pasa por el punto crítico ζ = 1 (punto rojo) y se convierte en el perfil, con la cúspide en z = 2. Las demás curvas siguen cortándose a 90°.';
      } else {
        mapa = q => div(mul(C(0, 1), add(C(1, 0), q)), sub(C(1, 0), q));
        for (const r of [0.2, 0.4, 0.6, 0.75, 0.87, 0.95, 1]) { const p = []; for (let i = 0; i <= 360; i++) p.push(sc(expi(2 * PI * i / 360), r)); lineas.push({ p, c: r === 1 ? col.ink : col.acc, w: r === 1 ? 2.6 : 1.3 }); }
        for (let k = 0; k < 16; k++) { const t = 2 * PI * k / 16, p = []; for (let i = 0; i <= 80; i++) p.push(sc(expi(t), 0.999 * i / 80)); lineas.push({ p, c: col.eq, w: 1 }); }
        vL = vista(-1.2, 1.2, -1.2, 1.2, 10, mitad - 10, 15, H - 30);
        vR = vista(-4, 4, -0.5, 5, mitad + 10, W - 10, 15, H - 30);
        marcas.push({ q: C(0, 0), c: col.warn }, { q: C(1, 0), c: col.ink, solo: 'L' });
        lec.innerHTML = 'Möbius ζ = (z − i)/(z + i): el borde del disco va al eje real, el centro ζ = 0 (rojo) al punto z = i, y ζ = 1 al infinito. Los círculos concéntricos son círculos de Apolonio alrededor de z = i; los radios, arcos que pasan por i.';
      }
      ejes(ctx, vL, -5, 5, -5, 5, col); ejes(ctx, vR, -6, 6, -6, 6, col);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, mitad, H - 24); ctx.clip();
      lineas.forEach(L => curva(ctx, L.p.map(q => vL(q.re, q.im)), L.c, L.w || 1.3));
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(mitad, 0, W - mitad, H - 24); ctx.clip();
      lineas.forEach(L => curva(ctx, L.p.map(q => { const z = mapa(q); return abs(z) > 50 ? null : vR(z.re, z.im); }), L.c, L.w || 1.3));
      ctx.restore();
      marcas.forEach(M => { let p = vL(M.q.re, M.q.im); punto(ctx, p[0], p[1], M.c, 4); if (M.solo !== 'L') { const z = mapa(M.q); if (abs(z) < 50) { p = vR(z.re, z.im); punto(ctx, p[0], p[1], M.c, 4); } } });
      if (MF.renderFormulas) MF.renderFormulas(lec);
    });
    modo.addEventListener('change', () => {
      if (modo.value === 'cuna') { s1.e.min = 30; s1.e.max = 360; s1.e.step = 15; s1.e.value = 90; }
      if (modo.value === 'jouk') { s1.e.min = 0; s1.e.max = 25; s1.e.step = 1; s1.e.value = 10; s2.e.value = 10; }
      poner(); lz.redibujar();
    });
    [s1, s2].forEach(x => x.e.addEventListener('input', lz.redibujar));
    poner(); lz.redibujar();
  })();

  /* ---------- 2) perfil de Joukowski ---------- */
  (function () {
    const sp = $('sim-perfil'); if (!sp) return;
    const se = deslizador('pf-e', 'pfo-e', x => fmt(x / 100, 2));
    const sk = deslizador('pf-k', 'pfo-k', x => fmt(x / 100, 2));
    const sa = deslizador('pf-a', 'pfo-a', x => x + '°');
    const sg = deslizador('pf-g', 'pfo-g', x => fmt(x, 1));
    const ku = $('pf-kutta'), lec = $('pf-lectura');
    const lz = MF.lienzo(sp.querySelector('.lienzo'), (ctx, W, H, col) => {
      const lam = se.v() / 100, kap = sk.v() / 100, al = sa.v() * PI / 180;
      const z0 = C(-lam, kap), R = abs(sub(C(1, 0), z0)), beta = -Math.atan2(-z0.im, 1 - z0.re);
      let G;
      if (ku.checked) { G = -4 * PI * R * Math.sin(al + beta); sg.e.value = Math.max(-8, Math.min(8, G)).toFixed(1); sg.v(); sg.e.disabled = true; }
      else { sg.e.disabled = false; G = sg.v(); }
      const ea = expi(-al), eb = expi(al);
      const psi = (r, t) => { // en coordenadas polares alrededor de ζ0
        const q = sc(expi(t), r), w = add(mul(q, ea), div(sc(eb, R * R), q));
        return w.im - G / (2 * PI) * Math.log(r);
      };
      const v = vista(-2.8, 2.8, -1.7, 1.7, 8, W - 8, 8, H - 8);
      // grilla polar
      const NS = 70, NT = 220, smax = Math.log(6);
      const val = new Float64Array((NS + 1) * (NT + 1)), pos = new Array((NS + 1) * (NT + 1));
      for (let i = 0; i <= NS; i++) for (let j = 0; j <= NT; j++) {
        const r = R * Math.exp(smax * Math.pow(i / NS, 1.4)), t = 2 * PI * j / NT;
        val[i * (NT + 1) + j] = psi(r, t);
        const z = jouk(add(z0, sc(expi(t), r))); pos[i * (NT + 1) + j] = v(z.re, z.im);
      }
      const ps = psi(R, 0), d = 0.25;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.1; ctx.beginPath();
      const interp = (a, b, fa, fb, c) => { const s = (c - fa) / (fb - fa); return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])]; };
      for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) {
        const k00 = i * (NT + 1) + j, k01 = k00 + 1, k10 = k00 + NT + 1, k11 = k10 + 1;
        const f = [val[k00], val[k01], val[k11], val[k10]], P = [pos[k00], pos[k01], pos[k11], pos[k10]];
        const lo = Math.min(...f), hi = Math.max(...f);
        const n0 = Math.ceil((lo - ps) / d), n1 = Math.floor((hi - ps) / d);
        for (let n = n0; n <= n1; n++) {
          const c = ps + n * d, cr = [];
          for (let e = 0; e < 4; e++) { const fa = f[e], fb = f[(e + 1) % 4]; if ((fa - c) * (fb - c) < 0 || (fa === c && fb !== c)) cr.push(interp(P[e], P[(e + 1) % 4], fa, fb, c)); }
          if (cr.length >= 2) { ctx.moveTo(cr[0][0], cr[0][1]); ctx.lineTo(cr[1][0], cr[1][1]); if (cr.length === 4) { ctx.moveTo(cr[2][0], cr[2][1]); ctx.lineTo(cr[3][0], cr[3][1]); } }
        }
      }
      ctx.stroke();
      // perfil
      const per = []; let xmin = 1e9, xmax = -1e9, ymin = 1e9, ymax = -1e9;
      for (let j = 0; j <= 400; j++) { const z = jouk(add(z0, sc(expi(2 * PI * j / 400), R))); per.push(v(z.re, z.im)); xmin = Math.min(xmin, z.re); xmax = Math.max(xmax, z.re); ymin = Math.min(ymin, z.im); ymax = Math.max(ymax, z.im); }
      ctx.fillStyle = col.panel; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
      ctx.beginPath(); per.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
      // estancamiento
      const sarg = G / (4 * PI * R);
      if (Math.abs(sarg) <= 1) {
        const a1 = Math.asin(sarg);
        [al + a1, al + PI - a1].forEach(t => { const z = jouk(add(z0, sc(expi(t), R))); const p = v(z.re, z.im); punto(ctx, p[0], p[1], col.warn, 4.5); });
      }
      // corriente
      const x0 = 30, y0 = H - 30;
      MF.flecha(ctx, x0, y0, x0 + 40 * Math.cos(al), y0 - 40 * Math.sin(al), col.ink, 1.8);
      texto(ctx, 'U', x0 + 46, y0 + 4, col.ink);
      const l = xmax - xmin, CL = -2 * G / l;
      // ¿velocidad infinita en el borde de fuga?
      const ut = -2 * Math.sin(-beta - al) + G / (2 * PI * R);
      lec.innerHTML = 'Γ = ' + fmt(G, 2) + ' Uc (' + (G < 0 ? 'horaria' : G > 0 ? 'antihoraria' : 'nula') + ')<br>β = ' + fmt(beta * 180 / PI, 1) + '°, R = ' + fmt(R, 3) + ' c<br>cuerda ℓ = ' + fmt(l, 3) + ' c; espesor ' + fmt(100 * (ymax - ymin) / l, 1) + ' % de ℓ (con la curvatura)<br>C<sub>L</sub> = ' + fmt(CL, 3) + ' (2π sen(α+β) = ' + fmt(2 * PI * Math.sin(al + beta), 3) + ')<br>' +
        (Math.abs(ut) < 1e-6 ? 'Borde de fuga: velocidad finita (Kutta).' : '<span style="color:var(--warn)">Borde de fuga: velocidad infinita.</span>');
    });
    [se, sk, sa, sg].forEach(x => x.e.addEventListener('input', lz.redibujar));
    ku.addEventListener('change', lz.redibujar);
  })();

  /* ---------- 3) placa: velocidad sobre las caras ---------- */
  (function () {
    const sp = $('sim-placa'); if (!sp) return;
    const sa = deslizador('pl-a', 'plo-a', x => x + '°');
    const sg = deslizador('pl-g', 'plo-g', x => fmt(x, 1));
    const modo = $('pl-modo'), lec = $('pl-lectura');
    const lz = MF.lienzo(sp.querySelector('.lienzo'), (ctx, W, H, col) => {
      const al = sa.v() * PI / 180;
      let G = 0;
      if (modo.value === 'kutta') G = -4 * PI * Math.sin(al);
      else if (modo.value === 'libre') G = sg.v();
      sg.e.disabled = modo.value !== 'libre';
      if (modo.value !== 'libre') { sg.e.value = G.toFixed(1); sg.v(); }
      const X0 = 52, X1 = W - 14, Y0 = 14, Y1 = H - 40, umin = -3, umax = 4;
      const px = x => X0 + (x + 2) / 4 * (X1 - X0), py = u => Y1 - (u - umin) / (umax - umin) * (Y1 - Y0);
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      for (let u = umin; u <= umax; u++) { ctx.beginPath(); ctx.moveTo(X0, py(u)); ctx.lineTo(X1, py(u)); ctx.stroke(); texto(ctx, String(u).replace('-', '−'), X0 - 8, py(u) + 4, col['ink-2'], 'right', chica); }
      for (let x = -2; x <= 2; x++) { ctx.beginPath(); ctx.moveTo(px(x), Y0); ctx.lineTo(px(x), Y1); ctx.stroke(); texto(ctx, String(x).replace('-', '−'), px(x), Y1 + 16, col['ink-2'], 'center', chica); }
      texto(ctx, 'x / c', (X0 + X1) / 2, Y1 + 32, col['ink-2'], 'center', chica);
      ctx.save(); ctx.translate(14, (Y0 + Y1) / 2); ctx.rotate(-PI / 2); texto(ctx, 'u / U', 0, 0, col['ink-2'], 'center', chica); ctx.restore();
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X0, py(0)); ctx.lineTo(X1, py(0)); ctx.stroke();
      const cara = (t0, t1) => { const p = []; for (let i = 1; i < 600; i++) { const t = t0 + (t1 - t0) * i / 600; const u = (Math.sin(t - al) - G / (4 * PI)) / Math.sin(t); const x = 2 * Math.cos(t); p.push([px(x), py(Math.max(umin - 1, Math.min(umax + 1, u)))]); } return p; };
      ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();
      curva(ctx, cara(0, PI), col.acc, 2.2);
      curva(ctx, cara(PI, 2 * PI), col.eq, 2.2, [6, 4]);
      ctx.restore();
      texto(ctx, 'cara de arriba', X1 - 6, Y0 + 14, col.acc, 'right', chica);
      texto(ctx, 'cara de abajo', X1 - 6, Y0 + 30, col.eq, 'right', chica);
      const sarg = G / (4 * PI);
      let est = '';
      if (Math.abs(sarg) <= 1) {
        const a1 = Math.asin(sarg); const ts = [al + a1, al + PI - a1];
        ts.forEach(t => { const x = 2 * Math.cos(t); punto(ctx, px(x), py(0), col.warn, 4.5); });
        est = 'Estancamiento en x/c = ' + ts.map(t => fmt(2 * Math.cos(t), 3) + (Math.sin(t) >= -1e-9 ? ' (arriba)' : ' (abajo)')).join(' y ');
      } else est = 'Sin estancamiento sobre la placa: |Γ| > 4πUc, el punto se separa de la placa.';
      const fin = Math.abs(-Math.sin(al) - G / (4 * PI)) < 1e-6;
      lec.innerHTML = 'Γ = ' + fmt(G, 2) + ' Uc; C<sub>L</sub> = ' + fmt(-G / 2, 3) + ' (con ℓ = 4c)<br>' + est + '<br>' + (fin ? 'Borde de fuga (x = 2c): finito, u = U cos α = ' + fmt(Math.cos(al), 3) + ' U.' : (Math.abs(al) < 1e-9 && Math.abs(G) < 1e-9 ? 'Placa alineada: u = U en las dos caras.' : 'Borde de fuga: velocidad infinita.')) + '<br>Punto medio: arriba ' + fmt(Math.cos(al) - G / (4 * PI), 3) + ' U, abajo ' + fmt(Math.cos(al) + G / (4 * PI), 3) + ' U.';
    });
    [sa, sg].forEach(x => x.e.addEventListener('input', lz.redibujar));
    modo.addEventListener('change', lz.redibujar);
  })();
})();
