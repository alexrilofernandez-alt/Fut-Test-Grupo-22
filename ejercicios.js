// =====================================================================
// ejercicios.js · Fut-Test (Grupo 22) · 27/12/2026
// CREAR EJERCICIOS y REPOSITORIO DENTRO DE SESIONES
//
//  · Sesiones → «Repositorio de ejercicios»: todos los ejercicios, para verlos,
//    buscarlos y crear nuevos (sin estar editando ninguna sesión).
//  · «Crear ejercicio» tiene dos caminos:
//      1) CON EL MOTOR: se rellenan unas casillas (tipo, jugadores, espacio,
//         porterías, reglas, series…) y el motor escribe el nombre, la
//         explicación, el material, las etiquetas y dibuja la pizarra.
//      2) A MANO: el entrenador lo escribe todo.
//    Después se puede «Mejorar con IA» (redacta mejor) y siempre se puede
//    cambiar todo a mano antes de guardar.
//  · Los ejercicios que crea alguien solo los ve su equipo (el cuerpo técnico
//    que lleva el mismo equipo). Los de serie los ve todo el mundo.
//    Ojo: esto lo filtra la app; la base de datos no cambia (opción A).
//  · Un ejercicio físico nuevo usa el dibujo de uno parecido: se guarda en
//    sus etiquetas como «dibujo:<nombre del ejercicio>».
// Usa funciones de app.js, pizarra.js, animaciones.js, propuesta.js e ia.js.
// =====================================================================

// ---------------------------------------------------------------------
// 1. QUIÉN VE CADA EJERCICIO (ejercicios privados de cada equipo)
// ---------------------------------------------------------------------
const VIS = { completo: null, staff: new Map() };   // staff: id_equipo -> Set(id_usuario)

async function staffDelEquipo(idEquipo) {
  if (!idEquipo) return new Set();
  if (VIS.staff.has(idEquipo)) return VIS.staff.get(idEquipo);
  const { data } = await db.from('dirige').select('id_usuario').eq('id_equipo', idEquipo);
  const s = new Set((data ?? []).map((f) => f.id_usuario));
  VIS.staff.set(idEquipo, s);
  return s;
}

// ¿Lo puede ver este entrenador con este equipo? De serie (sin dueño), suyo o de su cuerpo técnico
function ejercicioVisible(tipo, nombre, staff) {
  const dueno = estado.infoTarea?.get(tipo + '|' + nombre)?.creado_por;
  if (!dueno) return true;
  if (dueno === estado.usuario?.id) return true;
  return staff.has(dueno);
}

// Quita del catálogo de la app los ejercicios de otros equipos (se guarda el completo
// para comprobar nombres repetidos: en la base de datos el nombre es único)
async function aplicarVisibilidad() {
  if (!estado.catalogo) return;
  if (!VIS.completo || VIS.completo.version !== estado.infoTarea) {
    VIS.completo = { version: estado.infoTarea, sets: {} };
    for (const [t, s] of Object.entries(estado.catalogo)) if (s instanceof Set) VIS.completo.sets[t] = new Set(s);
  }
  const staff = await staffDelEquipo(estado.equipoActual);
  for (const [t, s] of Object.entries(VIS.completo.sets)) {
    estado.catalogo[t] = new Set([...s].filter((n) => ejercicioVisible(t, n, staff)));
  }
}
const nombreOcupado = (tipo, nombre) => {
  const n = normalizar(nombre);
  const todos = VIS.completo?.sets[tipo] ?? estado.catalogo[tipo] ?? new Set();
  return [...todos].some((x) => normalizar(x) === n);
};

// Cada vez que se carga el catálogo o se cambia de equipo, se vuelve a filtrar
const cargarCatalogoOriginal = cargarCatalogo;
cargarCatalogo = async function () {
  await cargarCatalogoOriginal();
  await aplicarVisibilidad();
};
$('select-equipo')?.addEventListener('change', () => setTimeout(aplicarVisibilidad, 300));

// ---------------------------------------------------------------------
// 2. DIBUJO DE UN EJERCICIO FÍSICO NUEVO: el de otro parecido
// ---------------------------------------------------------------------
function aliasDeDibujo(tipo, nombre) {
  const et = estado.infoTarea?.get(tipo + '|' + nombre)?.etiquetas ?? [];
  const e = et.find((x) => String(x).startsWith('dibujo:'));
  return e ? e.slice(7) : null;
}
const munecoOriginal = munecoDe, esquemaOriginal = esquemaDeEjercicio;
munecoDe = function (tipo, nombre) {
  const m = munecoOriginal(tipo, nombre);
  if (m) return m;
  const a = aliasDeDibujo(tipo, nombre);
  return a && a !== nombre ? munecoOriginal(tipo, a) : null;
};
esquemaDeEjercicio = function (tipo, nombre) {
  const e = esquemaOriginal(tipo, nombre);
  if (e) return e;
  const a = aliasDeDibujo(tipo, nombre);
  return a && a !== nombre ? esquemaOriginal(tipo, a) : null;
};
// Las etiquetas «dibujo:…» no se enseñan
const etiquetasVisibles = (et) => (et ?? []).filter((x) => !etiquetaInterna(x));   // sin «dibujo:» ni «uso:»

// ---------------------------------------------------------------------
// 3. REPOSITORIO DENTRO DE SESIONES (sin sesión abierta)
// ---------------------------------------------------------------------
function abrirRepositorioCatalogo() {
  if (!estado.editor || estado.editor.soloRepo) estado.editor = { tareas: [], soloRepo: true };
  abrirRepositorio('principal');
  estado.repoCatalogo = true;
  $('seccion-sesion').hidden = true;
  $('repo-sesion').textContent = 'Sesiones';
  document.querySelector('#seccion-repositorio h2').innerHTML = '<i class="ti ti-books" aria-hidden="true"></i> Repositorio de ejercicios';
  $('seccion-repositorio').classList.add('modo-catalogo');
}
function cerrarRepositorioCatalogo() {
  estado.repoCatalogo = false;
  if (estado.editor?.soloRepo) estado.editor = null;
  $('seccion-repositorio').classList.remove('modo-catalogo');
  document.querySelector('#seccion-repositorio h2').innerHTML = '<i class="ti ti-books" aria-hidden="true"></i> Añadir ejercicio';
  $('seccion-repositorio').hidden = true;
  $('seccion-editor').hidden = true;
  $('seccion-sesion').hidden = false;
  estado.modoSesiones = null;
  cargarSesiones();
  window.scrollTo({ top: 0 });
}
// Al abrir el repositorio desde el editor se vuelve a filtrar (por si cambió el equipo)
const abrirRepositorioOriginal = abrirRepositorio;
abrirRepositorio = function (parte) {
  estado.repoCatalogo = false;
  $('seccion-repositorio').classList.remove('modo-catalogo');
  document.querySelector('#seccion-repositorio h2').innerHTML = '<i class="ti ti-books" aria-hidden="true"></i> Añadir ejercicio';
  aplicarVisibilidad().then(() => { if (!$('seccion-repositorio').hidden) pintarRepositorio(); });
  return abrirRepositorioOriginal(parte);
};
const cerrarRepositorioOriginal = cerrarRepositorio;
cerrarRepositorio = function () {
  if (estado.repoCatalogo) return cerrarRepositorioCatalogo();
  return cerrarRepositorioOriginal();
};
// Los botones del repositorio llaman a la función guardada al cargar app.js: se cambian por las nuevas
for (const id of ['repo-volver', 'repo-hecho']) {
  const viejo = $(id);
  if (!viejo) continue;
  const nuevo = viejo.cloneNode(true);
  viejo.replaceWith(nuevo);
  nuevo.addEventListener('click', () => cerrarRepositorio());
}
// En modo catálogo, «añadir» no hace nada (no hay sesión): se abre la descripción
const anadirDesdeRepoOriginal = anadirDesdeRepo;
anadirDesdeRepo = function (tipo, nombre) {
  if (estado.repoCatalogo) return;
  return anadirDesdeRepoOriginal(tipo, nombre);
};
$('ir-repositorio')?.addEventListener('click', abrirRepositorioCatalogo);

