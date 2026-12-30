// =====================================================================
// informes.js · Fut-Test (Grupo 22)
//
// INFORMES EN PDF desde la ficha del jugador (pestaña Test → Jugador):
//   · Técnico (cuerpo técnico): toda la ficha —riesgo, perfil, test
//     cruzados, fuerza-velocidad, recomendados, plan y sus test— más
//     cómo se ha calculado y todas las fuentes.
//   · Para el jugador: sencillo y en positivo. Sus puntos fuertes, lo que
//     va a mejorar (con qué ejercicios), su progreso, sus datos útiles
//     (metros de los intervalos, perfil F-v) y su plan. Sin riesgo de
//     lesión ni datos de otros jugadores (solo la media del equipo).
// Se pintan en una hoja aparte y se abre «Imprimir» (desde ahí se
// guarda como PDF, también en el móvil). No guarda nada.
// =====================================================================

// Pone los nodos en la hoja de impresión y abre «Imprimir»
function imprimirHoja(nodos, clase = '') {
  let hoja = $('informe-imprimir');
  if (!hoja) {
    hoja = crear('div');
    hoja.id = 'informe-imprimir';
    document.body.appendChild(hoja);
  }
  hoja.className = ('informe-imprimir ' + clase).trim();
  hoja.innerHTML = '';
  hoja.append(...nodos);
  document.body.classList.add('imprimiendo');
  const quitar = () => { document.body.classList.remove('imprimiendo'); window.removeEventListener('afterprint', quitar); };
  window.addEventListener('afterprint', quitar);
  setTimeout(() => window.print(), 50);
}

