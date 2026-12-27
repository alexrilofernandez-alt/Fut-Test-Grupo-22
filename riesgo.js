// =====================================================================
// riesgo.js · Fut-Test (Grupo 22)
//
// Portada de la pestaña Test («Equipo») y perfil de riesgo de cada jugador.
//   1. Datos para el riesgo: lesiones (actuales y anteriores), wellness de
//      hoy y carga aguda:crónica (usa calcularEstadoEquipo() de app.js)
//   2. Perfil de riesgo de un jugador: factores de riesgo MODIFICABLES o
//      conocidos, cada uno con su fuente. No es una predicción.
//   3. Portada «Equipo»: semáforo de riesgo, mapa de calor jugadores × test,
//      datos raros y fuentes
// Los umbrales y las fuentes están en referencias.js.
// =====================================================================

// ---------------------------------------------------------------------
// 1. DATOS PARA EL RIESGO
// ---------------------------------------------------------------------
async function cargarDatosRiesgo(idEquipo = estado.equipoActual) {
  if (estado.test.riesgo?.idEquipo === idEquipo) return estado.test.riesgo;
  const dnis = estado.test.jugadores.map((j) => j.dni);
  const [eq, lesiones] = await Promise.all([
    calcularEstadoEquipo(idEquipo),   // está en app.js: lesión actual, wellness de hoy y A:C
    dnis.length
      ? db.from('lesion').select('id, dni, fecha_lesion, fecha_alta, zona_corporal, lado, recaida').in('dni', dnis)
      : { data: [] }
  ]);
  estado.test.riesgo = {
    idEquipo,
    estadoPorDni: new Map((eq.filas ?? []).map((f) => [f.dni, f])),
    hayHistorial: !!eq.hayHistorial,
    lesiones: lesiones.data ?? []
  };
  return estado.test.riesgo;
}

