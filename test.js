// =====================================================================
// test.js · Fut-Test (Grupo 22)
//
// PESTAÑA TEST: catálogo de test, apuntar resultados y análisis.
// Se carga después de app.js y usa sus utilidades ($, crear, db, estado,
// fechaISO, aFecha, mensaje, explicarError, avisoFlotante…).
//
// Partes:
//   1. Batería de test de serie (se añade sola al catálogo si falta)
//   2. Cargar datos: jugadores, resultados y tomas
//   3. Apuntar resultados (tabla rápida, una fila por jugador)
//   4. Vista «Por test»: tabla, ranking y evolución
//   5. Gráficas (SVG hecho a mano, sin librerías)
// =====================================================================

// ---------------------------------------------------------------------
// 1. BATERÍA DE TEST DE SERIE
// Cada test dice qué se apunta:
//   parametros: lo que se mide (el primero es el valor principal)
//   lados:      ['bilateral'] o ['derecha', 'izquierda'] si se mide cada lado
//   mas_es_mejor: true si un número más alto es mejor (CMJ), false si es
//                 al revés (tiempos de sprint)
// ---------------------------------------------------------------------
const BATERIA = [
  { nombre: 'CMJ', categoria: 'salto', mas_es_mejor: true, unidad: 'cm', lados: ['bilateral'], parametros: ['altura'],
    objetivo: 'Fuerza explosiva de las piernas aprovechando el contramovimiento.',
    explicacion: 'Manos en la cadera. Bajar rápido y saltar lo más alto posible sin doblar las rodillas en el aire. 3 intentos con 1 min de descanso; se apunta el mejor.',
    material: 'Plataforma de contacto o app de móvil (p. ej. My Jump)' },
  { nombre: 'SJ', categoria: 'salto', mas_es_mejor: true, unidad: 'cm', lados: ['bilateral'], parametros: ['altura'],
    objetivo: 'Fuerza explosiva sin rebote (solo contracción concéntrica).',
    explicacion: 'Manos en la cadera, rodillas a 90° y quieto 2-3 segundos. Saltar sin bajar antes. Mejor de 3 intentos.',
    material: 'Plataforma de contacto o app de móvil' },
  { nombre: 'Abalakov', categoria: 'salto', mas_es_mejor: true, unidad: 'cm', lados: ['bilateral'], parametros: ['altura'],
    objetivo: 'Salto con contramovimiento usando los brazos: coordinación de todo el cuerpo.',
    explicacion: 'Como el CMJ, pero con impulso libre de brazos. Mejor de 3 intentos.',
    material: 'Plataforma de contacto o app de móvil' },
  { nombre: 'Salto horizontal', categoria: 'salto', mas_es_mejor: true, unidad: 'cm', lados: ['bilateral'], parametros: ['distancia'],
    objetivo: 'Potencia de piernas en horizontal (relacionada con la aceleración).',
    explicacion: 'Pies juntos detrás de la línea, saltar hacia delante con brazos y caer sin perder el equilibrio. Se mide hasta el talón más retrasado. Mejor de 3.',
    material: 'Cinta métrica' },
  { nombre: 'Sprint 10 m', categoria: 'velocidad', mas_es_mejor: false, unidad: 's', lados: ['bilateral'], parametros: ['tiempo'],
    objetivo: 'Aceleración.',
    explicacion: 'Salida de pie, a 0,5 m de la primera fotocélula. 2-3 intentos con 2-3 min de descanso; se apunta el mejor.',
    material: 'Fotocélulas (o app de vídeo a cámara lenta)' },
  { nombre: 'Sprint 30 m', categoria: 'velocidad', mas_es_mejor: false, unidad: 's', lados: ['bilateral'], parametros: ['tiempo'],
    objetivo: 'Velocidad máxima (junto con el sprint de 10 m se separa la aceleración de la velocidad punta).',
    explicacion: 'Igual que el de 10 m. Si hay fotocélula a los 10 m, el mismo sprint sirve para los dos test.',
    material: 'Fotocélulas' },
  { nombre: '505', categoria: 'cambio_direccion', mas_es_mejor: false, unidad: 's', lados: ['derecha', 'izquierda'], parametros: ['tiempo'],
    objetivo: 'Cambio de dirección de 180° (frenar y volver a acelerar).',
    explicacion: 'Carrera lanzada de 10 m, cruzar la fotocélula, girar 180° a los 5 m y volver. Se mide el tiempo de los 10 m de ida y vuelta. 2 intentos girando con cada pie; se apunta el mejor de cada lado.',
    material: 'Fotocélulas y conos' },
  { nombre: 'Yo-Yo IR1', categoria: 'resistencia', mas_es_mejor: true, unidad: 'm', lados: ['bilateral'], parametros: ['distancia'],
    objetivo: 'Resistencia intermitente de alta intensidad (la del partido).',
    explicacion: 'Idas y vueltas de 2×20 m a ritmo creciente marcado por audio, con 10 s de recuperación. Se termina al fallar dos veces. Se apunta la distancia total.',
    material: 'Audio oficial del test, conos y 40 m de campo' },
  { nombre: 'RSA 6×30 m', categoria: 'resistencia', mas_es_mejor: false, unidad: 's', lados: ['bilateral'], parametros: ['media', 'mejor'],
    objetivo: 'Capacidad de repetir sprints con poca recuperación.',
    explicacion: '6 sprints de 30 m saliendo cada 20 s (recuperación activa volviendo al inicio). Se apuntan el tiempo medio y el mejor.',
    material: 'Fotocélulas' },
  { nombre: '1RM sentadilla', categoria: 'fuerza', mas_es_mejor: true, unidad: 'kg', lados: ['bilateral'], parametros: ['carga'],
    objetivo: 'Fuerza máxima de piernas.',
    explicacion: 'Estimado, sin llegar al máximo: hacer una serie de 3-6 repeticiones con buena técnica y calcular el 1RM (p. ej. fórmula de Brzycki). Se apuntan los kg estimados.',
    material: 'Barra, discos y rack' },
  { nombre: 'Nórdico', categoria: 'fuerza', mas_es_mejor: true, unidad: 'N', lados: ['derecha', 'izquierda'], parametros: ['fuerza'],
    objetivo: 'Fuerza excéntrica de isquiotibiales (relacionada con el riesgo de lesión).',
    explicacion: 'Bajada nórdica lenta sobre un dispositivo que mide la fuerza de cada pierna. 3 repeticiones; se apunta el pico de cada lado en newtons.',
    material: 'Dispositivo de fuerza nórdica (p. ej. NordBord)' }
];
const BATERIA_POR_NOMBRE = new Map(BATERIA.map((t) => [t.nombre, t]));

