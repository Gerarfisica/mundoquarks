/* I1, I2 e I3 · Simulacros. La página se reconoce por su grilla (#grilla-i1, -i2 o -i3) y guarda aparte.
   1) #sim-cronometro: cuenta regresiva de 2 h con marcas de 40 minutos por problema; se guarda en localStorage
      (la hora de inicio, no un contador), así que sigue corriendo aunque se cierre la página.
   2) #grilla-i1, -i2, -i3: grilla de autocorrección; suma data-pts de los criterios marcados por problema e inciso. */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF) return;
  const alm = MF.almacen || { leer: (k, d) => d, guardar: () => { } };
  const fuente = '13px "IBM Plex Sans", system-ui, sans-serif';
  const g = document.querySelector('.grilla[id^="grilla-i"]');
  const COD = g ? g.id.slice(7) : 'i1';
  const TOTAL = 2 * 3600 * 1000, TRAMO = TOTAL / 3;

  /* ---------- cronómetro ---------- */
  const sc = document.getElementById('sim-cronometro');
  if (sc && MF.lienzo) {
    const K = 'ft3:' + COD + ':crono';
    // estado: {inicio: ms epoch o null, acumulado: ms ya consumidos antes de la última pausa}
    let st = alm.leer(K, { inicio: null, acumulado: 0 });
    const bIni = document.getElementById('cr-iniciar'), bRei = document.getElementById('cr-reiniciar');
    const lec = document.getElementById('cr-lectura');
    const usado = () => Math.min(TOTAL, st.acumulado + (st.inicio ? Date.now() - st.inicio : 0));
    const hms = ms => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
    const lz = MF.lienzo(sc.querySelector('.lienzo'), (ctx, W, H, col) => {
      const x0 = 20, x1 = W - 20, yb = H / 2 - 14, hb = 28;
      const f = usado() / TOTAL;
      ctx.fillStyle = col.panel; ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      ctx.fillRect(x0, yb, x1 - x0, hb); ctx.strokeRect(x0, yb, x1 - x0, hb);
      ctx.fillStyle = f >= 1 ? col.warn : col.acc;
      ctx.fillRect(x0, yb, (x1 - x0) * f, hb);
      ctx.font = fuente; ctx.textAlign = 'center';
      for (let i = 0; i <= 3; i++) {
        const x = x0 + (x1 - x0) * i / 3;
        ctx.strokeStyle = col.ink; ctx.beginPath(); ctx.moveTo(x, yb - 6); ctx.lineTo(x, yb + hb + 6); ctx.stroke();
        ctx.fillStyle = col['ink-2']; ctx.fillText(i * 40 + ' min', Math.min(x, W - 34), yb + hb + 22);
        if (i < 3) { ctx.fillStyle = col.ink; ctx.fillText('P' + (i + 1), x0 + (x1 - x0) * (i + 0.5) / 3, yb - 10); }
      }
    });
    function pintar() {
      const u = usado(), r = TOTAL - u;
      const prob = Math.min(3, Math.floor(u / TRAMO) + 1);
      let txt;
      if (r <= 0) txt = '<b>Tiempo terminado.</b> Dejá de escribir y corregí con la grilla de la sección I.';
      else if (!st.inicio && u === 0) txt = 'Restan <b>2:00:00</b>. Al iniciar, empezá por el problema que te resulte más seguro.';
      else txt = 'Restan <b>' + hms(r) + '</b>' + (st.inicio ? '' : ' (en pausa)') + '. Según el reparto sugerido, deberías estar en el P' + prob + '.';
      lec.innerHTML = txt;
      bIni.textContent = st.inicio ? 'Pausar' : (u > 0 && r > 0 ? 'Seguir' : 'Iniciar');
      bIni.disabled = r <= 0;
      lz.redibujar();
    }
    bIni.addEventListener('click', () => {
      if (st.inicio) { st.acumulado = usado(); st.inicio = null; } else st.inicio = Date.now();
      alm.guardar(K, st); pintar();
    });
    bRei.addEventListener('click', () => { st = { inicio: null, acumulado: 0 }; alm.guardar(K, st); pintar(); });
    setInterval(() => { if (st.inicio) { if (usado() >= TOTAL) { st.acumulado = TOTAL; st.inicio = null; alm.guardar(K, st); } pintar(); } }, 1000);
    pintar();
  }

  /* ---------- grilla de autocorrección ---------- */
  if (g) {
    const K = 'ft3:' + COD + ':grilla';
    const cajas = Array.from(g.querySelectorAll('input[type=checkbox][data-id]'));
    const reg = alm.leer(K, {});
    cajas.forEach(c => { c.checked = !!reg[c.dataset.id]; c.addEventListener('change', () => { const r = alm.leer(K, {}); r[c.dataset.id] = c.checked; alm.guardar(K, r); pintar(); }); });
    const repaso = ({ i1: {
      P1: { a: 'C01, C3 y G2 (potenciales y derivadas)', b: 'C01, G2 (pasar de un potencial a otro)', c: 'C01, C6 y C7 (Maxwell y estabilidad)', d: 'C01, D7 e I3 (derivadas con H fija)' },
      P2: { a: 'C02, C1 y G2 (contar sin repetir)', b: 'C02, C6 (indicadores)', c: 'C04, C1 y G3 (entropía, temperatura y defectos)', d: 'C04, C2 (límites de temperatura)' },
      P3: { a: 'C06, C2 y C7 (gas ideal con potencial externo)', b: 'C07, C2 a C4 (sitios y gas reservorio)', c: 'C07, C7 e I6 (número total fijo)', d: 'C07, C10 (fluctuaciones)' }
    }, i2: {
      P1: { a: 'C14, C2 y H1 (condición crítica en una trampa)', b: 'C14, C4 (calor específico)', c: 'C14, G1 (cuándo hay condensado)', d: 'C14, H1 (energía en la trampa)' },
      P2: { a: 'C12, C1 a C3 (contar estados y presión)', b: 'C12, C4 y C5 (Sommerfeld)', c: 'C13, C1 a C3 (dos gases y Pauli)', d: 'C13, C4 y G2 (de Pauli a Curie)' },
      P3: { a: 'C16, C3 y C4 (matriz de transferencia)', b: 'C17, C8 y G3 (campo medio exacto)', c: 'C17, C4 (cerca de la crítica)', d: 'C18, C2 y C4 (decimación y estabilidad)' }
    }, i3: {
      P1: { a: 'sección D (cómo empezar un tema)', b: 'C07, C1 (gran canónico) o C10, C2 (Boltzmann)', c: 'C07, C10 (fluctuaciones) o C10, C4 (teorema H)' },
      P2: { a: 'sección D (cómo empezar un tema)', b: 'C11, C4 (ocupaciones) o C17, C3 (Bragg y Williams)', c: 'C14, C2 (condensación) o C17, C4 y C7 (cerca de la crítica y Bethe)' },
      P3: { a: 'C04, C5 y C6, y C07, C1 (ensambles)', b: 'C12, C5 y C15, C1 a C6 (gases cuánticos)', c: 'C16, C5 y C19, C8 (Ising y universalidad)', d: 'C10, C2 y C4 (caos molecular)' }
    } })[COD];
    const res = document.getElementById('grilla-res');
    function pintar() {
      let total = 0, max = 0; const flojos = [];
      g.querySelectorAll('fieldset[data-prob]').forEach(fs => {
        const p = fs.dataset.prob; let s = 0, m = 0; const inc = {};
        fs.querySelectorAll('input[data-pts]').forEach(c => {
          const v = +c.dataset.pts; m += v; const i = c.dataset.inc;
          inc[i] = inc[i] || { s: 0, m: 0 }; inc[i].m += v;
          if (c.checked) { s += v; inc[i].s += v; }
        });
        Object.keys(inc).forEach(i => { if (inc[i].s < inc[i].m / 2) flojos.push(p + ' (' + i + '): ' + repaso[p][i]); });
        fs.querySelector('.sub-pts').textContent = '· ' + s + ' / ' + m;
        total += s; max += m;
      });
      let msg;
      if (!cajas.some(c => c.checked)) msg = 'Marcá los criterios que tu entrega cumple.';
      else if (total >= 24) msg = 'Muy buen simulacro: ' + total + ' de ' + max + '. ' + (COD === 'i3' ? 'Seguí con el banco de preguntas de la sección K.' : 'Hacé ahora uno de los parciales reales de la sección K.');
      else if (total >= 18) msg = 'Simulacro aprobable: ' + total + ' de ' + max + '. Repasá los incisos flojos y rehacelos sin mirar.';
      else msg = 'Todavía falta: ' + total + ' de ' + max + '. Volvé a las clases indicadas antes de otro simulacro.';
      let html = '<b>' + msg + '</b>';
      if (flojos.length && cajas.some(c => c.checked)) html += '<br>Incisos con menos de la mitad de los puntos:<br>' + flojos.join('<br>');
      html += '<br><span class="nota-grilla">Los umbrales (24 y 18 de 30) son una referencia propia, no los de la cátedra.</span>';
      res.innerHTML = html;
    }
    document.getElementById('grilla-limpiar').addEventListener('click', () => { cajas.forEach(c => { c.checked = false; }); alm.guardar(K, {}); pintar(); });
    pintar();
  }
})();