// ---------------------------------------------------------------------
// 2. PERFIL DE RIESGO DE UN JUGADOR
// Devuelve { nivel: 'alto' | 'medio' | 'bajo' | 'sin_datos', lesionado, factores }
// Cada factor: { nivel: 'alto' | 'medio', nombre, texto, fuente, icono }
// ---------------------------------------------------------------------
function perfilRiesgo(j) {
  const R = estado.test.riesgo;
  const factores = [];
  const est = R?.estadoPorDni.get(j.dni);
  const hoy = fechaISO(new Date());
  const fmt = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

  // Lesión anterior (cerrada) en los últimos 12 meses: el factor de riesgo más claro
  const hace12 = fechaISO(sumarDias(new Date(), -365 * UMBRALES_TEST.mesesLesionPrevia / 12));
  const previas = (R?.lesiones ?? []).filter((l) => l.dni === j.dni && l.fecha_alta && l.fecha_alta <= hoy && l.fecha_lesion >= hace12);
  if (previas.length) {
    const zonas = [...new Set(previas.map((l) => l.zona_corporal.toLowerCase()))].join(', ');
    const fuerte = previas.length >= 2 || previas.some((l) => l.recaida);
    factores.push({ nivel: fuerte ? 'alto' : 'medio', icono: 'ti-history', nombre: fuerte ? 'Lesiones repetidas' : 'Lesión reciente',
      texto: `${previas.length === 1 ? 'Una lesión' : previas.length + ' lesiones'} en el último año (${zonas}). Quien se ha lesionado tiene unas 2-3 veces más riesgo de volver a lesionarse en la misma zona.`,
      fuente: 'hagglund2006' });
  }

  // Fuerza nórdica de isquiotibiales (pierna más débil)
  const nor = ultimaToma('Nórdico', j.dni);
  if (nor) {
    const d = nor.valores['fuerza|derecha'], i = nor.valores['fuerza|izquierda'];
    const lados = [[d, 'derecha'], [i, 'izquierda']].filter(([v]) => v != null);
    if (lados.length) {
      const [minimo, ladoMin] = lados.reduce((a, b) => (b[0] < a[0] ? b : a));
      if (minimo < UMBRALES_TEST.nordicoMuyBajo) {
        factores.push({ nivel: 'alto', icono: 'ti-bolt-off', nombre: 'Isquios muy débiles',
          texto: `Nórdico: ${fmt(minimo)} N en la pierna ${ladoMin}. Por debajo de ${UMBRALES_TEST.nordicoMuyBajo} N al final de la pretemporada, el riesgo de lesión de isquiotibiales fue unas 4 veces mayor.`,
          fuente: 'opar2015' });
      } else if (minimo < UMBRALES_TEST.nordicoBajo) {
        factores.push({ nivel: 'medio', icono: 'ti-bolt-off', nombre: 'Isquios flojos',
          texto: `Nórdico: ${fmt(minimo)} N en la pierna ${ladoMin}, por debajo de ${UMBRALES_TEST.nordicoBajo} N (umbral de riesgo en fútbol profesional; en juveniles es exigente). Conviene reforzarlos.`,
          fuente: 'timmins2016' });
      }
      if (d != null && i != null) {
        const asim = Math.abs(d - i) / Math.max(d, i) * 100;
        if (asim > UMBRALES_TEST.asimetriaVigilar) {
          factores.push({ nivel: 'medio', icono: 'ti-scale', nombre: 'Asimetría de isquios',
            texto: `${fmt(asim, 1)} % de diferencia entre piernas en el nórdico (la ${d < i ? 'derecha' : 'izquierda'} es la débil). Es un aviso para vigilar: la relación de la asimetría con las lesiones no está clara.`,
            fuente: 'parkinson2021' });
        }
      }
    }
  }

  // Pico de carga: agudo (7 días) : crónico (media de 4 semanas)
  if (R?.hayHistorial && est?.acwr != null && !est.lesion) {
    if (est.acwr >= UMBRALES_TEST.acwrAlto) {
      factores.push({ nivel: 'alto', icono: 'ti-trending-up', nombre: 'Pico de carga',
        texto: `Carga de esta semana ${fmt(est.acwr, 2)} veces su media de las últimas 4 (A:C). Por encima de 1,5 se asocia a más lesiones; es un indicador discutido, úsalo como aviso.`,
        fuente: 'gabbett2016' });
    } else if (est.acwr > UMBRALES_TEST.acwrVigilar) {
      factores.push({ nivel: 'medio', icono: 'ti-trending-up', nombre: 'Carga subiendo',
        texto: `A:C de ${fmt(est.acwr, 2)}: por encima de la zona habitual (0,8-1,3). Conviene no subir más esta semana.`,
        fuente: 'gabbett2016' });
    }
  }

  // Wellness de hoy
  if (est?.hooper != null && est.hooper >= UMBRALES_TEST.hooperMal) {
    factores.push({ nivel: 'medio', icono: 'ti-mood-sad', nombre: 'Wellness malo hoy',
      texto: `Índice de Hooper de ${est.hooper} sobre 28 (sueño, fatiga, dolor y estrés). Cansancio o dolor altos: mejor bajar la intensidad hoy.`,
      fuente: 'hooper1995' });
  }

  const altos = factores.filter((f) => f.nivel === 'alto').length;
  const medios = factores.filter((f) => f.nivel === 'medio').length;
  const hayDatos = nombresConDatos().some((n) => ultimaToma(n, j.dni)) || est?.acwr != null || est?.hooper != null;
  const nivel = altos || medios >= 3 ? 'alto' : medios ? 'medio' : hayDatos ? 'bajo' : 'sin_datos';
  factores.sort((a, b) => (a.nivel === 'alto' ? 0 : 1) - (b.nivel === 'alto' ? 0 : 1));
  return { nivel, lesionado: est?.lesion ?? null, factores };
}

