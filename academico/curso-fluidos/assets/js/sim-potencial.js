/* Clase 06 · simulaciones de flujo potencial plano.
   Líneas de corriente = curvas de nivel de ψ = Im W, trazadas con «marching squares» sobre una grilla.
   Las celdas donde ψ salta (corte del logaritmo de una fuente) se omiten.
   1) #sim-constructor: W = U e^{-iα} z + (Q − iΓ)/(2π) ln z − μ/(2π z), todo en el origen.
      Estancamiento: U e^{-iα} z² + (Q − iΓ) z/(2π) + μ/(2π) = 0 (cuadrática).
   2) #sim-semicuerpo: W = U z + Q/(2π) ln z − Q/(2π) ln(z − L) (L = 0: sin sumidero, semicuerpo).
      Contorno = línea ψ = ψ(S) por el punto de estancamiento delantero; C_p = 1 − |W'|²/U² sobre él.
   3) #sim-binaria (G5): fuente Q en d (estrella), sumidero −Q en 0 (agujero negro), vórtice Γ en 0, en d o Γ/2 en cada uno.
      Unidades Q = d = 1; tiempos en d²/Q. Partícula trazadora integrada con RK4 de paso adaptativo. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const PI = Math.PI;

  /* ---------- complejos mínimos ---------- */
  const C = (re, im) => ({ re: re, im: im || 0 });
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const sub = (a, b) => C(a.re - b.re, a.im - b.im);
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const sc = (a, s) => C(a.re * s, a.im * s);
  const abs = a => Math.hypot(a.re, a.im);
  function csqrt(a) { const r = abs(a), t = Math.atan2(a.im, a.re) / 2; return C(Math.sqrt(r) * Math.cos(t), Math.sqrt(r) * Math.sin(t)); }

  /* ---------- curvas de nivel ---------- */
  // f(x,y) -> ψ; vista {x0,x1,y0,y1}; dibuja niveles con el estilo dado. salto: diferencia máxima permitida dentro de una celda.
  function grilla(f, vista, W, H, paso) {
    const nx = Math.max(20, Math.round(W / paso)), ny = Math.max(14, Math.round(H / paso));
    const v = new Float64Array((nx + 1) * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = vista.x0 + (vista.x1 - vista.x0) * i / nx, y = vista.y1 - (vista.y1 - vista.y0) * j / ny;
      v[j * (nx + 1) + i] = f(x, y);
    }
    return { nx, ny, v, W, H };
  }
  // g2 (opcional): la misma ψ con otro corte del logaritmo; se usa en las celdas donde g salta.
  function niveles(ctx, g, lista, salto, g2) {
    const { nx, ny, W, H } = g, dx = W / nx, dy = H / ny;
    ctx.beginPath();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let v = g.v;
      let a = v[j * (nx + 1) + i], b = v[j * (nx + 1) + i + 1], c = v[(j + 1) * (nx + 1) + i + 1], d = v[(j + 1) * (nx + 1) + i];
      let mn = Math.min(a, b, c, d), mx = Math.max(a, b, c, d);
      if (salto && mx - mn > salto && g2) {
        v = g2.v;
        a = v[j * (nx + 1) + i]; b = v[j * (nx + 1) + i + 1]; c = v[(j + 1) * (nx + 1) + i + 1]; d = v[(j + 1) * (nx + 1) + i];
        mn = Math.min(a, b, c, d); mx = Math.max(a, b, c, d);
      }
      if (!isFinite(a) || !isFinite(b) || !isFinite(c) || !isFinite(d)) continue;
      if (salto && mx - mn > salto) continue;
      const x = i * dx, y = j * dy;
      for (const L of lista) {
        if (L < mn || L > mx) continue;
        const p = [];
        if ((a - L) * (b - L) < 0) p.push([x + dx * (L - a) / (b - a), y]);
        if ((b - L) * (c - L) < 0) p.push([x + dx, y + dy * (L - b) / (c - b)]);
        if ((d - L) * (c - L) < 0) p.push([x + dx * (L - d) / (c - d), y + dy]);
        if ((a - L) * (d - L) < 0) p.push([x, y + dy * (L - a) / (d - a)]);
        if (p.length >= 2) { ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); }
        if (p.length === 4) { ctx.moveTo(p[2][0], p[2][1]); ctx.lineTo(p[3][0], p[3][1]); }
      }
    }
    ctx.stroke();
  }
  // niveles equiespaciados; si hay un salto de período P (caudal), el paso divide a P para que las líneas empalmen entre cortes
  function listaNiveles(lo, hi, n, P) {
    let d = (hi - lo) / n; const out = [];
    if (!(hi > lo)) return out;
    if (P) { const k = Math.max(1, Math.round(P / d)); d = P / k; }
    for (let L = (Math.floor(lo / d) + 0.5) * d; L <= hi; L += d) out.push(L);
    return out;
  }
  function cuantil(g, q) {
    const a = Array.from(g.v).filter(isFinite).sort((x, y) => x - y);
    return a[Math.min(a.length - 1, Math.max(0, Math.floor(q * a.length)))];
  }
  // flechitas de dirección en una grilla gruesa
  function flechitas(ctx, vel, vista, W, H, color, n) {
    const sx = W / (vista.x1 - vista.x0);
    ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.55;
    const ni = n, nj = Math.max(4, Math.round(n * H / W));
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) {
      const px = (i + 0.5) * W / ni, py = (j + 0.5) * H / nj;
      const x = vista.x0 + px / sx, y = vista.y1 - py / sx;
      const u = vel(x, y); const m = Math.hypot(u[0], u[1]);
      if (!isFinite(m) || m < 1e-9) continue;
      const ex = u[0] / m, ey = -u[1] / m, s = 7;
      ctx.beginPath(); ctx.moveTo(px - ex * s, py - ey * s); ctx.lineTo(px + ex * s, py + ey * s);
      ctx.lineTo(px + ex * s - (ex * 4 - ey * 3), py + ey * s - (ey * 4 + ex * 3));
      ctx.moveTo(px + ex * s, py + ey * s); ctx.lineTo(px + ex * s - (ex * 4 + ey * 3), py + ey * s - (ey * 4 - ex * 3));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // separatrices: las cuatro líneas de corriente que salen de un punto de estancamiento z0 (W'(z0) = 0).
  // Cerca de z0, W ≈ ½W''(z0)(z − z0)²: las líneas forman ángulos φ con arg W'' + 2φ = kπ. Se integran por longitud de arco.
  function separatrices(ctx, Wp, z0, vista, W, H, sing, color) {
    const sx = W / (vista.x1 - vista.x0), X = x => (x - vista.x0) * sx, Y = y => (vista.y1 - y) * sx;
    const e = 1e-4 * (vista.x1 - vista.x0);
    const W2 = div(sub(Wp(add(z0, C(e, 0))), Wp(sub(z0, C(e, 0)))), C(2 * e, 0));
    const ar = Math.atan2(W2.im, W2.re), h = (vista.x1 - vista.x0) / 500;
    const dir = z => { const w = Wp(z), m = abs(w); return m > 0 && isFinite(m) ? C(w.re / m, -w.im / m) : null; };
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const ph = (k * PI - ar) / 2;
      let z = add(z0, C(3 * h * Math.cos(ph), 3 * h * Math.sin(ph)));
      const d0 = dir(z); if (!d0) continue;
      const sg = d0.re * Math.cos(ph) + d0.im * Math.sin(ph) >= 0 ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(X(z0.re), Y(z0.im)); ctx.lineTo(X(z.re), Y(z.im));
      for (let n = 0; n < 3000; n++) {
        const k1 = dir(z); if (!k1) break;
        const k2 = dir(add(z, sc(k1, sg * h / 2))); if (!k2) break;
        z = add(z, sc(k2, sg * h));
        ctx.lineTo(X(z.re), Y(z.im));
        if (sing.some(q => abs(sub(z, q)) < 2 * h)) break;
        const m = 0.15 * (vista.x1 - vista.x0);
        if (z.re < vista.x0 - m || z.re > vista.x1 + m || z.im < vista.y0 - m || z.im > vista.y1 + m) break;
        if (n > 20 && abs(sub(z, z0)) < h) break; // volvió al punto (separatriz cerrada)
      }
      ctx.stroke();
    }
  }
  function vistaPara(W, H, semiancho, cx, cy) {
    const sy = semiancho * H / W;
    return { x0: (cx || 0) - semiancho, x1: (cx || 0) + semiancho, y0: (cy || 0) - sy, y1: (cy || 0) + sy };
  }
  function punto(ctx, vista, W, x, y, color, r) {
    const sx = W / (vista.x1 - vista.x0);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc((x - vista.x0) * sx, (vista.y1 - y) * sx, r || 4.5, 0, 2 * PI); ctx.fill();
  }

  /* ---------- 1. Constructor de flujos ---------- */
  const K1 = document.getElementById('sim-constructor');
  if (K1) {
    const q = s => K1.querySelector(s);
    const ctl = { U: q('#c-U'), al: q('#c-al'), Q: q('#c-Q'), G: q('#c-G'), mu: q('#c-mu') };
    const sal = { U: q('#co-U'), al: q('#co-al'), Q: q('#co-Q'), G: q('#co-G'), mu: q('#co-mu') };
    const pre = q('#c-pre'), lect = q('#c-lectura');
    const presets = {
      semicuerpo: { U: 1, al: 0, Q: 2, G: 0, mu: 0 },
      cilindro: { U: 1, al: 0, Q: 0, G: 0, mu: -6.28 },
      cilrot: { U: 1, al: 0, Q: 0, G: 4, mu: -6.28 },
      desague: { U: 0, al: 0, Q: -2, G: 4, mu: 0 },
      dipolo: { U: 0, al: 0, Q: 0, G: 0, mu: 2 },
      vortice: { U: 0, al: 0, Q: 0, G: 3, mu: 0 },
      uniforme: { U: 1, al: 30, Q: 0, G: 0, mu: 0 }
    };
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const U = +ctl.U.value, al = +ctl.al.value * PI / 180, Q = +ctl.Q.value, G = +ctl.G.value, mu = +ctl.mu.value;
      const vista = vistaPara(W, H, 3);
      const psiB = rama => (x, y) => {
        const r2 = x * x + y * y;
        let th = Math.atan2(y, x); if (rama && th < 0) th += 2 * PI;
        return U * (y * Math.cos(al) - x * Math.sin(al)) + Q * th / (2 * PI) - G * Math.log(r2) / (4 * PI) + mu * y / (2 * PI * r2);
      };
      const psi = psiB(0);
      const Wp = z => { // u_x − i u_y
        let w = C(U * Math.cos(al), -U * Math.sin(al));
        w = add(w, div(C(Q / (2 * PI), -G / (2 * PI)), z));
        w = add(w, div(C(mu / (2 * PI), 0), mul(z, z)));
        return w;
      };
      const vel = (x, y) => { const w = Wp(C(x, y)); return [w.re, -w.im]; };
      const g = grilla(psi, vista, W, H, 3), g2 = Math.abs(Q) > 1e-9 ? grilla(psiB(1), vista, W, H, 3) : null;
      const lo = cuantil(g, 0.03), hi = cuantil(g, 0.97);
      const lista = listaNiveles(lo, hi, 26, Math.abs(Q) > 1e-9 ? Math.abs(Q) : 0);
      const salto = Math.abs(Q) > 1e-9 ? Math.abs(Q) * 0.45 : 0;
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.3;
      niveles(ctx, g, lista, salto, g2);
      // estancamiento: a z² + b z + c = 0
      const a = C(U * Math.cos(al), -U * Math.sin(al)), b = C(Q / (2 * PI), -G / (2 * PI)), c = C(mu / (2 * PI), 0);
      const est = [];
      if (abs(a) > 1e-9) {
        const disc = csqrt(sub(mul(b, b), sc(mul(a, c), 4)));
        [add(sc(b, -1), disc), sub(sc(b, -1), disc)].forEach(n => est.push(div(n, sc(a, 2))));
      } else if (abs(b) > 1e-9) est.push(div(sc(c, -1), b));
      const estOk = est.filter(z => abs(z) > 1e-6 && isFinite(z.re));
      // separatrices: nivel de ψ por cada punto de estancamiento
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2;
      estOk.forEach(z => separatrices(ctx, Wp, z, vista, W, H, [C(0, 0)], col.warn));
      flechitas(ctx, vel, vista, W, H, col['ink-2'], 13);
      if (Math.abs(Q) + Math.abs(G) + Math.abs(mu) > 1e-9) punto(ctx, vista, W, 0, 0, col.ink, 4);
      estOk.forEach(z => punto(ctx, vista, W, z.re, z.im, col.warn, 5));
      ctx.font = fuente;
      const leyenda = 'naranja: estancamiento y separatrices';
      ctx.fillStyle = col.bg; ctx.fillRect(6, H - 26, ctx.measureText(leyenda).width + 10, 20);
      ctx.fillStyle = col['ink-2']; ctx.fillText(leyenda, 11, H - 11);
      if (lect) {
        const sg = v => (v < 0 ? ' − ' : ' + ') + fmt(Math.abs(v), 2);
        const partes = [];
        if (U) partes.push(fmt(U, 2) + ' e^(−i ' + fmt(+ctl.al.value, 0) + '°) z');
        if (Q || G) partes.push('(' + fmt(Q, 2) + (G < 0 ? ' + ' : ' − ') + 'i ' + fmt(Math.abs(G), 2) + ')/(2π) ln z');
        if (mu) partes.push((mu > 0 ? '−' : '') + fmt(Math.abs(mu), 2) + '/(2π z)');
        let t = 'W = ' + partes.join(' + ').replace('+ −', '− ');
        if (!U && !Q && !G && !mu) t = 'W = 0 (fluido en reposo)';
        t += '\n∮ W′ dz (alrededor del origen) = Γ + iQ = ' + fmt(G, 2) + sg(Q) + ' i';
        t += '\nestancamiento: ' + (estOk.length ? estOk.map(z => '(' + fmt(z.re, 2) + '; ' + fmt(z.im, 2) + ')').join('  ') : 'ninguno a distancia finita');
        const lej = U ? 'corriente uniforme' : (Q || G ? (Q && G ? 'espiral (fuente + vórtice)' : (Q ? 'fuente' : 'vórtice')) : (mu ? 'dipolo' : '—'));
        t += '\nlejos domina: ' + lej;
        lect.textContent = t;
      }
    });
    function act() {
      sal.U.textContent = fmt(+ctl.U.value, 2); sal.al.textContent = fmt(+ctl.al.value, 0);
      sal.Q.textContent = fmt(+ctl.Q.value, 2); sal.G.textContent = fmt(+ctl.G.value, 2); sal.mu.textContent = fmt(+ctl.mu.value, 2);
      dib.redibujar();
    }
    Object.values(ctl).forEach(e => e.addEventListener('input', () => { if (pre) pre.value = ''; act(); }));
    if (pre) pre.addEventListener('change', () => {
      const p = presets[pre.value]; if (!p) return;
      Object.keys(p).forEach(k => { ctl[k].value = p[k]; }); act();
    });
    act();
  }

  /* ---------- 2. Semicuerpo y óvalo de Rankine ---------- */
  const K2 = document.getElementById('sim-semicuerpo');
  if (K2) {
    const q = s => K2.querySelector(s);
    const ctl = { U: q('#s-U'), Q: q('#s-Q'), L: q('#s-L') };
    const sal = { U: q('#so-U'), Q: q('#so-Q'), L: q('#so-L') };
    const lect = q('#s-lectura');
    const rho = 1000;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const U = +ctl.U.value, Q = +ctl.Q.value, L = +ctl.L.value;
      const a = Q / (2 * PI * U);
      // zona superior: flujo; zona inferior: C_p sobre el cuerpo
      const Hf = Math.round(H * 0.62), Hc = H - Hf;
      // vista: en unidades de a, escalada para que entre el cuerpo
      const semi = Math.max(5 * a, L ? (L / 2 + 3 * a) : 0);
      const cx = L ? L / 2 : 2.2 * a;
      const vista = vistaPara(W, Hf, semi * 1.15, cx, 0);
      const ovalo = L > 0;
      const psi = (x, y) => U * y + Q / (2 * PI) * (Math.atan2(y, x) - (ovalo ? Math.atan2(y, x - L) : 0));
      const Wp = (x, y) => { const z = C(x, y); let w = add(C(U, 0), div(C(Q / (2 * PI), 0), z)); if (ovalo) w = sub(w, div(C(Q / (2 * PI), 0), sub(z, C(L, 0)))); return w; };
      // estancamiento delantero: U + Q/2π (1/x − 1/(x−L)) = 0 con x < 0
      let xs = -a;
      if (ovalo) xs = L / 2 - Math.sqrt(L * L / 4 + Q * L / (2 * PI * U)); // raíz de x² − Lx − QL/(2πU) = 0
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hf); ctx.clip();
      const g = grilla((x, y) => psi(x, Math.abs(y)), vista, W, Hf, 3); // simétrica: sin corte del logaritmo
      const psS = psi(xs, 1e-9);
      const ps = []; const dS = U * (vista.y1 - vista.y0) / 18;
      for (let k = -9; k <= 9; k++) ps.push((ovalo ? 0 : psS) + k * dS + dS * 0.01);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2;
      niveles(ctx, g, ps, 0);
      // cuerpo: recorrer el contorno por θ (semicuerpo) o por búsqueda radial (óvalo)
      const cuerpo = [];
      const sx = W / (vista.x1 - vista.x0);
      const X = x => (x - vista.x0) * sx, Y = y => (vista.y1 - y) * sx;
      if (!ovalo) {
        for (let i = 0; i <= 400; i++) { const th = PI - 1e-4 - i * (PI - 0.03) / 400; const r = a * (PI - th) / Math.sin(th); cuerpo.push([r * Math.cos(th), r * Math.sin(th)]); }
      } else {
        // para cada x entre los dos estancamientos, buscar y > 0 con ψ = 0 (bisección)
        const xe = L - xs; // simétrico respecto de L/2
        for (let i = 0; i <= 300; i++) {
          const x = xs + (xe - xs) * i / 300;
          let y0 = 1e-9, y1 = 10 * a + L;
          const f = y => psi(x, y);
          // ψ < 0 adentro, cerca del eje; ψ → +∞ arriba
          if (f(y0) >= 0) { cuerpo.push([x, 0]); continue; }
          for (let k = 0; k < 60; k++) { const m = (y0 + y1) / 2; if (f(m) < 0) y0 = m; else y1 = m; }
          cuerpo.push([x, (y0 + y1) / 2]);
        }
      }
      ctx.fillStyle = col['ink-2']; ctx.globalAlpha = 0.28; ctx.beginPath();
      cuerpo.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])));
      for (let i = cuerpo.length - 1; i >= 0; i--) ctx.lineTo(X(cuerpo[i][0]), Y(-cuerpo[i][1]));
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col.ink; ctx.lineWidth = 1.8; ctx.stroke();
      punto(ctx, vista, W, 0, 0, col.acc, 4); if (ovalo) punto(ctx, vista, W, L, 0, col.ink, 4);
      punto(ctx, vista, W, xs, 0, col.warn, 5);
      ctx.restore();
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(0, Hf + 0.5); ctx.lineTo(W, Hf + 0.5); ctx.stroke();
      // C_p sobre la mitad superior del cuerpo, en función de x
      const cps = cuerpo.map(p => { const w = Wp(p[0], p[1] + 1e-9); return [p[0], 1 - (w.re * w.re + w.im * w.im) / (U * U)]; }).filter(p => isFinite(p[1]));
      let cpMin = 1, xMin = 0, yMin = 0;
      cuerpo.forEach((p, i) => { const c = cps[i]; if (c && c[1] < cpMin) { cpMin = c[1]; xMin = p[0]; yMin = p[1]; } });
      const yC = c => Hf + 16 + (1 - c) / 3 * (Hc - 30); // C_p de 1 (arriba) a −2 (abajo)
      ctx.strokeStyle = col.line; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(0, yC(0)); ctx.lineTo(W, yC(0)); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.beginPath();
      let primero = true;
      cps.forEach(p => { const px = X(p[0]); if (px < 0 || px > W) return; const py = Math.max(Hf + 4, Math.min(H - 4, yC(p[1]))); if (primero) { ctx.moveTo(px, py); primero = false; } else ctx.lineTo(px, py); });
      ctx.stroke();
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.fillText('C_p sobre el cuerpo (eje: x)', 10, Hf + 14); ctx.fillText('C_p = 0', W - 60, yC(0) - 4);
      if (lect) {
        const sem = ovalo ? Math.max(...cuerpo.map(p => p[1])) : Q / (2 * U);
        lect.textContent = 'a = Q/(2πU) = ' + fmt(a, 3) + ' m' +
          '\nestancamiento delantero en x = ' + fmt(xs, 3) + ' m' +
          (ovalo ? '\nlargo total = ' + fmt(L - 2 * xs, 3) + ' m,  semiespesor = ' + fmt(sem, 3) + ' m' : '\nsemiancho lejano Q/(2U) = ' + fmt(sem, 3) + ' m') +
          '\n|u|máx = ' + fmt(Math.sqrt(1 - cpMin), 3) + ' U en (' + fmt(xMin, 2) + '; ' + fmt(yMin, 2) + ') m' +
          '\nC_p mín = ' + fmt(cpMin, 3) + ',  p_mín − p∞ = ' + fmt(0.5 * rho * U * U * cpMin, 0) + ' Pa' +
          '\np_s − p∞ = ½ρU² = ' + fmt(0.5 * rho * U * U, 0) + ' Pa (agua)';
      }
    });
    function act() { sal.U.textContent = fmt(+ctl.U.value, 1); sal.Q.textContent = fmt(+ctl.Q.value, 2); sal.L.textContent = +ctl.L.value ? fmt(+ctl.L.value, 2) : 'sin sumidero'; dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Estrella binaria ---------- */
  const K3 = document.getElementById('sim-binaria');
  if (K3) {
    const q = s => K3.querySelector(s);
    const ctl = { G: q('#b-G'), loc: q('#b-loc'), be: q('#b-be') };
    const sal = { G: q('#bo-G'), be: q('#bo-be') };
    const btn = q('#b-soltar'), lect = q('#b-lectura');
    let traza = [], tFinal = null, anim = null;
    const fr = () => { const loc = ctl.loc.value; return loc === 'estrella' ? [0, 1] : loc === 'ambos' ? [0.5, 0.5] : [1, 0]; };
    function Wp(z, G) { // Q = d = 1
      const [f0, f1] = fr();
      let w = div(C(1 / (2 * PI), 0), sub(z, C(1, 0)));
      w = sub(w, div(C(1 / (2 * PI), 0), z));
      w = add(w, div(C(0, -G * f0 / (2 * PI)), z));
      w = add(w, div(C(0, -G * f1 / (2 * PI)), sub(z, C(1, 0))));
      return w;
    }
    function estanc(G) {
      if (G < 1e-9) return null;
      const loc = ctl.loc.value;
      if (loc === 'estrella') return C(0, -1 / G);
      if (loc === 'ambos') return C(0.5, -1 / G);
      return C(1, -1 / G);
    }
    function trayecto(G, be) {
      const v = p => { const w = Wp(p, G); return C(w.re, -w.im); };
      let p = C(1 + 1e-3 * Math.cos(be), 1e-3 * Math.sin(be)), t = PI * 1e-6;
      const pts = [[p.re, p.im, t]];
      let n = 0;
      while (abs(p) > 2e-3 && t < 60 && n < 200000) {
        const s = abs(v(p));
        const h = Math.max(1e-7, Math.min(0.01, 0.01 * Math.min(abs(p), abs(sub(p, C(1, 0)))) / Math.max(s, 1e-9)));
        const k1 = v(p), k2 = v(add(p, sc(k1, h / 2))), k3 = v(add(p, sc(k2, h / 2))), k4 = v(add(p, sc(k3, h)));
        p = add(p, sc(add(add(k1, sc(k2, 2)), add(sc(k3, 2), k4)), h / 6)); t += h; n++;
        if (n % 4 === 0) pts.push([p.re, p.im, t]);
      }
      const llego = abs(p) <= 2e-3;
      if (llego) t += PI * abs(p) * abs(p); // último tramo: caída radial al sumidero
      pts.push([p.re, p.im, t]);
      return { pts, T: llego ? t : null };
    }
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const G = +ctl.G.value;
      const vista = vistaPara(W, H, 2.4, 0.5, -0.4);
      const [f0, f1] = fr();
      const psiB = rama => (x, y) => {
        const z = C(x, y), r = div(sub(z, C(1, 0)), z);
        let a = Math.atan2(r.im, r.re); if (rama && a < 0) a += 2 * PI; // rama 1: corte fuera del segmento
        return a / (2 * PI) - G * (f0 * Math.log(x * x + y * y) + f1 * Math.log((x - 1) * (x - 1) + y * y)) / (4 * PI);
      };
      const psi = psiB(0);
      const g = grilla(psi, vista, W, H, 2.5), g2 = grilla(psiB(1), vista, W, H, 2.5);
      const lo = cuantil(g, 0.03), hi = cuantil(g, 0.97), lista = listaNiveles(lo, hi, 26, 1);
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2; niveles(ctx, g, lista, 0.45, g2);
      const zs = estanc(G);
      if (zs) separatrices(ctx, z => Wp(z, G), zs, vista, W, H, [C(0, 0), C(1, 0)], col.warn);
      const sx = W / (vista.x1 - vista.x0), X = x => (x - vista.x0) * sx, Y = y => (vista.y1 - y) * sx;
      if (traza.length > 1) {
        ctx.strokeStyle = col.ink; ctx.lineWidth = 2.4; ctx.beginPath();
        traza.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.stroke();
        const u = traza[traza.length - 1]; punto(ctx, vista, W, u[0], u[1], col.ink, 5);
      }
      punto(ctx, vista, W, 0, 0, col.ink, 5); punto(ctx, vista, W, 1, 0, col.acc, 5);
      if (zs) punto(ctx, vista, W, zs.re, zs.im, col.warn, 5);
      ctx.font = fuente; ctx.fillStyle = col['ink-2'];
      ctx.textAlign = 'center';
      [[X(0), 'agujero negro'], [X(1), 'estrella']].forEach(e => { const w = ctx.measureText(e[1]).width + 8; ctx.fillStyle = col.bg; ctx.fillRect(e[0] - w / 2, Y(0) + 10, w, 18); ctx.fillStyle = col.ink; ctx.fillText(e[1], e[0], Y(0) + 24); });
      ctx.textAlign = 'start';
      if (lect) {
        let t = 'unidades: Q = d = 1, tiempos en d²/Q';
        t += '\nestancamiento: ' + (zs ? '(' + fmt(zs.re, 3) + '; ' + fmt(zs.im, 3) + ')' : 'en el infinito (Γ = 0)');
        t += '\nlejos: ' + (G > 0 ? 'vórtice de circulación Γ = ' + fmt(G, 2) : 'dipolo μ = Qd');
        t += '\nΓ = 0, salida recta: T = π/3 = 1,047';
        if (tFinal !== null) t += '\nesta partícula: T = ' + fmt(tFinal, 3); else if (traza.length) t += '\nesta partícula: no llega en t < 60';
        lect.textContent = t;
      }
    });
    function act() { sal.G.textContent = fmt(+ctl.G.value, 2); sal.be.textContent = fmt(+ctl.be.value, 0); traza = []; tFinal = null; if (anim) { cancelAnimationFrame(anim); anim = null; } dib.redibujar(); }
    Object.values(ctl).forEach(e => e.addEventListener(e.tagName === 'SELECT' ? 'change' : 'input', act));
    if (btn) btn.addEventListener('click', () => {
      if (anim) cancelAnimationFrame(anim);
      const r = trayecto(+ctl.G.value, +ctl.be.value * PI / 180);
      const pts = r.pts, Tt = pts[pts.length - 1][2];
      const dur = 2500, t0 = performance.now();
      tFinal = null; traza = [];
      const paso = ahora => {
        const f = Math.min(1, (ahora - t0) / dur), tt = f * Tt;
        let k = 0; while (k < pts.length - 1 && pts[k][2] < tt) k++;
        traza = pts.slice(0, k + 1);
        if (f < 1) { anim = requestAnimationFrame(paso); } else { anim = null; tFinal = r.T; traza = pts; }
        dib.redibujar();
      };
      anim = requestAnimationFrame(paso);
    });
    act();
  }
})();