// ---------------------------------------------------------------------
// 4. CREAR EJERCICIO: casillas del motor
// ---------------------------------------------------------------------
const MODALIDADES_CREAR = [
  ['tecnica', 'Técnica', 'ti-ball-football'], ['tactica', 'Táctica', 'ti-chess-knight'], ['juegos', 'Juego o partido', 'ti-soccer-field'],
  ['fuerza', 'Fuerza', 'ti-barbell'], ['salto', 'Salto', 'ti-jump-rope'], ['sprint', 'Velocidad', 'ti-bolt'],
  ['cambio_direccion', 'Cambio de dirección', 'ti-arrows-shuffle'], ['resistencia', 'Resistencia', 'ti-heartbeat']
];
const TIPO_DE_MODALIDAD = { tecnica: 'tecnico_tactica', tactica: 'tecnico_tactica', juegos: 'tecnico_tactica' };

// Formatos de técnica-táctica: nombre, orientación y qué modalidad los enseña
const FORMATOS_TT = {
  rondo:        { nombre: 'Rondo', orientacion: 'tecnica', mod: ['tecnica', 'tactica'], porterias: 'ninguna', at: 5, df: 2, com: 0, por: 0, l: 15, a: 15 },
  rueda:        { nombre: 'Rueda de pases', orientacion: 'tecnica', mod: ['tecnica'], porterias: 'ninguna', at: 8, df: 0, com: 0, por: 0, l: 25, a: 25 },
  conduccion:   { nombre: 'Conducción y regate', orientacion: 'tecnica', mod: ['tecnica'], porterias: 'ninguna', at: 6, df: 0, com: 0, por: 0, l: 25, a: 20 },
  duelo:        { nombre: 'Duelo', orientacion: 'tecnica', mod: ['tecnica', 'juegos'], porterias: '2 mini', at: 1, df: 1, com: 0, por: 0, l: 20, a: 15 },
  finalizacion: { nombre: 'Finalización', orientacion: 'tecnica', mod: ['tecnica', 'tactica'], porterias: '1 grande', at: 2, df: 1, com: 0, por: 1, l: 30, a: 35 },
  posesion:     { nombre: 'Posesión', orientacion: 'tactica', mod: ['tactica'], porterias: 'ninguna', at: 5, df: 5, com: 2, por: 0, l: 35, a: 30 },
  ataque:       { nombre: 'Ataque contra defensa', orientacion: 'tactica', mod: ['tactica'], porterias: '1 grande', at: 6, df: 4, com: 0, por: 1, l: 45, a: 60 },
  transicion:   { nombre: 'Transiciones', orientacion: 'tactica', mod: ['tactica', 'juegos'], porterias: '2 grandes', at: 4, df: 4, com: 0, por: 2, l: 40, a: 30 },
  reducido:     { nombre: 'Juego reducido', orientacion: 'mixta', mod: ['juegos'], porterias: '2 mini', at: 4, df: 4, com: 0, por: 0, l: 30, a: 25 },
  partido:      { nombre: 'Partido condicionado', orientacion: 'mixta', mod: ['juegos'], porterias: '2 grandes', at: 8, df: 8, com: 0, por: 2, l: 70, a: 50 }
};
const PORTERIAS = ['ninguna', '1 grande', '2 grandes', '2 mini', '4 mini'];
const REGLAS_TT = [
  ['un_toque', 'A un toque'], ['dos_toques', 'Máximo dos toques'], ['pases', 'El gol vale tras 5 pases'],
  ['presion', 'Presión tras pérdida (5″)'], ['comodin_toque', 'Comodines a un toque'], ['campo_rival', 'Gol válido con todos en campo rival'],
  ['cabeza', 'Gol de cabeza o volea vale doble'], ['carriles', 'Ocupar los carriles exteriores'], ['tiempo', 'Hay que finalizar en menos de 10″'],
  ['pie_debil', 'Solo con la pierna mala']
];
const OBJETIVOS_TT = ['Conservar el balón', 'Progresar hacia la portería', 'Finalizar', 'Presión y recuperación', 'Transición ataque-defensa',
  'Técnica de pase y control', 'Conducción y regate', 'Juego aéreo', 'Cambio de orientación', 'Desmarque y apoyo'];