const NOMBRE_NIVEL_RIESGO = { alto: 'Riesgo alto', medio: 'Vigilar', bajo: 'Sin avisos', sin_datos: 'Sin datos' };
const TEXTO_RIESGO = 'Factores de riesgo de lesión que se pueden vigilar o entrenar: lesión en el último año, fuerza nórdica de isquios, ' +
  'pico de carga (A:C) y wellness de hoy. No predice lesiones (ningún test puede); sirve para saber a quién mirar primero. ' +
  'Rojo: algún factor importante o tres avisos. Ámbar: algún aviso.';

// Bloque «Riesgo» de la ficha de un jugador (también en el PDF)
function bloqueRiesgoJugador(j, paraImprimir = false) {
  const p = perfilRiesgo(j);
  const t = crear('div', 'tarjeta bloque-riesgo riesgo-' + (p.lesionado ? 'herido' : p.nivel));
  const cab = crear('div', 'riesgo-cabecera');
  const semaforo = crear('span', 'semaforo ' + (p.lesionado ? 'herido' : p.nivel));
  const h = tituloInfo(cab, 'Riesgo de lesión', TEXTO_RIESGO, paraImprimir);
  h.prepend(semaforo);
  cab.appendChild(crear('span', 'etiqueta ' + ({ alto: 'alto', medio: 'medio', bajo: 'bien', sin_datos: 'nada' })[p.nivel],
    p.lesionado ? 'Lesionado ahora' : NOMBRE_NIVEL_RIESGO[p.nivel]));
  t.appendChild(cab);
  if (p.lesionado) {
    t.appendChild(crear('p', 'ayuda', `Lesionado desde el ${aFecha(p.lesionado.fecha_lesion).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} (${p.lesionado.zona_corporal.toLowerCase()}). Su readaptación está en Lesiones.`));
  }
  if (!p.factores.length) {
    t.appendChild(crear('p', 'ayuda', p.nivel === 'sin_datos' ? 'Faltan test, RPE o wellness para valorarlo.' : 'Ningún factor de riesgo en los datos que hay.'));
    return t;
  }
  const lista = crear('ul', 'factores-riesgo');
  for (const f of p.factores) {
    const li = crear('li', f.nivel);
    const titulo = crear('strong');
    titulo.append(icono(f.icono), document.createTextNode(' ' + f.nombre));
    li.append(titulo, crear('span', 'factor-texto', f.texto), crear('span', 'factor-fuente', citaCorta(f.fuente)));
    li.title = FUENTES[f.fuente] ?? '';
    lista.appendChild(li);
  }
  t.appendChild(lista);
  return t;
}