const NOMBRES_LADO = { bilateral: '', derecha: 'Dcha.', izquierda: 'Izda.' };
const NOMBRES_PARAMETRO = { altura: 'Altura', distancia: 'Distancia', tiempo: 'Tiempo', media: 'Media', mejor: 'Mejor', carga: 'Carga', fuerza: 'Fuerza' };

// Definición de un test: la de la batería o, si es un test propio del
// catálogo, una sencilla (un valor, sin lados)
function definicionTest(nombre) {
  if (BATERIA_POR_NOMBRE.has(nombre)) return BATERIA_POR_NOMBRE.get(nombre);
  const fila = estado.test?.catalogo.find((t) => t.nombre_test === nombre) ?? {};
  return { nombre, categoria: fila.categoria ?? 'otra', mas_es_mejor: fila.mas_es_mejor ?? true, unidad: '',
    lados: ['bilateral'], parametros: ['valor'], objetivo: fila.objetivo, explicacion: fila.explicacion, material: fila.material };
}

// Número bonito: 2 decimales para segundos, 1 para cm/kg, 0 para metros y newtons
function formatoValor(v, def) {
  if (v == null || Number.isNaN(v)) return '—';
  const decimales = def.unidad === 's' ? 2 : (def.unidad === 'm' || def.unidad === 'N') ? 0 : 1;
  return v.toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}
const conUnidad = (v, def) => v == null ? '—' : `${formatoValor(v, def)} ${def.unidad}`.trim();

// ¿El cambio de "a" a "b" es una mejora? Devuelve el % con signo "bueno" (+ = mejor)
function mejoraPct(a, b, def) {
  if (a == null || b == null || !a) return null;
  const pct = (b - a) / a * 100;
  return def.mas_es_mejor ? pct : -pct;
}

