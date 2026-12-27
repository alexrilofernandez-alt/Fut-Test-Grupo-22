// =====================================================================
// lesiones.js · Fut-Test (Grupo 22)
// Pestaña Lesiones del cuerpo técnico:
//   · Lesionados ahora: tarjetas con la zona en un muñeco, los días de baja
//     y su readaptación (ejercicios mandados).
//   · Registrar lesión tocando la zona en un muñeco del cuerpo.
//   · Catálogo de ejercicios de readaptación de serie (se añade solo a la
//     tabla tarea_readaptacion si falta alguno, como la batería de test).
// Y el detalle del WELLNESS del equipo, que se abre desde Inicio.
// No necesita cambios en la base de datos: usa lesion, se_prescribe,
// tarea_readaptacion y bienestar, que ya existen.
// =====================================================================

// ---------------------------------------------------------------------
// 1. MUÑECO DEL CUERPO (delante y detrás)
// Cada zona es una forma que se puede tocar. Ojo con el lado:
//   · De frente, la derecha del jugador queda a la IZQUIERDA del dibujo.
//   · De espaldas, la derecha del jugador queda a la DERECHA del dibujo.
// ---------------------------------------------------------------------
// [zona, vista, lado ('d' derecha, 'i' izquierda, 'b' los dos), forma SVG]
// Las formas están dibujadas para la mitad izquierda del dibujo (x < 60) y se
// copian en espejo para la otra mitad.
const ZONAS_CUERPO = [
  // --- delante ---
  ['Cabeza', 'delante', 'b', '<circle cx="60" cy="20" r="13"/>'],
  ['Cuello', 'delante', 'b', '<rect x="54" y="33" width="12" height="9" rx="3"/>'],
  ['Hombro', 'delante', 'par', '<ellipse cx="38" cy="50" rx="10" ry="8"/>'],
  ['Pecho', 'delante', 'b', '<rect x="45" y="43" width="30" height="30" rx="8"/>'],
  ['Abdomen', 'delante', 'b', '<rect x="46" y="74" width="28" height="28" rx="7"/>'],
  ['Brazo', 'delante', 'par', '<rect x="25" y="58" width="12" height="38" rx="6"/>'],
  ['Codo y antebrazo', 'delante', 'par', '<rect x="21" y="97" width="12" height="30" rx="6"/>'],
  ['Mano y muñeca', 'delante', 'par', '<ellipse cx="25" cy="135" rx="6" ry="8"/>'],
  ['Cadera', 'delante', 'par', '<rect x="41" y="103" width="9" height="20" rx="4"/>'],
  ['Ingle', 'delante', 'par', '<rect x="51" y="103" width="8" height="20" rx="4"/>'],
  ['Cuádriceps', 'delante', 'par', '<rect x="42" y="124" width="16" height="50" rx="8"/>'],
  ['Rodilla', 'delante', 'par', '<ellipse cx="50" cy="182" rx="8" ry="7"/>'],
  ['Tibia', 'delante', 'par', '<rect x="44" y="190" width="12" height="42" rx="6"/>'],
  ['Tobillo', 'delante', 'par', '<ellipse cx="50" cy="238" rx="6" ry="5"/>'],
  ['Pie', 'delante', 'par', '<ellipse cx="48" cy="250" rx="9" ry="6"/>'],
  // --- detrás ---
  ['Cervicales', 'detras', 'b', '<rect x="54" y="33" width="12" height="9" rx="3"/>'],
  ['Cabeza', 'detras', 'b', '<circle cx="60" cy="20" r="13"/>'],
  ['Hombro', 'detras', 'par', '<ellipse cx="38" cy="50" rx="10" ry="8"/>'],
  ['Espalda (dorsal)', 'detras', 'b', '<rect x="45" y="43" width="30" height="32" rx="8"/>'],
  ['Lumbar', 'detras', 'b', '<rect x="46" y="76" width="28" height="26" rx="7"/>'],
  ['Brazo', 'detras', 'par', '<rect x="25" y="58" width="12" height="38" rx="6"/>'],
  ['Codo y antebrazo', 'detras', 'par', '<rect x="21" y="97" width="12" height="30" rx="6"/>'],
  ['Mano y muñeca', 'detras', 'par', '<ellipse cx="25" cy="135" rx="6" ry="8"/>'],
  ['Glúteo', 'detras', 'par', '<rect x="42" y="103" width="17" height="22" rx="8"/>'],
  ['Isquiotibiales', 'detras', 'par', '<rect x="42" y="126" width="16" height="48" rx="8"/>'],
  ['Rodilla', 'detras', 'par', '<ellipse cx="50" cy="182" rx="8" ry="7"/>'],
  ['Gemelo', 'detras', 'par', '<rect x="43" y="190" width="14" height="36" rx="7"/>'],
  ['Tendón de Aquiles', 'detras', 'par', '<rect x="46" y="227" width="8" height="14" rx="4"/>'],
  ['Pie', 'detras', 'par', '<ellipse cx="50" cy="250" rx="8" ry="6"/>'],
];

