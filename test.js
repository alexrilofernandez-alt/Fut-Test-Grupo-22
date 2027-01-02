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
//   3. Apuntar resultados (tabla rápida, una fila por jugador; avisa de
//      valores imposibles)
//   4. Pantalla de cada test: ranking con la referencia de su edad,
//      evolución, antes/después («mejora real o ruido») y tabla
//   5. Gráficas (SVG hecho a mano, sin librerías)
//   6-8. Cálculos, ficha del jugador e informe en PDF
// La portada «Equipo» (riesgo y mapa de calor) está en riesgo.js y las
// referencias científicas en referencias.js.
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
    material: 'Dispositivo de fuerza nórdica (p. ej. NordBord)' },
  // Test que sirven para programar (ift3015.js y perfil-fv.js)
  { nombre: '30-15 IFT', categoria: 'resistencia', mas_es_mejor: true, unidad: 'km/h', lados: ['bilateral'], parametros: ['vift'],
    objetivo: 'Resistencia intermitente. Su resultado (la velocidad final, VIFT) da los metros de cada jugador en los intervalos de carrera.',
    explicacion: 'Carreras de ida y vuelta de 40 m durante 30 s y 15 s de recuperación andando. Se empieza a 8 km/h y cada etapa sube 0,5 km/h; los pitidos de la app marcan el ritmo (cada 20 m: en cada extremo y en el centro, con una zona de 3 m). Se termina cuando el jugador no llega a la zona en 3 pitidos seguidos. Se apunta la velocidad de la última etapa completa (VIFT).',
    material: 'Conos para 40 m con zonas de 3 m en los extremos y en el centro, y el móvil con los pitidos (botón «Pitidos»)',
    herramienta: { texto: 'Pitidos', icono: 'ti-volume', abrir: 'abrir3015' },
    apartadosExtra: [{ clave: 'vift', nombre: 'Metros para los intervalos', icono: 'ti-run', pintar: 'pintarApartadoVIFT', resumen: 'resumenApartadoVIFT' }] },
  { nombre: 'Perfil F-v sprint', categoria: 'velocidad', mas_es_mejor: false, unidad: 's', lados: ['bilateral'],
    parametros: ['t5', 't10', 't20', 't30'], principal: 't30',
    objetivo: 'Sprint de 30 m con parciales: dice si a cada jugador le falta más fuerza o más velocidad.',
    explicacion: 'Sprint de 30 m saliendo de pie, con tiempos de paso a los 5, 10, 20 y 30 m (fotocélulas o varios móviles). 2 intentos con 3 min de descanso; se apunta el mejor. Con 3 o más parciales, el peso y la altura del jugador, la app calcula el perfil con el método de Samozino et al. (2016).',
    material: 'Fotocélulas a 5, 10, 20 y 30 m (o un móvil grabando en cada marca)',
    apartadosExtra: [{ clave: 'fv', nombre: 'Fuerza-velocidad', icono: 'ti-chart-dots', pintar: 'pintarApartadoFV', resumen: 'resumenApartadoFV' }] }
];
const BATERIA_POR_NOMBRE = new Map(BATERIA.map((t) => [t.nombre, t]));

const NOMBRES_LADO = { bilateral: '', derecha: 'Dcha.', izquierda: 'Izda.' };
const NOMBRES_PARAMETRO = { altura: 'Altura', distancia: 'Distancia', tiempo: 'Tiempo', media: 'Media', mejor: 'Mejor', carga: 'Carga', fuerza: 'Fuerza',
  vift: 'Velocidad final', t5: '5 m', t10: '10 m', t20: '20 m', t30: '30 m' };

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
async function cargarTest(mantenerAbierto = false) {
  const idEquipo = estado.equipoActual;
  mensaje('mensaje-test', '');
  cargarPermisoTestJugadores(idEquipo);
  const error = await prepararTest(idEquipo);
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'test') return;
  if (error) return mensaje('mensaje-test', explicarError(error));
  if (!mantenerAbierto) estado.test.abierto = null;   // al entrar en la pestaña se ven todos los test
  pintarVistaTest();
}

// Carga los datos de la pestaña Test sin pintarlos (también se usa para
// apuntar resultados desde Inicio o desde la pestaña Sesión).
// Devuelve el error si algo falla.
async function prepararTest(idEquipo = estado.equipoActual) {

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
    db.from('jugador').select('dni, nombre_apellidos, dorsal, posicion, peso_kg, altura_cm, fecha_nacimiento').eq('id_equipo', idEquipo).order('dorsal'),
    db.from('resultado')
      .select('dni, nombre_test, id_sesion, parametro, lado, resultado, unidad_medida, sesion!inner(fecha, id_equipo)')
      .eq('sesion.id_equipo', idEquipo),
    db.from('sesion').select('id_sesion, fecha, tipo, objetivo').eq('id_equipo', idEquipo)
      .gte('fecha', fechaISO(sumarDias(new Date(), -120))).lte('fecha', fechaISO(sumarDias(new Date(), 30)))
      .order('fecha', { ascending: false })
  ]);

  if (estado.equipoActual !== idEquipo) return null;
  const fallo = [catalogo, jugadores, resultados, sesiones].find((r) => r.error);
  if (fallo) return fallo.error;

  estado.test = {
    ...(estado.test ?? {}),
    catalogo: catalogo.data,
    jugadores: jugadores.data,
    resultados: resultados.data,
    sesiones: sesiones.data
  };
  estado.test.tomas = agruparTomas(resultados.data);
  estado.test.idEquipo = idEquipo;
  estado.test.riesgo = null;   // se vuelve a calcular al abrir la portada o una ficha (riesgo.js)
  if (!estado.test.elegido) estado.test.elegido = 'CMJ';
  return null;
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
    const principal = def.principal ?? def.parametros[0];
    // Valor principal: el del primer parámetro (media de los dos lados si se mide cada lado)
    const vals = def.lados.map((l) => t.valores[`${principal}|${l}`]).filter((v) => v != null);
    t.valor = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    // ¿Algún valor imposible? (referencias.js) Entonces no se usa en los análisis
    t.sospechosa = typeof valorPosible === 'function' && Object.entries(t.valores).some(([k, v]) => !valorPosible(t.test, v, k.split('|')[0]));
  }
  return tomas.sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
}

// Tomas de un test, por jugador y en orden de fecha
function tomasPorJugador(nombreTest) {
  const porDni = new Map();
  for (const t of estado.test.tomas) {
    if (t.test !== nombreTest || t.valor == null || t.sospechosa) continue;
    if (!porDni.has(t.dni)) porDni.set(t.dni, []);
    porDni.get(t.dni).push(t);
  }
  return porDni;
}

// ---------------------------------------------------------------------
// Sub-pestañas: Equipo (portada) · Jugador · Test
// ---------------------------------------------------------------------
for (const input of document.querySelectorAll('#subpestanas-test input')) {
  input.addEventListener('change', () => {
    if (input.value === 'test' && estado.test) estado.test.abierto = null;   // «Test» = todos los test
    if (estado.test) estado.test.mapaAbierto = false;                        // el mapa de test es una pantalla aparte
    pintarVistaTest();
  });
}
const vistaTest = () => document.querySelector('#subpestanas-test input:checked').value;

function pintarVistaTest() {
  const caja = $('test-contenido');
  caja.innerHTML = '';
  caja.dataset.vez = String(Number(caja.dataset.vez ?? 0) + 1);   // las vistas que esperan datos comprueban que siguen siendo la última
  // Portada (Apuntar / Ver resultados y qué test tocan) o resultados
  const portada = !estado.verResultados;
  $('test-portada').hidden = !portada;
  $('test-resultados').hidden = portada;
  $('test-portada-plan').innerHTML = '';
  if (!estado.test) return;
  $('ir-apuntar').disabled = !estado.test.jugadores.length;
  if (portada) {
    $('test-portada-plan').appendChild(estado.test.jugadores.length ? tarjetaPlanificador()
      : vacioTest('Sin jugadores', 'Dalos de alta en Plantilla para empezar a apuntar test.'));
    return;
  }
  if (!estado.test.jugadores.length) {
    $('test-resultados').classList.remove('dentro');
    caja.appendChild(vacioTest('Sin jugadores', 'Dalos de alta en Plantilla para empezar a apuntar test.'));
    return;
  }
  const vista = vistaTest();
  // Dentro de un test o del mapa ya hay su propia flecha y su título: los de «Resultados» se esconden
  $('test-resultados').classList.toggle('dentro', (vista === 'test' && !!estado.test.abierto) || (vista === 'equipo' && !!estado.test.mapaAbierto));
  if (vista === 'test') {
    // Primero todos los test en tarjetas; al pulsar uno, su pantalla
    if (estado.test.abierto) pintarPorTest(caja);
    else pintarCatalogoTest(caja);
  } else VISTAS_TEST[vista](caja);   // las otras vistas están más abajo
}

// ---------------------------------------------------------------------
// CATÁLOGO: todos los test disponibles + «Nuevo test»
// ---------------------------------------------------------------------
const TIPOS_DE_TEST = {
  salto: ['Salto', 'ti-arrow-big-up-lines'],
  velocidad: ['Velocidad', 'ti-bolt'],
  cambio_direccion: ['Cambio de dirección', 'ti-arrows-shuffle'],
  resistencia: ['Resistencia', 'ti-heartbeat'],
  fuerza: ['Fuerza', 'ti-barbell'],
  otra: ['Otro', 'ti-clipboard-data']
};
const tipoDeTest = (categoria) => TIPOS_DE_TEST[categoria] ?? TIPOS_DE_TEST.otra;

function nombresDeTest() {
  return [...new Set([...BATERIA.map((t) => t.nombre), ...estado.test.catalogo.map((t) => t.nombre_test)])];
}

function pintarCatalogoTest(caja) {
  // A la vista, los que ya tienen resultados; los demás y «Nuevo test», plegados
  const rejilla = crear('div', 'catalogo-test'), resto = crear('div', 'catalogo-test');
  for (const nombre of nombresDeTest()) {
    const def = definicionTest(nombre);
    const [tipo, ic] = tipoDeTest(def.categoria);
    const tomas = estado.test.tomas.filter((t) => t.test === nombre);
    const jugadores = new Set(tomas.map((t) => t.dni)).size;
    const ultima = tomas.map((t) => t.fecha).sort().at(-1);

    const b = crear('button', 'tarjeta-test ' + (def.categoria ?? 'otra') + (jugadores ? '' : ' sin-datos'));
    b.type = 'button';
    const circulo = crear('span', 'tarjeta-test-icono');
    circulo.appendChild(icono(ic));
    const datos = crear('span', 'tarjeta-test-datos');
    if (jugadores) {
      datos.append(icono('ti-users'), document.createTextNode(` ${jugadores}`));
      if (ultima) datos.append(icono('ti-calendar'), document.createTextNode(' ' + fechaCorta(ultima)));
    } else datos.textContent = 'Sin resultados';
    b.append(circulo, crear('strong', 'tarjeta-test-nombre', nombre), crear('span', 'tarjeta-test-tipo', tipo), datos);
    b.addEventListener('click', () => { estado.test.elegido = nombre; estado.test.abierto = nombre; pintarVistaTest(); window.scrollTo({ top: 0 }); });
    (jugadores ? rejilla : resto).appendChild(b);
  }
  // Último hueco: crear un test nuevo
  const nuevo = crear('button', 'tarjeta-test nuevo');
  nuevo.type = 'button';
  const mas = crear('span', 'tarjeta-test-icono');
  mas.appendChild(icono('ti-plus'));
  nuevo.append(mas, crear('strong', 'tarjeta-test-nombre', 'Nuevo test'), crear('span', 'tarjeta-test-tipo', 'Añadir al catálogo'));
  nuevo.addEventListener('click', abrirNuevoTest);
  resto.appendChild(nuevo);
  const otros = plegable('Otros test', 'ti-plus', resto);
  otros.open = !rejilla.childElementCount;
  if (rejilla.childElementCount) caja.appendChild(rejilla);
  caja.appendChild(otros);
}