// ---------------------------------------------------------------------
// 3. PORTADA «EQUIPO»
// ---------------------------------------------------------------------
async function pintarVistaEquipo(caja) {
  const cargando = crear('p', 'ayuda', 'Cargando…');
  caja.appendChild(cargando);
  const idEquipo = estado.equipoActual;
  const vez = caja.dataset.vez;
  await cargarDatosRiesgo(idEquipo);
  if (estado.equipoActual !== idEquipo || vistaTest() !== 'equipo' || !caja.isConnected || caja.dataset.vez !== vez) return;
  cargando.remove();

  // Mapa de test (21/12/2026): pantalla aparte; en la portada solo el botón para abrirlo
  if (estado.test.mapaAbierto) {
    const cab = crear('div', 'cabecera-test');
    const volver = crear('button', 'icono-redondo');
    volver.type = 'button';
    volver.setAttribute('aria-label', 'Volver al equipo');
    volver.title = 'Equipo';
    volver.appendChild(icono('ti-arrow-left'));
    volver.addEventListener('click', () => { estado.test.mapaAbierto = false; pintarVistaTest(); window.scrollTo({ top: 0 }); });
    const titulo = crear('div', 'cabecera-test-titulo');
    titulo.append(crear('h2', null, 'Mapa de test'));
    cab.append(volver, titulo);
    caja.append(cab, tarjetaMapaCalor());
    return;
  }
  // Lo de cada día a la vista (27/12/2026): cuándo hacer los test, el semáforo y los datos raros (si hay).
  // Todo lo demás, plegado en «Más análisis» (se recuerda abierto mientras no se cierre).
  if (typeof tarjetaPlanificador === 'function') caja.appendChild(tarjetaPlanificador());
  caja.appendChild(tarjetaSemaforo());
  const raros = tarjetaDatosRaros();
  if (raros) caja.appendChild(raros);
  const mas = crear('details', 'mas-analisis');
  mas.id = 'mas-analisis';
  mas.open = !!estado.test.masAnalisis;
  mas.addEventListener('toggle', () => { estado.test.masAnalisis = mas.open; });
  const sum = crear('summary');
  sum.append(icono('ti-chart-dots-3'), crear('strong', null, ' Más análisis'), crear('span', 'suave', ' · mapa de test, por posición, pregunta a tus datos, informe del mes y fuentes'));
  mas.appendChild(sum);
  const dentro = crear('div', 'mas-analisis-dentro');
  const abrir = crear('button', 'tarjeta boton-abrir-mapa');
  abrir.type = 'button';
  const textos = crear('span', 'abrir-mapa-textos');
  textos.append(crear('strong', null, 'Abrir mapa de test'), crear('span', 'suave', 'Jugadores × test, en color'));
  abrir.append(icono('ti-table', 'abrir-mapa-icono'), textos, icono('ti-chevron-right', 'abrir-mapa-flecha'));
  abrir.addEventListener('click', () => { estado.test.mapaAbierto = true; pintarVistaTest(); window.scrollTo({ top: 0 }); });
  dentro.appendChild(abrir);
  const porPosicion = typeof tarjetaPorPosicion === 'function' ? tarjetaPorPosicion() : null;
  if (porPosicion) dentro.appendChild(porPosicion);
  if (typeof tarjetaPregunta === 'function') dentro.appendChild(tarjetaPregunta());
  if (typeof tarjetaInforme === 'function') dentro.appendChild(tarjetaInforme());
  dentro.appendChild(tarjetaFuentes());
  mas.appendChild(dentro);
  caja.appendChild(mas);
}

// Semáforo: un botón por jugador, primero los rojos
function tarjetaSemaforo() {
  const t = crear('div', 'tarjeta');
  const cab = crear('div', 'cabecera-grafica');
  const h = tituloInfo(cab, 'Riesgo de lesión', TEXTO_RIESGO);
  h.prepend(icono('ti-shield-half'));
  t.appendChild(cab);

  // «herido» = lesionado ahora (otro nombre para no chocar con la clase .lesionado de Lesiones)
  const orden = { alto: 0, medio: 1, herido: 2, bajo: 3, sin_datos: 4 };
  const perfiles = estado.test.jugadores.map((j) => ({ j, p: perfilRiesgo(j) }))
    .map((x) => ({ ...x, clave: x.p.lesionado ? 'herido' : x.p.nivel }))
    .sort((a, b) => orden[a.clave] - orden[b.clave] || (a.j.dorsal ?? 99) - (b.j.dorsal ?? 99));

  // Resumen: cuántos hay en cada color
  const cuenta = (c) => perfiles.filter((x) => x.clave === c).length;
  const resumen = crear('div', 'resumen-semaforo');
  for (const [c, n] of [['alto', 'riesgo alto'], ['medio', 'vigilar'], ['bajo', 'sin avisos'], ['herido', 'lesionados']]) {
    if (!cuenta(c)) continue;
    const s = crear('span', 'resumen-item');
    s.append(crear('span', 'semaforo ' + c), crear('strong', null, cuenta(c)), document.createTextNode(' ' + n));
    resumen.appendChild(s);
  }
  t.appendChild(resumen);

  const rejilla = crear('div', 'rejilla-semaforo');
  const tranquilos = crear('div', 'semaforo-tranquilos');   // sin avisos o sin datos: en pequeño
  for (const { j, p, clave } of perfiles) {
    if (clave === 'bajo' || clave === 'sin_datos') {
      const c = crear('button', 'chip-jugador ' + clave);
      c.type = 'button';
      c.append(crear('span', 'semaforo ' + clave), document.createTextNode(' ' + (j.dorsal ? j.dorsal + ' · ' : '') + j.nombre_apellidos.split(' ')[0]));
      c.title = `${j.nombre_apellidos}: ${NOMBRE_NIVEL_RIESGO[p.nivel]}`;
      c.addEventListener('click', () => abrirFichaJugador(j.dni));
      tranquilos.appendChild(c);
      continue;
    }
    const b = crear('button', 'jugador-riesgo ' + clave);
    b.type = 'button';
    const nombre = crear('span', 'jr-nombre');
    nombre.append(crear('span', 'semaforo ' + clave), crear('strong', null, (j.dorsal ? j.dorsal + ' · ' : '') + j.nombre_apellidos));
    const motivos = crear('span', 'jr-motivos');
    if (p.lesionado) motivos.append(icono('ti-first-aid-kit'), document.createTextNode(' ' + p.lesionado.zona_corporal));
    else if (p.factores.length) {
      for (const f of p.factores.slice(0, 3)) {
        const m = crear('span', 'jr-motivo ' + f.nivel);
        m.append(icono(f.icono), document.createTextNode(' ' + f.nombre));
        motivos.appendChild(m);
      }
    } else motivos.textContent = NOMBRE_NIVEL_RIESGO[p.nivel];
    b.append(nombre, motivos);
    b.title = p.factores.map((f) => f.nombre + ': ' + f.texto).join('\n') || NOMBRE_NIVEL_RIESGO[p.nivel];
    b.addEventListener('click', () => abrirFichaJugador(j.dni));
    rejilla.appendChild(b);
  }
  if (rejilla.children.length) t.appendChild(rejilla);
  if (tranquilos.children.length) t.appendChild(tranquilos);
  return t;
}