// La zona que ya trae otro nombre en la base de datos (para pintarla en el muñeco)
const ALIAS_ZONA = { aductores: 'Ingle', aductor: 'Ingle', espalda: 'Lumbar', isquios: 'Isquiotibiales', gemelos: 'Gemelo', aquiles: 'Tendón de Aquiles' };

function ladoDe(vista, mitad) {
  // mitad: 'izq' (x < 60 en el dibujo) o 'der'
  if (vista === 'delante') return mitad === 'izq' ? 'derecha' : 'izquierda';
  return mitad === 'izq' ? 'izquierda' : 'derecha';
}

// Pinta el muñeco en "caja". Opciones:
//   alElegir(zona, lado): si se pasa, las zonas se pueden tocar
//   marcada: { zona, lado } para resaltar una lesión
//   pequeno: versión reducida para las tarjetas
function pintarCuerpo(caja, { alElegir = null, marcada = null, pequeno = false } = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  caja.innerHTML = '';
  caja.classList.toggle('pequeno', pequeno);
  const zonaMarcada = marcada ? normalizarZona(marcada.zona) : null;

  for (const vista of ['delante', 'detras']) {
    const figura = document.createElement('figure');
    figura.className = 'vista-cuerpo';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 262');
    svg.setAttribute('role', alElegir ? 'group' : 'img');
    svg.setAttribute('aria-label', vista === 'delante' ? 'Cuerpo de frente' : 'Cuerpo de espaldas');

    for (const [zona, v, tipo, forma] of ZONAS_CUERPO) {
      if (v !== vista) continue;
      const mitades = tipo === 'par' ? ['izq', 'der'] : [null];
      for (const mitad of mitades) {
        const lado = mitad ? ladoDe(vista, mitad) : 'bilateral';
        const g = document.createElementNS(ns, 'g');
        g.innerHTML = forma;
        if (mitad === 'der') g.setAttribute('transform', 'translate(120 0) scale(-1 1)');   // espejo
        g.classList.add('zona');
        g.dataset.zona = zona;
        g.dataset.lado = lado;
        const titulo = document.createElementNS(ns, 'title');
        titulo.textContent = zona + (mitad ? ` (${lado})` : '');
        g.appendChild(titulo);
        const coincide = zonaMarcada && normalizarZona(zona) === zonaMarcada &&
          (marcada.lado === 'bilateral' || lado === 'bilateral' || marcada.lado === lado);
        if (coincide) g.classList.add('marcada');
        if (alElegir) {
          g.setAttribute('tabindex', '0');
          g.setAttribute('role', 'button');
          const elegir = () => {
            caja.querySelectorAll('.zona.marcada').forEach((z) => z.classList.remove('marcada'));
            caja.querySelectorAll(`.zona[data-zona="${CSS.escape(zona)}"][data-lado="${lado}"]`).forEach((z) => z.classList.add('marcada'));
            alElegir(zona, lado);
          };
          g.addEventListener('click', elegir);
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } });
        }
        svg.appendChild(g);
      }
    }
    figura.appendChild(svg);
    if (!pequeno) figura.appendChild(crear('figcaption', null, vista === 'delante' ? 'Delante' : 'Detrás'));
    caja.appendChild(figura);
  }
}

