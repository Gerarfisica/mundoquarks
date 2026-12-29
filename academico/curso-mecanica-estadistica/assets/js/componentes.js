/* Física Teórica 3 · componentes interactivos reutilizables.
   - .guiado      resolución guiada por pasos, con pistas progresivas y validación
   - .marca-resuelto  casilla "lo resolví" de la práctica autónoma (persistente)
   - .quiz        cuestionario de autoevaluación con corrección y devolución por opción
   - .diag        diagnóstico de dominio (criterios + resultados de la clase) */
(function () {
  'use strict';
  const MF = window.MF || (window.MF = {});
  const alm = MF.almacen || { leer: (k, d) => d, guardar: () => { } };
  const clase = document.body.dataset.clase || 'curso';
  const K = s => 'ft3:' + clase + ':' + s;
  const render = n => { if (MF.renderFormulas) MF.renderFormulas(n); };

  /* Lectura de números escritos a mano: acepta coma decimal, fracciones, potencias, sqrt(), exp() y pi. */
  function leerNumero(txt) {
    if (txt == null) return NaN;
    const s = String(txt).trim().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-').replace(/√/g, 'sqrt').replace(/π/g, 'pi').replace(/·|×/g, '*');
    if (!s) return NaN;
    let i = 0;
    const ver = () => s[i];
    function prim() {
      if (ver() === '(') { i++; const v = suma(); if (ver() !== ')') throw 0; i++; return v; }
      if (s.startsWith('sqrt', i)) { i += 4; const v = prim(); return Math.sqrt(v); }
      if (s.startsWith('pi', i)) { i += 2; return Math.PI; }
      if (s.startsWith('exp', i)) { i += 3; const v = prim(); return Math.exp(v); }
      const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
      if (!m) throw 0;
      i += m[0].length; return parseFloat(m[0]);
    }
    function unario() { if (ver() === '-') { i++; return -unario(); } if (ver() === '+') { i++; return unario(); } return pot(); }
    function pot() { const b = prim(); if (ver() === '^') { i++; return Math.pow(b, unario()); } return b; }
    function prod() {
      let v = unario();
      for (;;) {
        if (ver() === '*') { i++; v *= unario(); }
        else if (ver() === '/') { i++; v /= unario(); }
        else if (ver() === '(' || (ver() && /[spe0-9.]/.test(ver()) && /[)\d]|i/.test(s[i - 1] || ''))) { v *= unario(); }
        else return v;
      }
    }
    function suma() { let v = prod(); for (;;) { if (ver() === '+') { i++; v += prod(); } else if (ver() === '-') { i++; v -= prod(); } else return v; } }
    try { const v = suma(); return i === s.length && isFinite(v) ? v : NaN; } catch (e) { return NaN; }
  }
  MF.leerNumero = leerNumero;
  function cerca(v, obj, tol) {
    const t = tol != null ? tol : 0.01;
    return Math.abs(v - obj) <= Math.max(Math.abs(obj) * t, t * 1e-3);
  }

  /* ---------- Resolución guiada ---------- */
  function iniciarGuiado(g) {
    const pasos = Array.from(g.querySelectorAll('.paso'));
    const final = g.querySelector('.solucion-final');
    const estado = { sinAyuda: 0, conPistas: 0, asistidos: 0 };
    pasos.forEach((p, i) => {
      p.hidden = i > 0;
      const n = document.createElement('span');
      n.className = 'num-paso';
      n.textContent = 'Paso ' + (i + 1) + ' de ' + pasos.length + (p.dataset.nombre ? ' · ' + p.dataset.nombre : '');
      p.prepend(n);
      prepararPaso(p, i);
    });
    if (final) final.hidden = true;

    function prepararPaso(p, i) {
      const fb = document.createElement('div'); fb.className = 'fb'; fb.setAttribute('aria-live', 'polite');
      const pistas = Array.from(p.querySelectorAll('template.pista'));
      const resol = p.querySelector('.resol-paso');
      if (resol) resol.hidden = true;
      let errores = 0, pistasVistas = 0, cerrado = false;
      const acciones = document.createElement('div'); acciones.className = 'acciones';
      const zonaPistas = document.createElement('div');
      let btnPista = null, btnVer = null;
      if (pistas.length) {
        btnPista = boton('Pedir pista (1 de ' + pistas.length + ')', () => {
          if (pistasVistas >= pistas.length) return;
          const d = document.createElement('div'); d.className = 'pista-txt';
          d.innerHTML = '<b>Pista ' + (pistasVistas + 1) + '.</b> ';
          d.appendChild(pistas[pistasVistas].content.cloneNode(true));
          zonaPistas.appendChild(d); render(d);
          pistasVistas++;
          btnPista.textContent = pistasVistas < pistas.length ? 'Pedir pista (' + (pistasVistas + 1) + ' de ' + pistas.length + ')' : 'No hay más pistas';
          btnPista.disabled = pistasVistas >= pistas.length;
        });
        acciones.appendChild(btnPista);
      }
      btnVer = boton('Ver la resolución de este paso', () => cerrar(false));
      btnVer.hidden = true;
      acciones.appendChild(btnVer);

      const tipo = p.dataset.tipo || 'opcion';
      if (tipo === 'opcion') {
        const bs = Array.from(p.querySelectorAll('.opciones button'));
        bs.forEach(b => b.addEventListener('click', () => {
          if (cerrado) return;
          if (b.hasAttribute('data-ok')) { b.classList.add('bien'); cerrar(true); }
          else {
            b.classList.add('mal'); b.disabled = true; fallo(b.dataset.fb || 'No es correcto.');
          }
        }));
        const ops = p.querySelector('.opciones');
        ops.after(fb); fb.after(zonaPistas); zonaPistas.after(acciones);
      } else {
        const inputs = Array.from(p.querySelectorAll('.entradas input'));
        const comprobar = boton('Comprobar', () => {
          if (cerrado) return;
          let todos = true; const msgs = [];
          inputs.forEach(inp => {
            const v = leerNumero(inp.value);
            const obj = parseFloat(inp.dataset.valor), tol = inp.dataset.tol ? parseFloat(inp.dataset.tol) : 0.01;
            inp.classList.remove('bien', 'mal');
            const nombre = inp.dataset.nombre || inp.closest('label')?.textContent.trim() || 'valor';
            if (isNaN(v)) { todos = false; inp.classList.add('mal'); msgs.push('No pude leer ' + nombre + '. Escribí un número (podés usar coma decimal, fracciones o sqrt).'); return; }
            if (cerca(v, obj, tol)) { inp.classList.add('bien'); return; }
            todos = false; inp.classList.add('mal');
            let esp = null;
            try { esp = JSON.parse(inp.dataset.errores || '[]').find(e => cerca(v, e.valor, e.tol != null ? e.tol : tol)); } catch (e) { esp = null; }
            msgs.push(esp ? esp.fb : (nombre + ': el valor no coincide.' + (inp.dataset.fb ? ' ' + inp.dataset.fb : '')));
          });
          if (todos) cerrar(true); else fallo(msgs.join(' '));
        });
        comprobar.classList.add('prim');
        acciones.prepend(comprobar);
        inputs.forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); comprobar.click(); } }));
        const ent = p.querySelector('.entradas');
        ent.after(acciones); acciones.after(fb); fb.after(zonaPistas);
      }

      function fallo(msg) {
        errores++;
        fb.className = 'fb mal';
        fb.innerHTML = '';
        const t = document.createElement('div'); t.innerHTML = msg; fb.appendChild(t);
        if (errores >= 2 && btnPista && !btnPista.disabled) {
          const s = document.createElement('div'); s.style.marginTop = '6px';
          s.textContent = 'Si estás trabado, pedí una pista: aparecen de a una.'; fb.appendChild(s);
        }
        if (errores >= 3) btnVer.hidden = false;
        render(fb);
      }
      function cerrar(propio) {
        cerrado = true;
        p.querySelectorAll('.opciones button').forEach(b => { b.disabled = true; if (b.hasAttribute('data-ok')) b.classList.add('bien'); });
        p.querySelectorAll('.entradas input').forEach(inp => { inp.disabled = true; if (!propio) inp.value = inp.dataset.mostrar || inp.dataset.valor; });
        fb.className = 'fb bien';
        fb.textContent = propio ? (pistasVistas ? 'Correcto (con ' + pistasVistas + (pistasVistas === 1 ? ' pista).' : ' pistas).') : 'Correcto.') : 'Este es el razonamiento del paso. Leelo con atención antes de seguir.';
        if (resol) { resol.hidden = false; render(resol); }
        if (btnPista) btnPista.disabled = true;
        btnVer.hidden = true;
        if (!propio) { p.classList.add('asistido'); estado.asistidos++; }
        else { p.classList.add('ok'); if (pistasVistas) estado.conPistas++; else estado.sinAyuda++; }
        const sig = pasos[i + 1];
        if (sig) { sig.hidden = false; sig.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
        else terminar();
      }
    }
    function terminar() {
      if (!final) return;
      final.hidden = false;
      const r = document.createElement('p'); r.className = 'resumen-guiado';
      r.textContent = 'Terminaste: ' + estado.sinAyuda + ' pasos sin ayuda, ' + estado.conPistas + ' con pistas y ' + estado.asistidos + ' con la resolución a la vista.';
      final.prepend(r);
      render(final);
      const reg = alm.leer(K('guiados'), {});
      reg[g.id] = { sinAyuda: estado.sinAyuda, conPistas: estado.conPistas, asistidos: estado.asistidos, total: pasos.length };
      alm.guardar(K('guiados'), reg);
      document.dispatchEvent(new CustomEvent('ft3:cambio'));
    }
  }
  function boton(txt, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = txt; b.addEventListener('click', fn); return b; }

  /* ---------- Práctica autónoma: casilla "resuelto" ---------- */
  function iniciarMarcas() {
    const reg = alm.leer(K('practica'), {});
    document.querySelectorAll('.marca-resuelto input[data-id]').forEach(inp => {
      inp.checked = !!reg[inp.dataset.id];
      inp.addEventListener('change', () => {
        const r = alm.leer(K('practica'), {}); r[inp.dataset.id] = inp.checked; alm.guardar(K('practica'), r);
        document.dispatchEvent(new CustomEvent('ft3:cambio'));
      });
    });
  }

  /* ---------- Guías y Parciales: cuántos llevás en cada grupo, y qué dejaste abierto ---------- */
  function iniciarGrupos() {
    const grupos = Array.from(document.querySelectorAll('details.grupo'));
    if (!grupos.length) return;
    const pintar = () => grupos.forEach(g => {
      const sal = g.querySelector('.llevas'), cas = Array.from(g.querySelectorAll('.marca-resuelto input'));
      if (!sal) return;
      const n = cas.filter(c => c.checked).length;
      sal.innerHTML = n ? ' · <b>' + (n === cas.length ? 'todos hechos' : 'llevás ' + n) + '</b>' : '';
    });
    pintar();
    document.addEventListener('ft3:cambio', pintar);
    // al volver de una clase, la página queda como estaba
    const clave = K('abiertos');
    try { JSON.parse(sessionStorage.getItem(clave) || '[]').forEach(id => { const d = document.getElementById(id); if (d) d.open = true; }); } catch (e) { /* sin almacenamiento */ }
    document.addEventListener('toggle', () => {
      try { sessionStorage.setItem(clave, JSON.stringify(Array.from(document.querySelectorAll('main details[open][id]')).map(d => d.id))); } catch (e) { /* idem */ }
    }, true);
  }

  /* ---------- Cuestionario ---------- */
  function iniciarQuiz(q) {
    const pregs = Array.from(q.querySelectorAll('.preg'));
    pregs.forEach(p => {
      const fb = document.createElement('div'); fb.className = 'fb'; p.appendChild(fb);
      p.querySelectorAll('.opciones button').forEach(b => b.addEventListener('click', () => {
        p.querySelectorAll('.opciones button').forEach(x => x.classList.remove('elegida', 'bien', 'mal'));
        b.classList.add('elegida'); p.dataset.elegida = Array.from(b.parentNode.children).indexOf(b);
        fb.className = 'fb'; fb.textContent = '';
      }));
    });
    const nota = document.createElement('div'); nota.className = 'nota-quiz'; nota.setAttribute('aria-live', 'polite');
    const corr = boton('Corregir cuestionario', () => {
      let bien = 0, resp = 0;
      pregs.forEach(p => {
        const bs = Array.from(p.querySelectorAll('.opciones button'));
        const fb = p.querySelector('.fb');
        const i = p.dataset.elegida;
        if (i === undefined) { fb.className = 'fb mal'; fb.textContent = 'Sin responder.'; return; }
        resp++;
        const b = bs[+i];
        if (b.hasAttribute('data-ok')) { bien++; b.classList.add('bien'); fb.className = 'fb bien'; fb.innerHTML = b.dataset.fb || 'Correcto.'; }
        else { b.classList.add('mal'); fb.className = 'fb mal'; fb.innerHTML = (b.dataset.fb || 'Incorrecto.') + ' Volvé a pensarla y corregí de nuevo.'; }
        render(fb);
      });
      nota.textContent = 'Resultado: ' + bien + ' de ' + pregs.length + ' correctas' + (resp < pregs.length ? ' (' + (pregs.length - resp) + ' sin responder).' : '.');
      const reg = alm.leer(K('quiz'), {}); reg[q.id] = { bien: bien, total: pregs.length }; alm.guardar(K('quiz'), reg);
      document.dispatchEvent(new CustomEvent('ft3:cambio'));
    });
    corr.classList.add('prim');
    const acc = document.createElement('div'); acc.className = 'acciones'; acc.appendChild(corr);
    q.appendChild(acc); q.appendChild(nota);
  }

  /* ---------- Diagnóstico ---------- */
  function iniciarDiag(d) {
    const cajas = Array.from(d.querySelectorAll('input[type=checkbox][data-id]'));
    const reg = alm.leer(K('diag'), {});
    cajas.forEach(c => { c.checked = !!reg[c.dataset.id]; c.addEventListener('change', () => { const r = alm.leer(K('diag'), {}); r[c.dataset.id] = c.checked; alm.guardar(K('diag'), r); pintar(); }); });
    const ver = d.querySelector('.veredicto');
    const totPract = document.querySelectorAll('.marca-resuelto input[data-id]').length;
    const guiadosTot = document.querySelectorAll('.guiado').length;
    function pintar() {
      if (!ver) return;
      const criterios = cajas.filter(c => c.checked).length;
      const pr = Object.values(alm.leer(K('practica'), {})).filter(Boolean).length;
      const gd = alm.leer(K('guiados'), {});
      const gHechos = Object.keys(gd).length;
      const gLimpios = Object.values(gd).filter(x => x.asistidos === 0).length;
      const qz = Object.values(alm.leer(K('quiz'), {}));
      const qb = qz.reduce((a, x) => a + x.bien, 0), qt = qz.reduce((a, x) => a + x.total, 0);
      const partes = [
        'Criterios que marcaste: ' + criterios + ' de ' + cajas.length + '.',
        'Práctica autónoma resuelta: ' + pr + ' de ' + totPract + '.',
        guiadosTot ? 'Resoluciones guiadas terminadas: ' + gHechos + ' de ' + guiadosTot + (gHechos ? ' (' + gLimpios + ' sin ver la resolución de ningún paso).' : '.') : '',
        'Cuestionario: ' + (qt ? qb + ' de ' + qt + ' correctas.' : 'todavía sin corregir.')
      ];
      const puntaje = (cajas.length ? criterios / cajas.length : 0) * (guiadosTot ? 0.35 : 0.45) + (totPract ? pr / totPract : 0) * 0.35 + (qt ? qb / qt : 0) * 0.2 + (guiadosTot ? gLimpios / guiadosTot : 0) * 0.1;
      let msg;
      if (puntaje >= 0.85) msg = 'Dominio alto: podés pasar a la clase siguiente.';
      else if (puntaje >= 0.6) msg = 'Dominio intermedio: repasá los criterios sin marcar y resolvé los problemas de práctica que faltan antes de avanzar.';
      else msg = 'Dominio inicial: volvé a las secciones C y F, rehacé los problemas resueltos tapando la solución y después intentá la práctica.';
      ver.innerHTML = '<b>' + msg + '</b><br>' + partes.filter(Boolean).join('<br>');
    }
    document.addEventListener('ft3:cambio', pintar);
    pintar();
  }

  function iniciar() {
    document.querySelectorAll('.guiado').forEach(iniciarGuiado);
    iniciarMarcas(); iniciarGrupos();
    document.querySelectorAll('.quiz').forEach(iniciarQuiz);
    document.querySelectorAll('.diag').forEach(iniciarDiag);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