// Mapa de calor: jugadores (filas) × test (columnas), en color
function tarjetaMapaCalor() {
  const t = crear('div', 'tarjeta tabla-contenedor mapa-calor-tarjeta');
  // Con pocos jugadores por test, la media del equipo engaña: por defecto se compara con su edad
  const testsConDatos = nombresDeTest().filter((n) => nombresConDatos().includes(n));
  const equipoPequeno = testsConDatos.length && testsConDatos.filter((n) => equipoCorto(n)).length > testsConDatos.length / 2;
  const modo = estado.test.modoMapa ?? (equipoPequeno ? 'referencia' : 'equipo');
  const cab = crear('div', 'cabecera-grafica');
  const h = tituloInfo(cab, 'Mapa de test', modo === 'equipo'
    ? 'Cada casilla es la última marca del jugador, en color según el resto del equipo: azul intenso = de lo mejor del equipo, rojo = de lo peor. Pulsa un nombre para ver su ficha o un test para ver su pantalla.'
    : 'Cada casilla compara la marca con futbolistas de su edad (valores publicados). Los test en gris no tienen una referencia fiable. Pulsa ⓘ en «Fuentes» para ver de dónde sale cada valor.');
  h.prepend(icono('ti-grid-dots'));
  // Comparar con el equipo o con su categoría
  const seg = crear('div', 'segmentado segmentado-mini');
  for (const [v, txt] of [['equipo', 'Equipo'], ['referencia', 'Su edad']]) {
    const l = crear('label');
    const r = document.createElement('input');
    r.type = 'radio'; r.name = 'modo-mapa'; r.value = v; r.checked = modo === v;
    r.addEventListener('change', () => { estado.test.modoMapa = v; pintarVistaTest(); });
    l.append(r, crear('span', null, txt));
    seg.appendChild(l);
  }
  cab.appendChild(seg);
  t.appendChild(cab);
  if (equipoPequeno) t.appendChild(crear('p', 'aviso-fiabilidad media', `Pocos datos: la mayoría de los test los tienen menos de ${MIN_EQUIPO} jugadores, así que por defecto se compara con su edad. Orientativo.`));

  const tests = nombresDeTest().filter((n) => nombresConDatos().includes(n));
  if (!tests.length) {
    t.appendChild(vacioTest('Sin resultados', 'Apunta el primer test con «Apuntar».'));
    return t;
  }
  const zPorTest = new Map(tests.map((n) => [n, puntuacionesZ(n)]));

  const tabla = document.createElement('table');
  tabla.className = 'mapa-calor';
  const fila = document.createElement('tr');
  fila.appendChild(crear('th', 'mc-jugador', 'Jugador'));
  for (const n of tests) {
    const th = crear('th', 'mc-test');
    const b = crear('button', 'mc-cabecera', n);
    b.type = 'button';
    b.title = `Ver ${n}`;
    if (modo === 'referencia' && !REFERENCIAS[n]) th.classList.add('sin-ref');
    b.addEventListener('click', () => abrirPantallaTest(n));
    th.appendChild(b);
    fila.appendChild(th);
  }
  const thead = document.createElement('thead');
  thead.appendChild(fila);
  const tbody = document.createElement('tbody');

  for (const j of estado.test.jugadores) {
    const tr = document.createElement('tr');
    const nombre = crear('th', 'mc-jugador');
    const b = crear('button', 'mc-nombre', (j.dorsal ? j.dorsal + ' · ' : '') + j.nombre_apellidos);
    b.type = 'button';
    b.addEventListener('click', () => abrirFichaJugador(j.dni));
    nombre.appendChild(b);
    tr.appendChild(nombre);
    const cat = categoriaJugador(j);
    for (const n of tests) {
      const def = definicionTest(n);
      const td = crear('td', 'mc-celda');
      const raro = tomaRaraUltima(n, j.dni);
      const ult = ultimaToma(n, j.dni);
      if (raro && (!ult || raro.fecha >= ult.fecha)) {
        td.classList.add('raro');
        td.textContent = '⚠';
        td.title = `${n}: ${conUnidad(raro.valor, def)} parece mal apuntado (fuera de ${rangoTexto(n)}). No se usa en los análisis.`;
      } else if (!ult) {
        td.classList.add('vacia');
        td.textContent = '·';
      } else {
        td.textContent = formatoValor(ult.valor, def);
        let nivel = 'media', explica;
        if (modo === 'equipo') {
          const z = zPorTest.get(n)?.z.get(j.dni);
          nivel = z == null ? 'media' : z >= 1 ? 'muy-bien' : z >= 0.5 ? 'bien' : z > -0.5 ? 'media' : z > -1 ? 'mal' : 'muy-mal';
          explica = z == null ? '' : ` · ${z >= 0 ? '+' : ''}${z.toLocaleString('es-ES', { maximumFractionDigits: 1 })} desviaciones respecto al equipo`;
        } else {
          const c = compararConReferencia(ult.valor, n, cat);
          nivel = !c ? 'sin-ref' : c.nivel === 'encima' ? 'bien' : c.nivel === 'debajo' ? 'mal' : 'media';
          explica = c ? ` · ${c.texto} de ${NOMBRES_CATEGORIA[cat]}` : ' · sin referencia para su edad';
        }
        td.classList.add(nivel);
        td.title = `${j.nombre_apellidos} · ${n}: ${conUnidad(ult.valor, def)}${explica}`;
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tabla.append(thead, tbody);
  t.appendChild(tabla);

  // Leyenda de colores
  const ley = crear('div', 'leyenda-mapa');
  const items = modo === 'equipo'
    ? [['muy-bien', 'De lo mejor'], ['bien', 'Mejor que la media'], ['media', 'En la media'], ['mal', 'Peor que la media'], ['muy-mal', 'De lo peor']]
    : [['bien', 'Por encima de su edad'], ['media', 'En la media'], ['mal', 'Por debajo'], ['sin-ref', 'Sin referencia']];
  for (const [c, txt] of items) {
    const s = crear('span', 'item-leyenda');
    s.append(crear('span', 'muestra-mapa ' + c), document.createTextNode(txt));
    ley.appendChild(s);
  }
  t.appendChild(ley);
  return t;
}

// Valores que no pueden ser (fuera del rango posible): para corregirlos
function tarjetaDatosRaros() {
  const raros = estado.test.tomas.filter((t) => t.sospechosa);
  if (!raros.length) return null;
  const t = crear('div', 'tarjeta datos-raros');
  const cab = crear('div', 'cabecera-grafica');
  const h = tituloInfo(cab, `Datos raros (${raros.length})`, 'Valores imposibles o casi: suelen ser errores al apuntar (una coma, otra unidad, otro test). No se usan en medias, rankings ni perfiles hasta que se corrijan.');
  h.prepend(icono('ti-alert-triangle'));
  t.appendChild(cab);
  const lista = crear('ul', 'lista-raros');
  for (const r of raros) {
    const j = estado.test.jugadores.find((x) => x.dni === r.dni);
    const def = definicionTest(r.test);
    const li = crear('li');
    li.append(crear('strong', null, j?.nombre_apellidos ?? r.dni),
      crear('span', null, `${r.test} · ${fechaCorta(r.fecha)} · ${valoresRaros(r).map((v) => conUnidad(v, def)).join(', ')} (posible: ${rangoTexto(r.test)})`));
    const corregir = crear('button', 'boton secundario', ' Corregir');
    corregir.prepend(icono('ti-pencil'));
    corregir.type = 'button';
    corregir.addEventListener('click', () => abrirApuntar(r.test, r.id_sesion));
    li.appendChild(corregir);
    lista.appendChild(li);
  }
  t.appendChild(lista);
  return t;
}

// Fuentes científicas usadas (plegadas)
function tarjetaFuentes() {
  const d = crear('details', 'tarjeta fuentes');
  const s = crear('summary');
  s.append(icono('ti-books'), document.createTextNode(' Fuentes y referencias'));
  d.appendChild(s);
  const ul = crear('ul', 'lista-fuentes');
  for (const [clave, texto] of Object.entries(FUENTES)) {
    const li = crear('li');
    li.append(crear('strong', null, citaCorta(clave)), document.createTextNode(' — ' + texto));
    ul.appendChild(li);
  }
  d.appendChild(ul);
  return d;
}

// ---------------------------------------------------------------------
// Ayudas
// ---------------------------------------------------------------------
function rangoTexto(nombreTest, parametro) {
  const def = definicionTest(nombreTest);
  const todos = RANGOS_POSIBLES[nombreTest];
  // Test con un rango por parámetro y sin parámetro elegido: todos («5 m 0,85-1,80 s; 10 m …»)
  if (todos && !Array.isArray(todos) && !parametro) {
    return Object.entries(todos).map(([p, r]) => `${NOMBRES_PARAMETRO[p] ?? p} ${formatoValor(r[0], def)}-${formatoValor(r[1], def)} ${def.unidad}`.trim()).join('; ');
  }
  const r = rangoPosible(nombreTest, parametro);
  return r ? `${formatoValor(r[0], def)}-${formatoValor(r[1], def)} ${def.unidad}`.trim() : '';
}
function valoresRaros(toma) {
  return Object.entries(toma.valores).filter(([k, v]) => !valorPosible(toma.test, v, k.split('|')[0])).map(([, v]) => v);
}
// Última toma sospechosa de un jugador en un test (o null)
function tomaRaraUltima(nombreTest, dni) {
  return estado.test.tomas.filter((t) => t.test === nombreTest && t.dni === dni && t.sospechosa).at(-1) ?? null;
}
// Ir a la ficha de un jugador o a la pantalla de un test
function abrirFichaJugador(dni) {
  estado.test.jugadorFicha = dni;
  elegirVista('jugador');
  window.scrollTo({ top: 0 });
}
function abrirPantallaTest(nombre) {
  estado.test.elegido = nombre;
  estado.test.abierto = nombre;
  elegirVista('test');
  window.scrollTo({ top: 0 });
}