function normalizarZona(z) {
  const t = String(z ?? '').trim().toLowerCase();
  return (ALIAS_ZONA[t] ?? t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Al tocar el muñeco en «Registrar lesión»: rellena la zona y el lado
function elegirZonaLesion(zona, lado) {
  $('lesion-zona').value = zona;
  $('lesion-lado').value = lado;
}

// ---------------------------------------------------------------------
// 2. CATÁLOGO DE READAPTACIÓN DE SERIE
// zonas: en qué lesiones se propone (vacío = sirve para cualquiera)
// ---------------------------------------------------------------------
const CATALOGO_READAPTACION = [
  // Isquiotibiales
  { nombre: 'Puente de isquios a una pierna', zonas: ['Isquiotibiales', 'Glúteo'], material: 'Banco o cajón', explicacion: 'Tumbado boca arriba, talón sobre el banco: subir la cadera con una pierna y bajar despacio.' },
  { nombre: 'Curl nórdico (asistido)', zonas: ['Isquiotibiales'], material: 'Compañero o anclaje, goma', explicacion: 'De rodillas con los tobillos sujetos, dejarse caer hacia delante frenando con los isquios. Fase final de la readaptación.' },
  { nombre: 'Peso muerto rumano a una pierna', zonas: ['Isquiotibiales', 'Glúteo', 'Lumbar'], material: 'Mancuerna o kettlebell', explicacion: 'Inclinar el tronco con la espalda recta mientras la otra pierna se va atrás; volver apretando glúteo.' },
  { nombre: 'Isométrico de isquios en camilla', zonas: ['Isquiotibiales'], material: 'Camilla o banco', explicacion: 'Empujar el talón contra la camilla sin dolor, 30-45 s. Primeros días tras la lesión.' },
  { nombre: 'Carrera progresiva en línea recta', zonas: ['Isquiotibiales', 'Cuádriceps', 'Gemelo'], material: 'Conos', explicacion: 'Rectas de 40-60 m subiendo del 60 % al 90 % de velocidad según tolerancia.' },
  // Cuádriceps y rodilla
  { nombre: 'Isométrico de cuádriceps en pared', zonas: ['Cuádriceps', 'Rodilla'], material: 'Pared', explicacion: 'Sentadilla apoyado en la pared a 60-90°, mantener 30-45 s.' },
  { nombre: 'Extensión de rodilla excéntrica', zonas: ['Cuádriceps', 'Rodilla'], material: 'Máquina o lastre de tobillo', explicacion: 'Subir con las dos piernas y bajar en 4 s con la pierna lesionada.' },
  { nombre: 'Sentadilla búlgara', zonas: ['Cuádriceps', 'Glúteo', 'Rodilla'], material: 'Banco, mancuernas', explicacion: 'Pie de atrás en el banco, bajar la rodilla de atrás hacia el suelo controlando la de delante.' },
  { nombre: 'Step-down lateral', zonas: ['Rodilla', 'Cuádriceps'], material: 'Cajón bajo', explicacion: 'Desde un cajón, bajar el talón de la otra pierna al suelo sin que la rodilla se meta hacia dentro.' },
  { nombre: 'Equilibrio monopodal en superficie inestable', zonas: ['Rodilla', 'Tobillo'], material: 'Bosu o cojín', explicacion: 'A una pierna 30 s; añadir pases de balón o ojos cerrados para hacerlo más difícil.' },
  // Aductores e ingle
  { nombre: 'Copenhagen corto', zonas: ['Ingle', 'Cadera'], material: 'Banco', explicacion: 'Plancha lateral con la rodilla de arriba apoyada en el banco; mantener o subir y bajar la cadera.' },
  { nombre: 'Isométrico de aductores con balón', zonas: ['Ingle'], material: 'Balón', explicacion: 'Tumbado con las rodillas dobladas, apretar el balón entre las rodillas 5-10 s.' },
  { nombre: 'Desplazamientos laterales progresivos', zonas: ['Ingle', 'Cadera', 'Tobillo'], material: 'Conos', explicacion: 'Pasos laterales y cambios de dirección suaves, subiendo la intensidad cada día.' },
  // Gemelo y Aquiles
  { nombre: 'Elevación de talones a una pierna', zonas: ['Gemelo', 'Tendón de Aquiles', 'Tobillo'], material: 'Escalón', explicacion: 'Subir de puntillas con una pierna y bajar despacio por debajo del escalón.' },
  { nombre: 'Elevación de talones sentado (sóleo)', zonas: ['Gemelo', 'Tendón de Aquiles'], material: 'Banco y peso en las rodillas', explicacion: 'Sentado con la rodilla doblada, subir talones con carga.' },
  { nombre: 'Isométrico de gemelo', zonas: ['Gemelo', 'Tendón de Aquiles'], material: 'Pared', explicacion: 'De puntillas a media altura, mantener 30-45 s sin dolor.' },
  { nombre: 'Saltos de comba suaves', zonas: ['Gemelo', 'Tendón de Aquiles', 'Tobillo', 'Pie'], material: 'Comba', explicacion: 'Saltos bajos y rápidos; fase final antes de volver a correr fuerte.' },
  // Tobillo y pie
  { nombre: 'Alfabeto con el tobillo', zonas: ['Tobillo'], material: '—', explicacion: 'Sentado, "escribir" las letras con la punta del pie para recuperar movilidad.' },
  { nombre: 'Movilidad de tobillo en pared', zonas: ['Tobillo', 'Tendón de Aquiles'], material: 'Pared', explicacion: 'Pie a un palmo de la pared, llevar la rodilla a tocarla sin levantar el talón.' },
  { nombre: 'Eversión e inversión con goma', zonas: ['Tobillo', 'Pie'], material: 'Goma elástica', explicacion: 'Girar el pie hacia fuera y hacia dentro contra la goma.' },
  { nombre: 'Agarre con los dedos del pie (toalla)', zonas: ['Pie'], material: 'Toalla', explicacion: 'Arrastrar una toalla con los dedos del pie para fortalecer la planta.' },
  // Cadera, glúteo y lumbar
  { nombre: 'Puente de glúteo', zonas: ['Glúteo', 'Lumbar', 'Cadera', 'Isquiotibiales'], material: '—', explicacion: 'Boca arriba, rodillas dobladas, subir la cadera apretando glúteos y bajar despacio.' },
  { nombre: 'Abducción de cadera con goma', zonas: ['Cadera', 'Glúteo', 'Rodilla'], material: 'Minibanda', explicacion: 'Pasos laterales o apertura de rodillas con la goma por encima de las rodillas.' },
  { nombre: 'Plancha frontal', zonas: ['Lumbar', 'Abdomen', 'Espalda (dorsal)'], material: '—', explicacion: 'Apoyado en antebrazos y puntas, cuerpo recto, 30-45 s.' },
  { nombre: 'Bird-dog (cuadrupedia)', zonas: ['Lumbar', 'Espalda (dorsal)'], material: '—', explicacion: 'A cuatro patas, estirar brazo y pierna contrarios sin mover la espalda.' },
  { nombre: 'Dead bug', zonas: ['Lumbar', 'Abdomen'], material: '—', explicacion: 'Boca arriba, bajar brazo y pierna contrarios manteniendo la zona lumbar pegada al suelo.' },
  // Hombro
  { nombre: 'Rotación externa de hombro con goma', zonas: ['Hombro'], material: 'Goma elástica', explicacion: 'Codo pegado al cuerpo a 90°, abrir el antebrazo hacia fuera contra la goma.' },
  { nombre: 'Elevaciones en Y-T-W', zonas: ['Hombro', 'Espalda (dorsal)'], material: 'Mancuernas ligeras', explicacion: 'Tumbado boca abajo en banco inclinado, levantar los brazos formando Y, T y W.' },
  // Generales
  { nombre: 'Bicicleta estática suave', zonas: [], material: 'Bicicleta', explicacion: 'Mantener la forma sin carga de impacto. 15-30 min a ritmo cómodo.' },
  { nombre: 'Rondos y control de balón sin oposición', zonas: [], material: 'Balón', explicacion: 'Vuelta progresiva al trabajo con balón antes de entrenar con el grupo.' },
];

let catalogoListo = false;
// Añade al catálogo los ejercicios de serie que falten (no toca los que ya hay)
async function prepararCatalogoReadaptacion() {
  if (catalogoListo) return;
  const filas = CATALOGO_READAPTACION.map((e) => ({ nombre_tarea: e.nombre, explicacion: e.explicacion, material: e.material }));
  const { error } = await db.from('tarea_readaptacion').upsert(filas, { onConflict: 'nombre_tarea', ignoreDuplicates: true });
  if (!error) catalogoListo = true;
}

const zonasDeEjercicio = (nombre) => CATALOGO_READAPTACION.find((e) => e.nombre === nombre)?.zonas ?? null;

// ---------------------------------------------------------------------
// 3. LESIONADOS AHORA
// ---------------------------------------------------------------------
const NOMBRES_TIPO_LESION = { muscular: 'Muscular', tendinosa: 'Tendinosa', ligamentosa: 'Ligamentosa', articular: 'Articular', osea: 'Ósea', contusion: 'Contusión', otra: 'Otra' };
const L = { lesiones: [], actual: null, catalogo: [] };

async function cargarLesiones() {
  const idEquipo = estado.equipoActual;
  mensaje('mensaje-lesiones', '');
  prepararCatalogoReadaptacion();   // en segundo plano
  const { data, error } = await db.from('lesion')
    .select('id, dni, fecha_lesion, zona_corporal, lado, tipo, mecanismo, contexto, recaida, observaciones, ' +
            'jugador!inner(nombre_apellidos, dorsal, posicion, id_equipo), ' +
            'se_prescribe(nombre_tarea, series, repeticiones, visible_jugador)')
    .eq('jugador.id_equipo', idEquipo)
    .is('fecha_alta', null)
    .order('fecha_lesion');
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'lesiones') return;
  if (error) return mensaje('mensaje-lesiones', explicarError(error));
  L.lesiones = data;
  pintarLesionados();
}

function pintarLesionados() {
  const caja = $('lista-lesionados');
  caja.innerHTML = '';
  const hoy = fechaISO(new Date());
  const n = L.lesiones.length;
  $('resumen-lesiones').textContent = n ? `${n} ${n === 1 ? 'lesionado' : 'lesionados'}` : '';

  if (!n) {
    const vacio = crear('div', 'tarjeta vacio');
    vacio.append(icono('ti-mood-happy', 'dibujo-vacio'), crear('h3', null, 'Nadie lesionado'));
    caja.appendChild(vacio);
    return;
  }

  for (const l of L.lesiones) {
    const dias = diasEntre(l.fecha_lesion, hoy);
    const t = crear('article', 'tarjeta lesionado' + (dias > DIAS_BAJA_LARGA ? ' larga' : ''));

    const cuerpo = crear('div', 'cuerpo');
    pintarCuerpo(cuerpo, { marcada: { zona: l.zona_corporal, lado: l.lado }, pequeno: true });

    const info = crear('div', 'lesionado-info');
    const cab = crear('div', 'lesionado-cabecera');
    cab.append(crear('span', 'dorsal-lesion', l.jugador.dorsal ?? '–'), crear('h3', null, l.jugador.nombre_apellidos));
    info.appendChild(cab);
    info.appendChild(crear('p', 'lesion-zona', `${l.zona_corporal}${l.lado && l.lado !== 'bilateral' ? ' ' + l.lado : ''}`));
    // Tipo, mecanismo y contexto: solo con pasar el ratón (o en la ficha de la lesión)
    const datos = [NOMBRES_TIPO_LESION[l.tipo], l.mecanismo === 'contacto' ? 'con contacto' : l.mecanismo === 'sin_contacto' ? 'sin contacto' : null,
      l.contexto ? 'en ' + l.contexto : null, l.recaida ? 'recaída' : null, l.observaciones].filter(Boolean).join(' · ');
    if (datos) info.title = datos;
    if (l.recaida) { const r = etiqueta(' Recaída', 'medio'); r.prepend(icono('ti-repeat')); info.appendChild(r); }
    if (l.observaciones) info.appendChild(crear('p', 'suave lesion-datos', l.observaciones));

    const baja = crear('div', 'dias-baja');
    baja.title = 'Desde el ' + aFecha(l.fecha_lesion).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
    baja.append(crear('span', 'dias-num', dias), crear('span', 'dias-texto', dias === 1 ? 'día' : 'días'));
    if (dias > DIAS_BAJA_LARGA) { const e = etiqueta(' Baja larga', 'medio'); e.prepend(icono('ti-hourglass-high')); baja.appendChild(e); }

    const readap = crear('div', 'resumen-readap');
    const p = l.se_prescribe ?? [];
    const tituloReadap = crear('strong', null, p.length ? ` Readaptación · ${p.length} ${p.length === 1 ? 'ejercicio' : 'ejercicios'}` : ' Sin readaptación');
    tituloReadap.prepend(icono('ti-first-aid-kit'));
    readap.appendChild(tituloReadap);
    if (p.length) {
      const ul = crear('ul');
      for (const e of p.slice(0, 3)) {
        ul.appendChild(crear('li', null, e.nombre_tarea + (e.series ? ` · ${e.series}×${e.repeticiones ?? '?'}` : '')));
      }
      if (p.length > 3) ul.appendChild(crear('li', 'suave', `+${p.length - 3}`));
      readap.appendChild(ul);
    }

    const acciones = crear('div', 'acciones-lesion');
    // Verbos claros: aquí es donde se mandan los ejercicios de readaptación
    const bReadap = crear('button', 'boton', p.length ? ' Cambiar ejercicios' : ' Mandar ejercicios');
    bReadap.prepend(icono(p.length ? 'ti-pencil' : 'ti-plus'));
    bReadap.type = 'button';
    bReadap.addEventListener('click', () => abrirReadaptacion(l));
    const bAlta = crear('button', 'boton secundario', ' Dar el alta');
    bAlta.prepend(icono('ti-circle-check'));
    bAlta.type = 'button';
    bAlta.addEventListener('click', () => darAlta(l));
    // Readaptación por fases: motor o a mano, después IA y cambiarlo todo (readaptacion-motor.js)
    const bIA = crear('button', 'boton secundario', ' Readaptación por fases');
    bIA.prepend(icono('ti-stairs-up'));
    bIA.type = 'button';
    bIA.addEventListener('click', () => abrirReadaptacionIA(l));
    acciones.append(bReadap, bIA, bAlta);

    t.append(cuerpo, info, baja, readap, acciones);
    caja.appendChild(t);
  }
}

async function darAlta(l) {
  if (!(await confirmar({ titulo: `¿Dar el alta a ${l.jugador.nombre_apellidos}?`, texto: 'Volverá a estar disponible desde hoy.', boton: 'Dar el alta', icono: 'ti-circle-check', peligro: false }))) return;
  const { error } = await db.from('lesion').update({ fecha_alta: fechaISO(new Date()) }).eq('id', l.id);
  if (error) return avisoFlotante(explicarError(error), 'error');
  avisoFlotante(`${l.jugador.nombre_apellidos}: alta dada`);
  estado.filasEquipo = null;
  await cargarLesiones();
}

// «+ Registrar lesión»: la lista de jugadores sale del estado del equipo
$('boton-nueva-lesion').addEventListener('click', async () => {
  const r = await calcularEstadoEquipo(estado.equipoActual);
  if (r.error) return avisoFlotante(explicarError(r.error), 'error');
  estado.filasEquipo = r.filas;
  abrirRegistrarLesion();
});

// ---------------------------------------------------------------------
// 4. READAPTACIÓN: ejercicios mandados a una lesión
// ---------------------------------------------------------------------
async function abrirReadaptacion(l) {
  L.actual = l;
  $('readap-jugador').textContent = `${l.jugador.nombre_apellidos} · ${l.zona_corporal}${l.lado && l.lado !== 'bilateral' ? ' ' + l.lado : ''}`;
  $('readap-filtro-zona').textContent = 'Para ' + l.zona_corporal.toLowerCase();
  mensaje('mensaje-readap', '');
  $('form-ejercicio').reset();
  document.querySelector('#readap-filtro input[value="zona"]').checked = true;
  await prepararCatalogoReadaptacion();
  const { data, error } = await db.from('tarea_readaptacion').select('nombre_tarea, explicacion, material').order('nombre_tarea');
  if (error) return avisoFlotante(explicarError(error), 'error');
  L.catalogo = data;
  pintarReadaptacion();
  $('dialogo-readaptacion').showModal();
}

async function recargarPrescritos() {
  const { data, error } = await db.from('se_prescribe').select('nombre_tarea, series, repeticiones, visible_jugador').eq('id_lesion', L.actual.id);
  if (error) return mensaje('mensaje-readap', explicarError(error));
  L.actual.se_prescribe = data;
  pintarReadaptacion();
}

function pintarReadaptacion() {
  const l = L.actual;
  const prescritos = l.se_prescribe ?? [];
  const ul = $('readap-prescritos');
  ul.innerHTML = '';
  if (!prescritos.length) ul.appendChild(crear('li', 'suave vacio-prescritos', 'Ninguno todavía'));

  for (const p of prescritos) {
    const li = crear('li', 'prescrito');
    const nombre = crear('div', 'prescrito-nombre');
    nombre.appendChild(crear('strong', null, p.nombre_tarea));
    const def = L.catalogo.find((c) => c.nombre_tarea === p.nombre_tarea);
    if (def?.explicacion) nombre.title = def.explicacion;

    const dosis = crear('div', 'dosis');
    const series = numeroPequeno(p.series, 'Series');
    const reps = numeroPequeno(p.repeticiones, 'Repeticiones');
    const guardarDosis = () => actualizarPrescrito(p, { series: valorNumero(series), repeticiones: valorNumero(reps) });
    series.addEventListener('change', guardarDosis);
    reps.addEventListener('change', guardarDosis);
    dosis.append(series, crear('span', 'por', '×'), reps);

    const ver = crear('label', 'interruptor pequeno');
    const check = crear('input');
    check.type = 'checkbox';
    check.checked = p.visible_jugador;
    check.addEventListener('change', () => actualizarPrescrito(p, { visible_jugador: check.checked }));
    ver.append(check, crear('span', 'pista-interruptor'), icono('ti-eye'), document.createTextNode(' Lo ve'));

    const quitar = crear('button', 'quitar-prescrito');
    quitar.appendChild(icono('ti-trash'));
    quitar.title = 'Quitar';
    quitar.setAttribute('aria-label', 'Quitar ' + p.nombre_tarea);
    quitar.type = 'button';
    quitar.addEventListener('click', async () => {
      const { error } = await db.from('se_prescribe').delete().eq('id_lesion', l.id).eq('nombre_tarea', p.nombre_tarea);
      if (error) return mensaje('mensaje-readap', explicarError(error));
      await recargarPrescritos();
    });

    li.append(nombre, dosis, ver, quitar);
    ul.appendChild(li);
  }
  pintarCatalogoReadap();
}

function numeroPequeno(valor, nombre) {
  const i = crear('input');
  i.type = 'number';
  i.min = '1';
  i.max = '99';
  i.inputMode = 'numeric';
  i.value = valor ?? '';
  i.placeholder = nombre === 'Series' ? 'S' : 'Rep';
  i.setAttribute('aria-label', nombre);
  return i;
}
const valorNumero = (input) => (input.value === '' ? null : Math.max(1, Number(input.value)));

async function actualizarPrescrito(p, cambios) {
  const { error } = await db.from('se_prescribe').update(cambios).eq('id_lesion', L.actual.id).eq('nombre_tarea', p.nombre_tarea);
  if (error) return mensaje('mensaje-readap', explicarError(error));
  Object.assign(p, cambios);
  mensaje('mensaje-readap', 'Guardado', 'ok');
}

function pintarCatalogoReadap() {
  const ul = $('readap-catalogo');
  ul.innerHTML = '';
  const soloZona = document.querySelector('#readap-filtro input:checked').value === 'zona';
  const zona = normalizarZona(L.actual.zona_corporal);
  const yaMandados = new Set((L.actual.se_prescribe ?? []).map((p) => p.nombre_tarea));
  let lista = L.catalogo.filter((c) => !yaMandados.has(c.nombre_tarea));
  if (soloZona) {
    lista = lista.filter((c) => {
      const zonas = zonasDeEjercicio(c.nombre_tarea);
      return zonas === null ? false : !zonas.length || zonas.some((z) => normalizarZona(z) === zona);
    });
  }
  if (!lista.length) {
    ul.appendChild(crear('li', 'suave', soloZona ? 'No hay más para esta zona' : 'Ya están todos'));
    return;
  }
  for (const c of lista) {
    const li = crear('li');
    const b = crear('button', 'ejercicio-catalogo');
    b.type = 'button';
    const texto = crear('span');
    texto.appendChild(crear('strong', null, c.nombre_tarea));
    texto.title = [c.material, c.explicacion].filter((x) => x && x !== '—').join(' · ');
    b.append(texto, crear('span', 'mas', '+'));
    b.addEventListener('click', () => mandarEjercicio(c.nombre_tarea));
    li.appendChild(b);
    ul.appendChild(li);
  }
}
document.querySelectorAll('#readap-filtro input').forEach((i) => i.addEventListener('change', pintarCatalogoReadap));

async function mandarEjercicio(nombre) {
  const { error } = await db.from('se_prescribe').insert({ id_lesion: L.actual.id, nombre_tarea: nombre, series: 3, repeticiones: 10, visible_jugador: true });
  if (error) return mensaje('mensaje-readap', explicarError(error));
  await recargarPrescritos();
  mensaje('mensaje-readap', `Añadido: ${nombre} (3 × 10, lo ve el jugador). Cambia la dosis si hace falta.`, 'ok');
}

$('form-ejercicio').addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = datosFormulario(e.target);
  const { error } = await db.from('tarea_readaptacion').insert({ nombre_tarea: d.nombre_tarea, material: d.material, explicacion: d.explicacion });
  if (error && error.code !== '23505') return mensaje('mensaje-readap', explicarError(error));   // 23505: ya existía
  L.catalogo.push({ nombre_tarea: d.nombre_tarea, material: d.material, explicacion: d.explicacion });
  e.target.reset();
  e.target.closest('details').open = false;
  await mandarEjercicio(d.nombre_tarea);
});