// ---------------------------------------------------------------------
// 2. CARGAR DATOS
// ---------------------------------------------------------------------
async function cargarTest() {
  const idEquipo = estado.equipoActual;
  mensaje('mensaje-test', '');

  // Asegura que la batería de serie está en el catálogo (solo añade las que falten)
  if (!estado.bateriaRevisada) {
    const { error } = await db.from('test').upsert(BATERIA.map((t) => ({
      nombre_test: t.nombre, categoria: t.categoria, mas_es_mejor: t.mas_es_mejor,
      objetivo: t.objetivo, explicacion: t.explicacion, material: t.material
    })), { onConflict: 'nombre_test', ignoreDuplicates: true });
    if (!error) estado.bateriaRevisada = true;
  }

  const [catalogo, jugadores, resultados, sesiones] = await Promise.all([
    db.from('test').select('*').order('nombre_test'),
    db.from('jugador').select('dni, nombre_apellidos, dorsal, posicion, peso_kg').eq('id_equipo', idEquipo).order('dorsal'),
    db.from('resultado')
      .select('dni, nombre_test, id_sesion, parametro, lado, resultado, unidad_medida, sesion!inner(fecha, id_equipo)')
      .eq('sesion.id_equipo', idEquipo),
    db.from('sesion').select('id_sesion, fecha, tipo, objetivo').eq('id_equipo', idEquipo)
      .gte('fecha', fechaISO(sumarDias(new Date(), -120))).lte('fecha', fechaISO(sumarDias(new Date(), 30)))
      .order('fecha', { ascending: false })
  ]);

  if (estado.equipoActual !== idEquipo || estado.pestana !== 'test') return;
  const fallo = [catalogo, jugadores, resultados, sesiones].find((r) => r.error);
  if (fallo) return mensaje('mensaje-test', explicarError(fallo.error));

  estado.test = {
    ...(estado.test ?? {}),
    catalogo: catalogo.data,
    jugadores: jugadores.data,
    resultados: resultados.data,
    sesiones: sesiones.data
  };
  estado.test.tomas = agruparTomas(resultados.data);
  if (!estado.test.elegido) estado.test.elegido = 'CMJ';
  pintarVistaTest();
}

// Agrupa los resultados en "tomas": un jugador, un test, una sesión.
// Cada toma tiene sus valores por parámetro y lado, y un valor principal.
function agruparTomas(filas) {
  const mapa = new Map();
  for (const r of filas) {
    const clave = `${r.nombre_test}|${r.dni}|${r.id_sesion}`;
    if (!mapa.has(clave)) {
      mapa.set(clave, { test: r.nombre_test, dni: r.dni, id_sesion: r.id_sesion, fecha: r.sesion.fecha, valores: {} });
    }
    mapa.get(clave).valores[`${r.parametro}|${r.lado}`] = Number(r.resultado);
  }
  const tomas = [...mapa.values()];
  for (const t of tomas) {
    const def = definicionTest(t.test);
    const principal = def.parametros[0];
    // Valor principal: el del primer parámetro (media de los dos lados si se mide cada lado)
    const vals = def.lados.map((l) => t.valores[`${principal}|${l}`]).filter((v) => v != null);
    t.valor = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  }
  return tomas.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
}

// Tomas de un test, por jugador y en orden de fecha
function tomasPorJugador(nombreTest) {
  const porDni = new Map();
  for (const t of estado.test.tomas) {
    if (t.test !== nombreTest || t.valor == null) continue;
    if (!porDni.has(t.dni)) porDni.set(t.dni, []);
    porDni.get(t.dni).push(t);
  }
  return porDni;
}

// ---------------------------------------------------------------------
// Sub-pestañas: Por test · Antes / después · Por jugador · Equipo
// ---------------------------------------------------------------------
for (const input of document.querySelectorAll('#subpestanas-test input')) {
  input.addEventListener('change', () => pintarVistaTest());
}
const vistaTest = () => document.querySelector('#subpestanas-test input:checked').value;

function pintarVistaTest() {
  const caja = $('test-contenido');
  caja.innerHTML = '';
  if (!estado.test) return;
  if (!estado.test.jugadores.length) {
    caja.appendChild(vacioTest('Este equipo todavía no tiene jugadores', 'Dalos de alta en Plantilla para empezar a apuntar test.'));
    return;
  }
  const vista = vistaTest();
  if (vista === 'test') pintarPorTest(caja);
  else if (typeof VISTAS_TEST !== 'undefined' && VISTAS_TEST[vista]) VISTAS_TEST[vista](caja);
  else caja.appendChild(vacioTest('Muy pronto', 'Esta vista llega en la siguiente entrega.'));
}