// Ventana «Nuevo test»: se guarda en el catálogo (tabla test) y se abre su pantalla
function abrirNuevoTest() {
  const form = $('form-nuevo-test');
  form.reset();
  mensaje('mensaje-nuevo-test', '');
  const tipos = $('tipos-test');
  tipos.innerHTML = '';
  for (const [clave, [nombre, ic]] of Object.entries(TIPOS_DE_TEST)) {
    const l = crear('label', 'tipo-test-opcion');
    const r = document.createElement('input');
    r.type = 'radio'; r.name = 'categoria'; r.value = clave; r.checked = clave === 'salto';
    const caja = crear('span');
    caja.append(icono(ic), document.createTextNode(' ' + nombre));
    l.append(r, caja);
    tipos.appendChild(l);
  }
  $('dialogo-nuevo-test').showModal();
}

$('form-nuevo-test').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const nombre = f.nombre_test.value.trim();
  if (!nombre) return;
  if (nombresDeTest().some((n) => n.toLowerCase() === nombre.toLowerCase())) {
    return mensaje('mensaje-nuevo-test', 'Ya hay un test con ese nombre.');
  }
  const boton = f.querySelector('button[type=submit]');
  boton.disabled = true;
  const { error } = await db.from('test').insert({
    nombre_test: nombre,
    categoria: f.categoria.value,
    objetivo: f.objetivo.value.trim() || null,
    explicacion: f.explicacion.value.trim() || null,
    material: f.material.value.trim() || null,
    mas_es_mejor: f.mas_es_mejor.value === 'true'
  });
  boton.disabled = false;
  if (error) return mensaje('mensaje-nuevo-test', explicarError(error));
  $('dialogo-nuevo-test').close();
  await prepararTest();
  estado.test.elegido = nombre;
  estado.test.abierto = nombre;
  pintarVistaTest();
  avisoFlotante(`Test «${nombre}» creado`);
});

// Hueco vacío: un dibujo y un título corto (la explicación, al pasar el ratón)
function vacioTest(titulo, texto, boton) {
  const v = crear('div', 'tarjeta vacio');
  const h = crear('h3', null, titulo);
  if (texto) v.title = texto;
  v.append(icono('ti-chart-bar-off', 'dibujo-vacio'), h);
  if (boton) v.appendChild(boton);
  return v;
}

// Título de una tarjeta con su ⓘ (la explicación se abre al pulsarlo).
// En el informe en PDF la explicación sale escrita, sin botón.
function tituloInfo(cont, titulo, texto, paraImprimir = false) {
  const h = crear('h3', null, titulo);
  if (!texto) { cont.appendChild(h); return h; }
  if (paraImprimir) { cont.append(h, crear('p', 'ayuda', texto)); return h; }
  const [b, t] = info(texto);
  h.appendChild(b);
  cont.append(h, t);
  return h;
}

// ---------------------------------------------------------------------
// 3. APUNTAR RESULTADOS
// ---------------------------------------------------------------------
$('ir-apuntar').addEventListener('click', () => abrirApuntar());
$('ir-resultados').addEventListener('click', () => { estado.verResultados = true; pintarVistaTest(); window.scrollTo({ top: 0 }); });
$('volver-test').addEventListener('click', () => { estado.verResultados = false; pintarVistaTest(); window.scrollTo({ top: 0 }); });

// ---------------------------------------------------------------------
// DÍAS DE TEST EN EL CALENDARIO
// Una sesión es «de test» si ya tiene resultados apuntados o si su objetivo
// nombra algún test (p. ej. «Test iniciales: CMJ, sprint 10 y 30 m y 505»).
// estado.testsPorSesion: id_sesion -> Map(nombre del test -> nº de jugadores)
// ---------------------------------------------------------------------
function guardarTestsPorSesion(filas) {
  if (!estado.testsPorSesion) estado.testsPorSesion = new Map();
  const nuevos = new Map();
  for (const r of filas) {
    if (!nuevos.has(r.id_sesion)) nuevos.set(r.id_sesion, new Map());
    const porTest = nuevos.get(r.id_sesion);
    if (!porTest.has(r.nombre_test)) porTest.set(r.nombre_test, new Set());
    porTest.get(r.nombre_test).add(r.dni);
  }
  for (const [id, porTest] of nuevos) {
    estado.testsPorSesion.set(id, new Map([...porTest].map(([t, dnis]) => [t, dnis.size])));
  }
}

// Test que nombra el objetivo de una sesión
function testsEnObjetivo(objetivo) {
  const txt = (objetivo ?? '').toLowerCase();
  if (!/test|cmj|\bsj\b|505|yo-?yo|abalakov|rsa|1rm|n[oó]rdico|sprint \d|30-15|f-v/.test(txt)) return [];
  const lista = [];
  if (/\bcmj\b/.test(txt)) lista.push('CMJ');
  if (/\bsj\b/.test(txt)) lista.push('SJ');
  if (/abalakov/.test(txt)) lista.push('Abalakov');
  if (/salto horizontal/.test(txt)) lista.push('Salto horizontal');
  if (/sprint[^.]*\b10\b/.test(txt)) lista.push('Sprint 10 m');
  if (/sprint[^.]*\b30 m/.test(txt)) lista.push('Sprint 30 m');
  if (/505/.test(txt)) lista.push('505');
  if (/yo-?yo/.test(txt)) lista.push('Yo-Yo IR1');
  if (/\brsa\b/.test(txt) && /test/.test(txt)) lista.push('RSA 6×30 m');
  if (/1rm/.test(txt)) lista.push('1RM sentadilla');
  if (/test[^.]*n[oó]rdico/.test(txt)) lista.push('Nórdico');
  if (/30-15/.test(txt)) lista.push('30-15 IFT');
  if (/f-v|fuerza-velocidad/.test(txt)) lista.push('Perfil F-v sprint');
  // Cualquier test del catálogo escrito tras «Test:» (lo pone el repositorio del editor)
  const tras = txt.split(/test:/)[1];
  if (tras) {
    const nombres = [...BATERIA.map((t) => t.nombre), ...(estado.catalogoTest ?? []).map((t) => t.nombre_test)];
    for (const n of nombres) if (tras.includes(n.toLowerCase()) && !lista.includes(n)) lista.push(n);
  }
  return lista;
}

// Test programados en cada sesión (tabla incluye_test, migración 018):
// estado.testsProgramados: id_sesion -> [nombres de test]. Si la tabla no se puede leer,
// se usa lo de antes (los test escritos en el objetivo: «Test: CMJ, 505»).
async function cargarTestsProgramados() {
  const { data, error } = await db.from('incluye_test').select('id_sesion, nombre_test, orden').order('orden', { nullsFirst: false });
  estado.sinIncluyeTest = !!error;
  estado.testsProgramados = new Map();
  for (const f of data ?? []) {
    if (!estado.testsProgramados.has(f.id_sesion)) estado.testsProgramados.set(f.id_sesion, []);
    estado.testsProgramados.get(f.id_sesion).push(f.nombre_test);
  }
}
// Guarda los test de una sesión (borra los que ya no están y añade los nuevos)
async function guardarTestsDeSesion(idSesion, nombres) {
  if (estado.sinIncluyeTest) return;
  const antes = estado.testsProgramados?.get(idSesion) ?? [];
  const quitar = antes.filter((n) => !nombres.includes(n));
  if (quitar.length) {
    const { error } = await db.from('incluye_test').delete().eq('id_sesion', idSesion).in('nombre_test', quitar);
    if (error) throw error;
  }
  if (nombres.length) {
    const { error } = await db.from('incluye_test').upsert(nombres.map((n, k) => ({ id_sesion: idSesion, nombre_test: n, orden: k + 1 })),
      { onConflict: 'id_sesion,nombre_test' });
    if (error) throw error;
  }
  if (!estado.testsProgramados) estado.testsProgramados = new Map();
  estado.testsProgramados.set(idSesion, [...nombres]);
}

// Test de una sesión: { nombre, jugadores } (jugadores = 0 si aún no hay resultados)
function testsDeSesion(s) {
  const apuntados = estado.testsPorSesion?.get(s.id_sesion) ?? new Map();
  const programados = estado.testsProgramados?.get(s.id_sesion)
    ?? (estado.testsProgramados && !estado.sinIncluyeTest ? [] : testsEnObjetivo(s.objetivo));
  const nombres = [...new Set([...programados, ...apuntados.keys()])];
  return nombres.map((n) => ({ nombre: n, jugadores: apuntados.get(n) ?? 0 }));
}
const esSesionDeTest = (s) => testsDeSesion(s).length > 0;

// idSesion: sesión que sale elegida (por ejemplo, al apuntar desde un día de test)
async function abrirApuntar(nombreTest = estado.test?.elegido ?? 'CMJ', idSesion = null) {
  if (!estado.test || estado.test.idEquipo !== estado.equipoActual) {
    const error = await prepararTest();
    if (error) return avisoFlotante(explicarError(error), 'error');
  }
  mensaje('mensaje-apuntar', '');

  // Test
  const selTest = $('apuntar-test');
  selTest.innerHTML = '';
  const nombres = [...new Set([...BATERIA.map((t) => t.nombre), ...estado.test.catalogo.map((t) => t.nombre_test)])];
  for (const n of nombres) selTest.appendChild(new Option(n, n, false, n === nombreTest));

  // Día en que se hizo (21/12/2026): hoy por defecto, o el de la sesión desde la que se abre.
  // Si ese día no hay sesión, al guardar se crea una (aunque sea para un solo jugador).
  const desde = idSesion && estado.test.sesiones.find((s) => s.id_sesion === idSesion);
  $('apuntar-fecha').value = desde ? desde.fecha : fechaISO(new Date());
  $('apuntar-fecha').max = fechaISO(new Date());
  await pintarSesionesApuntar(desde ? desde.id_sesion : null);
  pintarTablaApuntar();
  $('dialogo-apuntar').showModal();
}
$('apuntar-test').addEventListener('change', pintarTablaApuntar);
$('apuntar-fecha').addEventListener('change', async () => { await pintarSesionesApuntar(); pintarTablaApuntar(); });

// Sesiones del día elegido. Si no hay ninguna, «nueva» (se crea al guardar)
async function pintarSesionesApuntar(elegida = null) {
  const fecha = $('apuntar-fecha').value || fechaISO(new Date());
  const sel = $('apuntar-sesion');
  sel.innerHTML = '';
  let delDia = estado.test.sesiones.filter((s) => s.fecha === fecha);
  if (!delDia.length) {
    // Puede ser un día antiguo que no está cargado: se pregunta a Supabase
    const { data } = await db.from('sesion').select('id_sesion, fecha, tipo, objetivo')
      .eq('id_equipo', estado.equipoActual).eq('fecha', fecha).order('id_sesion');
    delDia = data ?? [];
    for (const s of delDia) if (!estado.test.sesiones.some((x) => x.id_sesion === s.id_sesion)) estado.test.sesiones.push(s);
  }
  for (const s of delDia) sel.appendChild(new Option(s.objetivo || NOMBRES_TIPO_SESION[s.tipo], s.id_sesion));
  sel.appendChild(new Option(delDia.length ? '➕ Otra sesión nueva este día' : '➕ Sesión nueva este día', 'nueva'));
  sel.value = elegida ? String(elegida) : delDia.length ? String(delDia[0].id_sesion) : 'nueva';
  $('apuntar-pista-sesion').hidden = delDia.length > 0;
}
$('apuntar-sesion').addEventListener('change', pintarTablaApuntar);