// Al cerrar la readaptación, se actualizan las tarjetas
$('dialogo-readaptacion').addEventListener('close', () => { if (estado.pestana === 'lesiones') pintarLesionados(); });

// ---------------------------------------------------------------------
// 5. WELLNESS DEL EQUIPO (se abre desde Inicio)
// ---------------------------------------------------------------------
const ITEMS_WELLNESS = [['sueno', 'Sueño'], ['fatiga', 'Fatiga'], ['dolor_muscular', 'Dolor'], ['estres', 'Estrés']];
// Icono de cada pregunta del wellness (cuadritos del móvil y su leyenda)
const ICONOS_ITEM_WELLNESS = { sueno: 'ti-moon', fatiga: 'ti-battery-2', dolor_muscular: 'ti-bone', estres: 'ti-brain' };
const nivelItem = (v) => (v == null ? 'nada' : v >= UMBRALES.itemMalo ? 'alto' : v >= 4 ? 'medio' : 'bien');
const nivelHooper = (h) => (h == null ? 'nada' : h >= UMBRALES.hooperAlto ? 'alto' : h >= UMBRALES.hooperMedio ? 'medio' : 'bien');

async function abrirWellness() {
  const filas = estado.filasEquipo ?? [];
  const hoy = new Date();
  const hoyISO = fechaISO(hoy);
  const dias = Array.from({ length: 7 }, (_, n) => fechaISO(sumarDias(hoy, n - 6)));   // de hace 6 días a hoy
  $('wellness-fecha').textContent = hoy.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const caja = $('wellness-contenido');
  caja.innerHTML = '';
  caja.appendChild(crear('p', 'suave', 'Cargando…'));
  $('dialogo-wellness').showModal();

  const dnis = filas.map((f) => f.dni);
  const { data, error } = dnis.length
    ? await db.from('bienestar').select('dni, fecha, sueno, fatiga, dolor_muscular, estres, horas_sueno').in('dni', dnis).gte('fecha', dias[0]).lte('fecha', hoyISO)
    : { data: [], error: null };
  caja.innerHTML = '';
  if (error) return caja.appendChild(crear('p', 'mensaje', explicarError(error)));

  const porJugador = new Map();
  for (const b of data) {
    if (!porJugador.has(b.dni)) porJugador.set(b.dni, new Map());
    porJugador.get(b.dni).set(b.fecha, b);
  }
  const hooperDe = (b) => (b ? b.sueno + b.fatiga + b.dolor_muscular + b.estres : null);

  // Orden: primero los peores de hoy y luego los que faltan (los lesionados también lo rellenan)
  const ordenadas = [...filas].sort((a, b) => {
    const pa = hooperDe(porJugador.get(a.dni)?.get(hoyISO)) == null ? 2 : 1;
    const pb = hooperDe(porJugador.get(b.dni)?.get(hoyISO)) == null ? 2 : 1;
    if (pa !== pb) return pa - pb;
    return (hooperDe(porJugador.get(b.dni)?.get(hoyISO)) ?? 0) - (hooperDe(porJugador.get(a.dni)?.get(hoyISO)) ?? 0);
  });

  const disponibles = filas;
  const faltan = disponibles.filter((f) => !porJugador.get(f.dni)?.get(hoyISO));
  const malos = disponibles.filter((f) => nivelHooper(hooperDe(porJugador.get(f.dni)?.get(hoyISO))) === 'alto');
  const resumen = $('wellness-resumen');
  resumen.innerHTML = '';
  const hechos = crear('span', 'resumen-dato');
  hechos.append(icono('ti-checks'), document.createTextNode(` ${disponibles.length - faltan.length}/${disponibles.length} rellenado`));
  resumen.appendChild(hechos);
  if (malos.length) {
    const m = crear('span', 'resumen-dato alto');
    m.append(icono('ti-mood-sad'), document.createTextNode(` ${malos.length} mal`));
    resumen.appendChild(m);
  }
  // Qué es cada cuadrito (en el móvil no hay cabeceras de columna)
  const ley = crear('span', 'leyenda-iconos solo-movil');
  for (const [k, n] of ITEMS_WELLNESS) {
    const e = crear('span', 'leyenda-icono');
    e.append(icono(ICONOS_ITEM_WELLNESS[k] ?? 'ti-point'), document.createTextNode(' ' + n));
    ley.appendChild(e);
  }
  resumen.appendChild(ley);

  const tabla = crear('table', 'tabla-wellness');
  const cab = crear('tr');
  cab.append(crear('th', null, 'Jugador'));
  for (const [, nombre] of ITEMS_WELLNESS) cab.appendChild(crear('th', 'item-col', nombre));
  cab.append(crear('th', 'item-col', 'Horas'), crear('th', null, 'Hooper'), crear('th', 'semana-col', 'Últimos 7 días'));
  const thead = crear('thead'); thead.appendChild(cab); tabla.appendChild(thead);
  const tbody = crear('tbody');

  for (const f of ordenadas) {
    const tr = crear('tr');
    const hoyB = porJugador.get(f.dni)?.get(hoyISO);
    const tdNombre = crear('td', 'w-nombre');
    tdNombre.appendChild(crear('strong', null, (f.dorsal ? f.dorsal + ' · ' : '') + f.nombre_apellidos));
    if (f.lesion) { const l = icono('ti-first-aid-kit', 'marca-lesion'); l.title = 'Lesionado'; tdNombre.appendChild(l); }
    // En el móvil las 4 respuestas van debajo del nombre
    if (hoyB) {
      // Cuatro cuadritos con icono y color (1 = muy bien, 7 = muy mal)
      const items = crear('span', 'w-items-movil');
      for (const [k, n] of ITEMS_WELLNESS) {
        const c = crear('span', 'w-item ' + nivelItem(hoyB[k]));
        c.title = `${n}: ${hoyB[k]}`;
        c.append(icono(ICONOS_ITEM_WELLNESS[k] ?? 'ti-point'), document.createTextNode(hoyB[k]));
        items.appendChild(c);
      }
      tdNombre.appendChild(items);
    } else {
      const e = etiqueta('', 'medio');
      e.appendChild(icono('ti-alert-circle'));
      e.title = 'Sin rellenar';
      tdNombre.appendChild(e);
    }
    tr.appendChild(tdNombre);

    for (const [k] of ITEMS_WELLNESS) {
      const td = crear('td', 'item-col');
      if (hoyB) td.appendChild(crear('span', 'valor-item ' + nivelItem(hoyB[k]), hoyB[k]));
      tr.appendChild(td);
    }
    tr.appendChild(crear('td', 'item-col', hoyB?.horas_sueno != null ? String(hoyB.horas_sueno).replace('.', ',') : ''));
    const h = hooperDe(hoyB);
    const tdH = crear('td');
    if (h != null) tdH.appendChild(crear('span', 'valor-hooper ' + nivelHooper(h), h));
    tr.appendChild(tdH);

    const tdSemana = crear('td', 'semana-col');
    const tira = crear('span', 'tira-semana');
    for (const d of dias) {
      const hd = hooperDe(porJugador.get(f.dni)?.get(d));
      const cuadro = crear('span', 'dia-w ' + nivelHooper(hd));
      cuadro.title = aFecha(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }) + (hd == null ? ': sin rellenar' : `: Hooper ${hd}`);
      tira.appendChild(cuadro);
    }
    tdSemana.appendChild(tira);
    tr.appendChild(tdSemana);
    tbody.appendChild(tr);
  }
  tabla.appendChild(tbody);
  const envoltorio = crear('div', 'tabla-desplazable');
  envoltorio.appendChild(tabla);
  caja.appendChild(envoltorio);
  if (!filas.length) caja.appendChild(crear('p', 'suave', 'Este equipo no tiene jugadores.'));

  const recordar = $('wellness-recordar');
  recordar.hidden = !faltan.length;
  recordar.href = 'https://wa.me/?text=' + encodeURIComponent(`Buenos días. Recordad rellenar hoy el wellness en Fut-Test. Faltan: ${faltan.map((f) => f.nombre_apellidos).join(', ')}.`);
}