// Físicos
const PATRONES_FUERZA = {
  sentadilla: { nombre: 'Sentadilla', zona: 'tren inferior', dibujo: 'Sentadilla', reps: 8, int: '70 % 1RM (RIR 2-3)',
    claves: 'Pies a la anchura de los hombros, espalda neutra y bajar controlado hasta que el muslo quede paralelo al suelo; subir empujando el suelo con todo el pie.' },
  bisagra: { nombre: 'Peso muerto rumano', zona: 'isquiotibiales y glúteo', dibujo: 'Peso muerto rumano', reps: 8, int: 'RIR 2-3',
    claves: 'Rodillas un poco flexionadas, llevar la cadera hacia atrás con la espalda recta y el peso cerca de las piernas; subir apretando el glúteo.' },
  zancada: { nombre: 'Zancada', zona: 'tren inferior unilateral', dibujo: 'Zancada búlgara', reps: 8, int: 'Por pierna (RIR 2)',
    claves: 'Paso largo, tronco recto y rodilla de delante alineada con el pie; bajar hasta casi tocar el suelo con la rodilla de atrás.' },
  puente: { nombre: 'Hip thrust', zona: 'glúteo', dibujo: 'Hip thrust', reps: 10, int: 'RIR 2-3',
    claves: 'Espalda apoyada en el banco, empujar con los talones y subir la cadera hasta alinear tronco y muslos; parar un segundo arriba.' },
  isquios: { nombre: 'Nórdico de isquiotibiales', zona: 'isquiotibiales (excéntrico)', dibujo: 'Nórdico de isquiotibiales', reps: 6, int: 'Bajada lenta (3-4 s)',
    claves: 'De rodillas con los tobillos sujetos, dejarse caer hacia delante lo más despacio posible con el cuerpo recto y frenar con las manos.' },
  aductores: { nombre: 'Copenhague de aductores', zona: 'aductores', dibujo: 'Copenhague de aductores', reps: 8, int: 'Cada lado',
    claves: 'De lado, con la pierna de arriba apoyada en el banco, elevar la cadera hasta alinear el cuerpo y bajar despacio.' },
  gemelo: { nombre: 'Elevación de gemelos', zona: 'gemelo y sóleo', dibujo: 'Elevación de gemelos de pie', reps: 12, int: 'Controlado',
    claves: 'Subir de puntillas lo más alto posible, parar arriba y bajar despacio por debajo del escalón si se puede.' },
  empuje: { nombre: 'Press', zona: 'tren superior (empuje)', dibujo: 'Press de banca', reps: 8, int: 'RIR 2-3',
    claves: 'Escápulas juntas, codos a unos 45° del cuerpo y empujar en línea recta sin despegar la espalda.' },
  tiron: { nombre: 'Remo', zona: 'tren superior (tirón)', dibujo: 'Remo con mancuerna', reps: 10, int: 'RIR 2-3',
    claves: 'Espalda recta, tirar llevando el codo hacia atrás y juntar las escápulas al final del movimiento.' },
  antirrotacion: { nombre: 'Pallof press', zona: 'core (antirrotación)', dibujo: 'Pallof press', reps: 10, int: 'Cada lado, 2″ de pausa',
    claves: 'De lado a la goma o la polea, estirar los brazos al frente sin dejar que el tronco gire.' },
  antiextension: { nombre: 'Plancha', zona: 'core (antiextensión)', dibujo: 'Plancha frontal', reps: null, int: '3 × 30-45 s',
    claves: 'Antebrazos bajo los hombros, cuerpo recto de la cabeza a los talones y abdomen y glúteo apretados.' }
};
const MATERIALES_FUERZA = ['peso corporal', 'barra', 'mancuernas', 'kettlebell', 'banda elástica', 'máquina', 'balón medicinal', 'polea'];
const TIPOS_SALTO = {
  vertical: { nombre: 'Saltos verticales', dibujo: 'Saltos con contramovimiento', claves: 'Bajar rápido, saltar lo más alto posible con ayuda de los brazos y caer suave flexionando rodillas y cadera.' },
  cajon: { nombre: 'Saltos al cajón', dibujo: 'Saltos al cajón', claves: 'Salto máximo para caer arriba del cajón en posición de media sentadilla; bajar andando, no saltando.' },
  reactivo: { nombre: 'Drop jump', dibujo: 'Drop jump', claves: 'Dejarse caer del cajón y rebotar lo más rápido y alto posible, con el menor tiempo de contacto.' },
  horizontal: { nombre: 'Saltos horizontales', dibujo: 'Saltos con contramovimiento', claves: 'Saltar lo más lejos posible con los dos pies y caer estable, aguantando la caída un segundo.' },
  lateral: { nombre: 'Saltos laterales', dibujo: 'Saltos con contramovimiento', claves: 'Saltar de lado por encima de una valla o línea, con contactos cortos y rodillas alineadas con los pies.' },
  unipodal: { nombre: 'Saltos a una pierna', dibujo: 'Saltos con contramovimiento', claves: 'Saltar y caer con la misma pierna, controlando la rodilla (que no se vaya hacia dentro).' }
};
const TIPOS_SPRINT = {
  aceleracion: { nombre: 'Aceleraciones', dibujo: 'Aceleraciones', claves: 'Salida desde parado, tronco inclinado y pasos potentes; máxima intensidad y descanso completo.' },
  lanzado: { nombre: 'Sprint lanzado', dibujo: 'Sprint lanzado', claves: 'Coger velocidad en los primeros metros y correr el tramo marcado a la velocidad máxima.' },
  reactivo: { nombre: 'Salidas reactivas', dibujo: 'Salidas reactivas a la señal', claves: 'Salir a la señal del entrenador (sonido, color o gesto) desde distintas posiciones.' },
  resistido: { nombre: 'Sprint resistido', dibujo: 'Sprint con arrastre de trineo', claves: 'Sprint arrastrando un trineo o con goma; la carga no debe frenar más del 10-20 % la velocidad.' },
  balon: { nombre: 'Sprint con balón', dibujo: 'Sprint con conducción 20 m', claves: 'Sprint en conducción, con toques largos y cabeza levantada.' },
  curva: { nombre: 'Sprint en curva', dibujo: 'Sprint en curva', claves: 'Sprint siguiendo una curva marcada con conos, inclinando el cuerpo hacia dentro.' }
};
const TIPOS_CD = {
  '180': { nombre: 'Cambio de dirección de 180°', dibujo: 'Cambio de dirección 505', claves: 'Sprint, frenada con pasos cortos, giro de 180° bajando el centro de gravedad y salida explosiva.' },
  '90': { nombre: 'Cambio de dirección de 90°', dibujo: 'Cambios de dirección en zigzag', claves: 'Sprint y cambio de 90° apoyando con el pie exterior y empujando hacia la nueva dirección.' },
  '45': { nombre: 'Zigzag a 45°', dibujo: 'Zigzag a 45°', claves: 'Carrera en zigzag entre conos, con apoyos cortos y sin perder velocidad.' },
  reactivo: { nombre: 'Cambio de dirección reactivo', dibujo: 'Cambios de dirección en zigzag', claves: 'Cambiar de dirección según la señal del compañero o del entrenador, sin saber antes hacia dónde.' }
};
const TIPOS_RESIST = {
  '15-15': { nombre: 'Intermitente 15-15', dibujo: 'Intermitente 15-15', int: 'al 90-100 % de la VIFT', claves: '15 segundos de carrera y 15 de pausa; cada jugador corre los metros que le corresponden por su VIFT.' },
  '30-30': { nombre: 'Intermitente 30-30', dibujo: 'Intermitente 30-30', int: 'al 85-95 % de la VIFT', claves: '30 segundos de carrera y 30 de pausa, a ritmo alto y constante.' },
  '10-20': { nombre: 'Intermitente 10-20', dibujo: 'Intermitente 10-20', int: 'al 100-110 % de la VIFT', claves: '10 segundos a ritmo muy alto y 20 de pausa.' },
  '4x4': { nombre: 'HIIT 4 × 4 min', dibujo: 'HIIT 4 × 4 min', int: 'al 90-95 % FCmáx', claves: '4 minutos a ritmo alto (casi sin poder hablar) y 3 minutos de trote suave.' },
  continua: { nombre: 'Carrera continua', dibujo: 'Carrera continua', int: 'al 65-75 % FCmáx', claves: 'Carrera a ritmo cómodo y constante; se puede hablar.' },
  rsa: { nombre: 'Sprint repetido (RSA)', dibujo: 'Sprint repetido (RSA) 6 × 30 m', int: 'máxima intensidad', claves: 'Sprints cortos con muy poca pausa; se mide cuánto se pierde de un sprint a otro.' },
  balon: { nombre: 'Circuito aeróbico con balón', dibujo: 'Circuito aeróbico con balón', int: 'al 80-90 % FCmáx', claves: 'Circuito de conducciones, pases y carreras sin parar.' }
};

const CE = { paso: 'inicio', modalidad: 'juegos', c: {}, borrador: null, origen: null };

function casillasPorDefecto(modalidad) {
  if (TIPO_DE_MODALIDAD[modalidad]) {
    const clave = { tecnica: 'rondo', tactica: 'posesion', juegos: 'reducido' }[modalidad];
    return { ...casillasFormato(clave), descripcion: '' };
  }
  if (modalidad === 'fuerza') return { patron: 'sentadilla', material: 'barra', unilateral: false, series: 3, reps: 8, intensidad: PATRONES_FUERZA.sentadilla.int, descripcion: '' };
  if (modalidad === 'salto') return { clase: 'vertical', series: 3, reps: 6, descripcion: '' };
  if (modalidad === 'sprint') return { clase: 'aceleracion', distancia: 15, reps: 6, descanso: 90, descripcion: '' };
  if (modalidad === 'cambio_direccion') return { clase: '180', reps: 6, descanso: 60, descripcion: '' };
  return { clase: '15-15', minutos: 12, series: 2, descripcion: '' };
}
function casillasFormato(clave) {
  const f = FORMATOS_TT[clave];
  return { formato: clave, at: f.at, df: f.df, com: f.com, por: f.por, porterias: f.porterias, largo: f.l, ancho: f.a,
    reglas: [], objetivo: '', series: 4, minutos: 4, pausa: 2 };
}