function cabeceraInforme(j, titulo) {
  const eq = estado.equipos.find((e) => e.id_equipo === estado.equipoActual);
  const cat = categoriaJugador(j);
  const cab = crear('header', 'informe-cabecera');
  cab.append(
    crear('p', 'informe-equipo', `${eq?.nombre ?? ''} · Fut-Test · ${titulo}`),
    crear('h1', null, j.nombre_apellidos),
    crear('p', 'informe-datos', [j.dorsal ? 'Dorsal ' + j.dorsal : null, j.posicion, cat ? NOMBRES_CATEGORIA[cat] : null,
      j.peso_kg ? j.peso_kg + ' kg' : null, j.altura_cm ? j.altura_cm + ' cm' : null,
      new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · '))
  );
  return cab;
}

// ---------------------------------------------------------------------
// INFORME TÉCNICO
// ---------------------------------------------------------------------
async function imprimirInformeTecnico(j) {
  await cargarTrabajo();   // para que el bloque del plan salga completo (plan-test.js)
  const metodo = crear('div', 'tarjeta informe-metodo');
  metodo.appendChild(crear('h3', null, 'Cómo se ha calculado'));
  const ul = crear('ul', 'lista-metodo');
  for (const linea of [
    'Comparación con el equipo: puntuación z de la última toma de cada test (fuerte ≥ +0,5; a mejorar ≤ −0,5).',
    `Mejora real: cambio mayor que el cambio mínimo que importa, 0,2 × desviación entre jugadores en la primera toma (${citaCorta('hopkins')}).`,
    'Valores fuera del rango posible de cada test: se consideran mal apuntados y no se usan.',
    `Perfil fuerza-velocidad: ajuste de los parciales del sprint a v(t) = Vmax·(1 − e^(−t/τ)), con peso, altura y resistencia del aire (${citaCorta('samozino2016')}); orientación comparando F0 y V0 con el equipo (${citaCorta('morin2016')}).`,
    `Distancias de los intervalos: VIFT del 30-15 IFT × segundos de trabajo × % (${citaCorta('buchheit2008')}; ${citaCorta('buchheitLaursen2013')}).`,
    'El riesgo de lesión resume factores modificables con evidencia publicada: no es una predicción.'
  ]) ul.appendChild(crear('li', null, linea));
  metodo.appendChild(ul);

  const fuentes = crear('div', 'tarjeta informe-fuentes');
  fuentes.appendChild(crear('h3', null, 'Fuentes'));
  const lista = crear('ol', 'lista-fuentes');
  for (const [clave, texto] of Object.entries(FUENTES)) {
    const li = crear('li');
    li.append(crear('strong', null, citaCorta(clave)), document.createTextNode(' — ' + texto));
    lista.appendChild(li);
  }
  fuentes.appendChild(lista);
  imprimirHoja([cabeceraInforme(j, 'Informe técnico'), contenidoFicha(j, true), metodo, fuentes], 'tecnico');
}

// ---------------------------------------------------------------------
// INFORME PARA EL JUGADOR
// ---------------------------------------------------------------------
// Frase corta de qué es cada test, en su idioma
const QUE_MIDE = {
  'CMJ': 'tu salto (fuerza explosiva)', 'SJ': 'tu salto sin rebote', 'Abalakov': 'tu salto con brazos',
  'Salto horizontal': 'tu salto hacia delante', 'Sprint 10 m': 'tu arrancada', 'Sprint 30 m': 'tu velocidad',
  '505': 'tu cambio de dirección', 'Yo-Yo IR1': 'tu resistencia', 'RSA 6×30 m': 'repetir sprints sin cansarte',
  '1RM sentadilla': 'tu fuerza de piernas', 'Nórdico': 'la fuerza de tus isquiotibiales',
  '30-15 IFT': 'tu resistencia en esfuerzos intermitentes', 'Perfil F-v sprint': 'tu sprint de 30 m'
};
const queMide = (test) => QUE_MIDE[test] ?? test;

async function imprimirInformeJugador(j) {
  await cargarTrabajo();
  const nodos = [cabeceraInforme(j, 'Tu informe de test')];
  const nombre = j.nombre_apellidos.split(' ')[0];
  const tests = nombresConDatos().filter((n) => ultimaToma(n, j.dni));
  const intro = crear('p', 'informe-intro', `Hola, ${nombre}. Este es el resumen de tus test: lo que ya haces muy bien, lo que vamos a trabajar y cómo vas mejorando. Los números se comparan con tu propio equipo.`);
  nodos.push(intro);
  // Frase de ánimo redactada para él (ia.js), si existe
  const textoIA = typeof resumenGuardado === 'function' ? resumenGuardado(j)?.para_el_jugador ?? resumenAutomatico(j).para_el_jugador : null;
  if (textoIA) nodos.push(crear('p', 'informe-intro informe-animo', textoIA));

  // Puntos fuertes y a mejorar (máx. 3 de cada)
  const { fuertes, debiles } = fuertesYDebiles(j.dni);
  const fila = crear('div', 'informe-dos');
  const fuertesT = crear('div', 'tarjeta informe-fuertes');
  fuertesT.appendChild(crear('h3', null, '💪 Tus puntos fuertes'));
  if (!fuertes.length) fuertesT.appendChild(crear('p', null, 'Estás en la media del equipo en todos tus test: una base equilibrada para seguir creciendo.'));
  for (const f of fuertes.slice(0, 3)) {
    const def = definicionTest(f.test);
    const p = crear('p', 'informe-item');
    p.append(crear('strong', null, `${f.test}: ${conUnidad(f.valor, def)}`), document.createTextNode(` — ${queMide(f.test)}, ${f.contra === 'edad' ? 'por encima de lo normal a tu edad' + (f.media != null ? ` (${conUnidad(f.media, def)})` : '') : `mejor que la media del equipo (${conUnidad(f.media, def)})`}.`));
    fuertesT.appendChild(p);
  }
  const debilesT = crear('div', 'tarjeta informe-mejorar');
  debilesT.appendChild(crear('h3', null, '🎯 Lo que vamos a mejorar'));
  const recs = recomendaciones(j);
  if (!debiles.length && !recs.length) debilesT.appendChild(crear('p', null, 'Ningún punto débil claro. ¡Sigue así!'));
  for (const d of debiles.slice(0, 3)) {
    const def = definicionTest(d.test);
    const p = crear('p', 'informe-item');
    const ej = (EJERCICIOS_POR_DEBILIDAD[d.test] ?? []).slice(0, 3);
    p.append(crear('strong', null, `${queMide(d.test).replace(/^./, (l) => l.toUpperCase())}`),
      document.createTextNode(` (${d.test}: ${conUnidad(d.valor, def)}; media del equipo ${conUnidad(d.media, def)}).${ej.length ? ' Ejercicios: ' + ej.join(', ') + '.' : ''}`));
    debilesT.appendChild(p);
  }
  fila.append(fuertesT, debilesT);
  nodos.push(fila);

  // Tu progreso: primera → última toma de cada test
  const progreso = crear('div', 'tarjeta informe-progreso');
  progreso.appendChild(crear('h3', null, '📈 Tu progreso'));
  const conDos = tests.filter((n) => inicialFinal(n, j.dni));
  if (!conDos.length) progreso.appendChild(crear('p', null, 'Cuando repitas los test verás aquí cuánto has mejorado.'));
  for (const n of conDos) {
    const def = definicionTest(n);
    const { inicial, final } = inicialFinal(n, j.dni);
    const pct = mejoraPct(inicial.valor, final.valor, def);
    const swc = cambioMinimo(n);
    const dif = (final.valor - inicial.valor) * (def.mas_es_mejor ? 1 : -1);
    const real = swc != null ? dif > swc : pct > 0.5;
    const p = crear('p', 'informe-item progreso');
    p.append(crear('strong', null, n), document.createTextNode(` ${conUnidad(inicial.valor, def)} → ${conUnidad(final.valor, def)} `),
      crear('span', 'cambio ' + (pct > 0.5 ? 'mejora' : pct < -0.5 ? 'empeora' : 'igual'), `${pct > 0.5 ? '▲' : pct < -0.5 ? '▼' : '='} ${Math.abs(pct).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`));
    if (real) p.appendChild(crear('span', 'sello', '¡Mejora real!'));
    progreso.appendChild(p);
  }
  if (conDos.length) progreso.appendChild(crear('p', 'ayuda', '«Mejora real» quiere decir que has mejorado más de lo que puede variar la medida de un día a otro.'));
  nodos.push(progreso);

  // Datos que le sirven para entrenar
  const utiles = crear('div', 'tarjeta informe-utiles');
  utiles.appendChild(crear('h3', null, '🏃 Para tus entrenamientos'));
  let hay = false;
  const ift = ultimaToma('30-15 IFT', j.dni);
  if (ift) {
    hay = true;
    utiles.appendChild(crear('p', 'informe-item', `Tu velocidad en el 30-15 es ${conUnidad(ift.valor, definicionTest('30-15 IFT'))}. En un 15-15 al 95 % tienes que correr ${Math.round(distanciaVIFT(ift.valor, 15, 95))} m en cada 15 segundos; en un 30-30 al 90 %, ${Math.round(distanciaVIFT(ift.valor, 30, 90))} m.`));
  }
  const pfv = perfilFVJugador(j);
  const o = pfv?.f0rel != null ? orientacionFV(j) : null;
  if (pfv?.vmax) {
    hay = true;
    utiles.appendChild(crear('p', 'informe-item', `Tu velocidad máxima en el sprint: ${(pfv.vmax * 3.6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} km/h.` +
      (o ? ` ${o.tipo === 'velocidad' ? 'Para correr más rápido te ayudará ganar fuerza al arrancar (arrastres de trineo, aceleraciones).' : o.tipo === 'fuerza' ? 'Arrancas con fuerza; ahora toca ganar velocidad punta (sprint lanzado).' : 'Tu sprint está equilibrado entre fuerza y velocidad.'}` : '')));
  }
  const plan = estado.trabajo?.sesiones.filter((s) => s.quien.has(j.dni) && esPlan(s)) ?? [];
  if (plan.length) {
    hay = true;
    const ejercicios = [...new Set(plan.flatMap((s) => [...s.ejercicios]))];
    const retest = estado.trabajo.sesiones.filter((s) => s.quien.has(j.dni) && esRetest(s)).at(-1);
    const f = (x) => aFecha(x).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
    utiles.appendChild(crear('p', 'informe-item', `Tu plan individual: ${plan.length} sesiones del ${f(plan[0].fecha)} al ${f(plan.at(-1).fecha)} (${ejercicios.join(', ')}).` +
      (retest ? ` El ${f(retest.fecha)} repetimos los test para ver cuánto has mejorado.` : '') + ' Apunta tu RPE después de cada sesión en la app.'));
  }
  if (!hay) utiles.appendChild(crear('p', null, 'Cuando hagas el 30-15 IFT o el sprint con parciales, aquí tendrás tus ritmos y tu velocidad.'));
  nodos.push(utiles);

  nodos.push(crear('p', 'informe-pie', `¿Dudas sobre tus resultados? Pregunta a tu cuerpo técnico. ¡A por ello, ${nombre}!`));
  imprimirHoja(nodos, 'jugador');
}