// Tabla: una fila por jugador, una casilla por parámetro y lado
function pintarTablaApuntar() {
  const def = definicionTest($('apuntar-test').value);
  const idSesion = $('apuntar-sesion').value;
  $('apuntar-ayuda').textContent = [def.explicacion, def.material ? 'Material: ' + def.material + '.' : null].filter(Boolean).join(' ');
  const herramienta = $('apuntar-herramienta');
  herramienta.innerHTML = '';
  if (def.herramienta) herramienta.appendChild(botonHerramienta(def, () => $('dialogo-apuntar').close()));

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
      input.addEventListener('input', () => revisarValorApuntado(input, def));
      td.appendChild(input);
      // Saltos, sprints y 505: botón de cámara para medirlo con un vídeo (video-salto.js)
      if (typeof TEST_CON_VIDEO !== 'undefined' && TEST_CON_VIDEO.includes(def.nombre)) {
        td.classList.add('con-video');
        td.appendChild(botonVideoSalto(input, j.nombre_apellidos, def.nombre, c.l === 'bilateral' ? null : c.l));
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tabla.append(thead, tbody);
  const caja = $('apuntar-tabla');
  caja.innerHTML = '';
  caja.appendChild(tabla);
  mensaje('mensaje-apuntar', '');
  for (const input of tabla.querySelectorAll('input')) if (input.value !== '') revisarValorApuntado(input, def);
}

// Marca en rojo un valor imposible (referencias.js) y avisa debajo de la tabla
function revisarValorApuntado(input, def) {
  const v = input.value === '' ? null : Number(input.value.replace(',', '.'));
  const p = input.dataset.parametro;
  const malo = v != null && !valorPosible(def.nombre, v, p);
  input.classList.toggle('valor-raro', malo);
  input.title = malo ? `¿Seguro? Lo normal en ${def.nombre} es ${rangoTexto(def.nombre, p)}` : '';
  const malos = $('apuntar-tabla').querySelectorAll('input.valor-raro').length;
  mensaje('mensaje-apuntar', malos ? `${malos} ${malos === 1 ? 'valor parece' : 'valores parecen'} mal apuntado${malos === 1 ? '' : 's'} (lo normal: ${rangoTexto(def.nombre, p)}). Revísalo: si lo guardas, no se usará en los análisis.` : '', 'aviso');
}

$('form-apuntar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const def = definicionTest($('apuntar-test').value);
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;
  // Sin internet: se prepara todo y se deja en la cola (sin-internet.js) para mandarlo al volver
  if (!navigator.onLine) {
    try { apuntarSinInternet(def); }
    catch (error) { mensaje('mensaje-apuntar', error.message); }
    boton.disabled = false;
    return;
  }
  try {
    // Sesión: la elegida o una nueva ese día (si solo hay un jugador, individual para él)
    let idSesion = $('apuntar-sesion').value;
    if (idSesion === 'nueva') {
      const conValor = new Set([...$('apuntar-tabla').querySelectorAll('input')].filter((i) => i.value !== '').map((i) => i.dataset.dni));
      if (!conValor.size) throw new Error('No has escrito ningún resultado.');
      const individual = conValor.size === 1;
      const { data, error } = await db.from('sesion').insert({
        id_equipo: estado.equipoActual, fecha: $('apuntar-fecha').value || fechaISO(new Date()),
        tipo: individual ? 'individual' : 'entrenamiento',
        objetivo: 'Test: ' + def.nombre, visible_jugadores: false
      }).select('id_sesion, fecha, tipo, objetivo').single();
      if (error) throw error;
      idSesion = data.id_sesion;
      estado.test.sesiones.push(data);
      // Quién la hizo (así la sesión individual es de ese jugador)
      const { error: errR } = await db.from('realiza').insert([...conValor].map((dni) => ({ id_sesion: data.id_sesion, dni })));
      if (errR) throw errR;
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

    // El test queda en la sesión (incluye_test), sea nueva o ya existente
    const ya = estado.testsProgramados?.get(Number(idSesion)) ?? [];
    if (guardar.length && !ya.includes(def.nombre)) await guardarTestsDeSesion(Number(idSesion), [...ya, def.nombre]);

    $('dialogo-apuntar').close();
    estado.test.elegido = def.nombre;
    const jugadores = new Set(guardar.map((g) => g.dni)).size;
    avisoFlotante(`${def.nombre}: resultados de ${jugadores} ${jugadores === 1 ? 'jugador' : 'jugadores'} guardados`);
    // Vuelve a cargar lo que se esté viendo (Test, Inicio o el día)
    if (estado.pestana === 'test') await cargarTest(true);
    else { await prepararTest(); await refrescar(); }
  } catch (error) {
    mensaje('mensaje-apuntar', error.message && !error.code ? error.message : explicarError(error));
  } finally {
    boton.disabled = false;
  }
});

// Apuntar sin internet: lo mismo que «Guardar», pero queda en la cola hasta que vuelva la red
function apuntarSinInternet(def) {
  const idSesion = $('apuntar-sesion').value;
  const guardar = [];
  const borrar = [];
  for (const input of $('apuntar-tabla').querySelectorAll('input')) {
    const fila = { dni: input.dataset.dni, nombre_test: def.nombre, parametro: input.dataset.parametro, lado: input.dataset.lado };
    if (input.value !== '') guardar.push({ ...fila, resultado: Number(input.value), unidad_medida: def.unidad || null });
    else if (input.dataset.previo != null) borrar.push(fila);
  }
  if (!guardar.length && !borrar.length) throw new Error('No has escrito ningún resultado.');
  let nueva = null;
  if (idSesion === 'nueva') {
    const dnis = [...new Set(guardar.map((g) => g.dni))];
    nueva = { dnis, sesion: { id_equipo: estado.equipoActual, fecha: $('apuntar-fecha').value || fechaISO(new Date()),
      tipo: dnis.length === 1 ? 'individual' : 'entrenamiento', objetivo: 'Test: ' + def.nombre, visible_jugadores: false } };
  }
  encolar('test', { nueva, id_sesion: nueva ? null : Number(idSesion), guardar, borrar, nombre_test: def.nombre }, def.nombre);
  $('dialogo-apuntar').close();
  avisoFlotante(`Sin internet: ${def.nombre} se guardará al volver la conexión`);
}

// ---------------------------------------------------------------------
// 4. VISTA «POR TEST»
// ---------------------------------------------------------------------
function pintarPorTest(caja) {
  const def = definicionTest(estado.test.abierto ?? estado.test.elegido);
  // Apartado abierto dentro del test (ranking, evolución, antes y después, resultados) o null = portada
  const apartado = estado.test.apartado?.test === def.nombre ? estado.test.apartado.cual : null;
  const apartados = apartadosDe(def);
  const datosApartado = apartados.find((a) => a.clave === apartado);

  // Cabecera: volver, nombre y (solo en la portada del test) el botón para apuntar
  const cab = crear('div', 'cabecera-test');
  const volver = crear('button', 'icono-redondo');
  volver.type = 'button';
  volver.setAttribute('aria-label', apartado ? `Volver a ${def.nombre}` : 'Volver a todos los test');
  volver.title = apartado ? def.nombre : 'Todos los test';
  volver.appendChild(icono('ti-arrow-left'));
  volver.addEventListener('click', () => {
    if (apartado) estado.test.apartado = null; else estado.test.abierto = null;
    pintarVistaTest();
    window.scrollTo({ top: 0 });
  });
  const [tipo, ic] = tipoDeTest(def.categoria);
  const titulo = crear('div', 'cabecera-test-titulo');
  const antes = crear('span', 'antetitulo');
  if (apartado) antes.append(icono(ic), document.createTextNode(' ' + def.nombre));
  else antes.append(icono(ic), document.createTextNode(' ' + tipo));
  titulo.append(antes, crear('h2', null, apartado ? datosApartado.nombre : def.nombre));
  cab.append(volver, titulo);
  if (!apartado) {
    const apuntar = crear('button', 'boton', ' Apuntar');
    apuntar.prepend(icono('ti-plus'));
    apuntar.type = 'button';
    apuntar.addEventListener('click', () => abrirApuntar(def.nombre));
    if (def.herramienta) cab.appendChild(botonHerramienta(def));
    cab.appendChild(apuntar);
  }
  caja.appendChild(cab);

  // Qué mide, cómo se hace y el material: en la ⓘ del título
  if (!apartado) {
    const [b, t] = info([(def.objetivo ?? def.nombre) + (def.mas_es_mejor ? ' Más es mejor.' : ' Menos es mejor.'),
      def.explicacion, def.material ? 'Material: ' + def.material + '.' : null].filter(Boolean).join(' '), 'Qué mide y cómo se hace');
    titulo.querySelector('h2').append(' ', b);
    caja.appendChild(t);
  }

  const porDni = tomasPorJugador(def.nombre);
  const raros = estado.test.tomas.filter((t) => t.test === def.nombre && t.sospechosa);
  if (raros.length && !apartado) {
    const aviso = crear('p', 'aviso-raros');
    aviso.append(icono('ti-alert-triangle'), document.createTextNode(` ${raros.length} ${raros.length === 1 ? 'valor parece mal apuntado' : 'valores parecen mal apuntados'} (fuera de ${rangoTexto(def.nombre)}) y no se usa${raros.length === 1 ? '' : 'n'}. `));
    const corregir = crear('button', 'enlace-texto', 'Corregir');
    corregir.type = 'button';
    corregir.addEventListener('click', () => abrirApuntar(def.nombre, raros[0].id_sesion));
    aviso.appendChild(corregir);
    caja.appendChild(aviso);
  }
  if (!porDni.size) {
    caja.appendChild(vacioTest(`Sin datos de ${def.nombre}`, 'Pulsa «Apuntar» arriba y aquí verás el ranking y la evolución del equipo.'));
    return;
  }

  // Datos por jugador: último valor, anterior y cambio
  const filas = estado.test.jugadores.map((j) => {
    const tomas = porDni.get(j.dni) ?? [];
    const ultima = tomas.at(-1);
    const anterior = tomas.at(-2);
    return { j, ultima, anterior, cambio: ultima && anterior ? mejoraPct(anterior.valor, ultima.valor, def) : null,
      ref: ultima ? compararConReferencia(ultima.valor, def.nombre, categoriaJugador(j, ultima.fecha)) : null };
  }).filter((f) => f.ultima);
  filas.sort((a, b) => def.mas_es_mejor ? b.ultima.valor - a.ultima.valor : a.ultima.valor - b.ultima.valor);
  const media = filas.reduce((s, f) => s + f.ultima.valor, 0) / filas.length;

  // Referencia de la categoría más habitual del equipo
  const cats = filas.map((f) => categoriaJugador(f.j, f.ultima.fecha)).filter(Boolean);
  const catEquipo = cats.sort((a, b) => cats.filter((c) => c === b).length - cats.filter((c) => c === a).length)[0];
  const ref = referenciaTest(def.nombre, catEquipo);

  if (!apartado) {
    // Portada del test: la media del equipo en grande y los accesos a cada apartado
    const mediaCaja = crear('div', 'media-test');
    const mt = crear('span', 'cifra-titulo', ' Media del equipo');
    mt.prepend(icono('ti-math-avg'));
    const conCambio = filas.filter((f) => f.cambio != null);
    const cambioMedio = conCambio.length ? mediaDe(conCambio.map((f) => f.cambio)) : null;
    mediaCaja.append(mt, crear('span', 'media-test-valor', conUnidad(media, def)));
    const nota = crear('span', 'media-test-nota', `${filas.length} jugadores`);
    if (cambioMedio != null && Math.abs(cambioMedio) > 0.5) {
      nota.append(document.createTextNode(' · '), crear('span', 'cambio ' + (cambioMedio > 0 ? 'mejora' : 'empeora'),
        `${cambioMedio > 0 ? '▲' : '▼'} ${Math.abs(cambioMedio).toLocaleString('es-ES', { maximumFractionDigits: 1 })} % desde la toma anterior`));
    }
    mediaCaja.appendChild(nota);
    caja.appendChild(mediaCaja);

    const accesos = crear('div', 'accesos-test'), avanzados = crear('div', 'accesos-test');
    const mejor = filas[0];
    const resumen = {
      ranking: `1º ${mejor.j.nombre_apellidos.split(' ')[0]} · ${conUnidad(mejor.ultima.valor, def)}`,
      evolucion: `${new Set([...porDni.values()].flat().map((t) => t.fecha)).size} tomas`,
      antes: cambioMedio != null ? `${conCambio.filter((f) => f.cambio > 0.5).length} de ${conCambio.length} mejoran` : 'Hace falta una 2ª toma',
      tabla: `${filas.length} jugadores`
    };
    for (const a of apartados) {
      if (a.resumen && typeof window[a.resumen] === 'function') resumen[a.clave] = window[a.resumen](def, filas);
      const b = crear('button', 'acceso-test');
      b.type = 'button';
      const ico = crear('span', 'acceso-test-icono');
      ico.appendChild(icono(a.icono));
      b.append(ico, crear('strong', null, a.nombre), crear('span', 'acceso-test-dato', resumen[a.clave]), icono('ti-chevron-right'));
      b.addEventListener('click', () => {
        estado.test.apartado = { test: def.nombre, cual: a.clave };
        pintarVistaTest();
        window.scrollTo({ top: 0 });
      });
      (ACCESOS_BASICOS.includes(a.clave) ? accesos : avanzados).appendChild(b);
    }
    caja.appendChild(accesos);
    if (avanzados.childElementCount) {
      const mas = crear('details', 'mas-analisis');
      const sum = crear('summary');
      sum.append(icono('ti-chart-dots-3'), crear('strong', null, ' Más análisis'));
      mas.append(sum, avanzados);
      caja.appendChild(mas);
    }
    return;
  }

  // Apartados propios de un test (p. ej. «Entrenar con la VIFT» o «Fuerza-velocidad»)
  if (datosApartado?.pintar) {
    window[datosApartado.pintar](caja, def, filas);
    return;
  }

  // Ranking (con la referencia de su edad)
  if (apartado === 'ranking') {
  const ranking = crear('div', 'tarjeta grafica');
  tituloInfo(ranking, 'Ranking', `Última toma de cada jugador. Línea discontinua: media del equipo (${conUnidad(media, def)}).` +
    (ref ? ` Franja: ${ref.sd != null ? 'zona media' : 'media'} de ${NOMBRES_CATEGORIA[catEquipo]} (${citaCorta(ref.fuente)}). ${ref.nota ?? ''}` : ' Este test no tiene una referencia fiable para su edad: se compara con el equipo.'));
  ranking.append(graficaRanking(filas.map((f) => ({ etiqueta: f.j.nombre_apellidos, valor: f.ultima.valor })), media, def, ref));
  if (ref) {
    const enMedia = filas.filter((f) => f.ref && f.ref.nivel !== 'debajo').length;
    ranking.appendChild(crear('p', 'nota-grafica', ref.sd != null || ref.bandas
      ? `${enMedia} de ${filas.length} en la media o por encima de ${NOMBRES_CATEGORIA[catEquipo]} (${citaCorta(ref.fuente)})`
      : `Media de ${NOMBRES_CATEGORIA[catEquipo]}: ${conUnidad(ref.media, def)} (${citaCorta(ref.fuente)})`));
  }
  caja.appendChild(ranking);
  return;
  }

  // Evolución: media del equipo y, si se elige, un jugador
  if (apartado === 'evolucion') {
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
  caja.appendChild(evolucion);
  return;
  }

  // Antes y después (si hay al menos dos tomas)
  if (apartado === 'antes') {
    const ad = bloqueAntesDespues(def);
    caja.appendChild(ad ?? vacioTest('Hace falta una segunda toma', 'Cuando un jugador tenga dos tomas verás si ha mejorado de verdad o es el error de la medida.'));
    return;
  }

  // Resultados: tabla con la última toma de cada jugador
  const tarjeta = crear('div', 'tarjeta tabla-contenedor');
  const tabla = document.createElement('table');
  tabla.className = 'tabla-test';
  tabla.innerHTML = `<thead><tr><th>#</th><th>Jugador</th><th class="numero">Última</th><th class="numero">Cambio</th>${ref ? '<th>Su edad</th>' : ''}</tr></thead>`;
  const tbody = document.createElement('tbody');
  filas.forEach((f, i) => {
    const tr = document.createElement('tr');
    tr.appendChild(crear('td', 'puesto', i + 1));
    const nombre = crear('td');
    const enlace = crear('button', 'enlace-jugador', f.j.nombre_apellidos);
    enlace.type = 'button';
    enlace.addEventListener('click', () => abrirFichaJugador(f.j.dni));
    nombre.append(enlace, crear('span', 'jugador-datos', fechaCorta(f.ultima.fecha) + (f.anterior ? ` · antes ${conUnidad(f.anterior.valor, def)}` : '')));
    tr.appendChild(nombre);
    tr.appendChild(crear('td', 'numero', conUnidad(f.ultima.valor, def)));
    tr.appendChild(celdaCambio(f.cambio));
    if (ref) tr.appendChild(celdaReferencia(f.ref));
    tbody.appendChild(tr);
  });
  tabla.appendChild(tbody);
  tarjeta.appendChild(tabla);
  caja.appendChild(tarjeta);
}

// Apartados de la pantalla de cada test (cada uno es una pantalla aparte)
const APARTADOS_TEST = [
  { clave: 'ranking', nombre: 'Ranking', icono: 'ti-trophy' },
  { clave: 'evolucion', nombre: 'Evolución', icono: 'ti-chart-line' },
  { clave: 'antes', nombre: 'Antes y después', icono: 'ti-arrows-diff' },
  { clave: 'tabla', nombre: 'Resultados', icono: 'ti-table' }
];

// Apartados de un test: los de todos más los suyos propios
const ACCESOS_BASICOS = ['ranking', 'evolucion', 'antes', 'vift'];   // los demás, en «Más análisis»
const apartadosDe = (def) => [...APARTADOS_TEST, ...(def.apartadosExtra ?? [])];

// Botón de la herramienta de un test (p. ej. los pitidos del 30-15 IFT).
// antes: se ejecuta antes de abrirla (p. ej. cerrar la ventana Apuntar)
function botonHerramienta(def, antes = null) {
  const b = crear('button', 'boton secundario', ' ' + def.herramienta.texto);
  b.prepend(icono(def.herramienta.icono));
  b.type = 'button';
  b.addEventListener('click', () => { antes?.(); window[def.herramienta.abrir]?.(); });
  return b;
}

// Celda «Su edad»: por debajo / en la media / por encima
function celdaReferencia(c) {
  const td = crear('td');
  if (!c) { td.textContent = '—'; return td; }
  td.appendChild(crear('span', 'etiqueta ' + ({ debajo: 'alto', media: 'nada', encima: 'bien' })[c.nivel], c.texto));
  return td;
}

const ICONOS_CIFRA = { 'Media del equipo': 'ti-math-avg', 'Mejor marca': 'ti-trophy', 'Tomas': 'ti-calendar-stats',
  'Mejoraron': 'ti-trending-up', 'Igual': 'ti-equal', 'Empeoraron': 'ti-trending-down', 'Cambio medio': 'ti-percentage', 'Su edad': 'ti-users-group' };
function cifraTest(titulo, valor, nota, verNota = false) {
  const c = crear('div', 'cifra');
  const t = crear('span', 'cifra-titulo', ' ' + titulo);
  if (ICONOS_CIFRA[titulo]) t.prepend(icono(ICONOS_CIFRA[titulo]));
  c.append(t, crear('span', 'cifra-valor', valor));
  if (verNota) c.appendChild(crear('span', 'cifra-nota', nota));
  else if (nota) c.title = nota;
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

// Barras horizontales ordenadas, con la media del equipo marcada y, si hay,
// la franja de referencia de su edad (media ± 0,5 desviaciones)
function graficaRanking(datos, media, def, ref = null) {
  const movil = esMovil();
  const fila = 30, izq = movil ? 100 : 150, der = movil ? 44 : 64, arriba = 8;
  const ancho = movil ? 360 : 640, alto = arriba + datos.length * fila + 24;
  const refAlto = ref ? ref.media + (ref.sd ?? 0) * 0.5 : 0;
  const max = Math.max(...datos.map((d) => d.valor), media, refAlto) * 1.05;
  const x = (v) => izq + (v / max) * (ancho - izq - der);
  const g = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'svg-grafica', role: 'img',
    'aria-label': `Ranking de ${def.nombre}` });
  // Franja de referencia (detrás de las barras)
  if (ref) {
    const desde = ref.sd != null ? ref.media - ref.sd * 0.5 : ref.media;
    const hasta = ref.sd != null ? ref.media + ref.sd * 0.5 : ref.media;
    if (ref.sd != null) g.appendChild(svg('rect', { x: x(desde), y: arriba - 4, width: Math.max(2, x(hasta) - x(desde)), height: alto - arriba - 18, class: 'franja-referencia' }));
    g.appendChild(svg('line', { x1: x(ref.media), x2: x(ref.media), y1: arriba - 4, y2: alto - 18, class: 'linea-referencia' }));
    // Si las dos líneas están muy juntas, cada texto se va hacia su lado para que no se pisen
    const xmRef = x(media), cerca = Math.abs(x(ref.media) - xmRef) < 40;
    const lado = !cerca ? 'middle' : x(ref.media) < xmRef ? 'end' : 'start';
    g.appendChild(texto(x(ref.media) + (lado === 'end' ? -3 : lado === 'start' ? 3 : 0), alto - 4, 'su edad', { class: 'eje-texto texto-referencia', 'text-anchor': lado }));
  }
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
  const juntas = ref && Math.abs(x(ref.media) - xm) < 40;
  const anclaEquipo = juntas ? (xm < x(ref.media) ? 'end' : 'start') : 'middle';
  g.appendChild(texto(xm + (anclaEquipo === 'end' ? -3 : anclaEquipo === 'start' ? 3 : 0), alto - 4, 'equipo', { class: 'eje-texto', 'text-anchor': anclaEquipo }));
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
    const falta = crear('p', 'vacio-mini', ' Falta una 2.ª toma');
    falta.prepend(icono('ti-chart-line'));
    cont.appendChild(falta);
    if (fechas.length === 1) cont.appendChild(crear('p', 'ayuda', `1.ª toma: ${aFecha(fechas[0]).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, media ${conUnidad(serieMedia[0].valor, def)}.`));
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

// =====================================================================
// 6. CÁLCULOS PARA LOS ANÁLISIS
// =====================================================================

// Último valor de un test para un jugador (null si no tiene)
function ultimaToma(nombreTest, dni) {
  const tomas = estado.test.tomas.filter((t) => t.test === nombreTest && t.dni === dni && t.valor != null && !t.sospechosa);
  return tomas.at(-1) ?? null;
}

// Primera y última toma de un jugador en un test (para antes / después)
function inicialFinal(nombreTest, dni) {
  const tomas = estado.test.tomas.filter((t) => t.test === nombreTest && t.dni === dni && t.valor != null && !t.sospechosa);
  if (tomas.length < 2) return null;
  return { inicial: tomas[0], final: tomas.at(-1) };
}

const mediaDe = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const desviacion = (v) => { const m = mediaDe(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)); };