function vacioTest(titulo, texto, boton) {
  const v = crear('div', 'tarjeta vacio');
  v.append(crear('h3', null, titulo), crear('p', 'suave', texto));
  if (boton) v.appendChild(boton);
  return v;
}

// Chips para elegir test (los que tienen datos, más destacados)
function selectorTests(alElegir) {
  const fila = crear('div', 'chips-test');
  const conDatos = new Set(estado.test.tomas.map((t) => t.test));
  const nombres = [...new Set([...BATERIA.map((t) => t.nombre), ...estado.test.catalogo.map((t) => t.nombre_test)])];
  for (const nombre of nombres) {
    const chip = crear('button', 'chip-test', nombre);
    chip.type = 'button';
    chip.classList.toggle('activo', nombre === estado.test.elegido);
    chip.classList.toggle('sin-datos', !conDatos.has(nombre));
    chip.addEventListener('click', () => { estado.test.elegido = nombre; alElegir(); });
    fila.appendChild(chip);
  }
  return fila;
}

// ---------------------------------------------------------------------
// 3. APUNTAR RESULTADOS
// ---------------------------------------------------------------------
$('boton-apuntar').addEventListener('click', () => abrirApuntar());

function abrirApuntar(nombreTest = estado.test?.elegido ?? 'CMJ') {
  if (!estado.test) return;
  mensaje('mensaje-apuntar', '');

  // Test
  const selTest = $('apuntar-test');
  selTest.innerHTML = '';
  const nombres = [...new Set([...BATERIA.map((t) => t.nombre), ...estado.test.catalogo.map((t) => t.nombre_test)])];
  for (const n of nombres) selTest.appendChild(new Option(n, n, false, n === nombreTest));

  // Sesión: por defecto, la de hoy (si no hay, se crea una nueva de test)
  const selSesion = $('apuntar-sesion');
  selSesion.innerHTML = '';
  const hoy = fechaISO(new Date());
  selSesion.appendChild(new Option('➕ Nueva sesión de test hoy', 'nueva'));
  for (const s of estado.test.sesiones) {
    const texto = aFecha(s.fecha).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }) +
      ' · ' + (s.objetivo || NOMBRES_TIPO_SESION[s.tipo]);
    selSesion.appendChild(new Option(texto, s.id_sesion));
  }
  const deHoy = estado.test.sesiones.find((s) => s.fecha === hoy);
  selSesion.value = deHoy ? String(deHoy.id_sesion) : 'nueva';

  pintarTablaApuntar();
  $('dialogo-apuntar').showModal();
}
$('apuntar-test').addEventListener('change', pintarTablaApuntar);
$('apuntar-sesion').addEventListener('change', pintarTablaApuntar);