// ---------------------------------------------------------------------
// 5. EL MOTOR: de las casillas al ejercicio
// ---------------------------------------------------------------------
function textoJugadores(c) {
  if (c.formato === 'rueda' || c.formato === 'conduccion') return `${c.at} jugadores`;
  let t = c.df ? `${c.at} vs ${c.df}` : `${c.at} jugadores`;
  if (c.com) t += ` + ${c.com}`;
  return t;
}
function motorTT(modalidad, c) {
  const f = FORMATOS_TT[c.formato];
  const reglas = REGLAS_TT.filter(([k]) => c.reglas.includes(k)).map(([, n]) => n);
  const conPorteros = c.por > 0 && !['rondo', 'rueda', 'conduccion', 'posesion'].includes(c.formato);
  // Nombre: formato + jugadores + porterías + la regla principal
  let nombre = `${f.nombre} ${textoJugadores(c)}`;
  if (c.porterias === '2 mini') nombre += ' a miniporterías';
  else if (c.porterias === '4 mini') nombre += ' a cuatro miniporterías';
  else if (conPorteros) nombre += ' con porteros';
  if (c.reglas.includes('un_toque')) nombre += ' a un toque';
  else if (c.reglas.includes('dos_toques')) nombre += ' a dos toques';
  nombre = nombre.replace(/\s+/g, ' ').trim();

  const area = c.largo * c.ancho;
  const totalCampo = c.at + c.df + c.com;
  const m2 = totalCampo ? Math.round(area / totalCampo) : null;
  const frases = [];
  const quien = c.df ? `${c.at} atacantes contra ${c.df} defensores` : `${c.at} jugadores`;
  const comodines = c.com ? `, con ${c.com} comodín${c.com === 1 ? '' : 'es'} que juega${c.com === 1 ? '' : 'n'} con el equipo que tiene el balón` : '';
  const porteros = conPorteros ? ` y ${c.por === 1 ? 'un portero' : 'porteros'}` : '';
  const porterias = { ninguna: '', '1 grande': ' y una portería grande', '2 grandes': ' y dos porterías grandes', '2 mini': ' y dos miniporterías', '4 mini': ' y cuatro miniporterías' }[c.porterias];
  frases.push(`${f.nombre}: ${quien}${comodines}${porteros} en un espacio de ${c.largo} × ${c.ancho} m${porterias}.`);
  const como = {
    rondo: 'Los de fuera se pasan el balón y los del centro intentan robarlo; quien pierde el balón (o el que lleva más tiempo dentro) pasa al centro.',
    rueda: 'Los jugadores se colocan en los conos, pasan y siguen al balón hasta el siguiente cono; se cambia el sentido cada pocos minutos.',
    conduccion: 'Cada jugador conduce entre los conos con cambios de dirección y de ritmo, usando las dos piernas.',
    duelo: c.at > 1 ? 'Los atacantes intentan superar a los defensores y marcar; si los defensores roban, contraatacan.' : 'El atacante intenta superar al defensor y marcar; el defensor, si roba, contraataca.',
    finalizacion: 'Los atacantes combinan y terminan con tiro; el defensor intenta impedirlo y el portero defiende la portería.',
    posesion: 'Gana el equipo que más tiempo mantiene el balón; al robar, el otro equipo pasa a defender.',
    ataque: 'Los atacantes intentan llegar a la portería y marcar; si los defensores roban, pueden marcar en una línea o en miniporterías de contraataque.',
    transicion: 'Al robar el balón hay que atacar rápido la portería contraria; al perderlo, presionar o replegar de inmediato.',
    reducido: 'Partido en espacio reducido: se busca muchas acciones con balón, duelos y finalización.',
    partido: 'Partido con las reglas indicadas, buscando que aparezca el contenido trabajado.'
  }[c.formato];
  frases.push(como);
  if (reglas.length) frases.push('Reglas: ' + reglas.join('; ').toLowerCase() + '.');
  if (c.objetivo) frases.push(`Objetivo: ${c.objetivo.toLowerCase()}.`);
  if (c.descripcion?.trim()) frases.push(c.descripcion.trim().replace(/\.?$/, '.'));
  if (m2) frases.push(`Espacio por jugador: unos ${m2} m² (${m2 < 60 ? 'espacio pequeño: muchas acciones de fuerza, giros y duelos' : m2 < 150 ? 'espacio medio' : 'espacio grande: más carrera y velocidad'}).`);
  frases.push(`Carga orientativa: ${c.series} × ${c.minutos}′ con ${c.pausa}′ de pausa.`);

  const petos = c.df ? (c.com ? 'petos de tres colores' : 'petos de dos colores') : 'petos';
  const mat = ['Balones', petos, 'conos'];
  if (c.porterias.includes('grande')) mat.push(c.porterias === '1 grande' ? 'una portería grande' : 'dos porterías grandes');
  if (c.porterias.includes('mini')) mat.push(c.porterias === '4 mini' ? 'cuatro miniporterías' : 'dos miniporterías');

  const etiquetas = [f.nombre.toLowerCase(), c.objetivo?.toLowerCase(), m2 && m2 < 60 ? 'espacio reducido' : m2 && m2 >= 150 ? 'espacio grande' : null,
    ...reglas.slice(0, 2).map((r) => r.toLowerCase()), conPorteros ? 'con porteros' : null].filter(Boolean).slice(0, 6);
  if (USO_DE_FORMATO[c.formato]) etiquetas.push('uso:' + USO_DE_FORMATO[c.formato]);
  const orientacion = modalidad === 'tecnica' ? 'tecnica' : modalidad === 'tactica' ? 'tactica' : f.orientacion === 'tecnica' && modalidad === 'juegos' ? 'mixta' : f.orientacion;
  return { tipo: 'tecnico_tactica', orientacion, nombre, explicacion: frases.join(' '), material: mat.join(', '), etiquetas, esquema: pizarraMotor(c) };
}