// Puntuación z de cada jugador en un test (última toma), con el signo
// cambiado si "menos es mejor": siempre + = mejor que la media del equipo
function puntuacionesZ(nombreTest) {
  const def = definicionTest(nombreTest);
  const vals = estado.test.jugadores.map((j) => [j.dni, ultimaToma(nombreTest, j.dni)?.valor]).filter(([, v]) => v != null);
  if (vals.length < 3) return null;
  const nums = vals.map(([, v]) => v);
  const m = mediaDe(nums), sd = desviacion(nums);
  if (!sd) return null;
  return { media: m, sd, z: new Map(vals.map(([dni, v]) => [dni, (def.mas_es_mejor ? 1 : -1) * (v - m) / sd])) };
}

// Cambio mínimo que importa (SWC): 0,2 × desviación entre jugadores en la
// primera toma (Hopkins). Por debajo, el cambio puede ser solo ruido.
function cambioMinimo(nombreTest) {
  const iniciales = estado.test.jugadores.map((j) => inicialFinal(nombreTest, j.dni)?.inicial.valor).filter((v) => v != null);
  if (iniciales.length < 3) return null;
  return 0.2 * desviacion(iniciales);
}

// Indicadores que salen de cruzar test (para un jugador). Cada uno:
// { clave, nombre, valor, texto, nivel: 'bien' | 'medio' | 'alto' | 'neutro', unidad }
function indicadoresJugador(j) {
  const v = (t) => ultimaToma(t, j.dni);
  const lados = (t) => { const tm = v(t); return tm ? [tm.valores['tiempo|derecha'] ?? tm.valores['fuerza|derecha'], tm.valores['tiempo|izquierda'] ?? tm.valores['fuerza|izquierda']] : [null, null]; };
  const lista = [];
  const fmt = (n, d = 1) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

  // Déficit de cambio de dirección = 505 − sprint 10 m
  const c505 = v('505'), s10 = v('Sprint 10 m'), s30 = v('Sprint 30 m');
  if (c505 && s10) {
    const deficit = c505.valor - s10.valor;
    lista.push({ clave: 'deficit', nombre: 'Déficit de cambio de dirección', valor: deficit, unidad: 's', formato: fmt(deficit, 2) + ' s',
      texto: 'Tiempo del 505 menos el del sprint de 10 m. Cuanto más alto, más tiempo pierde frenando y girando, aunque sea rápido en línea recta.' });
  }
  // Perfil de velocidad: aceleración (0-10) y velocidad punta (10-30)
  if (s10 && s30 && s30.valor > s10.valor) {
    const tramo = s30.valor - s10.valor;
    const kmh = 20 / tramo * 3.6;
    lista.push({ clave: 'vmax', nombre: 'Velocidad punta (10-30 m)', valor: kmh, unidad: 'km/h', formato: fmt(kmh) + ' km/h',
      texto: `Tramo de 10 a 30 m en ${fmt(tramo, 2)} s. La aceleración es el sprint de 10 m (${fmt(s10.valor, 2)} s).` });
  }
  // Índice elástico (CMJ vs SJ) y de brazos (Abalakov vs CMJ)
  const cmj = v('CMJ'), sj = v('SJ'), aba = v('Abalakov');
  if (cmj && sj && sj.valor) {
    const ie = (cmj.valor - sj.valor) / sj.valor * 100;
    lista.push({ clave: 'elastico', nombre: 'Índice elástico', valor: ie, unidad: '%', formato: fmt(ie) + ' %',
      nivel: ie < 5 ? 'medio' : ie > 20 ? 'medio' : 'bien',
      texto: ie < 5 ? 'Aprovecha poco el rebote (orientativo: menos del 5 %). Pliometría.'
        : ie > 20 ? 'Buen rebote, pero poca fuerza sin él (orientativo: más del 20 %). Fuerza máxima.'
        : 'Aprovechamiento del rebote dentro de lo habitual (5-20 %).' });
  }
  if (aba && cmj && cmj.valor) {
    const ib = (aba.valor - cmj.valor) / cmj.valor * 100;
    lista.push({ clave: 'brazos', nombre: 'Índice de brazos', valor: ib, unidad: '%', formato: fmt(ib) + ' %',
      nivel: ib < 5 ? 'medio' : 'bien',
      texto: ib < 5 ? 'Los brazos apenas le ayudan a saltar (orientativo: menos del 5 %). Coordinación del braceo.' : 'Coordina bien los brazos en el salto.' });
  }
  // Fuerza relativa: 1RM / peso
  const rm = v('1RM sentadilla');
  if (rm && j.peso_kg) {
    const rel = rm.valor / j.peso_kg;
    lista.push({ clave: 'fuerza_rel', nombre: 'Fuerza relativa', valor: rel, unidad: '× peso', formato: fmt(rel, 2) + ' × peso',
      nivel: rel < 1.5 ? 'medio' : 'bien',
      texto: rel < 1.5 ? 'Menos de 1,5 veces su peso en sentadilla (orientativo para futbolistas): margen para ganar fuerza.' : 'Fuerza máxima adecuada para su peso.' });
  }
  // VO2máx estimado desde el Yo-Yo IR1 (Bangsbo et al., 2008)
  const yy = v('Yo-Yo IR1');
  if (yy) {
    const vo2 = yy.valor * 0.0084 + 36.4;
    lista.push({ clave: 'vo2', nombre: 'VO2máx estimado', valor: vo2, unidad: 'ml/kg/min', formato: fmt(vo2) + ' ml/kg/min',
      texto: 'Calculado con la distancia del Yo-Yo IR1 (distancia × 0,0084 + 36,4). Es una estimación.' });
  }
  // Fatiga en sprints repetidos
  const rsa = v('RSA 6×30 m');
  if (rsa && rsa.valores['mejor|bilateral']) {
    const dec = (rsa.valores['media|bilateral'] / rsa.valores['mejor|bilateral'] - 1) * 100;
    lista.push({ clave: 'rsa', nombre: 'Fatiga en sprints repetidos', valor: dec, unidad: '%', formato: fmt(dec) + ' %',
      nivel: dec > 8 ? 'alto' : dec > 5 ? 'medio' : 'bien',
      texto: dec > 8 ? 'Pierde mucho de un sprint a otro (más del 8 %, orientativo).' : dec > 5 ? 'Pérdida moderada entre sprints (5-8 %).' : 'Mantiene bien la velocidad entre sprints (menos del 5 %).' });
  }
  // 30-15 IFT: la VIFT y para qué sirve (ift3015.js)
  const ift = v('30-15 IFT');
  if (ift) {
    lista.push({ clave: 'vift', nombre: 'Velocidad en el 30-15', valor: ift.valor, unidad: 'km/h', formato: fmt(ift.valor) + ' km/h',
      texto: `Con ella se calculan sus intervalos: en un 15-15 al 95 % corre ${Math.round(distanciaVIFT(ift.valor, 15, 95))} m en cada 15 s.` });
  }
  // Perfil fuerza-velocidad del sprint (perfil-fv.js)
  const pfv = perfilFVJugador(j);
  if (pfv?.f0rel != null) {
    lista.push({ clave: 'f0', nombre: 'Fuerza al arrancar', valor: pfv.f0rel, unidad: 'N/kg', formato: fmt(pfv.f0rel, 2) + ' N/kg',
      texto: 'Fuerza máxima que aplica contra el suelo al arrancar (perfil F-v del sprint, Samozino et al., 2016).' });
    lista.push({ clave: 'v0', nombre: 'Velocidad máxima teórica', valor: pfv.v0, unidad: 'm/s', formato: fmt(pfv.v0, 2) + ' m/s',
      texto: 'Velocidad a la que llegaría si no tuviera que vencer ninguna resistencia (perfil F-v del sprint).' });
    lista.push({ clave: 'pmax', nombre: 'Potencia máxima del sprint', valor: pfv.pmaxRel, unidad: 'W/kg', formato: fmt(pfv.pmaxRel, 1) + ' W/kg',
      texto: 'Potencia máxima al esprintar: fuerza × velocidad / 4 (perfil F-v del sprint).' });
  }

  // Asimetrías derecha / izquierda (505 y nórdico)
  for (const [test, nombre] of [['505', 'Asimetría en el 505'], ['Nórdico', 'Asimetría en el nórdico']]) {
    const [d, i] = lados(test);
    if (d == null || i == null) continue;
    const asim = Math.abs(d - i) / Math.max(d, i) * 100;
    const masBajo = definicionTest(test).mas_es_mejor ? (d < i ? 'derecha' : 'izquierda') : (d > i ? 'derecha' : 'izquierda');
    lista.push({ clave: 'asim_' + test, nombre, valor: asim, unidad: '%', formato: fmt(asim) + ' %',
      nivel: asim > 15 ? 'alto' : asim > 10 ? 'medio' : 'bien', ladoDebil: masBajo,
      texto: asim > 10 ? `La pierna ${masBajo} rinde menos (${asim > 15 ? 'más del 15 %: riesgo' : '10-15 %: vigilar'}).` : 'Diferencia entre piernas pequeña (menos del 10 %).' });
  }

  // Indicadores sin umbral propio: se comparan con el equipo
  for (const ind of lista) {
    if (ind.nivel) continue;
    const delEquipo = estado.test.jugadores.map((o) => indicadoresSimples(o)[ind.clave]).filter((x) => x != null);
    if (delEquipo.length < 3) { ind.nivel = 'neutro'; continue; }
    const m = mediaDe(delEquipo), sd = desviacion(delEquipo) || 1;
    const z = (ind.valor - m) / sd * (ind.clave === 'deficit' ? -1 : 1);   // en el déficit, menos es mejor
    ind.nivel = z <= -0.5 ? 'medio' : 'bien';
    ind.texto += z <= -0.5 ? ' Por debajo del equipo.' : z >= 0.5 ? ' Por encima del equipo.' : ' En la media del equipo.';
  }
  return lista;
}