// Tabla: una fila por jugador, una casilla por parámetro y lado
function pintarTablaApuntar() {
  const def = definicionTest($('apuntar-test').value);
  const idSesion = $('apuntar-sesion').value;
  $('apuntar-ayuda').textContent = [def.explicacion, def.material ? 'Material: ' + def.material + '.' : null].filter(Boolean).join(' ');

  const columnas = [];
  for (const p of def.parametros) for (const l of def.lados) columnas.push({ p, l });

  const tabla = document.createElement('table');
  tabla.className = 'tabla-apuntar';
  const cab = document.createElement('tr');
  cab.appendChild(crear('th', null, 'Jugador'));
  for (const c of columnas) {
    const nombre = [def.parametros.length > 1 ? NOMBRES_PARAMETRO[c.p] ?? c.p : null, NOMBRES_LADO[c.l]].filter(Boolean).join(' ');
    cab.appendChild(crear('th', 'numero', `${nombre || NOMBRES_PARAMETRO[c.p] || 'Valor'}${def.unidad ? ' (' + def.unidad + ')' : ''}`));
  }
  const thead = document.createElement('thead');
  thead.appendChild(cab);
  const tbody = document.createElement('tbody');

  // Valores ya guardados en esa sesión (para corregir)
  const guardados = new Map();
  if (idSesion !== 'nueva') {
    for (const r of estado.test.resultados) {
      if (String(r.id_sesion) === idSesion && r.nombre_test === def.nombre) {
        guardados.set(`${r.dni}|${r.parametro}|${r.lado}`, Number(r.resultado));
      }
    }
  }

  for (const j of estado.test.jugadores) {
    const tr = document.createElement('tr');
    const nombre = crear('td');
    nombre.append(crear('span', 'dorsal', j.dorsal ?? '—'), crear('span', 'jugador-nombre', ' ' + j.nombre_apellidos));
    tr.appendChild(nombre);
    for (const c of columnas) {
      const td = crear('td', 'numero');
      const input = document.createElement('input');
      input.type = 'number';
      input.inputMode = 'decimal';
      input.step = 'any';
      input.min = '0';
      input.dataset.dni = j.dni;
      input.dataset.parametro = c.p;
      input.dataset.lado = c.l;
      const previo = guardados.get(`${j.dni}|${c.p}|${c.l}`);
      if (previo != null) { input.value = previo; input.dataset.previo = previo; }
      input.setAttribute('aria-label', `${j.nombre_apellidos} ${c.p} ${c.l}`);
      td.appendChild(input);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tabla.append(thead, tbody);
  const caja = $('apuntar-tabla');
  caja.innerHTML = '';
  caja.appendChild(tabla);
}

$('form-apuntar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const def = definicionTest($('apuntar-test').value);
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;
  try {
    // Sesión: la elegida o una nueva de test hoy
    let idSesion = $('apuntar-sesion').value;
    if (idSesion === 'nueva') {
      const { data, error } = await db.from('sesion').insert({
        id_equipo: estado.equipoActual, fecha: fechaISO(new Date()), tipo: 'entrenamiento',
        objetivo: 'Test: ' + def.nombre, visible_jugadores: false
      }).select('id_sesion, fecha, tipo, objetivo').single();
      if (error) throw error;
      idSesion = data.id_sesion;
    }

    const guardar = [];
    const borrar = [];
    for (const input of $('apuntar-tabla').querySelectorAll('input')) {
      const fila = { dni: input.dataset.dni, nombre_test: def.nombre, id_sesion: Number(idSesion),
        parametro: input.dataset.parametro, lado: input.dataset.lado };
      if (input.value !== '') guardar.push({ ...fila, resultado: Number(input.value), unidad_medida: def.unidad || null });
      else if (input.dataset.previo != null) borrar.push(fila);
    }
    if (!guardar.length && !borrar.length) throw new Error('No has escrito ningún resultado.');

    if (guardar.length) {
      const { error } = await db.from('resultado')
        .upsert(guardar, { onConflict: 'dni,nombre_test,id_sesion,parametro,lado' });
      if (error) throw error;
    }
    for (const f of borrar) {
      const { error } = await db.from('resultado').delete()
        .eq('dni', f.dni).eq('nombre_test', f.nombre_test).eq('id_sesion', f.id_sesion)
        .eq('parametro', f.parametro).eq('lado', f.lado);
      if (error) throw error;
    }

    $('dialogo-apuntar').close();
    estado.test.elegido = def.nombre;
    const jugadores = new Set(guardar.map((g) => g.dni)).size;
    avisoFlotante(`${def.nombre}: resultados de ${jugadores} ${jugadores === 1 ? 'jugador' : 'jugadores'} guardados`);
    await cargarTest();
  } catch (error) {
    mensaje('mensaje-apuntar', error.message && !error.code ? error.message : explicarError(error));
  } finally {
    boton.disabled = false;
  }
});

// ---------------------------------------------------------------------
// 4. VISTA «POR TEST»
// ---------------------------------------------------------------------
function pintarPorTest(caja) {
  const def = definicionTest(estado.test.elegido);
  caja.appendChild(selectorTests(pintarVistaTest));

  // Qué mide y cómo se hace
  const info = crear('details', 'tarjeta ficha-test');
  const resumen = crear('summary');
  resumen.append(crear('strong', null, def.nombre), crear('span', 'suave-inline', ' · ' + (def.objetivo ?? '')));
  info.appendChild(resumen);
  if (def.explicacion) info.appendChild(crear('p', 'ayuda', def.explicacion));
  if (def.material) info.appendChild(crear('p', 'ayuda', 'Material: ' + def.material));
  caja.appendChild(info);

  const porDni = tomasPorJugador(def.nombre);
  if (!porDni.size) {
    const boton = crear('button', 'boton', `Apuntar ${def.nombre}`);
    boton.type = 'button';
    boton.addEventListener('click', () => abrirApuntar(def.nombre));
    caja.appendChild(vacioTest(`Todavía no hay resultados de ${def.nombre}`, 'Apunta la primera toma y aquí verás el ranking y la evolución del equipo.', boton));
    return;
  }

  // Datos por jugador: último valor, anterior y cambio
  const filas = estado.test.jugadores.map((j) => {
    const tomas = porDni.get(j.dni) ?? [];
    const ultima = tomas.at(-1);
    const anterior = tomas.at(-2);
    return { j, ultima, anterior, cambio: ultima && anterior ? mejoraPct(anterior.valor, ultima.valor, def) : null };
  }).filter((f) => f.ultima);
  filas.sort((a, b) => def.mas_es_mejor ? b.ultima.valor - a.ultima.valor : a.ultima.valor - b.ultima.valor);
  const media = filas.reduce((s, f) => s + f.ultima.valor, 0) / filas.length;

  // Cifras rápidas
  const cifras = crear('div', 'cifras');
  const mejor = filas[0];
  cifras.append(
    cifraTest('Media del equipo', conUnidad(media, def), `${filas.length} jugadores con datos`),
    cifraTest('Mejor marca', conUnidad(mejor.ultima.valor, def), mejor.j.nombre_apellidos),
    cifraTest('Tomas', new Set(estado.test.tomas.filter((t) => t.test === def.nombre).map((t) => t.id_sesion)).size,
      'sesiones con este test')
  );
  caja.appendChild(cifras);

  // Ranking + evolución, lado a lado en ordenador
  const graficas = crear('div', 'rejilla-graficas');
  const ranking = crear('div', 'tarjeta grafica');
  ranking.append(crear('h3', null, 'Ranking del equipo'),
    crear('p', 'ayuda', `Última toma de cada jugador. La línea es la media (${conUnidad(media, def)}). ${def.mas_es_mejor ? 'Más es mejor.' : 'Menos es mejor.'}`),
    graficaRanking(filas.map((f) => ({ etiqueta: f.j.nombre_apellidos, valor: f.ultima.valor })), media, def));
  graficas.appendChild(ranking);

  const evolucion = crear('div', 'tarjeta grafica');
  const selJugador = document.createElement('select');
  selJugador.className = 'select-pequeno';
  selJugador.appendChild(new Option('Solo la media del equipo', ''));
  for (const f of filas) selJugador.appendChild(new Option(f.j.nombre_apellidos, f.j.dni));
  selJugador.value = estado.test.jugadorEvolucion ?? '';
  const cajaLinea = crear('div');
  const pintarLinea = () => {
    estado.test.jugadorEvolucion = selJugador.value;
    cajaLinea.innerHTML = '';
    cajaLinea.appendChild(graficaEvolucion(def, porDni, selJugador.value));
  };
  selJugador.addEventListener('change', pintarLinea);
  const cabEvolucion = crear('div', 'cabecera-grafica');
  cabEvolucion.append(crear('h3', null, 'Evolución'), selJugador);
  evolucion.append(cabEvolucion, cajaLinea);
  pintarLinea();
  graficas.appendChild(evolucion);
  caja.appendChild(graficas);

  // Tabla
  const tarjeta = crear('div', 'tarjeta tabla-contenedor');
  const tabla = document.createElement('table');
  tabla.className = 'tabla-test';
  tabla.innerHTML = `<thead><tr><th>#</th><th>Jugador</th><th class="numero">Última</th><th class="numero">Anterior</th><th class="numero">Cambio</th></tr></thead>`;
  const tbody = document.createElement('tbody');
  filas.forEach((f, i) => {
    const tr = document.createElement('tr');
    tr.appendChild(crear('td', 'puesto', i + 1));
    const nombre = crear('td');
    nombre.append(crear('span', 'jugador-nombre', f.j.nombre_apellidos),
      crear('span', 'jugador-datos', aFecha(f.ultima.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })));
    tr.appendChild(nombre);
    tr.appendChild(crear('td', 'numero', conUnidad(f.ultima.valor, def)));
    tr.appendChild(crear('td', 'numero', f.anterior ? conUnidad(f.anterior.valor, def) : '—'));
    tr.appendChild(celdaCambio(f.cambio));
    tbody.appendChild(tr);
  });
  tabla.appendChild(tbody);
  tarjeta.appendChild(tabla);
  caja.appendChild(tarjeta);
}

