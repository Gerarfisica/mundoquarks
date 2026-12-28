/* Clase 07 · simulaciones de contornos sólidos.
   Las líneas de corriente son curvas de nivel de ψ = Im W, con W = singularidad real + sus imágenes.
   Con fuentes, ψ es multivaluada (salta en múltiplos de Q): en cada celda los valores se «desenrollan» módulo Q
   respecto de una esquina y se trazan los niveles c0 + k·Δ con Δ divisor de Q, así las líneas empalman a través de los cortes.
   1) #sim-imagenes: pared y = 0, rincón de 90° (x, y > 0) o canal |y| < 1, con una fuente, un vórtice o un dipolo.
      Imágenes por reflexión (C2–C4): fuente igual; vórtice con signo opuesto; dipolo reflejado. En el canal, 2·40 imágenes.
   2) #sim-cilindro: W = U(e^{−iα} z + a² e^{iα}/z) + Γ/(2πi) ln z, a = 1. C_p(θ) = 1 − (u_θ/U)², u_θ = Γ/(2πa) − 2U sen(θ − α).
   3) #sim-circulo: cilindro a = 1 con corriente U opcional y una fuente, un vórtice o un par fuente–sumidero en ±d;
      imágenes del teorema del círculo (C5). Panel inferior: |u| sobre el cilindro. */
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

  /* ---------- 1. Explorador de imágenes ---------- */
  const K1 = document.getElementById('sim-imagenes');
  if (K1) {
    const q = s => K1.querySelector(s);
    const ctl = { cont: q('#i-cont'), tipo: q('#i-tipo'), x: q('#i-x'), y: q('#i-y'), al: q('#i-al'), ver: q('#i-ver') };
    const sal = { x: q('#io-x'), y: q('#io-y'), al: q('#io-al') };
    const lect = q('#i-lectura');
    // reflexiones: horizontal (y = c) y vertical (x = 0)
    const reflH = (s, c) => ({ z: C(s.z.re, 2 * c - s.z.im), Q: s.Q, G: -s.G, m: s.m ? conj(s.m) : null });
    const reflV = s => ({ z: C(-s.z.re, s.z.im), Q: s.Q, G: -s.G, m: s.m ? sc(conj(s.m), -1) : null });
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const cont = ctl.cont.value, tipo = ctl.tipo.value;
      let x0 = +ctl.x.value, y0 = +ctl.y.value; const al = +ctl.al.value * PI / 180;
      if (cont === 'canal') y0 = Math.max(-0.9, Math.min(0.9, y0 - 1)); // en el canal y0 se mide desde el eje
      if (cont !== 'rincon') x0 = 0;
      const real = { z: C(x0, y0), Q: tipo === 'fuente' ? 1 : 0, G: tipo === 'vortice' ? 1 : 0, m: tipo === 'dipolo' ? C(Math.cos(al), Math.sin(al)) : null };
      let imgs = [];
      let enFluido, dentro, borde, vista;
      if (cont === 'pared') {
        imgs = [reflH(real, 0)];
        enFluido = (x, y, e) => y >= -(e || 0);
        vista = vistaPara(W, H, 3, 0, 1.2);
        dentro = (c, t) => c.rect(0, t.Y(0), W, H);
        borde = (c, t) => { c.moveTo(0, t.Y(0)); c.lineTo(W, t.Y(0)); };
      } else if (cont === 'rincon') {
        const a = reflH(real, 0), b = reflV(real), c2 = reflV(a);
        imgs = [a, b, c2];
        enFluido = (x, y, e) => x >= -(e || 0) && y >= -(e || 0);
        vista = vistaPara(W, H, 2.4, 1.6, 1.3);
        dentro = (c, t) => { c.rect(0, 0, t.X(0), H); c.rect(t.X(0), t.Y(0), W, H); };
        borde = (c, t) => { c.moveTo(t.X(0), 0); c.lineTo(t.X(0), t.Y(0)); c.lineTo(W, t.Y(0)); };
      } else {
        // canal |y| < 1: imágenes en y = 4k + y0 (mismo tipo) y 4k + 2 − y0 (reflejadas)
        for (let k = -40; k <= 40; k++) {
          if (k) imgs.push({ z: C(x0, 4 * k + y0), Q: real.Q, G: real.G, m: real.m });
          imgs.push({ z: C(x0, 4 * k + 2 - y0), Q: real.Q, G: -real.G, m: real.m ? conj(real.m) : null });
        }
        enFluido = (x, y, e) => Math.abs(y) <= 1 + (e || 0);
        vista = vistaPara(W, H, Math.max(2.5, 1.45 * W / H), 0, 0);
        dentro = (c, t) => { c.rect(0, 0, W, t.Y(1)); c.rect(0, t.Y(-1), W, H); };
        borde = (c, t) => { c.moveTo(0, t.Y(1)); c.lineTo(W, t.Y(1)); c.moveTo(0, t.Y(-1)); c.lineTo(W, t.Y(-1)); };
      }
      const todas = [real].concat(imgs);
      const S = sistema(todas, null, null);
      const g = grilla(S.psi, vista, W, H, 3);
      const d = pasoNiveles(g, tipo === 'fuente' ? 22 : 16, S.P, enFluido, vista);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.3;
      const tv = conv(vista, W), hueco = tipo === 'fuente' ? null : todas.map(s => [tv.X(s.z.re), tv.Y(s.z.im), tipo === 'dipolo' ? 30 : 16]);
      niveles(ctx, g, d * 0.5, d, S.P, hueco);
      const singZ = todas.map(s => s.z);
      // semillas extra: sobre las paredes
      const extra = [];
      for (let k = -6; k <= 6; k++) {
        if (cont === 'pared') extra.push(C(k * 0.5, 0));
        if (cont === 'rincon') { extra.push(C(k * 0.4 + 2.4, 0)); extra.push(C(0, k * 0.4 + 2.4)); extra.push(C(0.01, 0.01)); }
        if (cont === 'canal') { extra.push(C(x0 + k * 0.5, 1)); extra.push(C(x0 + k * 0.5, -1)); }
      }
      const est = estancamientos(S, vista, enFluido, singZ, extra);
      est.forEach(z => separatrices(ctx, S, z, vista, W, singZ, col.warn));
      pintarSolido(ctx, W, H, vista, dentro, col, borde);
      if (ctl.ver.checked) imgs.forEach(s => {
        if (s.z.re < vista.x0 || s.z.re > vista.x1 || s.z.im < vista.y0 || s.z.im > vista.y1) return;
        const et = s.Q ? '+Q' : (s.G ? (s.G > 0 ? '+Γ' : '−Γ') : 'μ');
        fantasma(ctx, vista, W, s.z, col.ink, et);
        if (s.m) { const t = conv(vista, W); MF.flecha(ctx, t.X(s.z.re), t.Y(s.z.im), t.X(s.z.re) + 22 * s.m.re, t.Y(s.z.im) - 22 * s.m.im, col.ink, 1.4, 7); }
      });
      punto(ctx, vista, W, real.z, col.ink, 5);
      if (real.m) { const t = conv(vista, W); MF.flecha(ctx, t.X(x0), t.Y(y0), t.X(x0) + 24 * real.m.re, t.Y(y0) - 24 * real.m.im, col.ink, 1.8, 8); }
      est.forEach(z => punto(ctx, vista, W, z, col.warn, 5));
      leyenda(ctx, W, H, col, 'naranja: estancamiento y separatrices; punteado: imágenes');
      if (lect) {
        const nombre = { fuente: 'fuente Q = 1', vortice: 'vórtice Γ = 1 (antihorario)', dipolo: 'dipolo μ = 1 a ' + fmt(+ctl.al.value, 0) + '°' }[tipo];
        let t = nombre + ' en (' + fmt(x0, 2) + '; ' + fmt(y0, 2) + ')';
        t += '\nimágenes: ' + (cont === 'canal' ? 'infinitas (se usan 161)' : imgs.length);
        t += '\nestancamiento: ' + (est.length ? est.slice(0, 4).map(z => '(' + fmt(z.re, 2) + '; ' + fmt(z.im, 2) + ')').join('  ') : 'ninguno en la ventana');
        if (tipo === 'vortice') {
          const w = S.Wp(real.z, real);
          t += '\nsi el vórtice está libre, se mueve con u = (' + fmt(w.re, 3) + '; ' + fmt(-w.im, 3) + ')';
          if (cont === 'pared') t += '\n  (C8: Γ/(4πd) = ' + fmt(1 / (4 * PI * y0), 3) + ')';
        }
        lect.textContent = t;
      }
    });
    function act() {
      const cont = ctl.cont.value;
      sal.x.textContent = cont === 'rincon' ? fmt(+ctl.x.value, 2) : '(sólo en el rincón)';
      sal.y.textContent = cont === 'canal' ? fmt(Math.max(-0.9, Math.min(0.9, +ctl.y.value - 1)), 2) + ' desde el eje' : fmt(+ctl.y.value, 2);
      sal.al.textContent = ctl.tipo.value === 'dipolo' ? fmt(+ctl.al.value, 0) : '(sólo dipolo)';
      dib.redibujar();
    }
    Object.values(ctl).forEach(e => e.addEventListener(e.tagName === 'SELECT' || e.type === 'checkbox' ? 'change' : 'input', act));
    act();
  }

  /* ---------- 2. Cilindro con circulación ---------- */
  const K2 = document.getElementById('sim-cilindro');
  if (K2) {
    const q = s => K2.querySelector(s);
    const ctl = { U: q('#y-U'), al: q('#y-al'), G: q('#y-G') };
    const sal = { U: q('#yo-U'), al: q('#yo-al'), G: q('#yo-G') };
    const lect = q('#y-lectura');
    const a = 1;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const U = +ctl.U.value, al = +ctl.al.value * PI / 180, G = +ctl.G.value;
      const Hf = Math.round(H * 0.64), Hc = H - Hf;
      const Uc = C(U * Math.cos(al), -U * Math.sin(al));
      const S = sistema(G ? [{ z: C(0, 0), Q: 0, G: G, m: null }] : [], Uc, sc(conj(Uc), a * a));
      const vista = vistaPara(W, Hf, 3.2, 0, 0);
      const enFluido = (x, y, e) => x * x + y * y >= (a - (e || 0)) * (a - (e || 0));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hf); ctx.clip();
      const g = grilla(S.psi, vista, W, Hf, 3);
      const d = pasoNiveles(g, 22, 0, enFluido, vista);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.3;
      niveles(ctx, g, 0, d, 0);
      // estancamientos: sobre el cilindro si |Γ| ≤ 4πUa; si no, uno afuera en la dirección perpendicular a U
      const est = [], k = U > 0 ? G / (4 * PI * U * a) : Infinity;
      if (Math.abs(k) <= 1) { const t1 = Math.asin(k) + al, t2 = PI - Math.asin(k) + al; est.push(C(a * Math.cos(t1), a * Math.sin(t1))); if (Math.abs(Math.abs(k) - 1) > 1e-9) est.push(C(a * Math.cos(t2), a * Math.sin(t2))); }
      else if (U > 0) { const r = (Math.abs(G) + Math.sqrt(G * G - 16 * PI * PI * U * U * a * a)) / (4 * PI * U), ph = al + (G > 0 ? 1 : -1) * PI / 2; est.push(C(r * Math.cos(ph), r * Math.sin(ph))); }
      est.forEach(z => separatrices(ctx, S, z, vista, W, [C(0, 0)], col.warn));
      pintarSolido(ctx, W, Hf, vista, (c, tt) => c.arc(tt.X(0), tt.Y(0), a * tt.s, 0, 2 * PI), col, (c, tt) => c.arc(tt.X(0), tt.Y(0), a * tt.s, 0, 2 * PI));
      est.forEach(z => punto(ctx, vista, W, z, col.warn, 5));
      // flecha del viento
      MF.flecha(ctx, 30, 40, 30 + 40 * Math.cos(al), 40 - 40 * Math.sin(al), col.ink, 2, 9);
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText('U', 34 + 44 * Math.cos(al), 44 - 44 * Math.sin(al));
      ctx.restore();
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(0, Hf + 0.5); ctx.lineTo(W, Hf + 0.5); ctx.stroke();
      // C_p(θ)
      let cpm = 0; for (let i = 0; i <= 360; i++) { const ut = G / (2 * PI * a) - 2 * U * Math.sin(i * PI / 180 - al); cpm = Math.min(cpm, 1 - ut * ut / (U * U)); }
      const cmin = Math.min(-3, Math.floor(cpm)), yC = c => Hf + 18 + (1 - Math.max(cmin, c)) / (1 - cmin) * (Hc - 28), xT = th => 40 + (W - 56) * th / 360;
      ctx.strokeStyle = col.line; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(40, yC(0)); ctx.lineTo(W - 16, yC(0)); ctx.moveTo(40, yC(-3)); ctx.lineTo(W - 16, yC(-3)); ctx.stroke(); ctx.setLineDash([]);
      let cpMin = 1, thMin = 0;
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 360; i++) {
        const th = i * PI / 180, ut = G / (2 * PI * a) - 2 * U * Math.sin(th - al), cp = U > 0 ? 1 - ut * ut / (U * U) : 0;
        if (cp < cpMin) { cpMin = cp; thMin = i; }
        i ? ctx.lineTo(xT(i), yC(cp)) : ctx.moveTo(xT(i), yC(cp));
      }
      ctx.stroke();
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.fillText('C_p(θ) sobre el cilindro, θ de 0° a 360° (eje vertical: de 1 a ' + fmt(cmin, 0) + ')', 44, Hf + 14);
      ctx.fillText('0', 26, yC(0) + 4); ctx.fillText('−3', 18, yC(-3) + 4);
      if (lect) {
        let s = 'Γ/(4πUa) = ' + (U > 0 ? fmt(k, 3) : '∞');
        if (Math.abs(k) <= 1) s += '\nestancamiento: θ = ' + est.map(z => fmt(((Math.atan2(z.im, z.re) * 180 / PI) + 360) % 360, 1) + '°').join(' y ');
        else s += '\nestancamiento fuera del cilindro, a r = ' + (est[0] ? fmt(abs(est[0]), 3) : '—');
        s += '\nC_p mínimo = ' + fmt(cpMin, 2) + ' en θ = ' + thMin + '°';
        s += '\nfuerza por unidad de longitud: F = ρUΓ, perpendicular a U';
        s += '\nC_L = F/(½ρU²·2a) = |Γ|/(Ua) = ' + (U > 0 ? fmt(Math.abs(G) / (U * a), 2) : '—') + ',  resistencia: 0';
        s += '\nsentido: ' + (G === 0 ? '—' : (G < 0 ? 'U girada 90° antihorario (Γ horaria)' : 'U girada 90° horario (Γ antihoraria)'));
        lect.textContent = s;
      }
    });
    function act() { sal.U.textContent = fmt(+ctl.U.value, 2); sal.al.textContent = fmt(+ctl.al.value, 0); sal.G.textContent = fmt(+ctl.G.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Teorema del círculo ---------- */
  const K3 = document.getElementById('sim-circulo');
  if (K3) {
    const q = s => K3.querySelector(s);
    const ctl = { tipo: q('#o-tipo'), d: q('#o-d'), U: q('#o-U') };
    const sal = { d: q('#oo-d'), U: q('#oo-U') };
    const lect = q('#o-lectura');
    const a = 1;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const tipo = ctl.tipo.value, d = +ctl.d.value, U = +ctl.U.value;
      const Hf = Math.round(H * 0.64), Hc = H - Hf;
      let reales = [], imgs = [];
      const inv = x => a * a / x;
      if (tipo === 'fuente') { reales = [{ z: C(d, 0), Q: 1, G: 0 }]; imgs = [{ z: C(inv(d), 0), Q: 1, G: 0 }, { z: C(0, 0), Q: -1, G: 0 }]; }
      else if (tipo === 'vortice') { reales = [{ z: C(d, 0), Q: 0, G: 1 }]; imgs = [{ z: C(inv(d), 0), Q: 0, G: -1 }, { z: C(0, 0), Q: 0, G: 1 }]; }
      else { reales = [{ z: C(-d, 0), Q: 1, G: 0 }, { z: C(d, 0), Q: -1, G: 0 }]; imgs = [{ z: C(-inv(d), 0), Q: 1, G: 0 }, { z: C(inv(d), 0), Q: -1, G: 0 }]; }
      const todas = reales.concat(imgs);
      const S = sistema(todas, U ? C(U, 0) : null, U ? C(U * a * a, 0) : null);
      const vista = vistaPara(W, Hf, Math.max(3, d + 1.2), 0, 0);
      const enFluido = (x, y, e) => x * x + y * y >= (a - (e || 0)) * (a - (e || 0));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hf); ctx.clip();
      const g = grilla(S.psi, vista, W, Hf, 3);
      const dd = pasoNiveles(g, 24, S.P, enFluido, vista);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.3;
      const tv = conv(vista, W);
      niveles(ctx, g, dd * 0.5, dd, S.P, todas.filter(s => s.G).map(s => [tv.X(s.z.re), tv.Y(s.z.im), 22]));
      const singZ = todas.map(s => s.z);
      const extra = []; for (let i = 0; i < 24; i++) extra.push(C(a * Math.cos(i * PI / 12), a * Math.sin(i * PI / 12)));
      const est = estancamientos(S, vista, enFluido, singZ, extra);
      est.forEach(z => separatrices(ctx, S, z, vista, W, singZ, col.warn));
      pintarSolido(ctx, W, Hf, vista, (c, tt) => c.arc(tt.X(0), tt.Y(0), a * tt.s, 0, 2 * PI), col, (c, tt) => c.arc(tt.X(0), tt.Y(0), a * tt.s, 0, 2 * PI));
      imgs.forEach(s => fantasma(ctx, vista, W, s.z, col.ink, s.Q ? (s.Q > 0 ? '+Q' : '−Q') : (s.G > 0 ? '+Γ' : '−Γ')));
      reales.forEach(s => punto(ctx, vista, W, s.z, col.ink, 5));
      est.forEach(z => punto(ctx, vista, W, z, col.warn, 5));
      ctx.restore();
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(0, Hf + 0.5); ctx.lineTo(W, Hf + 0.5); ctx.stroke();
      // |u| sobre el cilindro
      const vals = []; let umax = 0, thMax = 0;
      for (let i = 0; i <= 360; i++) { const th = i * PI / 180, w = S.Wp(C(a * Math.cos(th), a * Math.sin(th))); const u = abs(w); vals.push(u); if (u > umax) { umax = u; thMax = i; } }
      const tope = umax > 0 ? umax * 1.1 : 1, yU = u => H - 10 - u / tope * (Hc - 30), xT = th => 40 + (W - 56) * th / 360;
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.beginPath();
      vals.forEach((u, i) => i ? ctx.lineTo(xT(i), yU(u)) : ctx.moveTo(xT(i), yU(u))); ctx.stroke();
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.fillText('|u| sobre el cilindro, θ de 0° a 360° (p = p∞ − ½ρ|u|² si U = 0)', 44, Hf + 14);
      if (lect) {
        const imTxt = imgs.map(s => (s.Q ? (s.Q > 0 ? '+Q' : '−Q') : (s.G > 0 ? '+Γ' : '−Γ')) + ' en x = ' + fmt(s.z.re, 3)).join(';  ');
        let s = 'imágenes: ' + imTxt;
        s += '\nestancamiento: ' + (est.length ? est.slice(0, 4).map(z => '(' + fmt(z.re, 2) + '; ' + fmt(z.im, 2) + ')').join('  ') : 'ninguno');
        s += '\n|u| máx sobre el cilindro = ' + fmt(umax, 4) + ' en θ = ' + thMax + '°';
        if (tipo === 'fuente' && !U) s += '\n  (G5: Qd/(π(d² − a²)) = ' + fmt(d / (PI * (d * d - 1)), 4) + ')';
        if (tipo === 'vortice') { const w = S.Wp(reales[0].z, reales[0]); s += '\nvórtice libre: u = (' + fmt(w.re, 4) + '; ' + fmt(-w.im, 4) + ')'; }
        lect.textContent = s;
      }
    });
    function act() { sal.d.textContent = fmt(+ctl.d.value, 2); sal.U.textContent = fmt(+ctl.U.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener(e.tagName === 'SELECT' ? 'change' : 'input', act));
    act();
  }
})();