// Versión rápida (solo números) para comparar con el resto del equipo
function indicadoresSimples(j) {
  const v = (t) => ultimaToma(t, j.dni)?.valor;
  const out = {};
  if (v('505') != null && v('Sprint 10 m') != null) out.deficit = v('505') - v('Sprint 10 m');
  if (v('Sprint 10 m') != null && v('Sprint 30 m') > v('Sprint 10 m')) out.vmax = 20 / (v('Sprint 30 m') - v('Sprint 10 m')) * 3.6;
  if (v('Yo-Yo IR1') != null) out.vo2 = v('Yo-Yo IR1') * 0.0084 + 36.4;
  if (v('30-15 IFT') != null) out.vift = v('30-15 IFT');
  const pfv = perfilFVJugador(j);
  if (pfv?.f0rel != null) { out.f0 = pfv.f0rel; out.v0 = pfv.v0; out.pmax = pfv.pmaxRel; }
  return out;
}

// ---------------------------------------------------------------------
// Fiabilidad (27/12/2026): con pocos datos los análisis engañan.
//  · Menos de MIN_EQUIPO jugadores con un test → la media del equipo no sirve:
//    se compara con la referencia de su edad (referencias.js), si la hay.
//  · Menos de MIN_TOMAS tomas de un jugador en un test → «pocos datos · orientativo».
const MIN_EQUIPO = 8, MIN_TOMAS = 3;
const jugadoresConTest = (nombre) => estado.test.jugadores.filter((j) => ultimaToma(nombre, j.dni)).length;
const tomasDe = (nombre, dni) => new Set(estado.test.tomas.filter((t) => t.test === nombre && t.dni === dni && t.valor != null && !t.sospechosa).map((t) => t.fecha)).size;
const pocasTomas = (nombre, dni) => tomasDe(nombre, dni) < MIN_TOMAS;
const equipoCorto = (nombre) => jugadoresConTest(nombre) < MIN_EQUIPO;
// Cómo está un jugador en un test: contra el equipo o, si el equipo tiene pocos datos, contra su edad
function comparacionJugador(nombre, j) {
  const ult = ultimaToma(nombre, j.dni);
  if (!ult) return null;
  if (equipoCorto(nombre)) {
    const cat = categoriaJugador(j, ult.fecha);
    const ref = referenciaTest(nombre, cat);
    const c = compararConReferencia(ult.valor, nombre, cat);
    if (c) {
      const z = c.z ?? (c.nivel === 'debajo' ? -1 : c.nivel === 'encima' ? 1 : 0);
      return { z, contra: 'edad', media: ref?.media ?? null, textoRef: c.texto, valor: ult.valor };
    }
  }
  const pz = puntuacionesZ(nombre);
  const z = pz?.z.get(j.dni);
  return z == null ? null : { z, contra: 'equipo', media: pz.media, valor: ult.valor, equipoCorto: equipoCorto(nombre) };
}
// Resumen de fiabilidad de un jugador: cuántos de sus test tienen menos de 3 tomas
function fiabilidadJugador(j) {
  const suyos = nombresConDatos().filter((n) => ultimaToma(n, j.dni));
  const pocos = suyos.filter((n) => pocasTomas(n, j.dni));
  return { total: suyos.length, pocos: pocos.length, nivel: !suyos.length ? 'sin' : pocos.length === suyos.length ? 'baja' : pocos.length ? 'media' : 'alta' };
}
function avisoFiabilidad(j) {
  const f = fiabilidadJugador(j);
  if (f.nivel === 'alta' || f.nivel === 'sin') return null;
  const p = crear('p', 'aviso-fiabilidad ' + f.nivel);
  p.append(icono('ti-alert-circle'), crear('strong', null, f.nivel === 'baja' ? ' Pocos datos · orientativo' : ' Fiabilidad media'),
    document.createTextNode(` · ${f.pocos} de ${f.total} test con menos de ${MIN_TOMAS} tomas. Con más tomas las comparaciones y las recomendaciones serán más seguras.`));
  return p;
}
function chipPocosDatos() { const c = crear('span', 'chip-pocos-datos', 'pocos datos'); c.title = `Menos de ${MIN_TOMAS} tomas: orientativo`; return c; }