function cifraTest(titulo, valor, nota) {
  const c = crear('div', 'cifra');
  c.append(crear('span', 'cifra-titulo', titulo), crear('span', 'cifra-valor', valor), crear('span', 'cifra-nota', nota));
  return c;
}

// Celda de cambio: ▲ verde si mejora, ▼ rojo si empeora (con texto, no solo color)
function celdaCambio(pct) {
  const td = crear('td', 'numero');
  if (pct == null) { td.textContent = '—'; return td; }
  const clase = pct > 0.5 ? 'mejora' : pct < -0.5 ? 'empeora' : 'igual';
  const signo = pct > 0.5 ? '▲' : pct < -0.5 ? '▼' : '=';
  td.appendChild(crear('span', 'cambio ' + clase, `${signo} ${Math.abs(pct).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`));
  return td;
}

// ---------------------------------------------------------------------
// 5. GRÁFICAS (SVG)
// Colores: "antes" en índigo y "después"/serie principal en celeste,
// comprobados para daltonismo sobre el fondo azul.
// ---------------------------------------------------------------------
const COLOR_SERIE = '#0ea5e9';     // celeste
const COLOR_SERIE_2 = '#6366f1';   // índigo
const NS = 'http://www.w3.org/2000/svg';

function svg(etiqueta, attrs = {}, hijos = []) {
  const el = document.createElementNS(NS, etiqueta);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const h of hijos) if (h) el.appendChild(h);
  return el;
}
function texto(x, y, contenido, attrs = {}) {
  const t = svg('text', { x, y, ...attrs });
  t.textContent = contenido;
  return t;
}
function conTitulo(el, contenido) {   // tooltip al pasar el ratón o mantener pulsado
  const t = svg('title');
  t.textContent = contenido;
  el.appendChild(t);
  return el;
}

