/* Clase 16 · simulaciones de flujos compresibles.
   1) #sim-tobera: tobera convergente-divergente con reservorio (p0, T0) y contrapresión p_b: régimen, choque normal en el divergente, presión a lo largo del eje (C5, C6, G3, H2).
   2) #sim-choque: relaciones de Rankine-Hugoniot para un choque normal en función de M1 y γ; modo pistón (C10, C11, G5).
   3) #sim-caract: características C+ en el plano x–t para pistones que se retiran, avanzan o aceleran, y para el perfil de G6 (C7–C9).
   4) #sim-burgers: ∂t w + w ∂x w = ν ∂xx w con el perfil de G6; solución por características y solución conservativa (Godunov) (C9). */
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

  const vel = v => f2(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2) + ' m/s';
  function animador(boton, alPaso) {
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
  /* relaciones isentrópicas y de choque */
  const TT = (M, g) => 1 / (1 + (g - 1) / 2 * M * M);
  const PP = (M, g) => Math.pow(TT(M, g), g / (g - 1));
  const AA = (M, g) => (1 / M) * Math.pow((2 / (g + 1)) * (1 + (g - 1) / 2 * M * M), (g + 1) / (2 * (g - 1)));
  function biseccion(f, a, b) { let fa = f(a); for (let i = 0; i < 80; i++) { const m = 0.5 * (a + b), fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return 0.5 * (a + b); }
  const Msub = (r, g) => r <= 1 ? 1 : biseccion(M => AA(M, g) - r, 1e-6, 1);
  const Msup = (r, g) => r <= 1 ? 1 : biseccion(M => AA(M, g) - r, 1, 60);
  function choque(M, g) {
    const p = 1 + 2 * g / (g + 1) * (M * M - 1), r = (g + 1) * M * M / ((g - 1) * M * M + 2), T = p / r;
    const M2 = Math.sqrt((2 + (g - 1) * M * M) / (2 * g * M * M - (g - 1)));
    return { p, r, T, M2, p0r: p * PP(M, g) / PP(M2, g), ds: Math.log(p * Math.pow(r, -g)) };
  }

  /* ---------- 1) tobera ---------- */
  (function () {
    const sm = $('sim-tobera'); if (!sm) return;
    const g = 1.4;
    const sa = deslizador('to-a', 'too-a', v => f2(v, 2));
    const sp = deslizador('to-p', 'too-p', v => f2(v, 3));
    const lec = $('to-lectura');
    const xt = 0.3, Ain = 3;
    const Ade = (x, Ae) => x <= xt ? 1 + (Ain - 1) * Math.pow((xt - x) / xt, 2) : (s => 1 + (Ae - 1) * (3 * s * s - 2 * s * s * s))((x - xt) / (1 - xt));
    function resolver(Ae, r) {
      const pSub = PP(Msub(Ae, g), g), pSup = PP(Msup(Ae, g), g), pSal = pSup * choque(Msup(Ae, g), g).p;
      const N = 240, xs = [], ps = [];
      let reg, xch = null, M1 = null, Me, mdot = 1;
      if (r >= pSub) {
        Me = r >= 1 ? 0 : Math.sqrt((Math.pow(r, -(g - 1) / g) - 1) * 2 / (g - 1));
        const Ast = Me > 0 ? Ae / AA(Me, g) : 0; mdot = Ast;
        for (let i = 0; i <= N; i++) { const x = i / N; xs.push(x); ps.push(Me > 0 ? PP(Msub(Ade(x, Ae) / Ast, g), g) : 1); }
        reg = r >= 1 ? 'Sin flujo: p_b = p₀.' : 'Subsónico en toda la tobera: la garganta no llega a M = 1 y el caudal es ' + f2(100 * mdot, 1) + ' % del máximo.';
      } else if (r > pSal) {
        const pe = m1 => { const s = choque(m1, g); return s.p0r * PP(Msub(Ae * s.p0r, g), g); };
        M1 = biseccion(m => pe(m) - r, 1.000001, Msup(Ae, g));
        const s = choque(M1, g), A1 = AA(M1, g);
        xch = biseccion(x => Ade(x, Ae) - A1, xt, 1);
        for (let i = 0; i <= N; i++) {
          const x = i / N, A = Ade(x, Ae); xs.push(x);
          if (x <= xt) ps.push(PP(Msub(A, g), g)); else if (x < xch) ps.push(PP(Msup(A, g), g)); else ps.push(s.p0r * PP(Msub(A * s.p0r, g), g));
        }
        Me = Msub(Ae * s.p0r, g);
        reg = 'Choque normal en el divergente, en A = ' + f2(A1, 3) + ' A_t, con M₁ = ' + f2(M1, 3) + ' y M₂ = ' + f2(s.M2, 3) + '. Salida subsónica, M_e = ' + f2(Me, 3) + '; p₀ baja a ' + f2(s.p0r, 3) + ' p₀.';
      } else {
        Me = Msup(Ae, g);
        for (let i = 0; i <= N; i++) { const x = i / N, A = Ade(x, Ae); xs.push(x); ps.push(x <= xt ? PP(Msub(A, g), g) : PP(Msup(A, g), g)); }
        reg = Math.abs(r - pSup) < 0.004 ? 'Tobera adaptada: sale supersónica con M_e = ' + f2(Me, 3) + ' a la presión exterior.' :
          r > pSup ? 'Sobreexpandida: sale supersónica (M_e = ' + f2(Me, 3) + ') con p_e = ' + f2(pSup, 3) + ' p₀ &lt; p_b; se ajusta afuera con choques oblicuos.' :
            'Subexpandida: sale supersónica (M_e = ' + f2(Me, 3) + ') con p_e = ' + f2(pSup, 3) + ' p₀ &gt; p_b; se ajusta afuera con expansiones.';
      }
      return { xs, ps, reg, xch, mdot, pSub, pSup, pSal };
    }
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const Ae = sa.v(), r = sp.v(), S = resolver(Ae, r);
      const X0 = 56, X1 = W - 16, yc = Math.round(H * 0.2), esc = Math.min(H * 0.17, 90) / Math.sqrt(Math.max(Ain, 4));
      const XX = x => X0 + x * (X1 - X0);
      const sup = [], inf = [];
      for (let i = 0; i <= 200; i++) { const x = i / 200, h = esc * Math.sqrt(Ade(x, Ae)); sup.push([XX(x), yc - h]); inf.push([XX(x), yc + h]); }
      ctx.fillStyle = col.acc; ctx.globalAlpha = 0.1; ctx.beginPath(); sup.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); inf.slice().reverse().forEach(p => ctx.lineTo(p[0], p[1])); ctx.fill(); ctx.globalAlpha = 1;
      curva(ctx, sup, col.ink, 2); curva(ctx, inf, col.ink, 2);
      if (S.xch != null) { const h = esc * Math.sqrt(Ade(S.xch, Ae)); ctx.strokeStyle = col.warn; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(XX(S.xch), yc - h); ctx.lineTo(XX(S.xch), yc + h); ctx.stroke(); texto(ctx, 'choque', XX(S.xch), yc - h - 6, col.warn, 'center', chica); }
      texto(ctx, 'garganta', XX(xt), yc + esc + 18, col['ink-2'], 'center', chica);
      const Gy0 = Math.round(H * 0.42), G = grafico(ctx, col, X0, X1, Gy0, H - 40, 0, 1, 0, 1.05, { ty: [0, 0.25, 0.5, 0.75, 1].map(v => ({ v, s: coma(v) })), ex: 'posición a lo largo de la tobera', ey: 'p/p₀' });
      [[S.pSub, 'subsónica límite'], [S.pSal, 'choque en la salida'], [S.pSup, 'diseño']].forEach(([p, t]) => { ctx.strokeStyle = col['ink-2']; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(XX(0.62), G.ty(p)); ctx.lineTo(X1, G.ty(p)); ctx.stroke(); ctx.setLineDash([]); texto(ctx, t + ' ' + f2(p, 3), X1 - 2, G.ty(p) - 4, col['ink-2'], 'right', chica); });
      curva(ctx, S.xs.map((x, i) => [G.tx(x), G.ty(S.ps[i])]), col.acc, 2.4);
      punto(ctx, X1, G.ty(r), col.warn, 5); texto(ctx, 'p_b', X1 - 8, G.ty(r) + 16, col.warn, 'right', chica);
      lec.innerHTML = S.reg + '<br>Presiones críticas para A_e/A_t = ' + f2(Ae, 2) + ': ' + f2(S.pSub, 3) + ' p₀ (subsónica con garganta sónica), ' + f2(S.pSal, 3) + ' p₀ (choque en la salida), ' + f2(S.pSup, 3) + ' p₀ (diseño).' + (r < S.pSub ? ' Caudal bloqueado: ṁ = ρ*c*A_t.' : '');
    });
    [sa.e, sp.e].forEach(e => e.addEventListener('input', lz.redibujar));
  })();

  /* ---------- 2) choque normal ---------- */
  (function () {
    const sm = $('sim-choque'); if (!sm) return;
    const sel = $('ch-g'), lec = $('ch-lectura');
    const sM = deslizador('ch-m', 'cho-m', v => f2(v, 3));
    const sU = deslizador('ch-u', 'cho-u', v => f2(v, 3));
    const gam = () => +sel.value;
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const g = gam(), M = sM.v(); sU.v();
      const G = grafico(ctx, col, 52, W - 16, 22, H - 44, 1, 5, 0, 1.2, { tx: [1, 2, 3, 4, 5].map(v => ({ v, s: String(v) })), ty: [0, 0.25, 0.5, 0.75, 1].map(v => ({ v, s: coma(v) })), ex: 'M₁', ey: '' });
      const cur = [['M2', col.acc, 'M₂', []], ['p0r', col.eq, 'p₀₂/p₀₁', []], ['ur', col.warn, 'u₂/u₁ = ρ₁/ρ₂', [6, 4]], ['ds', col.ink, 'Δs/c_v', [2, 3]]];
      const pts = cur.map(() => []);
      for (let i = 0; i <= 300; i++) { const m = 1 + 4 * i / 300, s = choque(m, g); const vals = { M2: s.M2, p0r: s.p0r, ur: 1 / s.r, ds: Math.min(s.ds, 1.25) }; cur.forEach((c, j) => pts[j].push([G.tx(m), G.ty(vals[c[0]])])); }
      cur.forEach((c, j) => curva(ctx, pts[j], c[1], 2, c[3]));
      cur.forEach((c, j) => texto(ctx, c[2], 64 + j * Math.min(150, (W - 80) / 4), 16, c[1], 'left', chica));
      const s = choque(M, g);
      ctx.strokeStyle = col['ink-2']; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(G.tx(M), 22); ctx.lineTo(G.tx(M), H - 44); ctx.stroke(); ctx.setLineDash([]);
      [s.M2, s.p0r, 1 / s.r, s.ds].forEach((v, j) => { if (v <= 1.2) punto(ctx, G.tx(M), G.ty(v), cur[j][1], 4); });
      const up = 2 / (g + 1) * (M - 1 / M);
      let txt = 'p₂/p₁ = ' + f2(s.p, 3) + ', ρ₂/ρ₁ = ' + f2(s.r, 3) + ' (límite ' + f2((g + 1) / (g - 1), 2) + '), T₂/T₁ = ' + f2(s.T, 3) + ', M₂ = ' + f2(s.M2, 3) + ', p₀₂/p₀₁ = ' + f2(s.p0r, 4) + ', Δs/c_v = ' + f2(s.ds, 4) + '.';
      txt += '<br>Como choque que avanza sobre gas quieto: V = ' + f2(M, 3) + ' c₁ y el gas de atrás se mueve con u_p = ' + f2(up, 3) + ' c₁' + (Math.abs(g - 1.4) < 1e-6 ? ' (con aire a 300 K, c₁ = 347 m/s: V = ' + vel(347.2 * M) + ', u_p = ' + vel(347.2 * up) + ').' : '.');
      lec.innerHTML = txt;
    });
    sM.e.addEventListener('input', () => { const g = gam(), M = +sM.e.value; sU.e.value = 2 / (g + 1) * (M - 1 / M); lz.redibujar(); });
    sU.e.addEventListener('input', () => { const g = gam(), u = +sU.e.value, a = (g + 1) * u / 4, M = a + Math.sqrt(1 + a * a); sM.e.value = Math.min(5, M); lz.redibujar(); });
    sel.addEventListener('change', () => { const g = gam(), M = +sM.e.value; sU.e.value = 2 / (g + 1) * (M - 1 / M); lz.redibujar(); });
    sU.e.value = 2 / 2.4 * (2 - 0.5);
  })();

  /* ---------- 3) características ---------- */
  (function () {
    const sm = $('sim-caract'); if (!sm) return;
    const sel = $('ca-m'), lec = $('ca-lectura'), su = $('ca-u'), out = $('cao-u');
    const g = 1.4, c0 = 340, b = (g + 1) / 2;
    const val = () => { const s = +su.value, m = sel.value; return m === 'retiro' ? s * 2000 : m === 'avance' ? s * 500 : m === 'acel' ? s * 2000 : s * 200; };
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const m = sel.value, V = val();
      out.textContent = m === 'acel' ? coma(fmt(V, 0)) + ' m/s²' : m === 'tanh' ? 'u₀ = ' + vel(V) : vel(V);
      let T = 1, x0, x1, ex = 'x (m)';
      if (m === 'retiro') { x0 = -Math.min(V, 2000) * 1.05 - 20; x1 = 420; }
      else if (m === 'avance') { const a = b * V / (2 * c0), M = a + Math.sqrt(1 + a * a); x0 = -20; x1 = Math.max(c0, M * c0) * 1.1; }
      else if (m === 'acel') { T = 2 * (2 * c0 / ((g + 1) * V)); x0 = -10; x1 = (c0 + b * V * T) * T * 0.6; }
      else { T = 2.2 * 4 / ((g + 1) * V); x0 = -5; x1 = 8; ex = 'x − c₀t (m), con L₀ = 1 m'; }
      const G = grafico(ctx, col, 56, W - 16, 22, H - 44, x0, x1, 0, T, { tx: marcas(x0, x1, 6), ty: marcas(0, T, 4), ex, ey: 't (s)' });
      ctx.save(); ctx.beginPath(); ctx.rect(56, 22, W - 72, H - 66); ctx.clip();
      const L = (xa, ta, xb, tb, c, w, d) => curva(ctx, [[G.tx(xa), G.ty(ta)], [G.tx(xb), G.ty(tb)]], c, w, d);
      let txt = '';
      if (m === 'retiro') {
        const U = V, c1 = c0 - (g - 1) / 2 * U, cav = c1 < 0, tail = cav ? -2 * c0 / (g - 1) : c1 - U;
        for (let x = 20; x < x1; x += 30) L(x, 0, x + c0 * T, T, col['ink-2'], 1);
        for (let i = 0; i <= 10; i++) { const s = tail + (c0 - tail) * i / 10; L(0, 0, s * T, T, col.acc, 1.3); }
        if (!cav) for (let t = 0.06; t < T; t += 0.08) L(-U * t, t, -U * t + tail * (T - t), T, col.eq, 1);
        else { ctx.fillStyle = col.warn; ctx.globalAlpha = 0.12; ctx.beginPath(); ctx.moveTo(G.tx(0), G.ty(0)); ctx.lineTo(G.tx(-U * T), G.ty(T)); ctx.lineTo(G.tx(tail * T), G.ty(T)); ctx.fill(); ctx.globalAlpha = 1; }
        L(0, 0, -U * T, T, col.ink, 3);
        txt = cav ? 'U = ' + vel(U) + ' ≥ 2c₀/(γ−1) = 1700 m/s: el gas no alcanza al pistón. Su frente, con c = 0, va a −1700 m/s; entre el frente y el pistón hay vacío (sombreado).' :
          'Junto al pistón: c₁ = c₀ − (γ−1)U/2 = ' + vel(c1) + ', ρ₁/ρ₀ = ' + f2(Math.pow(c1 / c0, 5), 3) + ', p₁/p₀ = ' + f2(Math.pow(c1 / c0, 7), 3) + '. Abanico entre x = ' + vel(tail).replace(' m/s', '') + '·t y x = 340·t (m, con t en s).';
      } else if (m === 'avance') {
        const up = V, a = b * up / (2 * c0), M = a + Math.sqrt(1 + a * a), Vs = M * c0, c2 = c0 + (g - 1) / 2 * up, s2 = up + c2;
        for (let x = 15; x < x1; x += 25) { const ts = x / (Vs - c0); if (ts < T) L(x, 0, x + c0 * ts, ts, col['ink-2'], 1); else L(x, 0, x + c0 * T, T, col['ink-2'], 1); }
        for (let t = 0.05; t < T; t += 0.07) { const xp = up * t, ts = (xp - s2 * t) / (Vs - s2); if (ts <= T) L(xp, t, Vs * ts, ts, col.eq, 1); else L(xp, t, xp + s2 * (T - t), T, col.eq, 1); }
        L(0, 0, Vs * T, T, col.warn, 2.6); L(0, 0, up * T, T, col.ink, 3);
        const s = choque(M, g);
        txt = 'Choque con M₁ = ' + f2(M, 3) + ', V = ' + vel(Vs) + '; detrás p₂/p₁ = ' + f2(s.p, 3) + ', ρ₂/ρ₁ = ' + f2(s.r, 3) + '. Las C₊ de atrás (pendiente u_p + c ≈ ' + vel(s2) + ' en la onda simple) alcanzan al choque.';
      } else if (m === 'acel') {
        const a = V, ts = 2 * c0 / ((g + 1) * a);
        for (let x = 15; x < x1; x += 25) L(x, 0, x + c0 * T, T, col['ink-2'], 1);
        for (let k = 0; k <= 16; k++) { const tau = T * k / 16 * 0.9, xp = a * tau * tau / 2; L(xp, tau, xp + (c0 + b * a * tau) * (T - tau), T, col.eq, 1); }
        const pp = []; for (let i = 0; i <= 100; i++) { const t = T * i / 100; pp.push([G.tx(a * t * t / 2), G.ty(t)]); } curva(ctx, pp, col.ink, 3);
        L(0, 0, c0 * T, T, col.acc, 1.4, [5, 4]);
        punto(ctx, G.tx(c0 * ts), G.ty(ts), col.warn, 6);
        txt = 't* = 2c₀/((γ+1)a) = ' + f2(ts, 3) + ' s en x* = c₀t* = ' + f2(c0 * ts, 1) + ' m (punto naranja), sobre el frente x = c₀t (a trazos). Después, las C₊ se cruzan y hay un choque (no se dibuja su trayectoria).';
      } else {
        const u0 = V, ts = 4 / ((g + 1) * u0);
        for (let i = 0; i <= 40; i++) { const xi = -5 + 10 * i / 40, u = u0 / 2 * (1 - Math.tanh(xi)); L(xi, 0, xi + b * u * T, T, Math.abs(xi) < 1 ? col.acc : col.eq, 1.1); }
        punto(ctx, G.tx(1), G.ty(ts), col.warn, 6);
        txt = 't* = 4L₀/((γ+1)u₀) = ' + f2(1000 * ts, 2) + ' ms; en el sistema que viaja con c₀, x* − c₀t* = L₀ (punto naranja). Las rectas que salen de |x| &lt; L₀ (en celeste) son las primeras en cruzarse.';
      }
      ctx.restore();
      lec.innerHTML = txt;
    });
    su.addEventListener('input', lz.redibujar);
    sel.addEventListener('change', () => { su.value = { retiro: 0.05, avance: 0.2, acel: 0.5, tanh: 0.25 }[sel.value]; lz.redibujar(); });
    su.value = 0.05;
  })();

  /* ---------- 4) Burgers ---------- */
  (function () {
    const sm = $('sim-burgers'); if (!sm) return;
    const st = deslizador('bu-t', 'buo-t', v => f2(v, 2));
    const sn = deslizador('bu-n', 'buo-n', v => f2(v, 3));
    const lec = $('bu-lectura');
    const xa = -6, xb = 14, N = 400, dx = (xb - xa) / N, tst = 2; // v0 = (1 − tanh x)/2: máx |v'| = 1/2, t* = 2
    const v0 = x => 0.5 * (1 - Math.tanh(x));
    function evolucionar(tf, nu) {
      let v = new Float64Array(N + 1); for (let i = 0; i <= N; i++) v[i] = v0(xa + i * dx);
      let dt = 0.8 / (1 / dx + 2 * nu / (dx * dx));
      const n = Math.ceil(tf / dt); dt = n ? tf / n : 0;
      const F = (l, r) => { // Godunov para f = v²/2
        if (l > r) { const s = 0.5 * (l + r); return s > 0 ? l * l / 2 : r * r / 2; }
        if (l > 0) return l * l / 2; if (r < 0) return r * r / 2; return 0;
      };
      const fl = new Float64Array(N);
      for (let k = 0; k < n; k++) {
        for (let i = 0; i < N; i++) fl[i] = F(v[i], v[i + 1]) - nu * (v[i + 1] - v[i]) / dx;
        const w = Float64Array.from(v);
        for (let i = 1; i < N; i++) w[i] = v[i] - dt / dx * (fl[i] - fl[i - 1]);
        v = w;
      }
      return v;
    }
    const lz = MF.lienzo(sm.querySelector('.lienzo'), (ctx, W, H, col) => {
      const t = st.v() * tst, nu = sn.v();
      const G = grafico(ctx, col, 52, W - 16, 22, H - 44, -4, 10, -0.1, 1.15, { tx: marcas(-4, 10, 7), ty: [0, 0.5, 1].map(v => ({ v, s: coma(v) })), ex: 'x/L₀ (sistema que viaja con c₀)', ey: 'w / (γ+1)u₀/2' });
      const car = []; for (let i = 0; i <= 600; i++) { const x0 = -8 + 20 * i / 600; car.push([G.tx(x0 + v0(x0) * t), G.ty(v0(x0))]); }
      ctx.save(); ctx.beginPath(); ctx.rect(52, 22, W - 68, H - 66); ctx.clip();
      curva(ctx, car, col['ink-2'], 1.4, [5, 4]);
      const v = evolucionar(t, nu), num = []; for (let i = 0; i <= N; i++) num.push([G.tx(xa + i * dx), G.ty(v[i])]);
      curva(ctx, num, col.acc, 2.4);
      if (t > tst) { ctx.strokeStyle = col.warn; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(G.tx(0.5 * t), G.ty(0)); ctx.lineTo(G.tx(0.5 * t), G.ty(1)); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore();
      let i0 = 0; for (let i = 0; i <= N; i++) if (v[i] >= 0.5) i0 = i;
      const xs = xa + i0 * dx + dx * (v[i0] - 0.5) / Math.max(1e-9, v[i0] - v[Math.min(N, i0 + 1)]);
      lec.innerHTML = 't = ' + f2(st.v(), 2) + ' t*. ' + (t <= tst ? 'Antes de t* la solución por características es la exacta (sin viscosidad).' :
        'Choque en x ≈ ' + f2(xs, 2) + ' L₀; la regla de áreas iguales da ' + f2(0.5 * t, 2) + ' L₀ (velocidad ½ en este sistema: el promedio de los dos lados).') +
        (nu > 0 ? ' Con ν = ' + f2(nu, 3) + ' el espesor esperado es ~4ν/Δw = ' + f2(4 * nu, 2) + ' L₀.' : '');
    });
    [st.e, sn.e].forEach(e => e.addEventListener('input', lz.redibujar));
    animador($('bu-play'), dt => { if (+st.e.value >= 3) { if (dt === 0) st.e.value = 0; else return false; } st.e.value = Math.min(3, +st.e.value + dt * 0.5); lz.redibujar(); });
  })();
})();