// Pizarra del motor: campo de 100 × 64; la zona ocupa el centro y la cámara se acerca sola (campo 'libre')
function pizarraMotor(c) {
  const E = [];
  const proporcion = Math.min(1.5, Math.max(0.5, c.largo / Math.max(1, c.ancho)));
  const w = Math.min(84, 50 * Math.sqrt(proporcion) + 10), h = Math.min(56, w / proporcion);
  const x0 = 50 - w / 2, y0 = 32 - h / 2;
  const enZona = (fx, fy) => ({ x: +(x0 + fx * w).toFixed(1), y: +(y0 + fy * h).toFixed(1) });
  const jug = (p, eq, n) => E.push({ t: 'jugador', ...p, eq, n });
  const add = (el) => { E.push(el); return el; };
  const flecha = (t, a, b) => add({ t, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  if (!['rueda', 'conduccion'].includes(c.formato)) add({ t: 'zona', x: +x0.toFixed(1), y: +y0.toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1) });

  // Porterías
  const golI = { x: +x0.toFixed(1), y: 32 }, golD = { x: +(x0 + w).toFixed(1), y: 32 };
  if (c.porterias === '1 grande') add({ t: 'porteria', ...golD, rot: 90 });
  if (c.porterias === '2 grandes') { add({ t: 'porteria', ...golI, rot: 90 }); add({ t: 'porteria', ...golD, rot: 90 }); }
  if (c.porterias === '2 mini') { add({ t: 'minip', ...golI, rot: 90 }); add({ t: 'minip', ...golD, rot: 90 }); }
  if (c.porterias === '4 mini') for (const [fx, fy] of [[0, .25], [0, .75], [1, .25], [1, .75]]) add({ t: 'minip', ...enZona(fx, fy), rot: 90 });
  // Porteros
  if (c.por >= 1 && c.porterias.includes('grande')) jug({ x: golD.x - 4, y: 32 }, 'p', 'P');
  if (c.por >= 2 && c.porterias === '2 grandes') jug({ x: golI.x + 4, y: 32 }, 'p', 'P');

  const A = [], B = [];
  if (c.formato === 'rondo') {
    for (let i = 0; i < c.at; i++) { const ang = (i / c.at) * Math.PI * 2 - Math.PI / 2; const p = { x: +(50 + Math.cos(ang) * w / 2).toFixed(1), y: +(32 + Math.sin(ang) * h / 2).toFixed(1) }; A.push(p); jug(p, 'a', i + 1); }
    for (let i = 0; i < c.df; i++) { const p = { x: 50 + (i - (c.df - 1) / 2) * 7, y: 32 + (i % 2 ? 4 : -3) }; B.push(p); jug(p, 'b', i + 1); }
  } else if (c.formato === 'rueda') {
    const esquinas = [[.15, .15], [.85, .15], [.85, .85], [.15, .85]].map(([fx, fy]) => enZona(fx, fy));
    esquinas.forEach((p) => add({ t: 'cono', ...p }));
    for (let i = 0; i < c.at; i++) { const e = esquinas[i % 4]; const p = { x: e.x + (i >= 4 ? 3 : -2), y: e.y + (i >= 4 ? 3 : -2) }; A.push(p); jug(p, 'a', i + 1); }
    for (let i = 0; i < 4; i++) flecha('pase', esquinas[i], esquinas[(i + 1) % 4]);
    add({ t: 'balon', x: esquinas[0].x + 2, y: esquinas[0].y + 1 });
    flecha('carrera', { x: esquinas[0].x, y: esquinas[0].y + 3 }, { x: esquinas[1].x - 3, y: esquinas[1].y + 3 });
    return { v: 1, campo: 'libre', elementos: E };
  } else if (c.formato === 'conduccion') {
    const n = 6;
    const conos = Array.from({ length: n }, (_, i) => enZona(.1 + i * .8 / (n - 1), i % 2 ? .3 : .7));
    conos.forEach((p) => add({ t: 'cono', ...p }));
    jug(enZona(0, .5), 'a', 1);
    add({ t: 'balon', ...enZona(.04, .5) });
    let prev = enZona(.04, .5);
    for (const p of conos) { const q = { x: p.x, y: p.y + (p.y < 32 ? 4 : -4) }; flecha('conduccion', prev, q); prev = q; }
    if (c.df) jug(enZona(.6, .5), 'b', 1);
    return { v: 1, campo: 'libre', elementos: E };
  } else if (['finalizacion', 'ataque'].includes(c.formato)) {
    // Atacan hacia la portería de la derecha: atacantes en el centro, defensores cerca de la portería
    const columna = (n, fx) => Array.from({ length: n }, (_, i) => enZona(fx + (i % 2) * .08, (i + 1) / (n + 1)));
    columna(c.at, .35).forEach((p, i) => { A.push(p); jug(p, 'a', i + 1); });
    columna(c.df, .72).forEach((p, i) => { const q = { x: p.x, y: p.y + 3 }; B.push(q); jug(q, 'b', i + 1); });
  } else {
    // Dos equipos mezclados por todo el espacio: una rejilla para cada uno, desplazadas media casilla
    const rejilla = (n, desfase) => {
      const cols = Math.max(1, Math.round(Math.sqrt(n * proporcion))), filas = Math.ceil(n / cols);
      return Array.from({ length: n }, (_, i) => {
        const k = i % cols, r = Math.floor(i / cols);
        const fx = desfase ? .14 + ((k + .5) / cols) * .72 : .14 + (cols === 1 ? .36 : (k / (cols - 1)) * .72);
        const fy = desfase ? .18 + ((r + .5) / filas) * .64 : .18 + (filas === 1 ? .32 : (r / (filas - 1)) * .64);
        return enZona(Math.min(.9, fx), Math.min(.88, fy));
      });
    };
    rejilla(c.at, 0).forEach((p, i) => { A.push(p); jug(p, 'a', i + 1); });
    rejilla(c.df, .5).forEach((p, i) => { B.push(p); jug(p, 'b', i + 1); });
  }
  // Comodines: en los lados largos
  for (let i = 0; i < c.com; i++) jug(enZona(i % 2 ? 1 : 0, i < 2 ? .5 : .25), 'c', 'C');
  // Balón y acciones: pases entre atacantes, un defensor que presiona y, si hay portería, un tiro
  if (A.length) {
    add({ t: 'balon', x: A[0].x + 2.5, y: A[0].y + .5 });
    // Pases al compañero más cercano que aún no ha tocado el balón (en el rondo, al de al lado)
    const orden = [A[0]];
    const libres = A.slice(1);
    while (libres.length && orden.length < 4) {
      const u = orden[orden.length - 1];
      libres.sort((p, q) => Math.hypot(p.x - u.x, p.y - u.y) - Math.hypot(q.x - u.x, q.y - u.y));
      orden.push(c.formato === 'rondo' ? A[orden.length] : libres.shift());
      if (c.formato === 'rondo') libres.shift();
    }
    for (let i = 0; i < orden.length - 1; i++) flecha('pase', orden[i], orden[i + 1]);
    if (B.length) flecha('carrera', B[0], { x: (B[0].x + orden[0].x) / 2, y: (B[0].y + orden[0].y) / 2 });
    const destino = c.porterias.includes('grande') || c.porterias === '1 grande' ? golD : c.porterias.includes('mini') ? golD : null;
    if (destino && orden.length) flecha('tiro', orden[orden.length - 1], { x: destino.x - 1, y: destino.y });
  }
  return { v: 1, campo: 'libre', elementos: E };
}

function motorFisico(modalidad, c) {
  const tipo = modalidad;
  const desc = c.descripcion?.trim() ? ' ' + c.descripcion.trim().replace(/\.?$/, '.') : '';
  if (tipo === 'fuerza') {
    const p = PATRONES_FUERZA[c.patron];
    let nombre = p.nombre;
    if (c.material !== 'peso corporal' && !['isquios', 'antiextension'].includes(c.patron)) nombre += ` con ${c.material}`;
    if (c.unilateral && !['zancada', 'aductores'].includes(c.patron)) nombre += ' a una pierna';
    const carga = p.reps ? `${c.series} × ${c.reps} · ${c.intensidad}` : `${c.series} series · ${c.intensidad}`;
    return { tipo, nombre, explicacion: `Trabajo de fuerza de ${p.zona}. ${p.claves}${desc} Carga orientativa: ${carga}.`,
      material: c.material === 'peso corporal' ? 'Sin material (peso corporal)' : c.material.charAt(0).toUpperCase() + c.material.slice(1),
      etiquetas: [p.zona, c.unilateral || c.patron === 'zancada' ? 'unilateral' : 'bilateral', c.material, 'dibujo:' + p.dibujo,
        ...(usoDeCasillas('fuerza', c) ? ['uso:' + usoDeCasillas('fuerza', c)] : [])] };
  }
  const tabla = { salto: TIPOS_SALTO, sprint: TIPOS_SPRINT, cambio_direccion: TIPOS_CD, resistencia: TIPOS_RESIST }[tipo];
  const t = tabla[c.clase];
  let nombre = t.nombre, carga = '', material = 'Conos';
  if (tipo === 'salto') { carga = `${c.series} × ${c.reps}`; material = c.clase === 'cajon' || c.clase === 'reactivo' ? 'Cajón' : c.clase === 'lateral' ? 'Vallas bajas' : 'Sin material'; }
  if (tipo === 'sprint') { nombre += ` ${c.distancia} m`; carga = `${c.reps} × ${c.distancia} m · ${c.descanso} s de descanso`; if (c.clase === 'resistido') material = 'Trineo o gomas, conos'; if (c.clase === 'balon') material = 'Balones, conos'; }
  if (tipo === 'cambio_direccion') carga = `${c.reps} repeticiones · ${c.descanso} s de descanso`;
  if (tipo === 'resistencia') { carga = `${c.series} × ${Math.round(c.minutos / Math.max(1, c.series))}′ ${t.int}`; if (c.clase === 'balon') material = 'Balones, conos, picas'; }
  return { tipo, nombre, explicacion: `${t.claves}${desc} Carga orientativa: ${carga}.`, material,
    etiquetas: [{ salto: 'pliometría', sprint: 'velocidad', cambio_direccion: 'cambio de dirección', resistencia: 'resistencia' }[tipo], c.clase, 'dibujo:' + t.dibujo,
      ...(usoDeCasillas(tipo, c) ? ['uso:' + usoDeCasillas(tipo, c)] : [])] };
}

function motorEjercicio() {
  const tt = !!TIPO_DE_MODALIDAD[CE.modalidad];
  const b = tt ? motorTT(CE.modalidad, CE.c) : motorFisico(CE.modalidad, CE.c);
  b.nombre = nombreLibre(b.tipo, b.nombre);
  return b;
}
function nombreLibre(tipo, nombre) {
  let n = nombre.slice(0, 70).trim(), k = 2;
  while (nombreOcupado(tipo, n)) n = `${nombre.slice(0, 64).trim()} (${k++})`;
  return n;
}

// ---------------------------------------------------------------------
// 6. PANTALLA «CREAR EJERCICIO» (ventana por pasos)
// ---------------------------------------------------------------------
function abrirCrearEjercicio(textoInicial = '') {
  CE.paso = 'inicio';
  CE.borrador = null;
  CE.textoInicial = textoInicial;
  mensaje('mensaje-crear-ej', '');
  pintarCrearEjercicio();
  $('dialogo-crear-ejercicio').showModal();
}

function pintarCrearEjercicio() {
  const caja = $('crear-ej-contenido');
  caja.innerHTML = '';
  $('crear-ej-titulo').textContent = { inicio: 'Crear ejercicio', casillas: 'Con el motor', resultado: 'Revisa y guarda', guardado: 'Guardado' }[CE.paso];
  if (CE.paso === 'inicio') return pintarPasoInicio(caja);
  if (CE.paso === 'casillas') return pintarPasoCasillas(caja);
  if (CE.paso === 'resultado') return pintarPasoResultado(caja);
  return pintarPasoGuardado(caja);
}

function pintarPasoInicio(caja) {
  const rejilla = crear('div', 'crear-caminos');
  const camino = (ic, titulo, texto, fn) => {
    const b = crear('button', 'tarjeta camino-sesiones');
    b.type = 'button';
    const i = crear('span', 'camino-icono'); i.appendChild(icono(ic));
    b.append(i, crear('strong', null, titulo), crear('span', 'suave', texto));
    b.addEventListener('click', fn);
    rejilla.appendChild(b);
  };
  camino('ti-settings-automation', 'Con el motor', 'Rellenas unas casillas y la app escribe la explicación, lo clasifica y hace el dibujo', () => {
    CE.paso = 'casillas'; CE.c = casillasPorDefecto(CE.modalidad);
    if (CE.textoInicial) CE.c.descripcion = CE.textoInicial;
    pintarCrearEjercicio();
  });
  camino('ti-pencil', 'A mano', 'Lo escribes tú todo', () => {
    const tipo = TIPO_DE_MODALIDAD[CE.modalidad] ?? CE.modalidad;
    CE.borrador = { tipo, orientacion: 'mixta', nombre: CE.textoInicial || '', explicacion: '', material: '', etiquetas: [], esquema: null };
    CE.origen = 'mano'; CE.paso = 'resultado'; pintarCrearEjercicio();
  });
  caja.appendChild(rejilla);
}

function filaCampo(caja, etiqueta, nodo, ayuda) {
  const l = crear('label', 'campo-crear');
  l.append(crear('span', null, etiqueta), nodo);
  if (ayuda) l.appendChild(crear('small', 'suave', ayuda));
  caja.appendChild(l);
  return nodo;
}
function numero(valor, min, max, alCambiar) {
  const i = document.createElement('input');
  i.type = 'number'; i.min = min; i.max = max; i.value = valor; i.inputMode = 'numeric';
  i.addEventListener('input', () => { if (i.value !== '') alCambiar(Math.min(max, Math.max(min, Number(i.value)))); });
  return i;
}
function selector(opciones, valor, alCambiar) {
  const s = document.createElement('select');
  for (const [v, t] of opciones) s.appendChild(new Option(t, v, false, v === valor));
  s.addEventListener('change', () => alCambiar(s.value));
  return s;
}

function pintarPasoCasillas(caja) {
  // Tipo de ejercicio
  const chips = crear('div', 'propuesta-chips');
  for (const [clave, nombre, ic] of MODALIDADES_CREAR) {
    const b = crear('button', 'chip-boton' + (CE.modalidad === clave ? ' activo' : ''), ' ' + nombre);
    b.type = 'button'; b.prepend(icono(ic));
    b.setAttribute('aria-pressed', String(CE.modalidad === clave));
    b.addEventListener('click', () => { CE.modalidad = clave; const d = CE.c.descripcion; CE.c = casillasPorDefecto(clave); CE.c.descripcion = d; pintarCrearEjercicio(); });
    chips.appendChild(b);
  }
  caja.append(crear('h3', 'crear-sub', 'Tipo de ejercicio'), chips);
  const c = CE.c;
  const rej = crear('div', 'crear-rejilla');
  if (TIPO_DE_MODALIDAD[CE.modalidad]) {
    const formatos = Object.entries(FORMATOS_TT).filter(([, f]) => f.mod.includes(CE.modalidad)).map(([k, f]) => [k, f.nombre]);
    filaCampo(rej, 'Formato', selector(formatos, c.formato, (v) => { const d = c.descripcion, o = c.objetivo; CE.c = { ...casillasFormato(v), descripcion: d, objetivo: o }; pintarCrearEjercicio(); }));
    filaCampo(rej, c.df || !['rueda', 'conduccion'].includes(c.formato) ? 'Atacantes' : 'Jugadores', numero(c.at, 1, 11, (v) => { c.at = v; }));
    if (!['rueda', 'conduccion'].includes(c.formato)) filaCampo(rej, 'Defensores', numero(c.df, 0, 11, (v) => { c.df = v; }));
    if (['rondo', 'posesion', 'reducido', 'partido', 'transicion'].includes(c.formato)) filaCampo(rej, 'Comodines', numero(c.com, 0, 4, (v) => { c.com = v; }));
    if (!['rueda', 'conduccion', 'rondo'].includes(c.formato)) filaCampo(rej, 'Porterías', selector(PORTERIAS.map((p) => [p, p.charAt(0).toUpperCase() + p.slice(1)]), c.porterias, (v) => { c.porterias = v; c.por = v === '2 grandes' ? 2 : v === '1 grande' ? 1 : 0; }));
    filaCampo(rej, 'Largo (m)', numero(c.largo, 5, 105, (v) => { c.largo = v; }));
    filaCampo(rej, 'Ancho (m)', numero(c.ancho, 5, 70, (v) => { c.ancho = v; }));
    filaCampo(rej, 'Series', numero(c.series, 1, 10, (v) => { c.series = v; }));
    filaCampo(rej, 'Minutos por serie', numero(c.minutos, 1, 30, (v) => { c.minutos = v; }));
    filaCampo(rej, 'Pausa (min)', numero(c.pausa, 0, 10, (v) => { c.pausa = v; }));
    filaCampo(rej, 'Objetivo', selector([['', '—'], ...OBJETIVOS_TT.map((o) => [o, o])], c.objetivo, (v) => { c.objetivo = v; }));
    caja.appendChild(rej);
    const reglas = crear('div', 'propuesta-chips');
    for (const [k, n] of REGLAS_TT) {
      const on = c.reglas.includes(k);
      const b = crear('button', 'chip-boton' + (on ? ' activo' : ''), n);
      b.type = 'button'; b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => {
        c.reglas = on ? c.reglas.filter((x) => x !== k) : [...c.reglas.filter((x) => !(k === 'un_toque' && x === 'dos_toques') && !(k === 'dos_toques' && x === 'un_toque')), k];
        pintarCrearEjercicio();
      });
      reglas.appendChild(b);
    }
    caja.append(crear('h3', 'crear-sub', 'Reglas (puedes marcar varias)'), reglas);
  } else {
    const m = CE.modalidad;
    if (m === 'fuerza') {
      filaCampo(rej, 'Movimiento', selector(Object.entries(PATRONES_FUERZA).map(([k, p]) => [k, `${p.nombre} · ${p.zona}`]), c.patron, (v) => { c.patron = v; c.reps = PATRONES_FUERZA[v].reps ?? c.reps; c.intensidad = PATRONES_FUERZA[v].int; pintarCrearEjercicio(); }));
      filaCampo(rej, 'Material', selector(MATERIALES_FUERZA.map((x) => [x, x.charAt(0).toUpperCase() + x.slice(1)]), c.material, (v) => { c.material = v; }));
      const uni = document.createElement('input'); uni.type = 'checkbox'; uni.checked = c.unilateral;
      uni.addEventListener('change', () => { c.unilateral = uni.checked; });
      filaCampo(rej, 'A una pierna', uni);
      filaCampo(rej, 'Series', numero(c.series, 1, 8, (v) => { c.series = v; }));
      if (PATRONES_FUERZA[c.patron].reps) filaCampo(rej, 'Repeticiones', numero(c.reps, 1, 30, (v) => { c.reps = v; }));
      const int = crear('input'); int.value = c.intensidad; int.addEventListener('input', () => { c.intensidad = int.value; });
      filaCampo(rej, 'Intensidad', int, 'Ej.: 70 % 1RM, RIR 2');
    } else {
      const tabla = { salto: TIPOS_SALTO, sprint: TIPOS_SPRINT, cambio_direccion: TIPOS_CD, resistencia: TIPOS_RESIST }[m];
      filaCampo(rej, 'Clase', selector(Object.entries(tabla).map(([k, t]) => [k, t.nombre]), c.clase, (v) => { c.clase = v; }));
      if (m === 'salto') { filaCampo(rej, 'Series', numero(c.series, 1, 8, (v) => { c.series = v; })); filaCampo(rej, 'Repeticiones', numero(c.reps, 1, 20, (v) => { c.reps = v; })); }
      if (m === 'sprint') { filaCampo(rej, 'Distancia (m)', numero(c.distancia, 5, 60, (v) => { c.distancia = v; })); filaCampo(rej, 'Repeticiones', numero(c.reps, 1, 15, (v) => { c.reps = v; })); filaCampo(rej, 'Descanso (s)', numero(c.descanso, 20, 300, (v) => { c.descanso = v; })); }
      if (m === 'cambio_direccion') { filaCampo(rej, 'Repeticiones', numero(c.reps, 1, 15, (v) => { c.reps = v; })); filaCampo(rej, 'Descanso (s)', numero(c.descanso, 20, 180, (v) => { c.descanso = v; })); }
      if (m === 'resistencia') { filaCampo(rej, 'Series', numero(c.series, 1, 8, (v) => { c.series = v; })); filaCampo(rej, 'Minutos en total', numero(c.minutos, 4, 60, (v) => { c.minutos = v; })); }
    }
    caja.appendChild(rej);
  }
  const desc = crear('textarea'); desc.rows = 2; desc.maxLength = 300; desc.value = c.descripcion ?? '';
  desc.placeholder = 'Opcional. Ej.: al robar, los defensores salen en conducción por una línea';
  desc.addEventListener('input', () => { c.descripcion = desc.value; });
  filaCampo(caja, 'Pequeña descripción', desc);

  const acciones = crear('div', 'propuesta-acciones');
  const atras = crear('button', 'boton secundario', ' Atrás'); atras.type = 'button'; atras.prepend(icono('ti-arrow-left'));
  atras.addEventListener('click', () => { CE.paso = 'inicio'; pintarCrearEjercicio(); });
  const hacer = crear('button', 'boton', ' Crear el ejercicio'); hacer.type = 'button'; hacer.id = 'crear-ej-motor'; hacer.prepend(icono('ti-settings-automation'));
  hacer.addEventListener('click', () => { CE.borrador = motorEjercicio(); CE.origen = 'motor'; CE.paso = 'resultado'; pintarCrearEjercicio(); });
  acciones.append(atras, hacer);
  caja.appendChild(acciones);
}

