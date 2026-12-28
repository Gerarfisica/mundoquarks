/* Clase 08 · simulaciones de fuerzas sobre cuerpos (a = 1, ρ = 1).
   La fuerza se calcula siempre de dos maneras independientes:
   (a) Blasius numérico: F_x − iF_y = (iρ/2)∮W'² dz sobre |z| = R; con z = Re^{iθ}, dz = iz dθ, queda −(ρ/2)∫W'² z dθ (2048 puntos);
   (b) la fórmula cerrada de la clase (C4, G2, G3, G4, I4).
   1) #sim-presion: W = U(z + a²/z) + Γ/(2πi) ln z; además se integra la presión −∮(p − p∞) n dl sobre el cilindro.
   2) #sim-dipolo: problema 6: Γ antihoraria, dipolo −μe^{iα}/(2π(z − 2a)) e imagen μe^{−iα}/(8π(z − a/2)).
   3) #sim-atraccion: fuente, vórtice o par con sus imágenes del teorema del círculo, o cilindro sobre una pared (modelo del problema 7). */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const PI = Math.PI;

  const C = (re, im) => ({ re: re, im: im || 0 });
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const sub = (a, b) => C(a.re - b.re, a.im - b.im);
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const sc = (a, s) => C(a.re * s, a.im * s);
  const conj = a => C(a.re, -a.im);
  const abs = a => Math.hypot(a.re, a.im);

  /* ---------- sistema de singularidades ----------
     s = {z, Q, G, m}: fuente Q, vórtice Γ, dipolo de fuentes de momento complejo m (W = −m/(2π(z − z0))).
     Corriente: Uc = U e^{−iα} (W = Uc z) y, opcional, término a²·conj(Uc)/z. */
  function sistema(sing, Uc, termCil) {
    const psi = (x, y) => {
      let s = Uc ? Uc.re * y + Uc.im * x : 0; // Im(Uc z)
      if (termCil) { const r2 = x * x + y * y; s += (termCil.im * x - termCil.re * y) / r2; } // Im(k/z), k complejo
      for (const q of sing) {
        const dx = x - q.z.re, dy = y - q.z.im, r2 = dx * dx + dy * dy;
        if (q.Q) s += q.Q * Math.atan2(dy, dx) / (2 * PI);
        if (q.G) s -= q.G * Math.log(r2) / (4 * PI);
        if (q.m) s -= (q.m.im * dx - q.m.re * dy) / (2 * PI * r2); // Im(−m/(2π ζ)) con ζ = dx + i dy
      }
      return s;
    };
    const Wp = (z, excl) => {
      let w = Uc ? C(Uc.re, Uc.im) : C(0, 0);
      if (termCil) w = sub(w, div(termCil, mul(z, z)));
      for (const q of sing) {
        if (q === excl) continue;
        const d = sub(z, q.z);
        if (q.Q || q.G) w = add(w, div(C(q.Q / (2 * PI), -q.G / (2 * PI)), d));
        if (q.m) w = add(w, div(sc(q.m, 1 / (2 * PI)), mul(d, d)));
      }
      return w;
    };
    const Wpp = z => {
      let w = C(0, 0);
      if (termCil) w = add(w, div(sc(termCil, 2), mul(z, mul(z, z))));
      for (const q of sing) {
        const d = sub(z, q.z);
        if (q.Q || q.G) w = sub(w, div(C(q.Q / (2 * PI), -q.G / (2 * PI)), mul(d, d)));
        if (q.m) w = sub(w, div(sc(q.m, 1 / PI), mul(d, mul(d, d))));
      }
      return w;
    };
    const P = sing.reduce((p, q) => Math.max(p, Math.abs(q.Q || 0)), 0);
    return { psi, Wp, Wpp, P };
  }

  /* ---------- curvas de nivel con desenrollado módulo P ---------- */
  function grilla(f, vista, W, H, paso) {
    const nx = Math.max(20, Math.round(W / paso)), ny = Math.max(14, Math.round(H / paso));
    const v = new Float64Array((nx + 1) * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = vista.x0 + (vista.x1 - vista.x0) * i / nx, y = vista.y1 - (vista.y1 - vista.y0) * j / ny;
      v[j * (nx + 1) + i] = f(x, y);
    }
    return { nx, ny, v, W, H };
  }
  function niveles(ctx, g, c0, d, P, huecos) {
    const { nx, ny, W, H, v } = g, dx = W / nx, dy = H / ny;
    const cerca = (val, ref) => P ? val - P * Math.round((val - ref) / P) : val;
    ctx.beginPath();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = v[j * (nx + 1) + i];
      const b = cerca(v[j * (nx + 1) + i + 1], a), c = cerca(v[(j + 1) * (nx + 1) + i + 1], a), e = cerca(v[(j + 1) * (nx + 1) + i], a);
      if (!isFinite(a) || !isFinite(b) || !isFinite(c) || !isFinite(e)) continue;
      const mn = Math.min(a, b, c, e), mx = Math.max(a, b, c, e);
      if (P && mx - mn > 0.4 * P) continue;
      if (mx - mn > 3 * d) continue; // junto a una singularidad: a lo sumo una línea por celda
      const x = i * dx, y = j * dy;
      if (huecos && huecos.some(h => Math.hypot(x + dx / 2 - h[0], y + dy / 2 - h[1]) < h[2])) continue;
      for (let k = Math.ceil((mn - c0) / d); k <= Math.floor((mx - c0) / d); k++) {
        const L = c0 + k * d, p = [];
        if ((a - L) * (b - L) < 0) p.push([x + dx * (L - a) / (b - a), y]);
        if ((b - L) * (c - L) < 0) p.push([x + dx, y + dy * (L - b) / (c - b)]);
        if ((e - L) * (c - L) < 0) p.push([x + dx * (L - e) / (c - e), y + dy]);
        if ((a - L) * (e - L) < 0) p.push([x, y + dy * (L - a) / (e - a)]);
        if (p.length >= 2) { ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); }
        if (p.length === 4) { ctx.moveTo(p[2][0], p[2][1]); ctx.lineTo(p[3][0], p[3][1]); }
      }
    }
    ctx.stroke();
  }
  function pasoNiveles(g, n, P, enFluido, vista) {
    // rango típico de ψ en el fluido (sin desenrollar: con P se usa P/k)
    if (P) { return P / Math.max(4, Math.round(n / 2)); }
    const vals = [];
    const { nx, ny, v } = g;
    for (let j = 0; j <= ny; j += 2) for (let i = 0; i <= nx; i += 2) {
      const x = vista.x0 + (vista.x1 - vista.x0) * i / nx, y = vista.y1 - (vista.y1 - vista.y0) * j / ny;
      const val = v[j * (nx + 1) + i]; if (isFinite(val) && enFluido(x, y)) vals.push(val);
    }
    vals.sort((p, q) => p - q);
    if (vals.length < 4) return 1;
    const lo = vals[Math.floor(0.04 * vals.length)], hi = vals[Math.floor(0.96 * vals.length)];
    return (hi - lo) / n || 1;
  }

  function vistaPara(W, H, semiancho, cx, cy) {
    const sy = semiancho * H / W;
    return { x0: cx - semiancho, x1: cx + semiancho, y0: cy - sy, y1: cy + sy };
  }
  const conv = (vista, W) => { const s = W / (vista.x1 - vista.x0); return { s, X: x => (x - vista.x0) * s, Y: y => (vista.y1 - y) * s }; };
  function punto(ctx, vista, W, z, color, r) {
    const t = conv(vista, W);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(t.X(z.re), t.Y(z.im), r || 4.5, 0, 2 * PI); ctx.fill();
  }
  function fantasma(ctx, vista, W, z, color, txt) {
    const t = conv(vista, W);
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(t.X(z.re), t.Y(z.im), 7, 0, 2 * PI); ctx.stroke(); ctx.setLineDash([]);
    if (txt) { ctx.font = fuente; ctx.fillStyle = color; ctx.fillText(txt, t.X(z.re) + 9, t.Y(z.im) - 8); }
  }
  function leyenda(ctx, W, H, col, txt) {
    ctx.font = fuente;
    ctx.fillStyle = col.bg; ctx.fillRect(6, H - 26, ctx.measureText(txt).width + 10, 20);
    ctx.fillStyle = col['ink-2']; ctx.fillText(txt, 11, H - 11);
  }

  // ceros de W' por Newton desde semillas en el fluido
  function estancamientos(S, vista, enFluido, sing, extra) {
    const out = [], ancho = vista.x1 - vista.x0;
    const semillas = (extra || []).slice();
    for (let j = 0; j <= 10; j++) for (let i = 0; i <= 14; i++) {
      const x = vista.x0 + ancho * (i + 0.5) / 15, y = vista.y0 + (vista.y1 - vista.y0) * (j + 0.5) / 11;
      if (enFluido(x, y, 0.05)) semillas.push(C(x, y));
    }
    for (let z of semillas) {
      let ok = false;
      for (let n = 0; n < 60; n++) {
        const w = S.Wp(z), w2 = S.Wpp(z);
        if (!isFinite(w.re) || abs(w2) < 1e-14) break;
        const paso = div(w, w2);
        const lim = 0.25 * ancho;
        const m = abs(paso);
        z = sub(z, m > lim ? sc(paso, lim / m) : paso);
        if (m < 1e-11 * ancho) { ok = true; break; }
      }
      if (!ok || !isFinite(z.re)) continue;
      if (abs(S.Wp(z)) > 1e-7) continue;
      if (!enFluido(z.re, z.im, 1e-6)) continue;
      if (sing.some(q => abs(sub(z, q)) < 1e-3 * ancho)) continue;
      if (z.re < vista.x0 - 0.02 * ancho || z.re > vista.x1 + 0.02 * ancho || z.im < vista.y0 - 0.02 * ancho || z.im > vista.y1 + 0.02 * ancho) continue;
      if (out.some(p => abs(sub(p, z)) < 2e-3 * ancho)) continue;
      out.push(C(Math.abs(z.re) < 1e-9 ? 0 : z.re, Math.abs(z.im) < 1e-9 ? 0 : z.im));
    }
    return out;
  }
  // separatrices: integradas por longitud de arco desde el punto de estancamiento (ver sim-potencial.js)
  function separatrices(ctx, S, z0, vista, W, sing, color) {
    const t = conv(vista, W), ancho = vista.x1 - vista.x0;
    const W2 = S.Wpp(z0);
    if (abs(W2) < 1e-6) return;
    const ar = Math.atan2(W2.im, W2.re), h = ancho / 500;
    const dir = z => { const w = S.Wp(z), m = abs(w); return m > 0 && isFinite(m) ? C(w.re / m, -w.im / m) : null; };
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const ph = (k * PI - ar) / 2;
      let z = add(z0, C(3 * h * Math.cos(ph), 3 * h * Math.sin(ph)));
      const d0 = dir(z); if (!d0) continue;
      const sg = d0.re * Math.cos(ph) + d0.im * Math.sin(ph) >= 0 ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(t.X(z0.re), t.Y(z0.im)); ctx.lineTo(t.X(z.re), t.Y(z.im));
      for (let n = 0; n < 3000; n++) {
        const k1 = dir(z); if (!k1) break;
        const k2 = dir(add(z, sc(k1, sg * h / 2))); if (!k2) break;
        z = add(z, sc(k2, sg * h));
        ctx.lineTo(t.X(z.re), t.Y(z.im));
        if (sing.some(q => abs(sub(z, q)) < 2 * h)) break;
        const m = 0.15 * ancho;
        if (z.re < vista.x0 - m || z.re > vista.x1 + m || z.im < vista.y0 - m || z.im > vista.y1 + m) break;
        if (n > 20 && abs(sub(z, z0)) < h) break;
      }
      ctx.stroke();
    }
  }
  // sólido: relleno con rayado
  function pintarSolido(ctx, W, H, vista, dentro, col, borde) {
    const t = conv(vista, W);
    ctx.save();
    ctx.beginPath(); dentro(ctx, t); ctx.clip();
    ctx.fillStyle = col.bg; ctx.globalAlpha = 0.9; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    ctx.strokeStyle = col['ink-2']; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
    ctx.beginPath(); for (let k = -H; k < W; k += 9) { ctx.moveTo(k, H); ctx.lineTo(k + H, 0); } ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = col.ink; ctx.lineWidth = 2.2; ctx.beginPath(); borde(ctx, t); ctx.stroke();
  }

  /* ---------- Blasius numérico ---------- */
  function blasius(Wp, R, rho) {
    const N = 2048; let s = C(0, 0);
    for (let k = 0; k < N; k++) {
      const th = 2 * PI * (k + 0.5) / N, z = C(R * Math.cos(th), R * Math.sin(th)), w = Wp(z);
      s = add(s, mul(mul(w, w), z));
    }
    const Fc = sc(s, -(rho || 1) / 2 * 2 * PI / N); // F_x − iF_y
    return { x: Fc.re, y: -Fc.im };
  }
  const circulo = (c, tt) => c.arc(tt.X(0), tt.Y(0), tt.s, 0, 2 * PI);
  function flechaFuerza(ctx, vista, W, F, col, largo) {
    const m = Math.hypot(F.x, F.y); if (m < 1e-9) return;
    const t = conv(vista, W), x0 = t.X(0), y0 = t.Y(0);
    MF.flecha(ctx, x0, y0, x0 + largo * F.x / m, y0 - largo * F.y / m, col.warn, 3, 11);
  }
  function contorno(ctx, vista, W, R, col) {
    const t = conv(vista, W);
    ctx.strokeStyle = col.ink; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(t.X(0), t.Y(0), R * t.s, 0, 2 * PI); ctx.stroke(); ctx.setLineDash([]);
  }
  const vec = F => '(' + fmt(F.x, 4) + '; ' + fmt(F.y, 4) + ')';
  const semillasCil = () => { const e = []; for (let i = 0; i < 24; i++) e.push(C(Math.cos(i * PI / 12), Math.sin(i * PI / 12))); return e; };

  /* ---------- 1. Presión y Kutta-Joukowski ---------- */
  const K1 = document.getElementById('sim-presion');
  if (K1) {
    const q = s => K1.querySelector(s);
    const ctl = { U: q('#p-U'), G: q('#p-G'), R: q('#p-R') };
    const sal = { U: q('#po-U'), G: q('#po-G'), R: q('#po-R') };
    const lect = q('#p-lectura');
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const U = +ctl.U.value, G = +ctl.G.value, R = +ctl.R.value;
      const S = sistema(G ? [{ z: C(0, 0), Q: 0, G: G, m: null }] : [], U ? C(U, 0) : null, U ? C(U, 0) : null);
      const vista = vistaPara(W, H, Math.max(3.4, 1.25 * R + 0.6), 0, 0);
      const enFluido = (x, y, e) => x * x + y * y >= (1 - (e || 0)) * (1 - (e || 0));
      if (U || G) {
        const g = grilla(S.psi, vista, W, H, 3);
        const d = pasoNiveles(g, 20, 0, enFluido, vista);
        ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.75;
        niveles(ctx, g, U ? 0 : d * 0.5, d, 0); ctx.globalAlpha = 1;
      }
      const est = estancamientos(S, vista, enFluido, [C(0, 0)], semillasCil());
      est.forEach(z => separatrices(ctx, S, z, vista, W, [C(0, 0)], col.warn));
      pintarSolido(ctx, W, H, vista, circulo, col, circulo);
      contorno(ctx, vista, W, R, col);
      // presión sobre la superficie: u_θ = Γ/(2π) − 2U sen θ; p − p∞ = ½(U² − u_θ²)
      const N = 2048; let Fp = { x: 0, y: 0 }, dpMax = 0;
      const dp = th => { const ut = G / (2 * PI) - 2 * U * Math.sin(th); return 0.5 * (U * U - ut * ut); };
      for (let k = 0; k < N; k++) {
        const th = 2 * PI * (k + 0.5) / N, p = dp(th);
        Fp.x -= p * Math.cos(th) * 2 * PI / N; Fp.y -= p * Math.sin(th) * 2 * PI / N;
      }
      for (let k = 0; k < 36; k++) dpMax = Math.max(dpMax, Math.abs(dp(k * PI / 18)));
      const t = conv(vista, W), esc = dpMax > 0 ? 34 / dpMax : 0;
      for (let k = 0; k < 36; k++) {
        const th = k * PI / 18, p = dp(th), L = Math.abs(p) * esc; if (L < 3) continue;
        const nx = Math.cos(th), ny = Math.sin(th), xs = t.X(nx), ys = t.Y(ny);
        if (p > 0) MF.flecha(ctx, xs + (L + 3) * nx, ys - (L + 3) * ny, xs + 3 * nx, ys - 3 * ny, col['ink-2'], 1.4, 6);
        else MF.flecha(ctx, xs + 3 * nx, ys - 3 * ny, xs + (L + 3) * nx, ys - (L + 3) * ny, col['ink-2'], 1.4, 6);
      }
      const Fb = blasius(S.Wp, R, 1);
      const m = Math.hypot(Fp.x, Fp.y);
      flechaFuerza(ctx, vista, W, Fp, col, 30 + 60 * Math.min(1, m / 24));
      est.forEach(z => punto(ctx, vista, W, z, col.warn, 5));
      MF.flecha(ctx, 24, 30, 64, 30, col.ink, 2, 9); ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText('U', 70, 34);
      leyenda(ctx, W, H, col, 'gris: −(p − p∞)n; naranja: fuerza neta; punteado: contorno |z| = R');
      if (lect) {
        let s = 'integral de la presión:  F = ' + vec(Fp);
        s += '\nBlasius sobre |z| = ' + fmt(R, 2) + ':  F = ' + vec(Fb);
        s += '\nKutta-Joukowski (C4):  F = (0, −ρUΓ) = (0, ' + fmt(-U * G, 4) + ')';
        s += '\n(p − p∞) máx. sobre el cilindro: ' + fmt(dpMax, 3);
        s += '\nsentido: ' + (Math.abs(U * G) < 1e-9 ? 'sin fuerza' : (U * G < 0 ? 'hacia arriba (Γ horaria)' : 'hacia abajo (Γ antihoraria)'));
        lect.textContent = s;
      }
    });
    function act() { sal.U.textContent = fmt(+ctl.U.value, 2); sal.G.textContent = fmt(+ctl.G.value, 1); sal.R.textContent = fmt(+ctl.R.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 2. Problema 6: cilindro, Γ y dipolo ---------- */
  const K2 = document.getElementById('sim-dipolo');
  if (K2) {
    const q = s => K2.querySelector(s);
    const ctl = { mu: q('#q-mu'), al: q('#q-al') };
    const sal = { mu: q('#qo-mu'), al: q('#qo-al') };
    const lect = q('#q-lectura');
    const G = 2 * PI;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const mu = +ctl.mu.value * G, al = +ctl.al.value * PI / 180;
      const e = C(Math.cos(al), Math.sin(al));
      const sing = [{ z: C(0, 0), Q: 0, G: G, m: null }];
      if (mu) {
        sing.push({ z: C(2, 0), Q: 0, G: 0, m: sc(e, mu) });              // W = −μe^{iα}/(2π(z − 2))
        sing.push({ z: C(0.5, 0), Q: 0, G: 0, m: sc(conj(e), -mu / 4) }); // W = μe^{−iα}/(8π(z − 1/2))
      }
      const S = sistema(sing, null, null);
      const vista = vistaPara(W, H, 3.1, 0.8, 0);
      const enFluido = (x, y, ee) => x * x + y * y >= (1 - (ee || 0)) * (1 - (ee || 0));
      const g = grilla(S.psi, vista, W, H, 3);
      const d = pasoNiveles(g, 22, 0, enFluido, vista);
      const t = conv(vista, W);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.8;
      niveles(ctx, g, d * 0.5, d, 0, mu ? [[t.X(2), t.Y(0), 44]] : null); ctx.globalAlpha = 1;
      const singZ = sing.map(s => s.z);
      const est = estancamientos(S, vista, enFluido, singZ, semillasCil());
      est.forEach(z => separatrices(ctx, S, z, vista, W, singZ, col.warn));
      pintarSolido(ctx, W, H, vista, circulo, col, circulo);
      contorno(ctx, vista, W, 1.2, col);
      if (mu) {
        punto(ctx, vista, W, C(2, 0), col.ink, 5);
        MF.flecha(ctx, t.X(2), t.Y(0), t.X(2) + 26 * e.re, t.Y(0) - 26 * e.im, col.ink, 1.8, 8);
        fantasma(ctx, vista, W, C(0.5, 0), col.ink, 'imagen');
      }
      const Fb = blasius(S.Wp, 1.2, 1);
      // fórmula G2: F* = μρ(16μ − 27Γa sen α + 27iΓa cos α)/(216πa³)
      const Fs = C(mu * (16 * mu - 27 * G * Math.sin(al)) / (216 * PI), mu * 27 * G * Math.cos(al) / (216 * PI));
      const Ff = { x: Fs.re, y: -Fs.im };
      const m = Math.hypot(Ff.x, Ff.y);
      flechaFuerza(ctx, vista, W, Ff, col, 30 + 50 * Math.min(1, m / 2));
      est.forEach(z => punto(ctx, vista, W, z, col.warn, 5));
      leyenda(ctx, W, H, col, 'Γ = 2π antihoraria; naranja: fuerza sobre el cilindro; punteado: |z| = 1,2');
      if (lect) {
        let s = 'Blasius numérico (|z| = 1,2):  F = ' + vec(Fb);
        s += '\nfórmula de G2:                 F = ' + vec(Ff);
        s += '\n|F| = ' + fmt(m, 4) + (m > 1e-9 ? ',  dirección ' + fmt(Math.atan2(Ff.y, Ff.x) * 180 / PI, 1) + '°' : '');
        if (Math.abs(+ctl.al.value - 90) < 1e-9) s += '\ncon α = 90°: F_x = μ(16μ − 27Γa)/(216πa³), nula en μ/(Γa) = 27/16 = 1,6875';
        lect.textContent = s;
      }
    });
    function act() { sal.mu.textContent = fmt(+ctl.mu.value, 4); sal.al.textContent = fmt(+ctl.al.value, 0); dib.redibujar(); }
    Object.values(ctl).forEach(el => el.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Atracciones ---------- */
  const K3 = document.getElementById('sim-atraccion');
  if (K3) {
    const q = s => K3.querySelector(s);
    const ctl = { tipo: q('#r-tipo'), d: q('#r-d') };
    const sal = { d: q('#ro-d') };
    const lect = q('#r-lectura');
    // fórmulas de la clase (a = ρ = 1, intensidades 1); devuelven (F_x, F_y)
    const formula = {
      fuente: d => ({ x: 1 / (2 * PI * d * (d * d - 1)), y: 0 }),
      vortice: d => ({ x: 1 / (2 * PI * d * (d * d - 1)), y: 0 }),
      par: () => ({ x: 0, y: 0 }),
      pared: d => ({ x: 0, y: -PI / (2 * d * d * d) })
    };
    const texto = {
      fuente: 'ρQ²a²/(2πd(d² − a²)), hacia la fuente',
      vortice: 'ρΓ²a²/(2πd(d² − a²)), hacia el vórtice',
      par: '0 (los residuos se cancelan)',
      pared: 'πρU²a⁴/(2d³), hacia la pared'
    };
    function config(tipo, d) {
      if (tipo === 'fuente') return { sing: [{ z: C(d, 0), Q: 1, G: 0 }, { z: C(1 / d, 0), Q: 1, G: 0 }, { z: C(0, 0), Q: -1, G: 0 }], Uc: null, k: null };
      if (tipo === 'vortice') return { sing: [{ z: C(d, 0), Q: 0, G: 1 }, { z: C(1 / d, 0), Q: 0, G: -1 }, { z: C(0, 0), Q: 0, G: 1 }], Uc: null, k: null };
      if (tipo === 'par') return { sing: [{ z: C(-d, 0), Q: 1, G: 0 }, { z: C(d, 0), Q: -1, G: 0 }, { z: C(-1 / d, 0), Q: 1, G: 0 }, { z: C(1 / d, 0), Q: -1, G: 0 }], Uc: null, k: null };
      // pared y = −d: W = Uz + Ua²/z + Ua²/(z + 2id); el último término es un dipolo con m = −2πUa²
      return { sing: [{ z: C(0, -2 * d), Q: 0, G: 0, m: C(-2 * PI, 0) }], Uc: C(1, 0), k: C(1, 0) };
    }
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const tipo = ctl.tipo.value, d = +ctl.d.value;
      const Hf = Math.round(H * 0.62), Hc = H - Hf;
      const cf = config(tipo, d);
      const S = sistema(cf.sing, cf.Uc, cf.k);
      const pared = tipo === 'pared';
      const vista = pared ? vistaPara(W, Hf, Math.max(3, 1.6 * d + 0.8), 0, -d / 2 + 0.6)
                          : vistaPara(W, Hf, Math.max(3, d + 1.3), 0, 0);
      const enFluido = (x, y, e) => x * x + y * y >= (1 - (e || 0)) * (1 - (e || 0)) && (!pared || y >= -d - (e || 0));
      const fueraZ = cf.sing.filter(s => abs(s.z) > 1);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hf); ctx.clip();
      const g = grilla(S.psi, vista, W, Hf, 3);
      const dd = pasoNiveles(g, 22, S.P, enFluido, vista);
      const t = conv(vista, W);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.8;
      niveles(ctx, g, dd * 0.5, dd, S.P, tipo === 'vortice' ? [[t.X(d), t.Y(0), 22]] : null); ctx.globalAlpha = 1;
      if (pared) pintarSolido(ctx, W, Hf, vista, (c, tt) => c.rect(0, tt.Y(-d), W, Hf), col, (c, tt) => { c.moveTo(0, tt.Y(-d)); c.lineTo(W, tt.Y(-d)); });
      pintarSolido(ctx, W, Hf, vista, circulo, col, circulo);
      const Rc = (1 + d) / 2;
      contorno(ctx, vista, W, Rc, col);
      fueraZ.forEach(s => { if (!pared) punto(ctx, vista, W, s.z, col.ink, 5); });
      const Fn = blasius(S.Wp, Rc, 1), Ff = formula[tipo](d);
      flechaFuerza(ctx, vista, W, Ff, col, 44);
      if (pared) { MF.flecha(ctx, 24, 28, 64, 28, col.ink, 2, 9); ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText('U', 70, 32); }
      ctx.restore();
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(0, Hf + 0.5); ctx.lineTo(W, Hf + 0.5); ctx.stroke();
      // panel inferior: |F|(d/a) en escala log-log
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      const x0 = 52, x1 = W - 16, y0 = Hf + 26, y1 = H - 22;
      if (tipo === 'par') {
        ctx.fillText('|F| sobre el cilindro: 0 para todo d (numérico: ' + Math.hypot(Fn.x, Fn.y).toExponential(1).replace('.', ',') + ')', x0, Hf + 40);
      } else {
        const dmin = 1.15, dmax = 5, f = dd2 => Math.hypot(formula[tipo](dd2).x, formula[tipo](dd2).y);
        const lfmax = Math.ceil(Math.log10(f(dmin))), lfmin = Math.floor(Math.log10(f(dmax)));
        const X = v => x0 + (x1 - x0) * Math.log(v / dmin) / Math.log(dmax / dmin);
        const Y = v => y0 + (y1 - y0) * (lfmax - Math.log10(v)) / (lfmax - lfmin);
        ctx.strokeStyle = col.line; ctx.setLineDash([3, 4]); ctx.beginPath();
        for (let e = lfmin; e <= lfmax; e++) { ctx.moveTo(x0, Y(Math.pow(10, e))); ctx.lineTo(x1, Y(Math.pow(10, e))); }
        [1.5, 2, 3, 4, 5].forEach(v => { ctx.moveTo(X(v), y0); ctx.lineTo(X(v), y1); });
        ctx.stroke(); ctx.setLineDash([]);
        for (let e = lfmin; e <= lfmax; e++) ctx.fillText('10^' + e, 8, Y(Math.pow(10, e)) + 4);
        [1.5, 2, 3, 4, 5].forEach(v => ctx.fillText(fmt(v, 1), X(v) - 9, y1 + 15));
        ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 200; i++) { const v = dmin * Math.pow(dmax / dmin, i / 200); i ? ctx.lineTo(X(v), Y(f(v))) : ctx.moveTo(X(v), Y(f(v))); }
        ctx.stroke();
        ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(X(d), Y(Math.max(1e-12, Math.hypot(Fn.x, Fn.y))), 5.5, 0, 2 * PI); ctx.fill();
        ctx.fillStyle = col['ink-2'];
        ctx.fillText('|F| vs d/a (log-log): línea = fórmula, punto = Blasius numérico', x0, Hf + 16);
      }
      if (lect) {
        let s = 'Blasius numérico (|z| = ' + fmt(Rc, 3) + '):  F = ' + vec(Fn);
        s += '\nfórmula:  F = ' + vec(Ff);
        s += '\n  ' + texto[tipo];
        if (tipo === 'fuente' || tipo === 'vortice') s += '\nimágenes en a²/d = ' + fmt(1 / d, 3) + ' y en el centro';
        if (pared) s += '\nimagen del cilindro en y = −2d = ' + fmt(-2 * d, 2) + ' (sólo su dipolo: modelo de menor orden)';
        lect.textContent = s;
      }
    });
    function act() { sal.d.textContent = fmt(+ctl.d.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener(e.tagName === 'SELECT' ? 'change' : 'input', act));
    act();
  }
})();