// Puntos fuertes y débiles: z ≥ 0,5 fuerte; z ≤ −0,5 débil (contra el equipo o contra su edad)
function fuertesYDebiles(dni) {
  const fuertes = [], debiles = [];
  const j = estado.test.jugadores.find((x) => x.dni === dni) ?? { dni };
  for (const nombre of nombresConDatos()) {
    const c = comparacionJugador(nombre, j);
    if (!c) continue;
    const item = { test: nombre, z: c.z, valor: c.valor, media: c.media, contra: c.contra, textoRef: c.textoRef, pocos: pocasTomas(nombre, dni) };
    if (c.z >= 0.5) fuertes.push(item);
    else if (c.z <= -0.5) debiles.push(item);
  }
  fuertes.sort((a, b) => b.z - a.z);
  debiles.sort((a, b) => a.z - b.z);
  return { fuertes, debiles };
}
const nombresConDatos = () => [...new Set(estado.test.tomas.map((t) => t.test))];

// Ejercicios recomendados para cada punto débil (tareas del catálogo de la app)
const EJERCICIOS_POR_DEBILIDAD = {
  'CMJ': ['Saltos con contramovimiento', 'Saltos al cajón', 'Sentadilla'],
  'SJ': ['Sentadilla', 'Hip thrust', 'Saltos al cajón'],
  'Abalakov': ['Saltos con contramovimiento', 'Saltos al cajón'],
  'Salto horizontal': ['Hip thrust', 'Aceleraciones', 'Saltos al cajón'],
  'Sprint 10 m': ['Aceleraciones', 'Hip thrust'],
  'Sprint 30 m': ['Sprint lanzado', 'Aceleraciones'],
  '505': ['Cambio de dirección 505', 'Cambios de dirección en zigzag', 'Zancada búlgara'],
  'Yo-Yo IR1': ['HIIT 4×4′', 'Intermitente 15-15', 'Juego reducido 4c4'],
  'RSA 6×30 m': ['Sprint repetido (RSA)', 'Intermitente 15-15'],
  '1RM sentadilla': ['Sentadilla', 'Peso muerto rumano'],
  'Nórdico': ['Nórdico de isquiotibiales', 'Peso muerto rumano'],
  '30-15 IFT': ['Intermitente 15-15', 'HIIT 4×4′', 'Juego reducido 4c4'],
  'Perfil F-v sprint': ['Aceleraciones', 'Arrastre de trineo pesado', 'Sprint lanzado']
};

function recomendaciones(j) {
  const recs = [];   // { motivo, tests: [test que lo miden], ejercicios: [] }
  // Primero lo que tiene que ver con el riesgo de lesión
  for (const f of (estado.test.riesgo ? perfilRiesgo(j).factores : [])) {
    if (f.nombre.startsWith('Isquios')) recs.push({ motivo: 'Fuerza nórdica baja (riesgo de isquios)', tests: ['Nórdico'], ejercicios: ['Nórdico de isquiotibiales', 'Peso muerto rumano', 'Puente de isquios'] });
    if (f.nombre === 'Asimetría de isquios') recs.push({ motivo: 'Una pierna más débil en el nórdico', tests: ['Nórdico'], ejercicios: ['Nórdico de isquiotibiales', 'Peso muerto rumano a una pierna'] });
  }
  const { debiles } = fuertesYDebiles(j.dni);
  for (const d of debiles) {
    if (EJERCICIOS_POR_DEBILIDAD[d.test]) recs.push({ motivo: `${d.test} por debajo ${d.contra === 'edad' ? 'de su edad' : 'del equipo'}`, tests: [d.test], ejercicios: EJERCICIOS_POR_DEBILIDAD[d.test], pocos: d.pocos });
  }
  for (const ind of indicadoresJugador(j)) {
    if (ind.nivel === 'bien' || ind.nivel === 'neutro') continue;
    if (ind.clave === 'deficit') recs.push({ motivo: 'Pierde tiempo al cambiar de dirección', tests: ['505', 'Sprint 10 m'], ejercicios: ['Cambio de dirección 505', 'Zancada búlgara', 'Copenhague de aductores'] });
    if (ind.clave === 'vmax') recs.push({ motivo: 'Velocidad punta por debajo del equipo', tests: ['Sprint 30 m'], ejercicios: ['Sprint lanzado'] });
    if (ind.clave === 'elastico' && ind.valor < 5) recs.push({ motivo: 'Aprovecha poco el rebote', tests: ['CMJ', 'SJ'], ejercicios: ['Drop jump', 'Saltos al cajón'] });
    if (ind.clave === 'elastico' && ind.valor > 20) recs.push({ motivo: 'Poca fuerza sin rebote', tests: ['SJ'], ejercicios: ['Sentadilla', 'Hip thrust'] });
    if (ind.clave === 'brazos') recs.push({ motivo: 'Coordinación del braceo', tests: ['Abalakov'], ejercicios: ['Saltos con contramovimiento'] });
    if (ind.clave === 'fuerza_rel') recs.push({ motivo: 'Fuerza máxima baja para su peso', tests: ['1RM sentadilla'], ejercicios: ['Sentadilla', 'Peso muerto rumano'] });
    if (ind.clave === 'vo2') recs.push({ motivo: 'Resistencia aeróbica por debajo del equipo', tests: ['Yo-Yo IR1'], ejercicios: ['HIIT 4×4′', 'Intermitente 15-15'] });
    if (ind.clave === 'rsa') recs.push({ motivo: ind.valor > 8 ? 'Mucha fatiga entre sprints' : 'Pierde algo de velocidad entre sprints', tests: ['RSA 6×30 m'], ejercicios: ['Sprint repetido (RSA)', 'Intermitente 15-15'] });
    if (ind.clave === 'f0') recs.push({ motivo: 'Poca fuerza al arrancar', tests: ['Perfil F-v sprint'], ejercicios: ['Arrastre de trineo pesado', 'Aceleraciones', 'Hip thrust'] });
    if (ind.clave === 'v0') recs.push({ motivo: 'Poca velocidad máxima', tests: ['Perfil F-v sprint'], ejercicios: ['Sprint lanzado', 'Sprint con ayuda (cuesta abajo)'] });
    if (ind.clave === 'asim_505') recs.push({ motivo: `Asimetría en el 505 (pierna ${ind.ladoDebil})`, tests: ['505'], ejercicios: ['Zancada búlgara', 'Cambio de dirección 505'] });
    if (ind.clave === 'asim_Nórdico') recs.push({ motivo: `Asimetría en isquios (pierna ${ind.ladoDebil})`, tests: ['Nórdico'], ejercicios: ['Nórdico de isquiotibiales', 'Peso muerto rumano'] });
  }
  // Sin repetir motivos
  const vistos = new Set();
  return recs.filter((r) => !vistos.has(r.motivo) && vistos.add(r.motivo));
}

