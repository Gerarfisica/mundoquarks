/* Clase 02 · simulaciones.
   1) #sim-cilindro: superficie libre e isobaras de un líquido en rotación rígida (G2).
   2) #sim-tubo: tubo material de vorticidad en un flujo de estiramiento axial (G4): ω = ω0 e^{αt}, a = a0 e^{-αt/2}, ℓ = ℓ0 e^{αt}.
   3) #sim-burbuja: ecuación de Rayleigh adimensional r r'' + 3/2 r'^2 = P r^{-3γ} - 1, integrada con RK4 de paso adaptativo. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = MF.fmt;

  /* ---------- 1. Cilindro rotante ---------- */
  const C = document.getElementById('sim-cilindro');
  if (C) {
    const q = s => C.querySelector(s);
    const ctl = { om: q('#c-om'), R: q('#c-R'), H: q('#c-H'), iso: q('#c-iso') };
    const sal = { om: q('#co-om'), R: q('#co-R'), H: q('#co-H') };
    const lect = q('#c-lectura');
    const g = 9.8, rho = 1000;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, Hp, col) => {
      const Om = +ctl.om.value, R = +ctl.R.value / 100, H = +ctl.H.value / 100;
      const zL = r => H + Om * Om / (2 * g) * (r * r - R * R / 2);
      const Omc = 2 * Math.sqrt(g * H) / R;
      const fuera = Om > Omc + 1e-9;
      // escala: el recipiente (2R x 2H) ocupa el lienzo con márgenes
      const esc = Math.min((W - 60) / (2 * R), (Hp - 50) / (2 * H));
      const cx = W / 2, base = Hp - 25;
      const X = r => cx + r * esc, Y = z => base - z * esc;
      // líquido
      ctx.beginPath();
      const N = 120;
      ctx.moveTo(X(-R), Y(0));
      for (let i = 0; i <= N; i++) { const r = -R + 2 * R * i / N; ctx.lineTo(X(r), Y(Math.min(2 * H, Math.max(0, zL(r))))); }
      ctx.lineTo(X(R), Y(0)); ctx.closePath();
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 1;
      // superficie libre
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= N; i++) { const r = -R + 2 * R * i / N; const p = [X(r), Y(Math.min(2 * H, Math.max(0, zL(r))))]; if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
      // isobaras: z = zL(r) - d
      if (ctl.iso.checked) {
        ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([5, 4]);
        for (let k = 1; k <= 6; k++) {
          const d = k * 2 * H / 7;
          ctx.beginPath(); let dentro = false;
          for (let i = 0; i <= N; i++) {
            const r = -R + 2 * R * i / N; const z = zL(r) - d;
            if (z > 0 && z < Math.min(2 * H, zL(r))) { if (dentro) ctx.lineTo(X(r), Y(z)); else ctx.moveTo(X(r), Y(z)); dentro = true; } else dentro = false;
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      // nivel inicial
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(X(-R), Y(H)); ctx.lineTo(X(R), Y(H)); ctx.stroke(); ctx.setLineDash([]);
      // recipiente y eje
      ctx.strokeStyle = col.ink; ctx.lineWidth = 2.2; ctx.beginPath();
      ctx.moveTo(X(-R), Y(2 * H)); ctx.lineTo(X(-R), Y(0)); ctx.lineTo(X(R), Y(0)); ctx.lineTo(X(R), Y(2 * H)); ctx.stroke();
      ctx.strokeStyle = col['ink-2']; ctx.lineWidth = 1; ctx.setLineDash([8, 4, 2, 4]);
      ctx.beginPath(); ctx.moveTo(cx, Y(2 * H) - 12); ctx.lineTo(cx, Y(0) + 8); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '13px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = col['ink-2'];
      ctx.fillText('nivel en reposo H', X(-R) + 6, Y(H) - 5);
      if (fuera) { ctx.fillStyle = col.warn; ctx.fillText('Ω > Ω crítica: fuera del modelo', 8, 18); }
      if (lect) {
        const pc = rho * g * Math.max(0, zL(0)), pb = rho * g * Math.min(2 * H, zL(R));
        lect.textContent = 'Ω = ' + fmt(Om, 1) + ' rad/s = ' + fmt(Om * 60 / (2 * Math.PI), 0) + ' rpm' +
          '\nz_L(0) = ' + fmt(zL(0) * 100, 1) + ' cm,  z_L(R) = ' + fmt(zL(R) * 100, 1) + ' cm' +
          '\nΩ crítica = 2√(gH)/R = ' + fmt(Omc, 1) + ' rad/s' +
          '\np − p₀ en el fondo: centro ' + fmt(pc, 0) + ' Pa, borde ' + fmt(pb, 0) + ' Pa' +
          (fuera ? '\nCon Ω mayor que la crítica el centro se seca y el líquido se derrama: la fórmula de z_L deja de valer.' : '');
      }
    });
    function act() { sal.om.textContent = fmt(+ctl.om.value, 1); sal.R.textContent = fmt(+ctl.R.value, 1); sal.H.textContent = fmt(+ctl.H.value, 0); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 2. Tubo de vorticidad ---------- */
  const T = document.getElementById('sim-tubo');
  if (T) {
    const q = s => T.querySelector(s);
    const ctl = { al: q('#t-al'), w0: q('#t-w0'), t: q('#t-t') };
    const sal = { al: q('#to-al'), w0: q('#to-w0'), t: q('#to-t') };
    const lect = q('#t-lectura'), play = q('#t-play');
    const a0 = 1, l0 = 2; // cm
    let anim = null;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, Hp, col) => {
      const al = +ctl.al.value, w0 = +ctl.w0.value, t = +ctl.t.value, tmax = +ctl.t.max;
      const f = Math.exp(al * t);
      const w = w0 * f, a = a0 / Math.sqrt(f), l = l0 * f;
      const lmax = l0 * Math.exp(al * tmax);
      const esc = Math.min((W - 40) / lmax, (Hp - 60) / (2 * a0 * 2.2));
      const cx = W / 2, cy = Hp / 2 + 6;
      const ar = a * esc, lr = l * esc;
      // ángulo girado: ∫ ω/2 dt
      const fase = al > 1e-9 ? w0 / (2 * al) * (f - 1) : w0 * t / 2;
      // cuerpo del tubo
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.16;
      ctx.fillRect(cx - lr / 2, cy - ar, lr, 2 * ar); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - lr / 2, cy - ar); ctx.lineTo(cx + lr / 2, cy - ar); ctx.moveTo(cx - lr / 2, cy + ar); ctx.lineTo(cx + lr / 2, cy + ar); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx - lr / 2, cy, Math.max(2, ar * 0.3), ar, 0, 0, 2 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + lr / 2, cy, Math.max(2, ar * 0.3), ar, 0, 0, 2 * Math.PI); ctx.stroke();
      // franjas materiales que giran: posición vertical a cos(φ), visibles adelante (sen φ > 0)
      for (let k = 0; k < 6; k++) {
        const ph = fase + k * Math.PI / 3;
        const yy = cy - ar * Math.cos(ph), adelante = Math.sin(ph) > 0;
        ctx.strokeStyle = adelante ? col.ink : col['ink-2']; ctx.globalAlpha = adelante ? 0.9 : 0.35; ctx.lineWidth = adelante ? 1.8 : 1;
        ctx.beginPath(); ctx.moveTo(cx - lr / 2, yy); ctx.lineTo(cx + lr / 2, yy); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // flechas del flujo de estiramiento
      const fl = (x0, y0, x1, y1) => MF.flecha(ctx, x0, y0, x1, y1, col['ink-2'], 1.4, 8);
      fl(cx + lr / 2 + 6, cy, Math.min(W - 6, cx + lr / 2 + 34), cy); fl(cx - lr / 2 - 6, cy, Math.max(6, cx - lr / 2 - 34), cy);
      fl(cx, cy - ar - 36, cx, cy - ar - 8); fl(cx, cy + ar + 36, cx, cy + ar + 8);
      ctx.font = '13px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = col['ink-2'];
      ctx.fillText('eje z →  (estiramiento a tasa α)', 10, Hp - 10);
      if (lect) {
        const G = Math.PI * a * a * w; // cm²/s
        lect.textContent = 't = ' + fmt(t, 2) + ' s' +
          '\nω = ' + fmt(w, 3) + ' s⁻¹   (ω/ω₀ = ' + fmt(f, 3) + ')' +
          '\nℓ = ' + fmt(l, 2) + ' cm   (ℓ/ℓ₀ = ' + fmt(f, 3) + '),  a = ' + fmt(a, 3) + ' cm' +
          '\nΓ = πa²ω = ' + fmt(G, 3) + ' cm²/s  (constante)' +
          '\nvelocidad en el borde ωa/2 = ' + fmt(w * a / 2, 3) + ' cm/s';
      }
    });
    function act() { sal.al.textContent = fmt(+ctl.al.value, 2); sal.w0.textContent = fmt(+ctl.w0.value, 1); sal.t.textContent = fmt(+ctl.t.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    play.addEventListener('click', () => {
      if (anim) { cancelAnimationFrame(anim); anim = null; play.textContent = 'Reproducir'; return; }
      if (reducir) { ctl.t.value = ctl.t.max; act(); return; }
      if (+ctl.t.value >= +ctl.t.max) ctl.t.value = 0;
      play.textContent = 'Pausa';
      let ant = null;
      const paso = ts => {
        if (ant !== null) { ctl.t.value = Math.min(+ctl.t.max, +ctl.t.value + (ts - ant) / 1000 * 0.5); act(); }
        ant = ts;
        if (+ctl.t.value < +ctl.t.max) anim = requestAnimationFrame(paso); else { anim = null; play.textContent = 'Reproducir'; }
      };
      anim = requestAnimationFrame(paso);
    });
    act();
  }

  /* ---------- 3. Burbuja de Rayleigh ---------- */
  const B = document.getElementById('sim-burbuja');
  if (B) {
    const q = s => B.querySelector(s);
    const ctl = { P: q('#b-P'), g: q('#b-g'), t: q('#b-t') };
    const sal = { P: q('#bo-P'), g: q('#bo-g'), t: q('#bo-t') };
    const lect = q('#b-lectura');
    const TMAX = 6;
    let cache = { k: '', pts: null, colapso: null };
    function integrar(P, gam) {
      const k = P + '|' + gam;
      if (cache.k === k) return cache;
      const acc = (r, v) => (P * Math.pow(r, -3 * gam) - 1 - 1.5 * v * v) / r;
      let r = 1, v = 0, t = 0; const pts = [[0, 1]]; let colapso = null; let n = 0;
      while (t < TMAX && n < 400000) {
        let h = Math.min(0.002, 0.004 * r / (Math.abs(v) + 1e-9));
        h = Math.max(h, 1e-9);
        if (t + h > TMAX) h = TMAX - t;
        const k1r = v, k1v = acc(r, v);
        const k2r = v + h / 2 * k1v, k2v = acc(r + h / 2 * k1r, v + h / 2 * k1v);
        const k3r = v + h / 2 * k2v, k3v = acc(r + h / 2 * k2r, v + h / 2 * k2v);
        const k4r = v + h * k3v, k4v = acc(r + h * k3r, v + h * k3v);
        const rn = r + h / 6 * (k1r + 2 * k2r + 2 * k3r + k4r);
        const vn = v + h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
        if (!(rn > 1e-3) || !isFinite(vn)) { colapso = t + h; pts.push([t + h, 0]); break; }
        r = rn; v = vn; t += h; n++;
        if (t - pts[pts.length - 1][0] > 0.004 || r < 0.05) pts.push([t, r]);
      }
      cache = { k, pts, colapso };
      return cache;
    }
    function rEn(pts, tau) {
      let lo = 0, hi = pts.length - 1;
      if (tau >= pts[hi][0]) return pts[hi][1];
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m][0] <= tau) lo = m; else hi = m; }
      const a = pts[lo], b = pts[hi];
      return a[1] + (b[1] - a[1]) * (tau - a[0]) / (b[0] - a[0] || 1);
    }
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, Hp, col) => {
      const P = +ctl.P.value, gam = +ctl.g.value, tau = +ctl.t.value;
      const { pts, colapso } = integrar(P, gam);
      let rmax = 1; pts.forEach(p => { if (p[1] > rmax) rmax = p[1]; });
      // mínimos locales (rebotes) en orden temporal
      const minimos = [];
      for (let i = 1; i < pts.length - 1; i++) if (pts[i][1] < pts[i - 1][1] && pts[i][1] <= pts[i + 1][1] && pts[i][1] < 0.999) minimos.push(pts[i]);
      const rmin = minimos.length ? minimos[0][1] : Math.min(1, pts[pts.length - 1][1]), tmin = minimos.length ? minimos[0][0] : 0;
      const periodo = minimos.length > 1 ? minimos[1][0] - minimos[0][0] : null;
      const ytop = Math.max(1.2, rmax * 1.08);
      const m = { l: 46, r: 14, t: 14, b: 34 };
      const X = x => m.l + x / TMAX * (W - m.l - m.r), Y = y => Hp - m.b - y / ytop * (Hp - m.t - m.b);
      // ejes
      ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(m.l, m.t); ctx.lineTo(m.l, Y(0)); ctx.lineTo(W - m.r, Y(0)); ctx.stroke();
      ctx.font = '12px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = col['ink-2'];
      for (let i = 0; i <= TMAX; i++) { ctx.fillText(String(i), X(i) - 3, Y(0) + 15); }
      ctx.fillText('τ', W - m.r - 10, Y(0) - 6);
      [0, 0.5, 1].concat(ytop > 1.6 ? [1.5] : []).concat(ytop > 2.1 ? [2] : []).forEach(y => { ctx.fillText(y.toFixed(1).replace('.', ','), 8, Y(y) + 4); });
      ctx.fillText('R/R₀', 8, m.t + 2);
      // r = 1
      ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(m.l, Y(1)); ctx.lineTo(W - m.r, Y(1)); ctx.stroke(); ctx.setLineDash([]);
      // tiempo de Rayleigh
      if (P === 0) { ctx.strokeStyle = col.warn; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(X(0.9147), m.t); ctx.lineTo(X(0.9147), Y(0)); ctx.stroke(); ctx.setLineDash([]); }
      // curva
      ctx.strokeStyle = col.acc; ctx.lineWidth = 2.2; ctx.beginPath();
      pts.forEach((p, i) => { if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.stroke();
      // instante elegido y dibujo de la burbuja
      const rt = (colapso !== null && tau >= colapso) ? 0 : rEn(pts, tau);
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(tau), m.t); ctx.lineTo(X(tau), Y(0)); ctx.stroke();
      ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(X(tau), Y(rt), 4, 0, 2 * Math.PI); ctx.fill();
      const rad = 26 * rt / Math.max(1, rmax), bx = W - m.r - 40, by = m.t + 34;
      ctx.strokeStyle = col['ink-2']; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(bx, by, 26 / Math.max(1, rmax), 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(bx, by, Math.max(0.5, rad), 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
      if (lect) {
        let s = 'P = ' + fmt(P, 2) + ',  γ = ' + fmt(gam, 2) + '\nR/R₀ en τ = ' + fmt(tau, 2) + ': ' + fmt(rt, 3);
        if (colapso !== null) s += '\ncolapso en τ ≈ ' + fmt(colapso, 3) + '  (Rayleigh: 0,915)';
        else if (minimos.length) s += '\nprimer rebote: R/R₀ = ' + fmt(rmin, 3) + ' en τ ≈ ' + fmt(tmin, 2) + (periodo ? ';  período ≈ ' + fmt(periodo, 2) : '');
        else if (rmax > 1.001) s += '\nla burbuja se expande hasta R/R₀ ≈ ' + fmt(rmax, 3);
        if (Math.abs(P - 1) < 0.005) s += '\nequilibrio: la presión del gas iguala a p∞';
        lect.textContent = s;
      }
    });
    function act() { sal.P.textContent = fmt(+ctl.P.value, 2); sal.g.textContent = fmt(+ctl.g.value, 2); sal.t.textContent = fmt(+ctl.t.value, 2); dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    B.querySelectorAll('[data-pb]').forEach(b => b.addEventListener('click', () => { ctl.P.value = b.dataset.pb; act(); }));
    act();
  }
})();