// Barras horizontales ordenadas, con la media marcada
function graficaRanking(datos, media, def) {
  const movil = esMovil();
  const fila = 30, izq = movil ? 100 : 150, der = movil ? 44 : 64, arriba = 8;
  const ancho = movil ? 360 : 640, alto = arriba + datos.length * fila + 24;
  const max = Math.max(...datos.map((d) => d.valor), media) * 1.05;
  const x = (v) => izq + (v / max) * (ancho - izq - der);
  const g = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'svg-grafica', role: 'img',
    'aria-label': `Ranking de ${def.nombre}` });
  datos.forEach((d, i) => {
    const y = arriba + i * fila;
    g.appendChild(texto(izq - 10, y + fila / 2 + 4, recortar(d.etiqueta, movil ? 13 : 20), { class: 'eje-texto', 'text-anchor': 'end' }));
    const barra = svg('rect', { x: izq, y: y + 7, width: Math.max(2, x(d.valor) - izq), height: fila - 14, rx: 4,
      class: 'barra', fill: COLOR_SERIE, style: `--i:${i}` });
    g.appendChild(conTitulo(barra, `${d.etiqueta}: ${conUnidad(d.valor, def)}`));
    g.appendChild(texto(x(d.valor) + 6, y + fila / 2 + 4, formatoValor(d.valor, def), { class: 'valor-texto' }));
  });
  const xm = x(media);
  g.appendChild(svg('line', { x1: xm, x2: xm, y1: arriba - 4, y2: alto - 18, class: 'linea-media' }));
  g.appendChild(texto(xm, alto - 4, 'media', { class: 'eje-texto', 'text-anchor': 'middle' }));
  return g;
}