// =====================================================================
// 7. ANTES / DESPUÉS (dentro de la pantalla de cada test)
// Primera y última toma de cada jugador. Una mejora es «real» si supera
// el cambio mínimo que importa (0,2 × desviación entre jugadores, Hopkins);
// si no, puede ser solo el error de la medida.
// =====================================================================
function bloqueAntesDespues(def) {
  const filas = estado.test.jugadores.map((j) => ({ j, par: inicialFinal(def.nombre, j.dni) })).filter((f) => f.par);
  if (!filas.length) return null;

  const swc = cambioMinimo(def.nombre);
  for (const f of filas) {
    f.cambioPct = mejoraPct(f.par.inicial.valor, f.par.final.valor, def);
    const dif = (f.par.final.valor - f.par.inicial.valor) * (def.mas_es_mejor ? 1 : -1);   // + = mejor
    f.grupo = swc == null ? (f.cambioPct > 0.5 ? 'mejora' : f.cambioPct < -0.5 ? 'empeora' : 'igual')
      : dif > swc ? 'mejora' : dif < -swc ? 'empeora' : 'igual';
  }
  filas.sort((a, b) => b.cambioPct - a.cambioPct);

  const caja = crear('section', 'bloque-antes-despues');
  const cab = crear('div', 'cabecera-grafica');
  const h = tituloInfo(cab, 'Antes y después', `Primera y última toma de cada jugador. «Mejora real» = más que el cambio mínimo que importa${swc != null ? ` (${conUnidad(swc, def)})` : ''}; por debajo puede ser solo el error de la medida (${citaCorta('hopkins')}).`);
  h.prepend(icono('ti-arrows-diff'));
  caja.appendChild(cab);

  const cuenta = (g) => filas.filter((f) => f.grupo === g).length;
  const cifras = crear('div', 'cifras');
  cifras.append(
    cifraTest('Mejoraron', cuenta('mejora'), 'cambio mayor que el mínimo que importa'),
    cifraTest('Igual', cuenta('igual'), 'dentro del error de la medida'),
    cifraTest('Empeoraron', cuenta('empeora'), 'han ido a peor'),
    cifraTest('Cambio medio', `${mediaDe(filas.map((f) => f.cambioPct)).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`,
      swc != null ? `Cambio mínimo que importa: ${conUnidad(swc, def)}` : 'Faltan jugadores para calcular el mínimo')
  );
  cifras.firstChild.classList.add('destacada');   // «Mejoraron»: el dato principal
  caja.appendChild(cifras);

  const rejilla = crear('div', 'rejilla-graficas antes-despues');
  const g1 = crear('div', 'tarjeta grafica');
  g1.appendChild(crear('h3', null, 'Primera y última'));
  g1.appendChild(graficaAntesDespues(filas, def));
  const ley = crear('div', 'leyenda-grafica');
  ley.append(elementoLeyenda(COLOR_SERIE_2, 'Primera toma'), elementoLeyenda(COLOR_SERIE, 'Última toma'));
  g1.appendChild(ley);

  const tarjeta = crear('div', 'tarjeta tabla-contenedor');
  const tabla = document.createElement('table');
  tabla.className = 'tabla-test';
  tabla.innerHTML = '<thead><tr><th>Jugador</th><th class="numero">Cambio</th><th>¿Real?</th></tr></thead>';
  const tbody = document.createElement('tbody');
  const NOMBRE_GRUPO = { mejora: 'Mejora real', igual: 'Error de medida', empeora: 'Empeora' };
  for (const f of filas) {
    const tr = document.createElement('tr');
    const nombre = crear('td');
    nombre.append(crear('span', 'jugador-nombre', f.j.nombre_apellidos),
      crear('span', 'jugador-datos', `${conUnidad(f.par.inicial.valor, def)} → ${conUnidad(f.par.final.valor, def)}`));
    tr.appendChild(nombre);
    tr.appendChild(celdaCambio(f.cambioPct));
    const real = crear('td');
    real.appendChild(crear('span', 'etiqueta ' + ({ mejora: 'bien', igual: 'nada', empeora: 'alto' })[f.grupo], NOMBRE_GRUPO[f.grupo]));
    tr.appendChild(real);
    tbody.appendChild(tr);
  }
  tabla.appendChild(tbody);
  tarjeta.appendChild(tabla);
  rejilla.append(g1, tarjeta);
  caja.appendChild(rejilla);
  return caja;
}

function fechaCorta(f) {
  return aFecha(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
}

// Barras dobles horizontales: primera toma (índigo) y última (celeste)
function graficaAntesDespues(filas, def) {
  const movil = esMovil();
  const fila = 40, izq = movil ? 100 : 150, der = movil ? 50 : 70, arriba = 4;
  const ancho = movil ? 360 : 640, alto = arriba + filas.length * fila + 6;
  const max = Math.max(...filas.flatMap((f) => [f.par.inicial.valor, f.par.final.valor])) * 1.05;
  const x = (v) => izq + (v / max) * (ancho - izq - der);
  const g = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'svg-grafica', role: 'img', 'aria-label': `Primera y última toma de ${def.nombre}` });
  filas.forEach((f, i) => {
    const y = arriba + i * fila;
    g.appendChild(texto(izq - 10, y + fila / 2 + 4, recortar(f.j.nombre_apellidos, movil ? 13 : 20), { class: 'eje-texto', 'text-anchor': 'end' }));
    const b1 = svg('rect', { x: izq, y: y + 6, width: Math.max(2, x(f.par.inicial.valor) - izq), height: 12, rx: 4, fill: COLOR_SERIE_2, class: 'barra', style: `--i:${i}` });
    const b2 = svg('rect', { x: izq, y: y + 20, width: Math.max(2, x(f.par.final.valor) - izq), height: 12, rx: 4, fill: COLOR_SERIE, class: 'barra', style: `--i:${i}` });
    g.append(conTitulo(b1, `${f.j.nombre_apellidos} · primera: ${conUnidad(f.par.inicial.valor, def)}`),
      conTitulo(b2, `${f.j.nombre_apellidos} · última: ${conUnidad(f.par.final.valor, def)}`));
    g.appendChild(texto(x(f.par.final.valor) + 6, y + 30, formatoValor(f.par.final.valor, def), { class: 'valor-texto' }));
  });
  return g;
}

// =====================================================================
// 8. VISTA «POR JUGADOR» (e informe imprimible)
// =====================================================================
async function pintarPorJugador(caja) {
  const jugadores = estado.test.jugadores;
  const vez = caja.dataset.vez;
  await cargarDatosRiesgo();   // riesgo.js: lesiones, wellness y carga
  if (vistaTest() !== 'jugador' || !caja.isConnected || caja.dataset.vez !== vez) return;
  if (!estado.test.jugadorFicha || !jugadores.some((j) => j.dni === estado.test.jugadorFicha)) {
    estado.test.jugadorFicha = jugadores[0].dni;
  }
  const j = jugadores.find((x) => x.dni === estado.test.jugadorFicha);

  // Elegir jugador + informe
  const barra = crear('div', 'barra-ficha');
  const sel = document.createElement('select');
  for (const o of jugadores) sel.appendChild(new Option((o.dorsal ? o.dorsal + ' · ' : '') + o.nombre_apellidos, o.dni, false, o.dni === j.dni));
  sel.addEventListener('change', () => { estado.test.jugadorFicha = sel.value; pintarVistaTest(); });
  // Dos informes en PDF (informes.js): técnico y para el jugador
  const informe = crear('button', 'boton secundario', ' Técnico');
  informe.prepend(icono('ti-file-download'));
  informe.title = 'Informe técnico en PDF (cuerpo técnico)';
  informe.type = 'button';
  informe.addEventListener('click', () => imprimirInformeTecnico(j));
  const paraJugador = crear('button', 'boton secundario', ' Para él');
  paraJugador.prepend(icono('ti-file-heart'));
  paraJugador.title = 'Informe sencillo en PDF para dárselo al jugador';
  paraJugador.type = 'button';
  paraJugador.addEventListener('click', () => imprimirInformeJugador(j));
  informe.lastChild.textContent = ' Para el cuerpo técnico';
  paraJugador.lastChild.textContent = ' Para el jugador';
  barra.append(sel, menuMas([icono('ti-file-download'), ' PDF'], 'Informes en PDF', informe, paraJugador));
  caja.appendChild(barra);

  const tests = nombresConDatos().filter((n) => ultimaToma(n, j.dni));
  if (!tests.length) {
    caja.appendChild(bloqueRiesgoJugador(j));
    caja.appendChild(vacioTest('Sin test todavía', 'Apunta sus resultados con «Apuntar».'));
    return;
  }
  caja.appendChild(contenidoFicha(j, false));
}