function pintarPasoResultado(caja) {
  const p = CE.borrador;
  const procedencia = { motor: 'Hecho con el motor', ia: 'Mejorado con IA', mano: 'Escrito a mano' }[CE.origen];
  caja.appendChild(crear('p', 'pastilla-estado', procedencia + ' · puedes cambiar lo que quieras'));
  // Dibujo
  const marco = crear('div', 'crear-ia-pizarra');
  if (p.tipo === 'tecnico_tactica' && p.esquema?.elementos?.length) marco.appendChild(dibujarEsquema(p.esquema));
  else if (p.tipo !== 'tecnico_tactica') {
    const alias = (p.etiquetas ?? []).find((x) => x.startsWith('dibujo:'))?.slice(7);
    const anim = alias ? animacionEjercicio(p.tipo, alias) : null;
    if (anim) marco.appendChild(anim); else marco.appendChild(crear('p', 'suave', 'Sin dibujo'));
  } else marco.appendChild(crear('p', 'suave', 'Sin pizarra: la podrás dibujar después de guardarlo.'));
  caja.appendChild(marco);

  const campos = crear('div', 'crear-rejilla una');
  if (CE.origen === 'mano') {
    filaCampo(campos, 'Tipo', selector(Object.entries(TIPOS_TAREA).map(([k, t]) => [k, t.nombre]), p.tipo, (v) => { p.tipo = v; pintarCrearEjercicio(); }));
  }
  if (p.tipo === 'tecnico_tactica') {
    filaCampo(campos, 'Clasificación', selector([['tecnica', 'Técnica'], ['tactica', 'Táctica'], ['mixta', 'Juego o partido']], p.orientacion, (v) => { p.orientacion = v; }));
  } else {
    // Dibujo: el de un ejercicio parecido del mismo tipo
    const conDibujo = [...(estado.catalogo[p.tipo] ?? [])].filter((n) => tieneAnimacion(p.tipo, n) && !aliasDeDibujo(p.tipo, n)).sort((a, b) => a.localeCompare(b, 'es'));
    const actual = (p.etiquetas ?? []).find((x) => x.startsWith('dibujo:'))?.slice(7) ?? '';
    filaCampo(campos, 'Dibujo como', selector([['', 'Sin dibujo'], ...conDibujo.map((n) => [n, n])], actual, (v) => {
      p.etiquetas = (p.etiquetas ?? []).filter((x) => !x.startsWith('dibujo:'));
      if (v) p.etiquetas.push('dibujo:' + v);
      pintarCrearEjercicio();
    }), 'Usa la animación de un ejercicio parecido');
  }
  // Para qué sirve (usos-ejercicio.js): así el motor de sesiones sabe en qué hueco ponerlo
  const usoActual = (p.etiquetas ?? []).find((x) => String(x).startsWith('uso:'))?.slice(4) ?? '';
  filaCampo(campos, 'Sirve para', selector([['', 'Sin decir'], ...(USOS_POR_TIPO[p.tipo] ?? []).map((u) => [u, USOS[u]])], usoActual, (v) => {
    p.etiquetas = (p.etiquetas ?? []).filter((x) => !String(x).startsWith('uso:'));
    if (v) p.etiquetas.push('uso:' + v);
  }), 'El motor lo usará en las sesiones para eso');
  const nombre = crear('input'); nombre.maxLength = 70; nombre.value = p.nombre; nombre.id = 'crear-ej-nombre';
  nombre.addEventListener('input', () => { p.nombre = nombre.value; });
  filaCampo(campos, 'Nombre', nombre);
  const exp = crear('textarea'); exp.rows = 5; exp.value = p.explicacion; exp.id = 'crear-ej-explicacion';
  exp.addEventListener('input', () => { p.explicacion = exp.value; });
  filaCampo(campos, 'Explicación', exp);
  const mat = crear('input'); mat.value = p.material;
  mat.addEventListener('input', () => { p.material = mat.value; });
  filaCampo(campos, 'Material', mat);
  const et = crear('input'); et.value = etiquetasVisibles(p.etiquetas).join(', ');
  et.addEventListener('input', () => {
    const dib = (p.etiquetas ?? []).filter(etiquetaInterna);
    p.etiquetas = [...et.value.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 6), ...dib];
  });
  filaCampo(campos, 'Etiquetas (para buscarlo)', et, 'Separadas por comas');
  caja.appendChild(campos);

  const acciones = crear('div', 'propuesta-acciones');
  const atras = crear('button', 'boton secundario', ' Atrás'); atras.type = 'button'; atras.prepend(icono('ti-arrow-left'));
  atras.addEventListener('click', () => { CE.paso = CE.origen === 'mano' ? 'inicio' : 'casillas'; pintarCrearEjercicio(); });
  acciones.appendChild(atras);
  const ia = crear('button', 'boton secundario solo-ia', ' Mejorar con IA'); ia.type = 'button'; ia.id = 'crear-ej-ia'; ia.prepend(icono('ti-sparkles'));
  ia.addEventListener('click', () => mejorarEjercicioIA(ia));
  acciones.appendChild(ia);
  const guardar = crear('button', 'boton', ' Guardar'); guardar.type = 'button'; guardar.id = 'crear-ej-guardar'; guardar.prepend(icono('ti-device-floppy'));
  guardar.addEventListener('click', () => guardarEjercicioNuevo(guardar));
  acciones.appendChild(guardar);
  caja.appendChild(acciones);
}

