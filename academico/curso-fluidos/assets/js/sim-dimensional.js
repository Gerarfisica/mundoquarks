/* Clase 12 · simulaciones de análisis dimensional y semejanza.
   1) #sim-pi: matriz dimensional, rango y números Π por variables repetidas (álgebra exacta con fracciones).
   2) #sim-esfera: C_d(Re) de la esfera (Stokes 24/Re, Oseen, meseta 0,4, crisis ~5e5) y velocidad terminal
      en los dos regímenes, con verificación del Re de cada uno.
   3) #sim-modelo: ensayo de un barco a escala (Kundu, ej. 8.1): velocidad del modelo con Froude o con Reynolds.
   4) #sim-colapso: caudal másico de Hagen-Poiseuille Q_M = π|G|a⁴/(8ν) para 3 radios y 3 fluidos,
      en variables dimensionales y adimensionales (colapso en una sola curva). */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || !MF.lienzo) return;
  const fmt = MF.fmt, PI = Math.PI;
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const mono = '14px "JetBrains Mono", ui-monospace, monospace';
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '/': 'ᐟ' };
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
  function ejesLog(ctx, box, lx, ly, col, tx, ty) {
    const [X0, Y0, X1, Y1] = box;
    const X = v => X0 + (X1 - X0) * (v - lx[0]) / (lx[1] - lx[0]);
    const Y = v => Y1 - (Y1 - Y0) * (v - ly[0]) / (ly[1] - ly[0]);
    ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    ctx.font = '12px "IBM Plex Sans", system-ui, sans-serif'; ctx.fillStyle = col['ink-2'];
    const pasoX = (lx[1] - lx[0]) > 8 ? 2 : 1;
    for (let e = Math.ceil(lx[0]); e <= lx[1]; e += pasoX) {
      ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(X(e), Y0); ctx.lineTo(X(e), Y1); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.textAlign = 'center'; ctx.fillText('10' + sup(e), X(e), Y1 + 15);
    }
    for (let e = Math.ceil(ly[0]); e <= ly[1]; e++) {
      ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(X0, Y(e)); ctx.lineTo(X1, Y(e)); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.textAlign = 'right'; ctx.fillText('10' + sup(e), X0 - 4, Y(e) + 4);
    }
    ctx.textAlign = 'center'; ctx.fillText(tx, (X0 + X1) / 2, Y1 + 32);
    ctx.save(); ctx.translate(X0 - 38, (Y0 + Y1) / 2); ctx.rotate(-PI / 2); ctx.fillText(ty, 0, 0); ctx.restore();
    ctx.textAlign = 'left';
    return { X, Y };
  }

  /* ---------- fracciones exactas ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  function F(n, d) { d = d == null ? 1 : d; if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; }
  const fsub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d), fmul = (a, b) => F(a.n * b.n, a.d * b.d), fdiv = (a, b) => F(a.n * b.d, a.d * b.n);
  const fcero = a => a.n === 0;
  const ftxt = a => a.d === 1 ? String(a.n) : a.n + '/' + a.d;
  /* resuelve A x = b (A: m×k, entradas fracción) por eliminación; devuelve x o null si incompatible o indeterminado */
  function resolver(A, b) {
    const m = A.length, k = A[0].length;
    const M = A.map((f, i) => f.concat([b[i]]));
    let fila = 0; const piv = [];
    for (let c = 0; c < k && fila < m; c++) {
      let p = -1; for (let i = fila; i < m; i++) if (!fcero(M[i][c])) { p = i; break; }
      if (p < 0) continue;
      [M[fila], M[p]] = [M[p], M[fila]];
      for (let i = 0; i < m; i++) if (i !== fila && !fcero(M[i][c])) {
        const r = fdiv(M[i][c], M[fila][c]);
        for (let j = c; j <= k; j++) M[i][j] = fsub(M[i][j], fmul(r, M[fila][j]));
      }
      piv.push(c); fila++;
    }
    for (let i = fila; i < m; i++) if (!fcero(M[i][k])) return null;
    if (piv.length < k) return null;
    const x = Array(k);
    piv.forEach((c, i) => { x[c] = fdiv(M[i][k], M[i][c]); });
    return x;
  }
  function rango(A) {
    const M = A.map(f => f.slice()); const m = M.length, n = M[0] ? M[0].length : 0; let r = 0;
    for (let c = 0; c < n && r < m; c++) {
      let p = -1; for (let i = r; i < m; i++) if (!fcero(M[i][c])) { p = i; break; }
      if (p < 0) continue; [M[r], M[p]] = [M[p], M[r]];
      for (let i = r + 1; i < m; i++) if (!fcero(M[i][c])) { const q = fdiv(M[i][c], M[r][c]); for (let j = c; j < n; j++) M[i][j] = fsub(M[i][j], fmul(q, M[r][j])); }
      r++;
    }
    return r;
  }

  /* ---------- 1. Matriz dimensional y números Π ---------- */
  const K1 = document.getElementById('sim-pi');
  if (K1) {
    const q = s => K1.querySelector(s);
    const PRE = {
      poiseuille: { t: 'Caudal másico en un tubo (G1)', v: [['Q_M', [1, 0, -1]], ['G', [1, -2, -2]], ['ν', [0, 2, -1]], ['a', [0, 1, 0]], ['ρ', [1, -3, 0]], ['μ', [1, -1, -1]]], inc: [0, 1, 2, 3], rep: [1, 2, 3] },
      esfera: { t: 'Arrastre sobre una esfera (G3)', v: [['F_D', [1, 1, -2]], ['ρ', [1, -3, 0]], ['μ', [1, -1, -1]], ['U', [0, 1, -1]], ['D', [0, 1, 0]]], inc: [0, 1, 2, 3, 4], rep: [1, 3, 4] },
      terminal: { t: 'Velocidad terminal (G3 ii)', v: [['U', [0, 1, -1]], ['m', [1, 0, 0]], ['D', [0, 1, 0]], ['ρ', [1, -3, 0]], ['μ', [1, -1, -1]], ['g', [0, 1, -2]]], inc: [0, 1, 2, 3, 4, 5], rep: [2, 3, 5] },
      cilindros: { t: 'Momento entre cilindros (G2)', v: [['N₁', [1, 1, -2]], ['μ', [1, -1, -1]], ['a', [0, 1, 0]], ['b', [0, 1, 0]], ['ΔΩ', [0, 0, -1]], ['ρ', [1, -3, 0]]], inc: [0, 1, 2, 3, 4], rep: [1, 2, 4] },
      cano: { t: 'Caída de presión en un caño (Kundu §8.4)', v: [['Δp', [1, -1, -2]], ['d', [0, 1, 0]], ['l', [0, 1, 0]], ['e', [0, 1, 0]], ['U', [0, 1, -1]], ['ρ', [1, -3, 0]], ['μ', [1, -1, -1]]], inc: [0, 1, 2, 3, 4, 5, 6], rep: [1, 4, 5] },
      helice: { t: 'Potencia de una hélice (I3)', v: [['P', [1, 2, -3]], ['d', [0, 1, 0]], ['U', [0, 1, -1]], ['ω', [0, 0, -1]], ['c', [0, 1, -1]], ['ρ', [1, -3, 0]], ['μ', [1, -1, -1]]], inc: [0, 1, 2, 3, 4, 5, 6], rep: [1, 3, 5] },
      pendulo: { t: 'Péndulo (teórica)', v: [['T', [0, 0, 1]], ['l', [0, 1, 0]], ['g', [0, 1, -2]], ['m', [1, 0, 0]]], inc: [0, 1, 2, 3], rep: [1, 2, 3] }
    };
    const sel = q('#pi-pre'), lista = q('#pi-vars'), lect = q('#pi-lectura');
    let est = null;
    function cargar() {
      const p = PRE[sel.value];
      est = { p, inc: p.v.map((_, i) => p.inc.includes(i)), rep: p.v.map((_, i) => p.rep.includes(i)) };
      lista.innerHTML = '';
      p.v.forEach((v, i) => {
        const fila = document.createElement('div'); fila.className = 'pi-fila';
        fila.style.cssText = 'display:flex;align-items:center;gap:10px;margin:4px 0;font:14px var(--sans)';
        const n = document.createElement('span'); n.textContent = v[0] + (i === 0 ? ' (incógnita)' : ''); n.style.cssText = 'min-width:110px;font-family:var(--mono)';
        const l1 = document.createElement('label'); const c1 = document.createElement('input'); c1.type = 'checkbox'; c1.checked = est.inc[i]; c1.disabled = i === 0;
        c1.setAttribute('aria-label', 'incluir ' + v[0]); l1.append(c1, ' entra');
        const l2 = document.createElement('label'); const c2 = document.createElement('input'); c2.type = 'checkbox'; c2.checked = est.rep[i]; c2.disabled = i === 0;
        c2.setAttribute('aria-label', 'repetida ' + v[0]); l2.append(c2, ' repetida');
        c1.addEventListener('change', () => { est.inc[i] = c1.checked; if (!c1.checked) { est.rep[i] = false; c2.checked = false; } dib.redibujar(); });
        c2.addEventListener('change', () => { est.rep[i] = c2.checked; if (c2.checked) { est.inc[i] = true; c1.checked = true; } dib.redibujar(); });
        fila.append(n, l1, l2); lista.appendChild(fila);
      });
      dib.redibujar();
    }
    function calcular() {
      const p = est.p, idx = p.v.map((_, i) => i).filter(i => est.inc[i]);
      const A = [0, 1, 2].map(r => idx.map(i => F(p.v[i][1][r])));
      const r = rango(A), n = idx.length;
      const rep = idx.filter(i => est.rep[i]);
      const Ar = [0, 1, 2].map(k => rep.map(i => F(p.v[i][1][k])));
      const repOk = rep.length === r && rep.length > 0 && rango(Ar) === r;
      const pis = [];
      if (repOk) {
        idx.filter(i => !est.rep[i]).forEach(i => {
          const bvec = [0, 1, 2].map(k => F(-p.v[i][1][k]));
          const x = resolver(Ar, bvec);
          pis.push({ i, x });
        });
      }
      return { idx, A, r, n, rep, repOk, pis };
    }
    function texto(pi, p, rep) {
      let s = p.v[pi.i][0];
      if (!pi.x) return s + ' · (sin solución)';
      rep.forEach((j, k) => { const e = pi.x[k]; if (!fcero(e)) s += ' · ' + p.v[j][0] + (e.n === 1 && e.d === 1 ? '' : sup(ftxt(e))); });
      return s;
    }
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      if (!est) return;
      const p = est.p, c = calcular();
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.fillText('Matriz dimensional (columnas: variables que entran)', 14, 22);
      const x0 = 50, cw = Math.min(70, (W - 70) / Math.max(1, c.idx.length)), y0 = 44, rh = 28;
      ctx.font = mono;
      c.idx.forEach((i, k) => {
        const esRep = est.rep[i], esInc = i === 0;
        if (esRep || esInc) { ctx.fillStyle = esRep ? col.acc : col.warn; ctx.globalAlpha = 0.15; ctx.fillRect(x0 + k * cw, y0 - 18, cw - 4, rh * 4); ctx.globalAlpha = 1; }
        ctx.fillStyle = esRep ? col.acc : (esInc ? col.warn : col.ink); ctx.textAlign = 'center';
        ctx.fillText(p.v[i][0], x0 + k * cw + cw / 2 - 2, y0);
        [0, 1, 2].forEach(r => { ctx.fillStyle = col.ink; ctx.fillText(fmt(p.v[i][1][r], 0), x0 + k * cw + cw / 2 - 2, y0 + rh * (r + 1)); });
      });
      ctx.textAlign = 'left'; ctx.fillStyle = col['ink-2'];
      ['M', 'L', 'T'].forEach((d, r) => ctx.fillText(d, 18, y0 + rh * (r + 1)));
      let y = y0 + rh * 4 + 22;
      ctx.font = fuente; ctx.fillStyle = col.ink;
      ctx.fillText('variables: ' + c.n + '   rango: ' + c.r + '   números Π: ' + (c.n - c.r), 14, y);
      y += 28; ctx.font = mono;
      if (!c.repOk) {
        ctx.fillStyle = col.warn;
        const msg = c.rep.length !== c.r ? 'Elegí exactamente ' + c.r + ' variables repetidas.' : 'Las repetidas no tienen dimensiones independientes.';
        ctx.fillText(msg, 14, y);
      } else {
        c.pis.forEach((pi, k) => {
          ctx.fillStyle = pi.i === 0 ? col.warn : col.eq;
          ctx.fillText((pi.i === 0 ? 'Π  = ' : 'Π' + '₁₂₃₄₅₆'[k - (c.pis[0].i === 0 ? 1 : 0)] + ' = ') + texto(pi, p, c.rep), 14, y + 24 * k);
        });
      }
      if (lect) {
        let s = p.t + '\n' + c.n + ' variables − rango ' + c.r + ' = ' + (c.n - c.r) + ' número(s) Π';
        if (c.repOk) {
          const pi0 = c.pis.find(x => x.i === 0), otros = c.pis.filter(x => x.i !== 0);
          s += '\nresultado: ' + (pi0 ? texto(pi0, p, c.rep) : '?') + ' = ' + (otros.length ? 'f(' + otros.map(x => texto(x, p, c.rep)).join(', ') + ')' : 'constante');
        } else s += '\nrevisá las variables repetidas';
        lect.textContent = s;
      }
    });
    sel.addEventListener('change', cargar);
    cargar();
  }

  /* ---------- 2. Esfera: C_d(Re) y velocidad terminal ---------- */
  const K2 = document.getElementById('sim-esfera');
  if (K2) {
    const q = s => K2.querySelector(s);
    const MAT = { acero: 7800, vidrio: 2500, aluminio: 2700 };
    const FL = { glicerina: [1260, 1.41], aceite: [900, 0.09], agua: [1000, 1e-3], aire: [1.2, 1.8e-5] };
    const ctl = { m: q('#e-mat'), f: q('#e-fl'), D: q('#e-D') }, sal = { D: q('#eo-D') }, lect = q('#e-lectura');
    const CD = 0.4, g = 9.81;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const rs = MAT[ctl.m.value], [rho, mu] = FL[ctl.f.value], D = Math.pow(10, +ctl.D.value) * 1e-3;
      const dr = rs - rho;
      const Us = dr * g * D * D / (18 * mu), Res = rho * Us * D / mu;
      const Un = Math.sqrt(4 * dr * g * D / (3 * rho * CD)), Ren = rho * Un * D / mu;
      const box = [70, 20, W - 18, H - 50];
      const { X, Y } = ejesLog(ctx, box, [-3, 7], [-1, 4], col, 'Re = ρUD/μ', 'C_d');
      const clip = () => { ctx.save(); ctx.beginPath(); ctx.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]); ctx.clip(); };
      clip();
      const st = [], os = [];
      for (let i = 0; i <= 120; i++) { const l = -3 + i * (Math.log10(30) + 3) / 120, R = Math.pow(10, l); st.push([X(l), Y(Math.log10(24 / R))]); os.push([X(l), Y(Math.log10(24 / R * (1 + 3 * R / 16)))]); }
      curva(ctx, st, col.acc, 2.2); curva(ctx, os, col.eq, 1.8, [6, 4]);
      curva(ctx, [[X(3), Y(Math.log10(CD))], [X(Math.log10(2e5)), Y(Math.log10(CD))]], col.warn, 2.4);
      ctx.fillStyle = col.warn; ctx.globalAlpha = 0.12; ctx.fillRect(X(Math.log10(2e5)), box[1], X(6) - X(Math.log10(2e5)), box[3] - box[1]); ctx.globalAlpha = 1;
      function punto(Re, cd, c, et) {
        const l = Math.log10(Re); if (l < -3 || l > 7) return;
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(l), Y(Math.log10(cd)), 6, 0, 2 * PI); ctx.fill();
        ctx.font = fuente; ctx.fillText(et, X(l) + 9, Y(Math.log10(cd)) - 8);
      }
      punto(Res, 24 / Res, col.acc, 'Stokes'); punto(Ren, CD, col.warn, 'meseta');
      ctx.restore();
      ctx.font = fuente; ctx.fillStyle = col['ink-2']; ctx.textAlign = 'right'; ctx.fillText('crisis ~5×10⁵', X(Math.log10(2e5)) - 6, box[1] + 16); ctx.textAlign = 'left';
      if (lect) {
        const okS = Res < 1, okN = Ren > 1e3 && Ren < 2e5;
        let s = 'ρ_s − ρ = ' + fmt(dr, 0) + ' kg/m³, D = ' + sci(D * 1000, 3) + ' mm';
        s += '\nStokes: U_t = ' + sci(Us, 3) + ' m/s, Re = ' + sci(Res, 3) + (okS ? '  ✓ consistente' : '  ✗ Re no es ≪ 1');
        s += '\nmeseta (C_d = 0,4): U_t = ' + sci(Un, 3) + ' m/s, Re = ' + sci(Ren, 3) + (okN ? '  ✓ consistente' : (Ren >= 2e5 ? '  ✗ cerca o más allá de la crisis' : '  ✗ Re < 10³'));
        if (!okS && !okN) s += '\nninguno cierra: régimen intermedio, hace falta el C_d medido';
        lect.textContent = s;
      }
    });
    function act() { sal.D.textContent = sci(Math.pow(10, +ctl.D.value), 3) + ' mm'; dib.redibujar(); }
    Object.values(ctl).forEach(c => c.addEventListener('input', act));
    act();
  }

  /* ---------- 3. Modelo de un barco ---------- */
  const K3 = document.getElementById('sim-modelo');
  if (K3) {
    const q = s => K3.querySelector(s);
    const ctl = { s: q('#m-s'), c: q('#m-c') }, sal = { s: q('#mo-s') }, lect = q('#m-lectura');
    const lp = 100, Up = 10, nu = 1e-6, g = 9.81;
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const inv = +ctl.s.value, lam = 1 / inv, crit = ctl.c.value;
      const lm = lp * lam, Um = crit === 'fr' ? Up * Math.sqrt(lam) : Up / lam;
      const Rep = Up * lp / nu, Rem = Um * lm / nu, Frp = Up / Math.sqrt(g * lp), Frm = Um / Math.sqrt(g * lm);
      // cascos
      const y = 70, L = W * 0.55;
      function casco(x0, Lx, c) { const h = Math.max(3, Lx * 0.12); ctx.fillStyle = c; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + Lx, y); ctx.lineTo(x0 + Lx * 0.92, y + h); ctx.lineTo(x0 + Lx * 0.12, y + h); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.stroke(); }
      ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2; ctx.beginPath(); for (let x = 10; x < W - 10; x += 3) { const yy = y + 3 * Math.sin(x / 12); x === 10 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke();
      casco(20, L, col.ink); casco(40 + L, Math.max(4, L * lam), col.warn);
      ctx.font = fuente; ctx.fillStyle = col.ink; ctx.fillText('prototipo 100 m, 10 m/s', 20, y - 14);
      ctx.fillStyle = col.warn; ctx.fillText('modelo ' + sci(lm, 3) + ' m', 40 + L, y - 14);
      // barras log de Re y Fr
      const box = [90, 130, W - 20, H - 30];
      const lo = -1, hi = 10, Xb = v => box[0] + (box[2] - box[0]) * (Math.log10(v) - lo) / (hi - lo);
      ctx.strokeStyle = col.line; ctx.strokeRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
      ctx.fillStyle = col['ink-2']; ctx.textAlign = 'center';
      for (let e = lo; e <= hi; e++) ctx.fillText('10' + sup(e), Xb(Math.pow(10, e)), box[3] + 16);
      ctx.textAlign = 'left';
      const filas = [['Re prot.', Rep, col.ink], ['Re mod.', Rem, col.warn], ['Fr prot.', Frp, col.ink], ['Fr mod.', Frm, col.warn]];
      const hh = (box[3] - box[1]) / filas.length;
      filas.forEach(([n, v, c], k) => {
        const yy = box[1] + hh * k + hh * 0.2;
        ctx.fillStyle = col['ink-2']; ctx.fillText(n, 14, yy + hh * 0.4);
        ctx.fillStyle = c; ctx.globalAlpha = 0.8; ctx.fillRect(box[0], yy, Math.max(1, Xb(Math.max(v, 0.1)) - box[0]), hh * 0.6); ctx.globalAlpha = 1;
        ctx.fillText(sci(v, 3), Math.min(Xb(Math.max(v, 0.1)) + 6, box[2] - 70), yy + hh * 0.42);
      });
      if (lect) {
        let s = 'escala λ = 1/' + inv + ', l_m = ' + sci(lm, 3) + ' m';
        s += '\n' + (crit === 'fr' ? 'mismo Froude: U_m = U_p √λ = ' : 'mismo Reynolds (agua): U_m = U_p/λ = ') + sci(Um, 3) + ' m/s';
        s += '\nRe: prototipo ' + sci(Rep, 3) + ', modelo ' + sci(Rem, 3);
        s += '\nFr: prototipo ' + fmt(Frp, 3) + ', modelo ' + fmt(Frm, 3);
        s += '\npara igualar los dos: ν_m = ν_p λ^(3/2) = ' + sci(nu * Math.pow(lam, 1.5), 3) + ' m²/s';
        s += '\nfuerzas: D_p/D_m = (U_p/U_m)²(l_p/l_m)² = ' + sci(Math.pow(Up / Um, 2) * inv * inv, 3);
        if (crit === 're' && Um > 100) s += '\nU_m irrealizable en un canal de agua';
        lect.textContent = s;
      }
    });
    function act() { sal.s.textContent = '1/' + ctl.s.value; dib.redibujar(); }
    ctl.s.addEventListener('input', act); ctl.c.addEventListener('change', act);
    act();
  }

  /* ---------- 4. Colapso de datos: Poiseuille ---------- */
  const K4 = document.getElementById('sim-colapso');
  if (K4) {
    const q = s => K4.querySelector(s);
    const btn = q('#c-adim'), lect = q('#col-lectura');
    let adim = false;
    /* sólo el tramo laminar: U_max·2a/ν < 3000 (Kundu §12.10), es decir ρ|G|a³/μ² < 6000 */
    const lam = (G, a, rho, mu) => rho * G * a * a * a / (mu * mu) < 6000;
    const radios = [0.5e-3, 1e-3, 2e-3], fl = [['agua', 1000, 1e-3], ['aceite', 900, 0.09], ['glicerina', 1260, 1.41]];
    const dib = MF.lienzo(q('.lienzo'), (ctx, W, H, col) => {
      const box = [80, 20, W - 18, H - 50];
      const cols = [col.acc, col.eq, col.warn];
      const Gs = []; for (let i = 0; i <= 40; i++) Gs.push(Math.pow(10, 1 + 4 * i / 40));
      if (!adim) {
        const { X, Y } = ejesLog(ctx, box, [1, 5], [-12, 2], col, '|G| (Pa/m)', 'Q_M (kg/s)');
        fl.forEach(([n, rho, mu], j) => radios.forEach((a, k) => {
          const pts = Gs.filter(G => lam(G, a, rho, mu)).map(G => [X(Math.log10(G)), Y(Math.log10(PI * G * Math.pow(a, 4) * rho / (8 * mu)))]);
          curva(ctx, pts, cols[j], 1.2 + k * 0.8, k === 0 ? [3, 3] : (k === 1 ? [8, 4] : []));
        }));
      } else {
        const { X, Y } = ejesLog(ctx, box, [-7, 4], [-2, 1], col, 'ρ|G|a³/μ²', 'Q_M ν /(|G| a⁴)');
        fl.forEach(([n, rho, mu], j) => radios.forEach((a, k) => {
          const pts = Gs.filter(G => lam(G, a, rho, mu)).map(G => [X(Math.log10(rho * G * a * a * a / (mu * mu))), Y(Math.log10(PI / 8))]);
          curva(ctx, pts, cols[j], 6 - 1.5 * k);
        }));
        ctx.fillStyle = col.ink; ctx.font = fuente; ctx.fillText('π/8 = 0,393', X(-7.5), Y(Math.log10(PI / 8)) - 10);
      }
      ctx.font = fuente;
      fl.forEach(([n], j) => { ctx.fillStyle = cols[j]; ctx.fillText(n, box[0] + 10 + 90 * j, box[1] + 18); });
      if (lect) lect.textContent = adim
        ? 'Variables adimensionales: las 9 combinaciones (3 radios × 3 fluidos) caen sobre la misma recta horizontal, Q_M ν/(|G|a⁴) = π/8, para todo valor del segundo número. Ése es el contenido del análisis dimensional más la ausencia de inercia (G1).'
        : 'Variables dimensionales: 9 rectas distintas (color: fluido; trazo: radio 0,5, 1 y 2 mm). Todas tienen pendiente 1 (Q_M ∝ |G|) pero están desplazadas: duplicar el radio sube la recta en un factor 16. Las curvas se cortan donde el flujo dejaría de ser laminar (U_max·2a/ν ≈ 3000).';
    });
    btn.addEventListener('click', () => { adim = !adim; btn.textContent = adim ? 'Ver en variables dimensionales' : 'Adimensionalizar'; dib.redibujar(); });
  }
})();