// Contenido de la ficha (sirve para la pantalla y para el informe)
function contenidoFicha(j, paraImprimir) {
  const cont = crear('div', 'ficha-jugador');
  const tests = nombresConDatos().filter((n) => ultimaToma(n, j.dni));
  const cat = categoriaJugador(j);

  // Riesgo de lesión (riesgo.js), lo primero
  const resumen = [bloqueRiesgoJugador(j, paraImprimir)];   // Resumen · Rendimiento · Plan
  // Resumen en palabras (ia.js): lo primero de la ficha
  if (typeof bloqueResumenJugador === 'function') resumen.unshift(bloqueResumenJugador(j, paraImprimir));
  const rendimiento = [], plan = [];

  // Perfil de araña
  const ejes = tests.map((n) => ({ test: n, z: puntuacionesZ(n)?.z.get(j.dni) })).filter((e) => e.z != null);
  const perfil = crear('div', 'tarjeta grafica');
  if (ejes.length >= 3) {
    tituloInfo(perfil, 'Perfil', 'Hacia fuera es mejor. La línea discontinua es la media del equipo.', paraImprimir);
    perfil.appendChild(graficaRadar(ejes, paraImprimir));
  } else {
    tituloInfo(perfil, 'Perfil', 'El perfil aparece cuando hay al menos 3 test con datos de 3 jugadores o más.', paraImprimir);
    const falta = crear('p', 'vacio-mini', ' Faltan test');
    falta.prepend(icono('ti-radar'));
    perfil.appendChild(falta);
  }

  // Fuertes y débiles
  const fd = fuertesYDebiles(j.dni);
  const lista = crear('div', 'tarjeta');
  lista.appendChild(crear('h3', null, 'Fuertes y débiles'));
  const pinta = (items, clase, vacio) => {
    const ul = crear('ul', 'lista-fd');
    if (!items.length) ul.appendChild(crear('li', 'nada', vacio));
    for (const it of items) {
      const def = definicionTest(it.test);
      const li = crear('li', clase);
      const contra = it.contra === 'edad' ? (it.media != null ? `ref. su edad ${conUnidad(it.media, def)}` : `su edad: ${it.textoRef?.toLowerCase() ?? ''}`) : `media ${conUnidad(it.media, def)}`;
      li.append(crear('strong', null, it.test), crear('span', null, `${conUnidad(it.valor, def)} · ${contra}`));
      if (it.pocos && fiabilidadJugador(j).nivel === 'media') li.appendChild(chipPocosDatos());
      ul.appendChild(li);
    }
    return ul;
  };
  lista.append(crear('h4', null, 'Fuertes'), pinta(fd.fuertes, 'fuerte', 'Ninguno claramente por encima.'),
    crear('h4', null, 'A mejorar'), pinta(fd.debiles, 'debil', 'Ninguno claramente por debajo.'));
  if ([...fd.fuertes, ...fd.debiles].some((x) => x.contra === 'edad'))
    lista.appendChild(crear('p', 'suave nota-fiabilidad', `Donde el equipo tiene menos de ${MIN_EQUIPO} jugadores con el test, se compara con futbolistas de su edad (la media de pocos jugadores engaña).`));

  // En el PDF, uno al lado del otro; en pantalla, la lista con números plegada debajo del perfil
  const fila1 = crear('div', paraImprimir ? 'rejilla-graficas' : 'perfil-ficha');
  if (paraImprimir) fila1.append(perfil, lista);
  else { lista.className = 'fuertes-debiles'; lista.querySelector('h3').remove(); fila1.append(perfil, plegable('Fuertes y débiles', 'ti-list-details', lista)); }
  const aviso = avisoFiabilidad(j);
  if (aviso) resumen.push(aviso);
  resumen.push(fila1);

  // Indicadores cruzados
  const inds = indicadoresJugador(j);
  if (inds.length) {
    const t = crear('div', 'tarjeta');
    tituloInfo(t, 'Test cruzados', 'Cada valor sale de combinar varios test. Pulsa uno para ver qué significa.', paraImprimir);
    const rejilla = crear('div', 'rejilla-indicadores');
    for (const ind of inds) {
      // La explicación de cada uno se abre al pulsarlo (en el PDF sale siempre)
      const c = crear(paraImprimir ? 'div' : 'button', 'indicador ' + ind.nivel + (paraImprimir ? ' abierto' : ''));
      if (!paraImprimir) { c.type = 'button'; c.title = ind.texto; c.addEventListener('click', () => c.classList.toggle('abierto')); }
      c.append(crear('span', 'indicador-nombre', ind.nombre), crear('span', 'indicador-valor', ind.formato), crear('span', 'indicador-texto', ind.texto));
      rejilla.appendChild(c);
    }
    t.appendChild(rejilla);
    rendimiento.push(t);
  }

  // Perfil fuerza-velocidad del sprint (perfil-fv.js), si tiene
  const fv = bloqueFVJugador(j, paraImprimir);
  if (fv) rendimiento.push(fv);

  // Ejercicios recomendados
  const recs = recomendaciones(j);
  const r = crear('div', 'tarjeta');
  r.appendChild(crear('h3', null, 'Recomendados'));
  if (!recs.length) r.appendChild(crear('p', 'ayuda', 'Sin puntos débiles claros.'));
  for (const rec of recs) {
    const bloque = crear('div', 'recomendacion');
    bloque.appendChild(crear('strong', null, rec.motivo));
    const chips = crear('div', 'tareas');
    for (const e of rec.ejercicios) chips.appendChild(crear('span', 'tarea', e));
    bloque.appendChild(chips);
    r.appendChild(bloque);
  }
  plan.push(r);

  // Su plan individual (plan-test.js): crear uno con estos ejercicios y ver si funcionó
  plan.push(bloquePlanJugador(j, paraImprimir));

  // Todos sus test: primera toma, última y cambio
  const tarjeta = crear('div', 'tarjeta tabla-contenedor');
  tituloInfo(tarjeta, 'Sus test', `«Su edad» compara con futbolistas ${cat ? NOMBRES_CATEGORIA[cat] : 'de su edad'} cuando hay valores publicados fiables (fuentes en la portada «Equipo»).`, paraImprimir);
  const tabla = document.createElement('table');
  tabla.className = 'tabla-test';
  tabla.innerHTML = `<thead><tr><th>Test</th><th class="numero">Última</th><th>Evolución</th><th class="numero">Cambio</th><th class="numero">Equipo</th><th>Su edad</th></tr></thead>`;
  const tbody = document.createElement('tbody');
  for (const n of tests) {
    const def = definicionTest(n);
    const par = inicialFinal(n, j.dni);
    const ult = ultimaToma(n, j.dni);
    const pz = puntuacionesZ(n);
    const tr = document.createElement('tr');
    const tdN = crear('td', 'jugador-nombre', n);
    if (pocasTomas(n, j.dni) && fiabilidadJugador(j).nivel === 'media') tdN.appendChild(chipPocosDatos());
    tr.append(tdN, crear('td', 'numero', conUnidad(ult.valor, def)));
    const evo = crear('td', 'celda-mini');
    evo.appendChild(miniEvolucion(tomasPorJugador(n).get(j.dni) ?? [], def));
    tr.appendChild(evo);
    tr.appendChild(celdaCambio(par ? mejoraPct(par.inicial.valor, par.final.valor, def) : null));
    tr.appendChild(crear('td', 'numero', pz ? conUnidad(pz.media, def) : '—'));
    tr.appendChild(celdaReferencia(compararConReferencia(ult.valor, n, categoriaJugador(j, ult.fecha))));
    tbody.appendChild(tr);
  }
  tabla.appendChild(tbody);
  tarjeta.appendChild(tabla);
  rendimiento.push(tarjeta);

  // En pantalla (27/12/2026): primero «Sus test»; test cruzados y fuerza-velocidad, plegados en «Más análisis».
  // En el PDF técnico sale todo.
  if (!paraImprimir) {
    const otros = rendimiento.filter((x) => x !== tarjeta);
    rendimiento.length = 0;
    rendimiento.push(tarjeta);
    if (otros.length) {
      const mas = crear('details', 'mas-analisis');
      mas.open = !!estado.test.masFicha;
      mas.addEventListener('toggle', () => { estado.test.masFicha = mas.open; });
      const sum = crear('summary');
      sum.append(icono('ti-chart-dots-3'), crear('strong', null, ' Más análisis'));
      const dentro = crear('div', 'mas-analisis-dentro');
      dentro.append(...otros);
      mas.append(sum, dentro);
      rendimiento.push(mas);
    }
  }

  // En el PDF sale todo seguido; en pantalla, una sección cada vez
  if (paraImprimir) { cont.append(...resumen, ...rendimiento, ...plan); return cont; }
  const secciones = { resumen: ['Resumen', 'ti-layout-dashboard', resumen], rendimiento: ['Rendimiento', 'ti-chart-histogram', rendimiento], plan: ['Plan', 'ti-calendar-plus', plan] };
  const elegida = secciones[estado.test.seccionFicha] ? estado.test.seccionFicha : 'resumen';
  const seg = crear('div', 'segmentado secciones-ficha');
  for (const [clave, [nombre, ic]] of Object.entries(secciones)) {
    const l = crear('label');
    const r = document.createElement('input');
    r.type = 'radio'; r.name = 'seccion-ficha'; r.value = clave; r.checked = clave === elegida;
    r.addEventListener('change', () => { estado.test.seccionFicha = clave; pintarVistaTest(); });
    const sp = crear('span', null, ' ' + nombre);
    sp.prepend(icono(ic));
    l.append(r, sp);
    seg.appendChild(l);
  }
  cont.append(seg, ...secciones[elegida][2]);
  return cont;
}

// Evolución en pequeño (una línea por toma), verde si mejora y rojo si empeora
function miniEvolucion(tomas, def) {
  if (tomas.length < 2) return document.createTextNode('—');
  const w = 90, h = 26, p = 4;
  const vals = tomas.map((t) => t.valor);
  const min = Math.min(...vals), max = Math.max(...vals), rango = max - min || 1;
  const x = (i) => p + i * (w - 2 * p) / (tomas.length - 1);
  const y = (v) => h - p - (v - min) / rango * (h - 2 * p);
  const mejora = mejoraPct(vals[0], vals.at(-1), def) ?? 0;
  const g = svg('svg', { viewBox: `0 0 ${w} ${h}`, class: 'mini-evolucion ' + (mejora > 0.5 ? 'sube' : mejora < -0.5 ? 'baja' : 'igual'), role: 'img',
    'aria-label': tomas.map((t) => `${fechaCorta(t.fecha)}: ${conUnidad(t.valor, def)}`).join(', ') });
  g.appendChild(svg('path', { d: vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), fill: 'none' }));
  g.appendChild(svg('circle', { cx: x(vals.length - 1), cy: y(vals.at(-1)), r: 3 }));
  return conTitulo(g, tomas.map((t) => `${fechaCorta(t.fecha)}: ${conUnidad(t.valor, def)}`).join(' → '));
}

// Gráfico de araña: cada eje es un test; z de −2,5 (centro) a +2,5 (borde)
function graficaRadar(ejes, paraImprimir) {
  const t = 340, c = t / 2, R = 112;
  const g = svg('svg', { viewBox: `-50 0 ${t + 100} ${t}`, class: 'svg-grafica radar', role: 'img', 'aria-label': 'Perfil del jugador frente al equipo' });
  const ang = (i) => -Math.PI / 2 + i * 2 * Math.PI / ejes.length;
  const radio = (z) => R * (Math.max(-2.5, Math.min(2.5, z)) + 2.5) / 5;
  const pt = (i, r) => [c + r * Math.cos(ang(i)), c + r * Math.sin(ang(i))];
  // Anillos y ejes
  for (const z of [-2.5, -1.25, 1.25, 2.5]) {
    g.appendChild(svg('polygon', { points: ejes.map((_, i) => pt(i, radio(z)).join(',')).join(' '), class: 'rejilla', fill: 'none' }));
  }
  g.appendChild(svg('polygon', { points: ejes.map((_, i) => pt(i, radio(0)).join(',')).join(' '), class: 'linea-media', fill: 'none' }));
  ejes.forEach((e, i) => {
    const [x2, y2] = pt(i, R);
    g.appendChild(svg('line', { x1: c, y1: c, x2, y2, class: 'rejilla' }));
    const [lx, ly] = pt(i, R + 18);
    g.appendChild(texto(lx, ly + 4, e.test, { class: 'eje-texto', 'text-anchor': Math.abs(lx - c) < 8 ? 'middle' : lx > c ? 'start' : 'end' }));
  });
  // Jugador
  const puntos = ejes.map((e, i) => pt(i, radio(e.z)));
  g.appendChild(svg('polygon', { points: puntos.map((p) => p.join(',')).join(' '), fill: COLOR_SERIE, 'fill-opacity': .22, stroke: COLOR_SERIE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  ejes.forEach((e, i) => {
    const [x, y] = puntos[i];
    const punto = svg('circle', { cx: x, cy: y, r: 5, fill: COLOR_SERIE, class: 'punto-serie' });
    g.appendChild(conTitulo(punto, `${e.test}: ${e.z >= 0 ? '+' : ''}${e.z.toLocaleString('es-ES', { maximumFractionDigits: 1 })} desviaciones respecto a la media`));
  });
  return g;
}

// Informe imprimible: ahora está en informes.js (técnico y para el jugador)
const imprimirInforme = (j) => imprimirInformeTecnico(j);

function elegirVista(v) {
  const input = document.querySelector(`#subpestanas-test input[value="${v}"]`);
  input.checked = true;
  estado.verResultados = true;
  pintarVistaTest();
}

// Las vistas que se pintan desde pintarVistaTest()
const VISTAS_TEST = { equipo: (c) => pintarVistaEquipo(c), jugador: (c) => pintarPorJugador(c) };   // pintarVistaEquipo está en riesgo.js

// ---------------------------------------------------------------------
// ¿Los jugadores ven sus test? (interruptor del entrenador)
// Necesita la columna equipo.jugadores_ven_test (migración 011): si aún no
// existe, el interruptor sale desactivado y lo explica.
// ---------------------------------------------------------------------
async function cargarPermisoTestJugadores(idEquipo) {
  const casilla = $('jugadores-ven-test');
  const { data, error } = await db.from('equipo').select('jugadores_ven_test').eq('id_equipo', idEquipo).maybeSingle();
  casilla.disabled = !!error;
  casilla.checked = !!data?.jugadores_ven_test;
  $('permiso-test-jugadores').title = error
    ? 'No se puede leer el permiso (columna equipo.jugadores_ven_test, migración 011)'
    : 'Los jugadores verán sus propios resultados en su app';
  $('permiso-test-jugadores').classList.toggle('desactivado', !!error);
}
$('jugadores-ven-test').addEventListener('change', async (e) => {
  const casilla = e.target;
  casilla.disabled = true;
  const { error } = await db.from('equipo').update({ jugadores_ven_test: casilla.checked }).eq('id_equipo', estado.equipoActual);
  casilla.disabled = false;
  if (error) { casilla.checked = !casilla.checked; return avisoFlotante(explicarError(error), 'error'); }
  avisoFlotante(casilla.checked ? 'Los jugadores ya ven sus test' : 'Test ocultos para los jugadores');
});