async function mejorarEjercicioIA(boton) {
  const p = CE.borrador;
  if (!p.nombre.trim() && !p.explicacion.trim()) return mensaje('mensaje-crear-ej', 'Escribe al menos el nombre o una idea del ejercicio.');
  boton.disabled = true;
  const texto = boton.lastChild.textContent; boton.lastChild.textContent = ' La IA está mejorándolo…';
  mensaje('mensaje-crear-ej', '');
  const casillas = CE.origen === 'mano' ? null : { tipo: CE.modalidad, ...CE.c };
  const descripcion = `Mejora este ejercicio de fútbol. Mantén el tipo (${p.tipo}), el número de jugadores, el espacio, las porterías y las reglas. ` +
    `Redacta una explicación clara y completa (organización, desarrollo, reglas, variantes y consignas del entrenador), un nombre corto y buen material.` +
    (p.tipo === 'tecnico_tactica' ? ' Mejora también la pizarra si hace falta.' : '') +
    ` Borrador: ${JSON.stringify({ nombre: p.nombre, explicacion: p.explicacion, material: p.material, etiquetas: etiquetasVisibles(p.etiquetas), casillas })}`;
  const r = await pedirIA('crear_ejercicio', { descripcion, tipos_validos: [p.tipo], borrador: { ...p, etiquetas: etiquetasVisibles(p.etiquetas) } },
    { sinIA: 'se queda el ejercicio del motor' });
  boton.disabled = false; boton.lastChild.textContent = texto;
  if (!r.ok) return mensaje('mensaje-crear-ej', r.motivo);
  const d = r.datos;
  const dib = (p.etiquetas ?? []).filter(etiquetaInterna);
  CE.borrador = {
    ...p,
    nombre: nombreLibre(p.tipo, String(d.nombre ?? p.nombre).slice(0, 70).trim() || p.nombre),
    explicacion: String(d.explicacion ?? '').trim() || p.explicacion,
    material: String(d.material ?? '').trim() || p.material,
    etiquetas: [...((d.etiquetas ?? []).map((e) => String(e).toLowerCase().trim()).filter(Boolean).slice(0, 6)), ...dib],
    orientacion: ['tecnica', 'tactica', 'mixta'].includes(d.orientacion) ? d.orientacion : p.orientacion,
    esquema: p.tipo === 'tecnico_tactica' ? (limpiarPizarra(d.pizarra) ?? p.esquema) : null
  };
  if (!CE.borrador.etiquetas.length) CE.borrador.etiquetas = p.etiquetas;
  CE.origen = 'ia';
  pintarCrearEjercicio();
}