// Línea de evolución: media del equipo en cada toma y, si se elige, un jugador
function graficaEvolucion(def, porDni, dniElegido) {
  // Media por sesión (fecha)
  const porFecha = new Map();
  for (const tomas of porDni.values()) {
    for (const t of tomas) {
      if (!porFecha.has(t.fecha)) porFecha.set(t.fecha, []);
      porFecha.get(t.fecha).push(t.valor);
    }
  }
  const fechas = [...porFecha.keys()].sort();
  const serieMedia = fechas.map((f) => ({ fecha: f, valor: porFecha.get(f).reduce((a, b) => a + b, 0) / porFecha.get(f).length }));
  const serieJugador = dniElegido ? (porDni.get(dniElegido) ?? []).map((t) => ({ fecha: t.fecha, valor: t.valor })) : [];

  const cont = crear('div');
  if (fechas.length < 2) {
    cont.appendChild(crear('p', 'ayuda', 'Hace falta al menos una segunda toma para ver la evolución.'));
    if (fechas.length === 1) cont.appendChild(crear('p', 'ayuda', `Primera toma: ${aFecha(fechas[0]).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, media ${conUnidad(serieMedia[0].valor, def)}.`));
    return cont;
  }

  const ancho = esMovil() ? 360 : 640, alto = esMovil() ? 230 : 260, izq = 46, der = 16, arriba = 16, abajo = 34;
  const todos = [...serieMedia, ...serieJugador].map((d) => d.valor);
  let min = Math.min(...todos), max = Math.max(...todos);
  const margen = (max - min || max * 0.1 || 1) * 0.15;
  min -= margen; max += margen;
  const t0 = aFecha(fechas[0]).getTime(), t1 = aFecha(fechas.at(-1)).getTime();
  const x = (f) => izq + ((aFecha(f).getTime() - t0) / (t1 - t0 || 1)) * (ancho - izq - der);
  const y = (v) => arriba + (1 - (v - min) / (max - min)) * (alto - arriba - abajo);

  const g = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'svg-grafica', role: 'img', 'aria-label': `Evolución de ${def.nombre}` });
  // Rejilla y eje Y (4 marcas)
  for (let i = 0; i <= 3; i++) {
    const v = min + (max - min) * i / 3;
    g.appendChild(svg('line', { x1: izq, x2: ancho - der, y1: y(v), y2: y(v), class: 'rejilla' }));
    g.appendChild(texto(izq - 8, y(v) + 4, formatoValor(v, def), { class: 'eje-texto', 'text-anchor': 'end' }));
  }
  // Eje X: fechas de las tomas (como mucho 6 etiquetas)
  const paso = Math.ceil(fechas.length / (esMovil() ? 4 : 6));
  fechas.forEach((f, i) => {
    if (i % paso && i !== fechas.length - 1) return;
    g.appendChild(texto(x(f), alto - 10, aFecha(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', ''),
      { class: 'eje-texto', 'text-anchor': 'middle' }));
  });

  const dibujar = (serie, color, nombre) => {
    if (!serie.length) return;
    const d = serie.map((p, i) => `${i ? 'L' : 'M'}${x(p.fecha).toFixed(1)},${y(p.valor).toFixed(1)}`).join(' ');
    g.appendChild(svg('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', class: 'linea-serie' }));
    for (const p of serie) {
      const punto = svg('circle', { cx: x(p.fecha), cy: y(p.valor), r: 5, fill: color, class: 'punto-serie' });
      g.appendChild(conTitulo(punto, `${nombre} · ${aFecha(p.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}: ${conUnidad(p.valor, def)}`));
    }
    // Etiqueta directa al final de la línea
    const ult = serie.at(-1);
    g.appendChild(texto(Math.min(x(ult.fecha), ancho - der) - 4, y(ult.valor) - 10, formatoValor(ult.valor, def), { class: 'valor-texto', 'text-anchor': 'end' }));
  };
  dibujar(serieMedia, COLOR_SERIE, 'Media del equipo');
  const nombreJugador = estado.test.jugadores.find((j) => j.dni === dniElegido)?.nombre_apellidos;
  dibujar(serieJugador, COLOR_SERIE_2, nombreJugador);

  cont.appendChild(g);
  const leyenda = crear('div', 'leyenda-grafica');
  leyenda.appendChild(elementoLeyenda(COLOR_SERIE, 'Media del equipo'));
  if (serieJugador.length) leyenda.appendChild(elementoLeyenda(COLOR_SERIE_2, nombreJugador));
  cont.appendChild(leyenda);
  return cont;
}

function elementoLeyenda(color, nombre) {
  const item = crear('span', 'item-leyenda');
  const muestra = crear('span', 'muestra-leyenda');
  muestra.style.background = color;
  item.append(muestra, document.createTextNode(nombre));
  return item;
}

// En el móvil las gráficas se dibujan más estrechas para que el texto no quede diminuto
const esMovil = () => window.matchMedia('(max-width: 600px)').matches;
const recortar = (txt, n) => txt.length > n ? txt.slice(0, n - 1) + '…' : txt;