async function guardarEjercicioNuevo(boton) {
  const p = CE.borrador;
  const nombre = p.nombre.trim();
  if (!nombre) return mensaje('mensaje-crear-ej', 'Ponle un nombre.');
  if (nombreOcupado(p.tipo, nombre)) return mensaje('mensaje-crear-ej', 'Ya hay un ejercicio con ese nombre: cámbialo un poco.');
  boton.disabled = true;
  const fila = { nombre_tarea: nombre, explicacion: p.explicacion.trim() || null, material: p.material.trim() || null,
    etiquetas: p.etiquetas ?? [], creado_por: estado.usuario?.id ?? null };
  if (p.tipo === 'tecnico_tactica') Object.assign(fila, { orientacion: p.orientacion, esquema: p.esquema });
  const { error } = await db.from('tarea_' + p.tipo).insert(fila);
  boton.disabled = false;
  if (error) return mensaje('mensaje-crear-ej', error.code === '23505' ? 'Ya hay un ejercicio con ese nombre: cámbialo un poco.' : explicarError(error));
  // Al catálogo de la app sin recargar
  estado.catalogo[p.tipo]?.add(nombre);
  VIS.completo?.sets[p.tipo]?.add(nombre);
  estado.infoTarea?.set(p.tipo + '|' + nombre, { ...fila });
  if (p.tipo === 'tecnico_tactica') { if (!estado.catalogoTT) estado.catalogoTT = new Map(); estado.catalogoTT.set(nombre, fila); }
  CE.guardado = { tipo: p.tipo, nombre };
  CE.paso = 'guardado';
  pintarCrearEjercicio();
  if (!$('seccion-repositorio').hidden) pintarRepositorio();
}

function pintarPasoGuardado(caja) {
  const { tipo, nombre } = CE.guardado;
  caja.appendChild(crear('p', 'crear-ok', `«${nombre}» está en tu repositorio. Solo lo ve tu cuerpo técnico.`));
  const acciones = crear('div', 'propuesta-acciones');
  if (tipo === 'tecnico_tactica') {
    const dib = crear('button', 'boton secundario', ' Retocar la pizarra'); dib.type = 'button'; dib.prepend(icono('ti-chalkboard'));
    dib.addEventListener('click', () => { $('dialogo-crear-ejercicio').close(); abrirPizarra(nombre); });
    acciones.appendChild(dib);
  }
  if (!estado.repoCatalogo && estado.editor && !estado.editor.soloRepo && !$('seccion-repositorio').hidden) {
    const anadir = crear('button', 'boton', ' Añadir a la sesión'); anadir.type = 'button'; anadir.prepend(icono('ti-plus'));
    anadir.addEventListener('click', () => { anadirDesdeRepo(tipo, nombre); $('dialogo-crear-ejercicio').close(); pintarRepositorio(); });
    acciones.appendChild(anadir);
  }
  const otro = crear('button', 'boton secundario', ' Crear otro'); otro.type = 'button'; otro.prepend(icono('ti-plus'));
  otro.addEventListener('click', () => abrirCrearEjercicio());
  const listo = crear('button', 'boton', ' Listo'); listo.type = 'button'; listo.prepend(icono('ti-check'));
  listo.addEventListener('click', () => { $('dialogo-crear-ejercicio').close(); $('repo-buscar').value = nombre; pintarRepositorio(); });
  acciones.append(otro, listo);
  caja.appendChild(acciones);
}

$('boton-crear-ejercicio')?.addEventListener('click', () => abrirCrearEjercicio($('repo-buscar').value.trim()));
