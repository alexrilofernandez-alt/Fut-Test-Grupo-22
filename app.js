// =====================================================================
// app.js · Fut-Test (Grupo 22)
//
// Cómo está organizado:
//   1. Conexión a Supabase y datos que recuerda la app
//   2. Utilidades (vistas, mensajes, fechas, ventanas)
//   3. Sesión: entrar, salir y ficha del cuerpo técnico
//   4. Equipos y cabecera (nombre del entrenador y del equipo)
//   5. Pestañas
//   6. INICIO: la próxima sesión en grande y las 4 siguientes en pequeño
//   6b. SESIÓN: todo el detalle de un día (se abre al pinchar un día)
//   7. Editor de una sesión (botón «Editar» de la pestaña Sesión)
//   8. PLANTILLA: estado de los jugadores y altas
//   9. PRETEMPORADA DE SERIE: 4 semanas × 4 días (plantilla en pretemporada.js)
//  10. Arranque
// =====================================================================

// ---------------------------------------------------------------------
// 1. CONEXIÓN A SUPABASE
// La librería ya ocupa el nombre global "supabase", por eso el cliente
// se llama "db". La publishable key es pública por diseño.
// ---------------------------------------------------------------------
const db = window.supabase.createClient(
  'https://zvgqkhwbwewmsgueramu.supabase.co',
  'sb_publishable_gveFQF3Uw3biwSR5XVy-oA_lyjIsjJd'
);

const estado = {
  usuario: null,        // cuenta con la sesión iniciada (Supabase Auth)
  nombre: '',           // nombre del miembro del cuerpo técnico
  equipos: [],          // equipos que lleva este usuario
  equipoActual: null,   // id_equipo del equipo seleccionado
  pestana: 'inicio',    // 'inicio', 'sesion' o 'plantilla'
  diaSesion: null,      // día abierto en la pestaña Sesión ("AAAA-MM-DD")
  sesionesDia: [],      // sesiones de ese día, con sus tareas
  proximas: [],         // próximas sesiones (Inicio): la primera en grande
  catalogo: {},         // nombres de tareas de cada catálogo: { fuerza: Set, ... }
  editor: null,         // lo que se está editando en la ventana de un día
  pretemporada: null,   // qué sesiones de la pretemporada de serie se van a crear
  plantilla: 4          // pretemporada elegida: 3, 4 o 5 días
};

// Los 5 tipos de tarea. "campos" son las columnas de su tabla incluye_*.
// Icono de cada tipo de tarea (Tabler Icons)
const ICONOS_TAREA = { fuerza: 'ti-barbell', resistencia: 'ti-heartbeat', salto: 'ti-jump-rope', cambio_direccion: 'ti-arrows-shuffle', sprint: 'ti-bolt',
  tecnico_tactica: 'ti-chess-knight' };
const icono = (nombre, clase = '') => { const i = document.createElement('i'); i.className = `ti ${nombre} ${clase}`.trim(); i.setAttribute('aria-hidden', 'true'); return i; };

const TIPOS_TAREA = {
  fuerza: {
    nombre: 'Fuerza',
    campos: [
      { col: 'series', texto: 'Series', numero: true },
      { col: 'repeticiones', texto: 'Repeticiones', numero: true },
      { col: 'prescripcion_intensidad', texto: 'Intensidad', ejemplo: '70 % 1RM' }
    ]
  },
  resistencia: {
    nombre: 'Resistencia',
    campos: [
      { col: 'tiempo_min', texto: 'Minutos', numero: true },
      { col: 'prescripcion_intensidad', texto: 'Intensidad', ejemplo: '85-90 % FCmáx' }
    ]
  },
  salto: {
    nombre: 'Salto',
    campos: [
      { col: 'series', texto: 'Series', numero: true },
      { col: 'repeticiones', texto: 'Repeticiones', numero: true }
    ]
  },
  cambio_direccion: {
    nombre: 'Cambio de dirección',
    campos: [
      { col: 'repeticiones', texto: 'Repeticiones', numero: true },
      { col: 'descanso_seg', texto: 'Descanso (s)', numero: true }
    ]
  },
  sprint: {
    nombre: 'Sprint',
    campos: [
      { col: 'repeticiones', texto: 'Repeticiones', numero: true },
      { col: 'distancia_m', texto: 'Distancia (m)', numero: true },
      { col: 'carga_kg', texto: 'Carga (kg)', numero: true },
      { col: 'descanso_seg', texto: 'Descanso (s)', numero: true }
    ]
  },
  // Migración 015: técnica y táctica en una sola tabla (con pizarra)
  tecnico_tactica: {
    nombre: 'Técnica-táctica',
    campos: [
      { col: 'tiempo_min', texto: 'Minutos', numero: true },
      { col: 'series', texto: 'Series', numero: true },
      { col: 'repeticiones', texto: 'Repeticiones', numero: true },
      { col: 'jugadores', texto: 'Jugadores', ejemplo: '7 vs 7 + 2 comodines' },
      { col: 'espacio', texto: 'Espacio', ejemplo: '40 × 30 m' },
      { col: 'contenido', texto: 'Contenido', ejemplo: 'Salida de balón' },
      { col: 'observaciones', texto: 'Observaciones', ejemplo: 'Extras, variantes, consignas…' }
    ]
  }
};

const NOMBRES_TIPO_SESION = { entrenamiento: 'Entrenamiento', partido: 'Partido', individual: 'Individual' };
const NOMBRES_ROL = {
  entrenador: 'Entrenador/a', preparador_fisico: 'Preparador/a físico',
  fisioterapeuta: 'Fisioterapeuta', otro: 'Cuerpo técnico'
};

// ---------------------------------------------------------------------
// 2. UTILIDADES
// ---------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

// Enseña una de las vistas principales y oculta las demás
function mostrarVista(nombre) {
  for (const v of ['cargando', 'login', 'perfil', 'app', 'jugador']) {
    $('vista-' + v).hidden = (v !== nombre);
  }
  // Si entra un jugador, toda la app cambia a tonos de verde (ver estilos.css)
  document.body.classList.toggle('modo-jugador', nombre === 'jugador');
  if (nombre !== 'login') document.body.classList.remove('login-jugador');
}

function mensaje(id, texto, tipo = 'error') {
  const el = $(id);
  el.textContent = texto;
  el.className = 'mensaje ' + tipo;
}

// Traduce los errores de Supabase a frases que se entiendan
function explicarError(error) {
  if (!error) return '';
  if (error.code === '23505') {
    if (error.message.includes('email')) return 'Ya hay otra persona con ese email.';
    if (error.message.includes('jugador')) return 'Ya existe un jugador con ese DNI.';
    return 'Ese dato ya existe (¿tarea repetida?).';
  }
  if (error.code === '23514') return 'Algún dato no es válido (revisa que los números sean positivos y el formato de temporada).';
  if (error.code === '23503') return 'No se puede borrar porque tiene otros datos asociados (resultados, lesiones…).';
  if (error.code === '42501') return 'No tienes permiso para hacer esto.';
  if (error.message === 'Invalid login credentials') return 'Email o contraseña incorrectos.';
  if (error.message === 'Email not confirmed') return 'Tienes que confirmar tu email antes de entrar.';
  return 'Error: ' + error.message;
}

// Convierte los datos de un formulario en un objeto. Los campos vacíos
// se guardan como null (vacío) en vez de como texto vacío.
function datosFormulario(form) {
  const datos = {};
  for (const [clave, valor] of new FormData(form)) {
    const limpio = typeof valor === 'string' ? valor.trim() : valor;
    datos[clave] = limpio === '' ? null : limpio;
  }
  return datos;
}

function calcularEdad(fecha) {
  if (!fecha) return null;
  const hoy = new Date();
  const nac = new Date(fecha);
  let edad = hoy.getFullYear() - nac.getFullYear();
  const aunNoCumple = hoy.getMonth() < nac.getMonth() ||
    (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate());
  return aunNoCumple ? edad - 1 : edad;
}

// Fecha en formato "AAAA-MM-DD" usando la hora de aquí (toISOString usa
// la hora de Londres y de madrugada podría dar el día anterior)
function fechaISO(fecha) {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

function sumarDias(fecha, dias) {
  const nueva = new Date(fecha);
  nueva.setDate(nueva.getDate() + dias);
  return nueva;
}

// "AAAA-MM-DD" -> objeto Date (a las 00:00 de aquí)
const aFecha = (iso) => new Date(iso + 'T00:00');

// Días que hay entre dos fechas "AAAA-MM-DD"
function diasEntre(desde, hasta) {
  return Math.round((aFecha(hasta) - aFecha(desde)) / 86400000);
}

// Crea una etiqueta de color (<span class="etiqueta bien">texto</span>)
function etiqueta(texto, color) {
  const span = document.createElement('span');
  span.className = 'etiqueta ' + color;
  span.textContent = texto;
  return span;
}

// Botón ⓘ: la explicación larga queda oculta hasta que se pulsa.
// Devuelve [boton, texto]: el botón va junto al título y el texto debajo.
function info(texto, etiquetaAria = 'Más información') {
  const t = crear('p', 'info-texto', texto);
  t.hidden = true;
  const b = crear('button', 'boton-info');
  b.type = 'button';
  b.setAttribute('aria-label', etiquetaAria);
  b.setAttribute('aria-expanded', 'false');
  b.appendChild(icono('ti-info-circle'));
  b.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    t.hidden = !t.hidden;
    b.setAttribute('aria-expanded', String(!t.hidden));
  });
  return [b, t];
}
// Los botones ⓘ escritos en index.html dicen qué texto abren con data-info="id"
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-info]');
  if (!b) return;
  e.preventDefault();
  const t = document.getElementById(b.dataset.info);
  if (!t) return;
  t.hidden = !t.hidden;
  b.setAttribute('aria-expanded', String(!t.hidden));
});

// Crea un elemento con clase y texto en una línea
function crear(etiquetaHtml, clase, texto) {
  const el = document.createElement(etiquetaHtml);
  if (clase) el.className = clase;
  if (texto != null) el.textContent = texto;   // textContent: nunca se interpreta como código
  return el;
}

// Todos los botones con "data-cerrar" cierran la ventana en la que están
for (const boton of document.querySelectorAll('[data-cerrar]')) {
  boton.addEventListener('click', () => boton.closest('dialog').close());
}

// ---------------------------------------------------------------------
// 3. SESIÓN
// ---------------------------------------------------------------------

// ¿Quién entra? Cuerpo técnico o jugador (solo cambia textos y deja al
// jugador crear su cuenta; qué ve cada uno lo decide su ficha)
const quienEntra = () => document.querySelector('#quien-entra input:checked').value;
let creandoCuenta = false;
function pintarLogin() {
  const jugador = quienEntra() === 'jugador';
  if (!jugador) creandoCuenta = false;
  $('ayuda-staff').hidden = jugador;
  $('ayuda-jugador').hidden = !jugador;
  $('repetir-password').hidden = !creandoCuenta;
  $('form-login').elements.password2.required = creandoCuenta;
  $('boton-login').textContent = creandoCuenta ? 'Crear cuenta' : 'Entrar';
  $('boton-crear-cuenta').textContent = creandoCuenta ? 'Ya tengo cuenta' : 'Crear cuenta';
  document.body.classList.toggle('login-jugador', jugador);   // la pantalla de entrada se pone verde
  mensaje('mensaje-login', '');
}
for (const input of document.querySelectorAll('#quien-entra input')) input.addEventListener('change', pintarLogin);
$('boton-crear-cuenta').addEventListener('click', () => { creandoCuenta = !creandoCuenta; pintarLogin(); });

// Entrar con email y contraseña (o crear la cuenta del jugador)
$('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = $('boton-login');
  mensaje('mensaje-login', '');
  const { email, password, password2 } = datosFormulario(e.target);

  if (creandoCuenta) {
    if (password !== password2) return mensaje('mensaje-login', 'Las dos contraseñas no coinciden.');
    boton.disabled = true;
    const { data, error } = await db.auth.signUp({ email, password });
    boton.disabled = false;
    if (error?.code === 'signup_disabled') {
      return mensaje('mensaje-login', 'Ahora mismo no se pueden crear cuentas desde la app. Pide a tu entrenador que te cree la cuenta con el email de tu ficha; después entra aquí con ese email y la contraseña que te dé.');
    }
    if (error) return mensaje('mensaje-login', explicarError(error));
    if (!data.session) {
      creandoCuenta = false;
      pintarLogin();
      mensaje('mensaje-login', 'Cuenta creada. Te hemos enviado un email para confirmarla: ábrelo y después entra aquí.', 'ok');
    }
    return;   // si no hace falta confirmar, "onAuthStateChange" entra directamente
  }

  boton.disabled = true;
  const { error } = await db.auth.signInWithPassword({ email, password });
  boton.disabled = false;
  if (error) mensaje('mensaje-login', explicarError(error));
  // Si va bien, "onAuthStateChange" (más abajo) se encarga de seguir
});

$('boton-salir').addEventListener('click', () => db.auth.signOut());

// Después de entrar: ¿tiene ya ficha en "cuerpo_tecnico"?
async function alEntrar(usuario) {
  estado.usuario = usuario;
  const { data: ficha, error } = await db
    .from('cuerpo_tecnico')
    .select('nombre_apellidos')
    .eq('id_usuario', usuario.id)
    .maybeSingle();

  if (error) {
    estado.usuario = null;
    mostrarVista('login');
    mensaje('mensaje-login', explicarError(error));
    return;
  }

  if (!ficha) {
    // ¿Es un jugador? (su email está en la tabla "jugador"; las reglas de
    // Supabase solo le dejan ver su propia ficha)
    const { data: jugador } = await db
      .from('jugador')
      .select('dni, nombre_apellidos, fecha_nacimiento, dorsal, posicion, altura_cm, peso_kg, pierna_dominante, id_equipo, equipo(nombre, categoria, temporada)')
      .ilike('email', usuario.email)   // sin distinguir mayúsculas
      .maybeSingle();
    if (jugador) return entrarJugador(jugador);   // está en jugador.js

    if (quienEntra() === 'jugador') {
      estado.usuario = null;
      await db.auth.signOut();
      mensaje('mensaje-login', 'Tu email no está en la ficha de ningún jugador. Pide a tu entrenador que lo ponga en tu ficha (Plantilla) y vuelve a entrar.');
      return;
    }
    // Primera vez del cuerpo técnico: pedimos el nombre para crear su ficha
    mostrarVista('perfil');
    return;
  }

  estado.nombre = ficha.nombre_apellidos;
  pintarUsuario();
  mostrarVista('app');
  await Promise.all([cargarCatalogo(), cargarEquipos()]);
}

// Nombre del entrenador en la cabecera
function pintarUsuario() {
  const partes = estado.nombre.trim().split(/\s+/);
  const hora = new Date().getHours();
  const saludo = hora < 6 ? 'Buenas noches' : hora < 14 ? 'Buenos días' : hora < 21 ? 'Buenas tardes' : 'Buenas noches';
  $('saludo').textContent = `${saludo}, ${partes[0]}`;
  $('avatar').textContent = (partes[0][0] + (partes[1]?.[0] ?? '')).toUpperCase();
  $('avatar').title = estado.nombre;
}

// Crear la ficha del cuerpo técnico (solo la primera vez)
$('form-perfil').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { nombre_apellidos } = datosFormulario(e.target);
  const { error } = await db.from('cuerpo_tecnico').insert({
    id_usuario: estado.usuario.id,
    nombre_apellidos,
    email: estado.usuario.email
  });
  if (error) return mensaje('mensaje-perfil', explicarError(error));
  await alEntrar(estado.usuario);
});

// ---------------------------------------------------------------------
// 4. EQUIPOS Y CABECERA
// ---------------------------------------------------------------------

// Equipos que lleva el usuario (a través de la tabla "dirige")
async function cargarEquipos() {
  const { data, error } = await db
    .from('dirige')
    .select('rol, equipo (id_equipo, nombre, categoria, temporada)')
    .eq('id_usuario', estado.usuario.id);

  if (error) {
    $('datos-equipo').textContent = explicarError(error);
    return;
  }

  estado.equipos = data
    .map((fila) => ({ ...fila.equipo, rol: fila.rol }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  // Rellenar el selector pequeño: los equipos y, al final, «+ Nuevo equipo»
  const select = $('select-equipo');
  select.innerHTML = '';
  for (const eq of estado.equipos) {
    const opcion = document.createElement('option');
    opcion.value = eq.id_equipo;
    opcion.textContent = eq.nombre + (eq.temporada ? ` (${eq.temporada})` : '');
    select.appendChild(opcion);
  }
  const nuevo = document.createElement('option');
  nuevo.value = 'nuevo';
  nuevo.textContent = '+ Nuevo equipo';
  select.appendChild(nuevo);

  const hayEquipos = estado.equipos.length > 0;
  $('selector-equipo').hidden = !hayEquipos;
  $('pestanas').hidden = !hayEquipos;
  $('sin-equipos').hidden = hayEquipos;

  if (!hayEquipos) {
    $('nombre-equipo').textContent = 'Sin equipo';
    $('datos-equipo').textContent = 'Crea tu primer equipo para empezar.';
    $('seccion-inicio').hidden = true;
    $('seccion-plantilla').hidden = true;
    $('seccion-sesion').hidden = true;
    $('seccion-test').hidden = true;
    return;
  }

  // Mantener el equipo que estaba elegido, si sigue existiendo
  const sigue = estado.equipos.some((eq) => eq.id_equipo === estado.equipoActual);
  estado.equipoActual = sigue ? estado.equipoActual : estado.equipos[0].id_equipo;
  select.value = estado.equipoActual;
  pintarEquipo();
  await mostrarPestana(estado.pestana);
}

// Nombre y datos del equipo elegido en la cabecera
function pintarEquipo() {
  const eq = estado.equipos.find((e) => e.id_equipo === estado.equipoActual);
  $('nombre-equipo').textContent = eq.nombre;
  $('datos-equipo').textContent =
    [eq.categoria, eq.temporada, NOMBRES_ROL[eq.rol]].filter(Boolean).join(' · ');
}

$('select-equipo').addEventListener('change', async (e) => {
  // La última opción no es un equipo: abre la ventana para crear uno
  if (e.target.value === 'nuevo') {
    e.target.value = estado.equipoActual;
    abrirNuevoEquipo();
    return;
  }
  estado.equipoActual = Number(e.target.value);
  pintarEquipo();
  if (estado.pestana === 'sesion') estado.diaSesion = null;   // el día abierto era del otro equipo
  await mostrarPestana(estado.pestana === 'sesion' ? 'inicio' : estado.pestana);
});

function abrirNuevoEquipo() {
  $('form-equipo').reset();
  mensaje('mensaje-equipo', '');
  $('dialogo-equipo').showModal();
}
$('boton-primer-equipo').addEventListener('click', abrirNuevoEquipo);

// Crear equipo (y quedar unido a él con tu rol)
$('form-equipo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;
  const { nombre, categoria, temporada, rol } = datosFormulario(e.target);

  // crear_equipo() es una función de Supabase (migración 010) que crea el
  // equipo y te une a él en "dirige" de una sola vez.
  const { data: idEquipo, error } = await db.rpc('crear_equipo', {
    p_nombre: nombre, p_categoria: categoria, p_temporada: temporada, p_rol: rol
  });

  boton.disabled = false;
  if (error) return mensaje('mensaje-equipo', explicarError(error));

  $('dialogo-equipo').close();
  estado.equipoActual = idEquipo;
  await cargarEquipos();
});

// ---------------------------------------------------------------------
// 5. PESTAÑAS
// ---------------------------------------------------------------------
async function mostrarPestana(nombre) {
  estado.pestana = nombre;
  $('vista-app').dataset.pestana = nombre;   // el CSS encoge la cabecera fuera de Inicio
  for (const boton of document.querySelectorAll('#pestanas button[data-pestana]')) {
    boton.classList.toggle('activa', boton.dataset.pestana === nombre);
  }
  $('seccion-inicio').hidden = nombre !== 'inicio';
  $('seccion-sesion').hidden = nombre !== 'sesion';
  $('seccion-editor').hidden = true;
  $('seccion-plantilla').hidden = nombre !== 'plantilla';
  $('seccion-test').hidden = nombre !== 'test';
  $('seccion-lesiones').hidden = nombre !== 'lesiones';
  // Sesiones: si no se ha elegido ningún día, se abre el de hoy
  if (nombre === 'sesion' && !estado.diaSesion) estado.diaSesion = fechaISO(new Date());
  moverIndicador();

  if (nombre === 'inicio') await cargarInicio();
  else if (nombre === 'sesion') await cargarDia();
  else if (nombre === 'test') await cargarTest();      // está en test.js
  else if (nombre === 'lesiones') await cargarLesiones();   // está en lesiones.js
  else await cargarPlantilla();
}

// Vuelve a cargar lo que se está viendo (después de guardar o borrar)
async function refrescar() {
  if (estado.pestana === 'sesion') await cargarDia();
  else if (estado.pestana === 'lesiones') await cargarLesiones();
  else await cargarInicio();
}

for (const boton of document.querySelectorAll('#pestanas button[data-pestana]')) {
  boton.addEventListener('click', () => mostrarPestana(boton.dataset.pestana));
}

// ---------------------------------------------------------------------
// 6. INICIO: LA PRÓXIMA SESIÓN (EN GRANDE) Y LAS 4 SIGUIENTES (EN PEQUEÑO)
// ---------------------------------------------------------------------

// Pide cada sesión junto con sus tareas de las 5 tablas incluye_*
// (Supabase las trae "dentro" de cada sesión gracias a las claves ajenas)
let CONSULTA_SESION = 'id_sesion, fecha, tipo, objetivo, duracion_min, visible_jugadores, ' +
  Object.keys(TIPOS_TAREA).map((t) => `incluye_${t} (*)`).join(', ');

// ¿Existe la columna sesion.hora? (migración 013, ya aplicada)
// Si no existe, el campo «Hora» no sale y todo lo demás funciona igual.
async function comprobarHora() {
  if (estado.hayHora !== undefined) return estado.hayHora;
  const { error } = await db.from('sesion').select('hora').limit(1);
  estado.hayHora = !error;
  if (estado.hayHora) CONSULTA_SESION += ', hora';
  return estado.hayHora;
}

// ¿Pantalla de ordenador grande? (para aprovechar el espacio y no dejar huecos)
const hayEspacio = () => window.matchMedia('(min-width: 1200px) and (min-height: 1000px)').matches;

// Cuántas sesiones se enseñan en Inicio: la próxima (en grande) y 4 más
const SESIONES_EN_INICIO = 5;
const DIAS_BAJA_LARGA = 28;   // lesionados con más días de baja: revisar si pueden volver

// Carga todo lo de Inicio de una vez (varias consultas a la vez)
async function cargarInicio() {
  const idEquipo = estado.equipoActual;
  mensaje('mensaje-semana', '');
  cargarCalendario();   // el calendario del mes se carga a la vez, por su cuenta
  const hoy = new Date();
  const hoyISO = fechaISO(hoy);

  const mananaISO = fechaISO(sumarDias(hoy, 1));
  const [proximas, rango, equipo, resultadosRango, manana] = await Promise.all([
    // Las próximas sesiones, con sus tareas
    db.from('sesion').select(CONSULTA_SESION)
      .eq('id_equipo', idEquipo).gte('fecha', hoyISO)
      .order('fecha').order('id_sesion').limit(SESIONES_EN_INICIO),
    // Sesiones de las 5 semanas de antes y de después (sin tareas): para el
    // próximo partido y el RPE de la última sesión
    db.from('sesion').select('id_sesion, fecha, tipo, objetivo, duracion_min')
      .eq('id_equipo', idEquipo)
      .gte('fecha', fechaISO(sumarDias(hoy, -35))).lte('fecha', fechaISO(sumarDias(hoy, 35)))
      .order('fecha').order('id_sesion'),
    // Estado de cada jugador (lesión, wellness, carga)
    calcularEstadoEquipo(idEquipo),
    // Resultados de test del mismo rango: para marcar los días de test
    db.from('resultado').select('id_sesion, nombre_test, dni, sesion!inner(id_equipo, fecha)')
      .eq('sesion.id_equipo', idEquipo)
      .gte('sesion.fecha', fechaISO(sumarDias(hoy, -35))).lte('sesion.fecha', fechaISO(sumarDias(hoy, 35))),
    // Las sesiones de mañana, con sus tareas (recuadro de debajo del calendario)
    db.from('sesion').select(CONSULTA_SESION).eq('id_equipo', idEquipo).eq('fecha', mananaISO).order('id_sesion')
  ]);

  // Si mientras cargaba se cambió de equipo o de pestaña, no pintamos nada
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'inicio') return;
  const fallo = [proximas, rango, equipo].find((r) => r.error);
  if (fallo) return mensaje('mensaje-semana', explicarError(fallo.error));

  estado.proximas = proximas.data;
  estado.filasEquipo = equipo.filas;
  if (!resultadosRango.error) guardarTestsPorSesion(resultadosRango.data);   // está en test.js

  // RPE de la última sesión ya hecha (antes de hoy): quién lo ha marcado
  const ultima = [...rango.data].reverse().find((s) => s.fecha < hoyISO && s.tipo !== 'individual');
  let rpe = null;
  if (ultima) {
    const { data, error } = await db.from('realiza').select('dni, rpe').eq('id_sesion', ultima.id_sesion);
    if (!error) rpe = { sesion: ultima, filas: data };
  }
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'inicio') return;

  pintarProximaSesion(proximas.data[0]);
  const partido = rango.data.find((s) => s.tipo === 'partido' && s.fecha >= hoyISO);
  pintarProximoPartido(partido);
  pintarIndicadoresHoy(equipo.filas);
  pintarManana(mananaISO, manana.error ? [] : manana.data);
  animarEntrada();
}

// "Hoy", "Mañana" o "En 5 días"
function cuandoEs(dia) {
  const faltan = diasEntre(fechaISO(new Date()), dia);
  if (faltan === 0) return 'Hoy';
  if (faltan === 1) return 'Mañana';
  return `En ${faltan} días`;
}

// Un icono grande por tipo de tarea con cuántas hay (lo usan el entrenador y el jugador)
function fichasTareas(s, alPulsar) {
  const tareas = tareasDeSesion(s);
  const fichas = crear('div', 'fichas-tarea');
  for (const [tipo, info] of Object.entries(TIPOS_TAREA)) {
    const suyas = tareas.filter((t) => t.tipo === tipo);
    if (!suyas.length) continue;
    const b = crear('button', 'ficha-tarea ' + tipo);
    b.type = 'button';
    b.title = suyas.map(resumenTarea).join('\n');
    const circulo = crear('span', 'ficha-icono');
    circulo.appendChild(icono(ICONOS_TAREA[tipo]));
    b.append(circulo, crear('span', 'ficha-nombre', info.nombre), crear('span', 'ficha-num', suyas.length === 1 ? '1 tarea' : `${suyas.length} tareas`));
    b.addEventListener('click', alPulsar);
    fichas.appendChild(b);
  }
  return fichas;
}

// Junta las tareas de las 5 tablas en una sola lista: [{ tipo, nombre_tarea, ... }]
function tareasDeSesion(sesion) {
  const lista = [];
  for (const tipo of Object.keys(TIPOS_TAREA)) {
    for (const fila of sesion['incluye_' + tipo] ?? []) {
      const { id_sesion, ...resto } = fila;
      lista.push({ tipo, ...resto });
    }
  }
  return lista;
}

// Texto corto de una tarea: "Sentadilla · 4×6", "Rondo · 12′", "Sprint · 6×30 m"
function resumenTarea(t) {
  const p = [];
  if (t.series && t.repeticiones) p.push(`${t.series}×${t.repeticiones}`);
  else if (t.repeticiones && t.distancia_m) p.push(`${t.repeticiones}×${t.distancia_m} m`);
  else if (t.repeticiones) p.push(`${t.repeticiones} rep`);
  if (t.tiempo_min) p.push(`${t.tiempo_min}′`);
  if (t.carga_kg) p.push(`${t.carga_kg} kg`);
  return t.nombre_tarea + (p.length ? ' · ' + p.join(' ') : '');
}

// Las tareas de una sesión, agrupadas por tipo.
// plegable = true: cada grupo empieza cerrado y se abre al tocarlo (Inicio).
function tareasAgrupadas(sesion, plegable = false) {
  const caja = document.createDocumentFragment();
  const tareas = tareasDeSesion(sesion);
  for (const [tipo, info] of Object.entries(TIPOS_TAREA)) {
    const deEsteTipo = tareas.filter((t) => t.tipo === tipo);
    if (!deEsteTipo.length) continue;

    const lista = crear('ul', 'lista-detalle');
    for (const t of deEsteTipo) {
      const fila = crear('li');
      fila.append(crear('strong', null, t.nombre_tarea), crear('span', null, detalleTarea(t) || '—'));
      if (tipo === 'tecnico_tactica' && esquemaDe(t.nombre_tarea)) {
        fila.classList.add('con-pizarra');
        fila.appendChild(miniaturaEsquema(t.nombre_tarea, esquemaDe(t.nombre_tarea)));
      }
      lista.appendChild(fila);
    }

    if (plegable) {
      const grupo = crear('details', 'grupo-tareas plegable');
      grupo.open = hayEspacio();   // en pantallas grandes empiezan abiertos para no dejar hueco
      const resumen = crear('summary');
      resumen.append(crear('span', 'punto ' + tipo), crear('span', 'grupo-nombre', info.nombre),
        crear('span', 'grupo-cuenta', `${deEsteTipo.length} ${deEsteTipo.length === 1 ? 'tarea' : 'tareas'}`),
        crear('span', 'grupo-flecha', '⌄'));
      const dentro = crear('div', 'grupo-dentro');
      dentro.appendChild(lista);
      grupo.append(resumen, dentro);
      caja.appendChild(grupo);
    } else {
      const grupo = crear('section', 'grupo-tareas');
      const titulo = crear('h4');
      titulo.append(crear('span', 'punto ' + tipo), document.createTextNode(info.nombre));
      grupo.append(titulo, lista);
      caja.appendChild(grupo);
    }
  }
  return caja;
}

// Líneas de un campo de fútbol (se dibujan al cargar, detrás de la próxima sesión)
const LINEAS_CAMPO = `
<svg class="lineas-campo" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect x="20" y="20" width="560" height="340" rx="4"/>
  <line x1="300" y1="20" x2="300" y2="360"/>
  <circle cx="300" cy="190" r="56"/>
  <circle cx="300" cy="190" r="3" class="punto-campo"/>
  <rect x="20" y="95" width="88" height="190"/>
  <rect x="20" y="145" width="32" height="90"/>
  <path d="M108 150 A 52 52 0 0 1 108 230"/>
  <rect x="492" y="95" width="88" height="190"/>
  <rect x="548" y="145" width="32" height="90"/>
  <path d="M492 150 A 52 52 0 0 0 492 230"/>
</svg>`;

// La sesión de hoy (o la próxima), en grande: cuándo es, título, test si
// los hay, tareas plegadas y dos botones. Lo demás está en «Editar» y en
// la pestaña Sesión.
function pintarProximaSesion(s) {
  const caja = $('proxima-sesion');
  caja.innerHTML = LINEAS_CAMPO;
  caja.classList.toggle('vacia', !s);

  if (!s) {
    caja.append(
      crear('h3', 'proxima-titulo', 'Sin sesiones planificadas'),
      crear('p', 'suave', 'Carga una pretemporada de serie o planifica hoy la primera sesión.')
    );
    const acciones = crear('div', 'proxima-acciones');
    const hoy = crear('button', 'boton', ' Programar sesión');
    hoy.prepend(icono('ti-plus'));
    hoy.type = 'button';
    hoy.addEventListener('click', () => abrirEditor(fechaISO(new Date()), [], null));
    const pre = crear('button', 'boton secundario', ' Pretemporada');
    pre.prepend(icono('ti-calendar-week'));
    pre.type = 'button';
    pre.addEventListener('click', abrirPretemporada);
    acciones.append(hoy, pre);
    caja.appendChild(acciones);
    return;
  }

  const fecha = aFecha(s.fecha);

  // El título es el propio día («Jueves, 3 de diciembre») y debajo los minutos
  const cuando = crear('div', 'proxima-cuando');
  const dia = fecha.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(/^./, (l) => l.toUpperCase());
  cuando.appendChild(crear('span', 'proxima-antes', cuandoEs(s.fecha)));
  cuando.appendChild(crear('span', 'proxima-cuenta', dia));

  // Solo se marca lo que no es un entreno normal
  const etiquetas = crear('div', 'sesion-cabecera');
  if (s.tipo !== 'entrenamiento') etiquetas.appendChild(crear('span', 'tipo ' + s.tipo, NOMBRES_TIPO_SESION[s.tipo] ?? s.tipo));
  if (esSesionDeTest(s)) etiquetas.appendChild(crear('span', 'tipo test', 'Día de test'));

  const titulo = crear('h3', 'proxima-titulo', s.objetivo || 'Sesión sin título');
  const bloqueTest = bloqueTestsSesion(s);

  // Tareas: un icono grande por tipo con cuántas hay (el detalle, al abrir el día)
  const tareas = tareasDeSesion(s);
  const cuerpo = crear('div', 'proxima-tareas');
  if (tareas.length) {
    cuerpo.appendChild(fichasTareas(s, () => abrirSesionDia(s.fecha)));
  } else {
    cuerpo.appendChild(crear('p', 'ayuda', 'Sin ejercicios'));
  }
  // Datos rápidos con iconos
  const datos = crear('div', 'datos-sesion');
  const dato = (ic, texto) => { const d = crear('span'); d.append(icono(ic), document.createTextNode(' ' + texto)); return d; };
  if (s.duracion_min) datos.appendChild(dato('ti-clock', `${s.duracion_min} min`));
  const filas = estado.filasEquipo ?? [];
  if (filas.length) datos.appendChild(dato('ti-users', `${filas.filter((f) => !f.lesion).length} disponibles`));
  datos.appendChild(dato(s.visible_jugadores ? 'ti-eye' : 'ti-eye-off', s.visible_jugadores ? 'La ven los jugadores' : 'Oculta a los jugadores'));

  // Un solo botón: todo lo de la sesión (ejercicios, RPE, editar) está en Sesiones
  const acciones = crear('div', 'proxima-acciones');
  const abrir = crear('button', 'boton', 'Ver sesión ');
  abrir.appendChild(icono('ti-arrow-right'));
  abrir.type = 'button';
  abrir.addEventListener('click', () => abrirSesionDia(s.fecha));
  acciones.append(abrir);

  caja.appendChild(cuando);
  if (etiquetas.children.length) caja.appendChild(etiquetas);
  caja.appendChild(titulo);
  if (bloqueTest) caja.appendChild(bloqueTest);
  caja.append(cuerpo, datos, acciones);
}

// Recuadro «Test de esta sesión»: qué test tiene, cuántos jugadores están
// apuntados y botón para apuntar resultados (null si no es día de test)
function bloqueTestsSesion(s) {
  const tests = testsDeSesion(s);
  if (!tests.length) return null;
  const caja = crear('div', 'bloque-test');
  const cab = crear('div', 'bloque-test-cabecera');
  cab.appendChild(crear('strong', null, tests.length === 1 ? 'Test de esta sesión' : `${tests.length} test en esta sesión`));
  if (s.fecha <= fechaISO(new Date())) {
    const pendiente = tests.find((t) => !t.jugadores) ?? tests[0];
    const apuntar = crear('button', 'boton', 'Apuntar resultados');
    apuntar.type = 'button';
    apuntar.addEventListener('click', () => abrirApuntar(pendiente.nombre, s.id_sesion));
    cab.appendChild(apuntar);
  }
  caja.appendChild(cab);
  const lista = crear('div', 'lista-test-sesion');
  for (const t of tests) {
    const item = crear('span', 'test-sesion ' + (t.jugadores ? 'hecho' : 'pendiente'));
    item.append(crear('strong', null, t.nombre),
      crear('span', null, t.jugadores ? `${t.jugadores} ${t.jugadores === 1 ? 'jugador' : 'jugadores'}` : 'sin resultados'));
    lista.appendChild(item);
  }
  caja.appendChild(lista);
  return caja;
}

// ---------------------------------------------------------------------
// CALENDARIO DEL MES (al lado de la sesión de hoy)
// Cada día con un color: partido, día de test, entreno o descanso.
// Si un día tiene varias cosas, manda el partido, luego el test.
// ---------------------------------------------------------------------
async function cargarCalendario() {
  const idEquipo = estado.equipoActual;
  if (!estado.mesCalendario) {
    const hoy = new Date();
    estado.mesCalendario = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  }
  const mes = estado.mesCalendario;
  const desde = fechaISO(mes);
  const hasta = fechaISO(new Date(mes.getFullYear(), mes.getMonth() + 1, 0));
  $('cal-titulo').textContent = mes.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    .replace(/^./, (l) => l.toUpperCase());

  const [sesiones, resultados] = await Promise.all([
    db.from('sesion').select('id_sesion, fecha, tipo, objetivo')
      .eq('id_equipo', idEquipo).gte('fecha', desde).lte('fecha', hasta),
    db.from('resultado').select('id_sesion, nombre_test, dni, sesion!inner(id_equipo, fecha)')
      .eq('sesion.id_equipo', idEquipo).gte('sesion.fecha', desde).lte('sesion.fecha', hasta)
  ]);
  // Si mientras cargaba se cambió de mes, de equipo o de pestaña, no se pinta
  if (estado.mesCalendario !== mes || estado.equipoActual !== idEquipo || estado.pestana !== 'inicio') return;
  if (sesiones.error) return mensaje('mensaje-semana', explicarError(sesiones.error));
  if (!resultados.error) guardarTestsPorSesion(resultados.data);
  pintarCalendario(mes, sesiones.data);
}

function tipoDeDia(sesionesDelDia) {
  if (!sesionesDelDia.length) return 'descanso';
  if (sesionesDelDia.some((s) => s.tipo === 'partido')) return 'partido';
  if (sesionesDelDia.some(esSesionDeTest)) return 'test';
  return 'entreno';
}
const NOMBRES_DIA = { descanso: 'Descanso', partido: 'Partido', test: 'Día de test', entreno: 'Entreno' };

function pintarCalendario(mes, sesiones) {
  const rejilla = $('cal-rejilla');
  rejilla.innerHTML = '';
  const hoyISO = fechaISO(new Date());
  const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const hueco = (mes.getDay() + 6) % 7;   // días vacíos antes del 1 (la semana empieza en lunes)
  for (let i = 0; i < hueco; i++) rejilla.appendChild(crear('span', 'cal-vacio'));

  for (let d = 1; d <= diasMes; d++) {
    const dia = fechaISO(new Date(mes.getFullYear(), mes.getMonth(), d));
    const delDia = sesiones.filter((s) => s.fecha === dia);
    const tipo = tipoDeDia(delDia);
    const b = crear('button', 'cal-dia ' + tipo, d);
    b.type = 'button';
    if (dia === hoyISO) b.classList.add('hoy');
    if (dia < hoyISO) b.classList.add('pasado');
    const detalle = delDia.map((s) => s.objetivo || NOMBRES_TIPO_SESION[s.tipo]).join(' · ');
    b.title = NOMBRES_DIA[tipo] + (detalle ? ': ' + detalle : '');
    b.setAttribute('aria-label', `${d}, ${b.title}`);
    b.addEventListener('click', () => abrirSesionDia(dia));
    rejilla.appendChild(b);
  }
}

$('cal-anterior').addEventListener('click', () => {
  const m = estado.mesCalendario;
  estado.mesCalendario = new Date(m.getFullYear(), m.getMonth() - 1, 1);
  cargarCalendario();
});
$('cal-siguiente').addEventListener('click', () => {
  const m = estado.mesCalendario;
  estado.mesCalendario = new Date(m.getFullYear(), m.getMonth() + 1, 1);
  cargarCalendario();
});

// Próximo partido: pastilla pequeña debajo del nombre del equipo
function pintarProximoPartido(partido) {
  const caja = $('proximo-partido');
  if (!partido) { caja.hidden = true; return; }
  caja.hidden = false;
  caja.innerHTML = '';
  caja.append(crear('strong', null, partido.fecha === fechaISO(new Date()) ? 'Hoy hay partido' : `Partido ${cuandoEs(partido.fecha).toLowerCase()}`));
  if (partido.objetivo) caja.appendChild(crear('span', null, partido.objetivo));
}

// ---------------------------------------------------------------------
// MAÑANA: lo que hay planificado para mañana (debajo del calendario).
// Si no hay nada, todo el recuadro es un botón para crear la sesión.
// ---------------------------------------------------------------------
function pintarManana(dia, sesiones) {
  const caja = $('panel-manana');
  caja.innerHTML = '';
  const fecha = aFecha(dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  const cab = crear('div', 'manana-cabecera');
  const h = crear('h3', null, ' Mañana');
  h.prepend(icono('ti-calendar-event'));
  cab.append(h, crear('span', 'manana-fecha', fecha));
  caja.appendChild(cab);
  caja.classList.toggle('vacia', !sesiones.length);

  if (!sesiones.length) {
    const crearSesion = crear('button', 'manana-crear');
    crearSesion.type = 'button';
    crearSesion.append(icono('ti-plus'), crear('strong', null, 'Crear sesión'), crear('span', null, 'No hay nada planificado'));
    crearSesion.addEventListener('click', () => abrirEditor(dia, [], null));
    caja.appendChild(crearSesion);
    return;
  }

  for (const s of sesiones) {
    // Un recuadro que se puede pulsar (no un <button>: dentro van las fichas de tareas, que también lo son)
    const b = crear('div', 'manana-sesion');
    b.tabIndex = 0;
    b.setAttribute('role', 'button');
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrirSesionDia(dia); });
    const linea = crear('div', 'manana-linea');
    linea.appendChild(crear('span', 'tipo ' + (esSesionDeTest(s) ? 'test' : s.tipo), esSesionDeTest(s) ? 'Test' : NOMBRES_TIPO_SESION[s.tipo] ?? s.tipo));
    if (s.duracion_min) { const d = crear('span', 'manana-dato'); d.append(icono('ti-clock'), document.createTextNode(` ${s.duracion_min}′`)); linea.appendChild(d); }
    b.append(linea, crear('strong', 'manana-titulo', s.objetivo || 'Sesión sin título'));
    if (tareasDeSesion(s).length) b.appendChild(fichasTareas(s, () => abrirSesionDia(dia)));
    b.addEventListener('click', () => abrirSesionDia(dia));
    caja.appendChild(b);
  }
}

// "Lucas, Adrián, Noel +3": solo el nombre de pila y como mucho tres
function nombresCortos(filas, max = 3) {
  const nombres = filas.map((f) => f.nombre_apellidos.split(' ')[0]);
  return nombres.slice(0, max).join(', ') + (nombres.length > max ? ` +${nombres.length - max}` : '');
}

// Wellness (anillo) y lesionados, arriba a la derecha de Inicio
function pintarIndicadoresHoy(filas) {
  const disponibles = filas;   // los lesionados también rellenan el wellness
  const hechos = disponibles.filter((f) => f.wellness).length;
  const malos = disponibles.filter((f) => f.hooper != null && f.hooper >= UMBRALES.hooperAlto).length;
  const total = disponibles.length;
  const pct = total ? hechos / total : 0;
  const r = 15, circ = 2 * Math.PI * r;

  const w = $('ind-wellness');
  w.innerHTML = `<svg class="anillo" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="${r}" class="anillo-fondo"/>
      <circle cx="18" cy="18" r="${r}" class="anillo-valor${hechos === total && total ? ' completo' : ''}" stroke-dasharray="${(pct * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 18 18)"/>
      <text x="18" y="21" text-anchor="middle">${hechos}/${total}</text></svg>`;
  const tw = crear('span', 'indicador-textos');
  tw.append(crear('strong', null, 'Wellness hoy'),
    crear('span', malos ? 'malo' : null, malos ? `${malos} con valores bajos` : hechos === total && total ? 'Todos lo han rellenado' : `Faltan ${total - hechos}`));
  w.appendChild(tw);
  w.onclick = () => {
    // El wellness de cada jugador está en Plantilla (vista Estado)
    estado.plantilla = { ...(estado.plantilla ?? {}), vista: 'general' };
    mostrarPestana('plantilla');
  };

  const lesionados = filas.filter((f) => f.lesion);
  const l = $('ind-lesiones');
  l.innerHTML = '';
  const circulo = crear('span', 'indicador-icono' + (lesionados.length ? ' rojo' : ''));
  circulo.appendChild(icono(lesionados.length ? 'ti-first-aid-kit' : 'ti-shield-check'));
  const tl = crear('span', 'indicador-textos');
  tl.append(crear('strong', null, lesionados.length ? `${lesionados.length} ${lesionados.length === 1 ? 'lesionado' : 'lesionados'}` : 'Sin lesionados'),
    crear('span', null, lesionados.length ? [...new Set(lesionados.map((f) => f.lesion.zona_corporal))].join(' · ') : 'Plantilla completa'));
  l.append(circulo, tl);
  l.onclick = () => mostrarPestana('lesiones');

  // Carga alta: agudo:crónico por encima del umbral (antes estaba en «Avisos de hoy»)
  const altos = filas.filter((f) => !f.lesion && f.acwr != null && f.acwr > UMBRALES.acwrAlto);
  const c = $('ind-carga');
  c.innerHTML = '';
  const circuloC = crear('span', 'indicador-icono' + (altos.length ? ' rojo' : ''));
  circuloC.appendChild(icono(altos.length ? 'ti-trending-up' : 'ti-activity'));
  const tc = crear('span', 'indicador-textos');
  tc.append(crear('strong', null, altos.length ? `${altos.length} con carga alta` : 'Carga bien'),
    crear('span', null, altos.length ? nombresCortos(altos) : 'Nadie por encima de lo normal'));
  c.append(circuloC, tc);
  c.onclick = () => {
    // Abre Plantilla directamente en la vista Cargas
    estado.plantilla = { ...(estado.plantilla ?? {}), vista: 'cargas' };
    mostrarPestana('plantilla');
  };
}

// Carga de la semana (de lunes a domingo): media de RPE × minutos de los
// jugadores que lo han marcado. Los días con sesión aún sin RPE salen en hueco.
async function cargarCargaSemana(sesionesRango) {
  const idEquipo = estado.equipoActual;
  const hoy = new Date();
  const lunes = sumarDias(hoy, -((hoy.getDay() + 6) % 7));
  const dias = Array.from({ length: 7 }, (_, n) => fechaISO(sumarDias(lunes, n)));
  const semana = sesionesRango.filter((s) => s.fecha >= dias[0] && s.fecha <= dias[6] && s.tipo !== 'individual');
  let filas = [];
  if (semana.length) {
    const { data, error } = await db.from('realiza').select('id_sesion, dni, rpe, minutos').in('id_sesion', semana.map((s) => s.id_sesion));
    if (!error) filas = data;
  }
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'inicio') return;

  const porDia = dias.map((dia) => {
    const ses = semana.filter((s) => s.fecha === dia);
    const porJugador = new Map();
    for (const s of ses) {
      for (const r of filas.filter((x) => x.id_sesion === s.id_sesion && x.rpe != null)) {
        porJugador.set(r.dni, (porJugador.get(r.dni) ?? 0) + r.rpe * (r.minutos ?? s.duracion_min ?? 0));
      }
    }
    const valores = [...porJugador.values()];
    return {
      dia, sesiones: ses,
      carga: valores.length ? Math.round(valores.reduce((a, b) => a + b, 0) / valores.length) : null,
      prevista: ses.reduce((a, s) => a + (s.duracion_min ?? 60) * 5, 0),   // estimación con RPE 5
      partido: ses.some((s) => s.tipo === 'partido'),
    };
  });
  pintarCargaSemana(porDia);
}

function pintarCargaSemana(porDia) {
  const caja = $('carga-semana');
  caja.innerHTML = '';
  const cab = crear('div', 'carga-cabecera');
  const total = porDia.reduce((a, d) => a + (d.carga ?? 0), 0);
  const titulo = crear('h3', null, 'Carga de la semana');
  titulo.title = 'Media de RPE × minutos de los jugadores que han marcado su RPE';
  if (total) titulo.appendChild(crear('span', 'total-carga', ` · ${total.toLocaleString('es-ES')} UA`));
  const leyenda = crear('div', 'leyenda-carga');
  leyenda.innerHTML = '<span><i class="punto entreno"></i>Entreno</span><span><i class="punto partido"></i>Partido</span><span><i class="punto prevista"></i>Sin RPE aún</span>';
  cab.append(titulo, leyenda);
  caja.appendChild(cab);

  const maximo = Math.max(1, ...porDia.map((d) => Math.max(d.carga ?? 0, d.sesiones.length ? d.prevista : 0)));
  const hoyISO = fechaISO(new Date());
  const barras = crear('div', 'barras-carga');
  const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  porDia.forEach((d, n) => {
    const col = crear('button', 'col-carga' + (d.dia === hoyISO ? ' hoy' : ''));
    col.type = 'button';
    const valor = d.carga ?? (d.sesiones.length ? d.prevista : 0);
    const barra = crear('span', 'barra-carga' + (d.carga == null ? (d.sesiones.length ? ' prevista' : ' vacia') : '') + (d.partido ? ' partido' : ''));
    barra.style.setProperty('--alto', Math.max(4, Math.round((valor / maximo) * 100)) + '%');
    col.title = aFecha(d.dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }) + ': ' +
      (d.carga != null ? `${d.carga} UA` : d.sesiones.length ? 'sesión sin RPE todavía' : 'descanso');
    col.append(crear('span', 'valor-carga', d.carga != null ? d.carga : ''), barra, crear('span', 'dia-carga', LETRAS[n]));
    col.addEventListener('click', () => abrirSesionDia(d.dia));
    barras.appendChild(col);
  });
  caja.appendChild(barras);
}

// ---------------------------------------------------------------------
// ANIMACIONES
// Una sola secuencia al abrir la app (foco, marcador y líneas del campo) y
// después solo animaciones que responden a lo que se toca. Si el móvil o el
// ordenador tiene activado «reducir movimiento», no se anima nada.
// ---------------------------------------------------------------------
const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function animarEntrada() {
  // Las cifras cuentan desde 0 cada vez que se pinta Inicio
  for (const el of document.querySelectorAll('[data-contar]')) contarHasta(el, Number(el.dataset.contar));
  // La secuencia grande, solo la primera vez
  if (estado.yaAnimado) { document.body.classList.remove('entrada'); return; }
  estado.yaAnimado = true;
  if (sinMovimiento()) return;
  document.body.classList.add('entrada');
  setTimeout(() => document.body.classList.remove('entrada'), 2600);
}

function contarHasta(el, final) {
  if (sinMovimiento() || !final) { el.textContent = final.toLocaleString('es-ES'); return; }
  const inicio = performance.now();
  const duracion = 900;
  const paso = (ahora) => {
    const t = Math.min(1, (ahora - inicio) / duracion);
    const suave = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(final * suave).toLocaleString('es-ES');
    if (t < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

// Indicador que se desliza por debajo de la pestaña activa
function moverIndicador() {
  const activa = document.querySelector('#pestanas button.activa');
  const indicador = $('indicador-pestana');
  if (!activa || !indicador) return;
  indicador.style.width = activa.offsetWidth + 'px';
  indicador.style.height = activa.offsetHeight + 'px';
  indicador.style.transform = `translate(${activa.offsetLeft}px, ${activa.offsetTop}px)`;
  indicador.classList.add('listo');
}
window.addEventListener('resize', moverIndicador);
document.fonts?.ready.then(moverIndicador);   // al cargar la tipografía cambian los anchos

// Aviso breve abajo ("Sesión duplicada", "Lesión registrada"…)
function avisoFlotante(texto, tipo = 'ok') {
  const el = $('aviso-flotante');
  el.textContent = texto;
  el.className = 'aviso-flotante visible ' + tipo;
  clearTimeout(el.temporizador);
  el.temporizador = setTimeout(() => el.classList.remove('visible'), 2800);
}

// ---------------------------------------------------------------------
// ATAJOS: + Sesión hoy, + Jugador, + Lesión, y Duplicar sesión
// ---------------------------------------------------------------------
$('atajo-sesion')?.addEventListener('click', async () => {
  const hoy = fechaISO(new Date());
  abrirEditor(hoy, [], null);   // sesión nueva para hoy (en la pestaña Sesiones)
});
$('atajo-jugador')?.addEventListener('click', () => $('boton-nuevo-jugador').click());

// Ventanas en varios pasos: enseña el paso n (1, 2...) y marca los puntitos de arriba
function irAPaso(dialogo, n) {
  for (const p of dialogo.querySelectorAll('.paso[data-paso]')) p.hidden = Number(p.dataset.paso) !== n;
  dialogo.querySelectorAll('.pasos li').forEach((li, i) => li.classList.toggle('activo', i < n));
  dialogo.dataset.paso = n;
}

// Nueva lesión: 1) quién, cuándo y dónde  2) detalles (opcionales)
function pasoLesion(n) {
  irAPaso($('dialogo-lesion'), n);
  $('lesion-atras').hidden = n === 1;
  $('lesion-siguiente').hidden = n !== 1;
  $('lesion-guardar').hidden = n === 1;
}
$('lesion-siguiente').addEventListener('click', () => {
  const obligatorios = $('dialogo-lesion').querySelectorAll('.paso[data-paso="1"] [required]');
  for (const campo of obligatorios) if (!campo.reportValidity()) return;
  pasoLesion(2);
});
$('lesion-atras').addEventListener('click', () => pasoLesion(1));

$('atajo-lesion')?.addEventListener('click', () => abrirRegistrarLesion());
function abrirRegistrarLesion() {
  const form = $('form-lesion');
  form.reset();
  mensaje('mensaje-lesion', '');
  $('lesion-fecha').value = fechaISO(new Date());
  const select = $('lesion-jugador');
  select.innerHTML = '';
  const disponibles = (estado.filasEquipo ?? []).filter((f) => !f.lesion);
  if (!disponibles.length) {
    return avisoFlotante('No hay jugadores disponibles en este equipo', 'error');
  }
  for (const f of disponibles) {
    const o = document.createElement('option');
    o.value = f.dni;
    o.textContent = (f.dorsal ? f.dorsal + ' · ' : '') + f.nombre_apellidos;
    select.appendChild(o);
  }
  pintarCuerpo($('cuerpo-lesion'), { alElegir: elegirZonaLesion });   // está en lesiones.js
  pasoLesion(1);
  $('dialogo-lesion').showModal();
}

$('form-lesion').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const boton = form.querySelector('button[type=submit]');
  boton.disabled = true;
  const datos = datosFormulario(form);
  const { error } = await db.from('lesion').insert({
    dni: datos.dni,
    fecha_lesion: datos.fecha_lesion,
    zona_corporal: datos.zona_corporal,
    lado: datos.lado,
    tipo: datos.tipo,
    mecanismo: datos.mecanismo,
    contexto: datos.contexto,
    recaida: form.elements.recaida.checked,
    observaciones: datos.observaciones
  });
  boton.disabled = false;
  if (error) return mensaje('mensaje-lesion', explicarError(error));
  $('dialogo-lesion').close();
  avisoFlotante('Lesión registrada');
  await refrescar();
});

function abrirDuplicar(s) {
  estado.duplicando = s;
  mensaje('mensaje-duplicar', '');
  $('duplicar-origen').textContent = (s.objetivo || 'Sesión') + ', ' +
    aFecha(s.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  $('duplicar-fecha').value = fechaISO(sumarDias(aFecha(s.fecha), 7));   // por defecto, una semana después
  $('dialogo-duplicar').showModal();
}

$('form-duplicar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = estado.duplicando;
  const fecha = $('duplicar-fecha').value;
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;
  try {
    const { data, error } = await db.from('sesion').insert({
      id_equipo: estado.equipoActual, fecha, tipo: s.tipo, objetivo: s.objetivo,
      duracion_min: s.duracion_min, visible_jugadores: s.visible_jugadores
    }).select('id_sesion').single();
    if (error) throw error;
    const peticiones = Object.keys(TIPOS_TAREA)
      .filter((tipo) => (s['incluye_' + tipo] ?? []).length)
      .map((tipo) => db.from('incluye_' + tipo).insert(
        s['incluye_' + tipo].map(({ id_sesion, ...resto }) => ({ ...resto, id_sesion: data.id_sesion }))));
    const fallo = (await Promise.all(peticiones)).find((r) => r.error);
    if (fallo) throw fallo.error;
    $('dialogo-duplicar').close();
    avisoFlotante('Sesión duplicada el ' + aFecha(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }));
    await refrescar();
  } catch (error) {
    mensaje('mensaje-duplicar', explicarError(error));
  } finally {
    boton.disabled = false;
  }
});


// ---------------------------------------------------------------------
// 6b. SESIÓN: TODO EL DETALLE DE UN DÍA
// Al pinchar un día en Inicio aparece la pestaña «Sesión» con todas las
// sesiones de ese día y todas sus tareas. Desde aquí se editan.
// ---------------------------------------------------------------------

function abrirSesionDia(dia) {
  estado.diaSesion = dia;
  return mostrarPestana('sesion');
}

async function cargarDia() {
  const idEquipo = estado.equipoActual;
  const dia = estado.diaSesion;
  mensaje('mensaje-dia', '');
  pintarCabeceraDia();
  await comprobarHora();

  const { data, error } = await db
    .from('sesion')
    .select(CONSULTA_SESION)
    .eq('id_equipo', idEquipo)
    .eq('fecha', dia)
    .order('id_sesion');

  // Si mientras cargaba se cambió de día, de equipo o de pestaña, no pintamos nada
  if (estado.diaSesion !== dia || estado.equipoActual !== idEquipo || estado.pestana !== 'sesion') return;
  if (error) return mensaje('mensaje-dia', explicarError(error));

  estado.sesionesDia = data;
  // Lesionados de ese día y su readaptación (para enseñarla debajo de la sesión)
  estado.readapDia = [];
  {
    const { data: les, error: errLes } = await db.from('lesion')
      .select('id, fecha_lesion, fecha_alta, zona_corporal, lado, jugador!inner(nombre_apellidos, dorsal, id_equipo), ' +
              'se_prescribe(nombre_tarea, series, repeticiones, visible_jugador)')
      .eq('jugador.id_equipo', idEquipo)
      .lte('fecha_lesion', dia)
      .or(`fecha_alta.is.null,fecha_alta.gt.${dia}`)
      .order('fecha_lesion');
    if (!errLes) estado.readapDia = les;
    if (estado.diaSesion !== dia || estado.pestana !== 'sesion') return;
  }
  // Resultados de test (para marcar el día de test) y RPE de cada sesión del día
  estado.rpeDia = { jugadores: [], filas: [] };
  if (data.length) {
    const ids = data.map((s) => s.id_sesion);
    const [res, rpe, jug] = await Promise.all([
      db.from('resultado').select('id_sesion, nombre_test, dni').in('id_sesion', ids),
      db.from('realiza').select('id_sesion, dni, rpe, minutos').in('id_sesion', ids),
      db.from('jugador').select('dni, nombre_apellidos, dorsal').eq('id_equipo', idEquipo).order('dorsal')
    ]);
    if (!res.error) guardarTestsPorSesion(res.data);
    estado.rpeDia = { jugadores: jug.data ?? [], filas: rpe.data ?? [] };
    if (estado.diaSesion !== dia || estado.pestana !== 'sesion') return;
  }
  pintarDia();
}

// Título del día y nombre corto en la pestaña («Sesión · 3 dic»)
function pintarCabeceraDia() {
  const fecha = aFecha(estado.diaSesion);
  const hoy = fechaISO(new Date());
  const diaSemana = fecha.toLocaleDateString('es-ES', { weekday: 'long' });
  $('dia-sesion-semana').textContent = estado.diaSesion === hoy ? 'Hoy · ' + diaSemana : diaSemana;
  $('dia-sesion-titulo').textContent = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  $('elegir-otro-dia').value = estado.diaSesion;
  $('boton-ir-hoy').hidden = estado.diaSesion === hoy;
}

// Texto de los datos de una tarea: "4 series × 8 rep · 70 % 1RM (RIR 3)"
function detalleTarea(t) {
  const partes = [];
  if (t.series && t.repeticiones) partes.push(`${t.series} series × ${t.repeticiones} rep`);
  else if (t.repeticiones && t.distancia_m) partes.push(`${t.repeticiones} × ${t.distancia_m} m`);
  else if (t.repeticiones) partes.push(`${t.repeticiones} rep`);
  if (t.tiempo_min) partes.push(`${t.tiempo_min} min`);
  if (t.carga_kg) partes.push(`${t.carga_kg} kg`);
  if (t.descanso_seg) partes.push(`descanso ${t.descanso_seg} s`);
  if (t.prescripcion_intensidad) partes.push(t.prescripcion_intensidad);
  if (t.jugadores) partes.push(t.jugadores);
  if (t.espacio) partes.push(t.espacio);
  if (t.contenido) partes.push(t.contenido);
  if (t.observaciones) partes.push(t.observaciones);
  return partes.join(' · ');
}

function pintarDia() {
  const caja = $('detalle-dia');
  caja.innerHTML = '';
  const sesiones = estado.sesionesDia;

  const esHoy = estado.diaSesion === fechaISO(new Date());

  if (!sesiones.length) {
    // Día vacío = descanso. Un solo botón para programar
    const vacio = crear('div', 'tarjeta vacio');
    const programar = crear('button', 'boton grande', ' Programar sesión');
    programar.prepend(icono('ti-plus'));
    programar.type = 'button';
    programar.addEventListener('click', () => abrirEditor(estado.diaSesion, [], null));
    vacio.append(icono('ti-zzz', 'dibujo-vacio'),
      crear('h3', null, esHoy ? 'Hoy es descanso' : 'Descanso'),
      programar);
    caja.appendChild(vacio);
    pintarReadapDia(caja);   // los lesionados hacen su readaptación aunque el grupo descanse
    return;
  }

  sesiones.forEach((s, n) => {
    const tarjeta = crear('article', 'tarjeta tarjeta-sesion');

    // Cabecera: tipo, título, datos y botón de editar
    const cabecera = crear('div', 'tarjeta-sesion-cabecera');
    const titulos = crear('div');
    const etiquetas = crear('div', 'sesion-cabecera');
    etiquetas.appendChild(crear('span', 'tipo ' + s.tipo, NOMBRES_TIPO_SESION[s.tipo] ?? s.tipo));
    if (esSesionDeTest(s)) etiquetas.appendChild(crear('span', 'tipo test', 'Día de test'));
    if (sesiones.length > 1) etiquetas.appendChild(crear('span', 'sesion-meta', `${n + 1}/${sesiones.length}`));
    titulos.append(etiquetas, crear('h3', null, s.objetivo || 'Sesión sin título'));
    // Duración y quién la ve, con iconos
    const datos = crear('p', 'datos-iconos');
    if (s.duracion_min) { datos.append(icono('ti-clock'), document.createTextNode(` ${s.duracion_min}′`)); }
    datos.append(icono(s.visible_jugadores ? 'ti-eye' : 'ti-eye-off'),
      document.createTextNode(s.visible_jugadores ? ' La ven los jugadores' : ' Oculta a los jugadores'));
    titulos.appendChild(datos);

    const editar = crear('button', 'boton secundario', ' Editar');
    editar.prepend(icono('ti-pencil'));
    editar.type = 'button';
    editar.addEventListener('click', () => abrirEditor(estado.diaSesion, sesiones, s));
    const duplicar = crear('button', 'icono-redondo');
    duplicar.appendChild(icono('ti-copy'));
    duplicar.title = 'Duplicar en otro día';
    duplicar.setAttribute('aria-label', 'Duplicar en otro día');
    duplicar.type = 'button';
    duplicar.addEventListener('click', () => abrirDuplicar(s));
    const botones = crear('div', 'botones-sesion');
    botones.append(editar, duplicar);
    cabecera.append(titulos, botones);
    tarjeta.appendChild(cabecera);
    const bloqueTest = bloqueTestsSesion(s);
    if (bloqueTest) tarjeta.appendChild(bloqueTest);

    // Tareas agrupadas por tipo
    const tareas = tareasDeSesion(s);
    if (!tareas.length) {
      const sin = crear('p', 'vacio-mini', ' Sin tareas');
      sin.prepend(icono('ti-list'));
      tarjeta.appendChild(sin);
    }
    tarjeta.appendChild(tareasAgrupadas(s));
    // RPE de los jugadores (solo si la sesión ya ha pasado o es hoy)
    if (s.fecha <= fechaISO(new Date())) tarjeta.appendChild(bloqueRpeSesion(s));
    caja.appendChild(tarjeta);
  });

  // ¿Dos sesiones el mismo día? (p. ej. gimnasio por la mañana y campo por la tarde)
  const otra = crear('button', 'enlace-texto otra-sesion', ' Añadir otra sesión este día');
  otra.prepend(icono('ti-plus'));
  otra.type = 'button';
  otra.addEventListener('click', () => abrirEditor(estado.diaSesion, sesiones, null));
  caja.appendChild(otra);

  pintarReadapDia(caja);
}

// RPE de una sesión: cuántos lo han puesto, la media y el de cada jugador.
// Lo ponen los jugadores desde su app (RPE de 0 a 10 y minutos).
function bloqueRpeSesion(s) {
  const { jugadores, filas } = estado.rpeDia ?? { jugadores: [], filas: [] };
  const deSesion = filas.filter((f) => f.id_sesion === s.id_sesion);
  // En una sesión individual solo cuenta quien la hace
  const lista = s.tipo === 'individual' ? jugadores.filter((j) => deSesion.some((f) => f.dni === j.dni)) : jugadores;
  const conRpe = deSesion.filter((f) => f.rpe != null);
  const media = conRpe.length ? conRpe.reduce((a, f) => a + f.rpe, 0) / conRpe.length : null;

  const caja = crear('details', 'bloque-rpe');
  const resumen = crear('summary');
  resumen.append(icono('ti-gauge'), crear('strong', null, ' RPE'),
    crear('span', 'rpe-cuantos', `${conRpe.length}/${lista.length}`));
  if (media != null) resumen.appendChild(crear('span', 'rpe-media', 'media ' + media.toFixed(1).replace('.', ',')));
  const [bInfo, tInfo] = info('Lo pone cada jugador en su app al acabar: lo dura que fue la sesión (0 = reposo, 10 = máximo) y los minutos. Carga = RPE × minutos.');
  resumen.appendChild(bInfo);
  caja.append(resumen, tInfo);

  const rejilla = crear('div', 'rpe-jugadores');
  for (const j of lista) {
    const f = deSesion.find((x) => x.dni === j.dni);
    const tiene = f?.rpe != null;
    const item = crear('span', 'rpe-jugador' + (tiene ? (f.rpe >= 8 ? ' alto' : '') : ' falta'));
    item.append(crear('span', null, j.nombre_apellidos.split(' ')[0]), crear('strong', null, tiene ? f.rpe : '—'));
    item.title = tiene ? `${j.nombre_apellidos}: RPE ${f.rpe}${f.minutos ? ` · ${f.minutos} min` : ''}` : `${j.nombre_apellidos}: sin poner`;
    rejilla.appendChild(item);
  }
  caja.appendChild(rejilla);
  return caja;
}

// Lesionados de ese día y su readaptación
function pintarReadapDia(caja) {
  const lesionados = estado.readapDia ?? [];
  if (lesionados.length) {
    const t = crear('article', 'tarjeta readap-dia');
    const cab = crear('div', 'readap-dia-cabecera');
    const h = crear('h3', null, ' Readaptación');
    h.prepend(icono('ti-first-aid-kit'));
    const [bInfo, tInfo] = info('Lo que hace cada lesionado este día. Se cambia en la pestaña Lesiones.');
    h.appendChild(bInfo);
    cab.append(h, tInfo);
    t.appendChild(cab);
    const lista = crear('div', 'readap-dia-lista');
    for (const l of lesionados) {
      const bloque = crear('div', 'readap-jugador');
      const nombre = crear('div', 'readap-jugador-nombre');
      nombre.append(crear('strong', null, (l.jugador.dorsal ? l.jugador.dorsal + ' · ' : '') + l.jugador.nombre_apellidos),
        crear('span', 'lesion-zona', l.zona_corporal + (l.lado && l.lado !== 'bilateral' ? ' ' + l.lado : '')));
      bloque.appendChild(nombre);
      const ejercicios = l.se_prescribe ?? [];
      if (!ejercicios.length) {
        const sin = crear('p', 'suave', 'Sin ejercicios · ');
        const ir = crear('button', 'enlace-texto', 'Mandar');
        ir.type = 'button';
        ir.addEventListener('click', () => mostrarPestana('lesiones'));
        sin.appendChild(ir);
        bloque.appendChild(sin);
      } else {
        const ul = crear('ul');
        for (const e of ejercicios) {
          const li = crear('li', null, e.nombre_tarea);
          if (e.series) li.appendChild(crear('span', 'dosis-readap', ` ${e.series} × ${e.repeticiones ?? '?'}`));
          if (!e.visible_jugador) { const o = icono('ti-eye-off', 'suave'); o.title = 'El jugador no lo ve'; li.append(' ', o); }
          ul.appendChild(li);
        }
        bloque.appendChild(ul);
      }
      lista.appendChild(bloque);
    }
    t.appendChild(lista);
    caja.appendChild(t);
  }
}

// Día anterior / siguiente y volver a Inicio
$('boton-dia-anterior').addEventListener('click', () => abrirSesionDia(fechaISO(sumarDias(aFecha(estado.diaSesion), -1))));
$('boton-dia-siguiente').addEventListener('click', () => abrirSesionDia(fechaISO(sumarDias(aFecha(estado.diaSesion), 1))));
$('boton-ir-hoy').addEventListener('click', () => abrirSesionDia(fechaISO(new Date())));
$('elegir-otro-dia').addEventListener('change', (e) => { if (e.target.value) abrirSesionDia(e.target.value); });
// Al tocar la fecha se abre el calendario del móvil o del navegador
$('elegir-otro-dia').closest('label').addEventListener('click', (e) => {
  const input = $('elegir-otro-dia');
  if (e.target !== input && input.showPicker) { e.preventDefault(); try { input.showPicker(); } catch { input.focus(); } }
});

// ---------------------------------------------------------------------
// 7. EDITOR DE UN DÍA
// Al pinchar un día se abre una ventana para crear, cambiar o borrar
// sus sesiones y las tareas de cada una.
// ---------------------------------------------------------------------

// Catálogos de tareas (para sugerir nombres al escribir)
async function cargarCatalogo() {
  const tipos = Object.keys(TIPOS_TAREA);
  const respuestas = await Promise.all(
    tipos.map((t) => db.from('tarea_' + t).select('nombre_tarea').order('nombre_tarea'))
  );
  tipos.forEach((t, i) => {
    estado.catalogo[t] = new Set((respuestas[i].data ?? []).map((f) => f.nombre_tarea));
  });
  await cargarCatalogoTT();   // orientación y pizarras de técnica-táctica (pizarra.js)
  pintarSugerencias();
}

// Desplegable de tipos de tarea (se rellena una vez)
for (const [clave, info] of Object.entries(TIPOS_TAREA)) {
  const opcion = document.createElement('option');
  opcion.value = clave;
  opcion.textContent = info.nombre;
  $('nueva-tarea-tipo').appendChild(opcion);
}
$('nueva-tarea-tipo').addEventListener('change', pintarSugerencias);

// Sugerencias del catálogo para el tipo de tarea elegido
function pintarSugerencias() {
  const lista = $('catalogo-tareas');
  lista.innerHTML = '';
  for (const nombre of estado.catalogo[$('nueva-tarea-tipo').value] ?? []) {
    const opcion = document.createElement('option');
    opcion.value = nombre;
    lista.appendChild(opcion);
  }
}

// Abre la ventana de edición de un día. "elegida" = sesión a editar
// (null = sesión nueva).
async function abrirEditor(dia, sesiones, elegida = null) {
  // El editor vive en la pestaña Sesiones: si se abre desde otro sitio, primero se va allí
  if (estado.pestana !== 'sesion' || estado.diaSesion !== dia) {
    await abrirSesionDia(dia);
    sesiones = estado.sesionesDia ?? [];
    if (elegida) elegida = sesiones.find((x) => x.id_sesion === elegida.id_sesion) ?? null;
  }
  await comprobarHora();
  const fecha = aFecha(dia);
  $('dia-semana-dialogo').textContent = dia === fechaISO(new Date()) ? 'Hoy' :
    fecha.toLocaleDateString('es-ES', { weekday: 'long' }).replace(/^./, (l) => l.toUpperCase());
  $('titulo-dialogo-dia').textContent = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });

  estado.editor = {
    fecha: dia,
    sesiones,
    actual: null,     // sesión que se está editando (null = nueva)
    tareas: []        // tareas de esa sesión mientras se editan
  };
  elegirSesion(elegida);
  $('seccion-sesion').hidden = true;
  $('seccion-editor').hidden = false;
  window.scrollTo({ top: 0 });
}

function cerrarEditor() {
  $('seccion-editor').hidden = true;
  $('seccion-sesion').hidden = estado.pestana !== 'sesion';
  window.scrollTo({ top: 0 });
}
$('editor-volver').addEventListener('click', cerrarEditor);
$('editor-cancelar').addEventListener('click', cerrarEditor);

// Paso 1 (sesión nueva): ¿entrenamiento o partido?  Paso 2: los datos
function pasoEditor(paso) {
  $('editor-paso-tipo').hidden = paso !== 'tipo';
  $('editor-paso-datos').hidden = paso !== 'datos';
}
for (const b of document.querySelectorAll('[data-elegir-tipo]')) {
  b.addEventListener('click', () => {
    $('form-sesion').elements.tipo.value = b.dataset.elegirTipo;
    ajustarEditorAlTipo();
    pasoEditor('datos');
  });
}
document.querySelectorAll('#tipo-sesion input').forEach((i) => i.addEventListener('change', ajustarEditorAlTipo));

// Partido: sin ejercicios y «Rival» en vez de «Objetivo»
function ajustarEditorAlTipo() {
  const form = $('form-sesion');
  const partido = form.elements.tipo.value === 'partido';
  $('bloque-ejercicios').hidden = partido;
  $('etiqueta-objetivo').textContent = partido ? 'Rival' : 'Objetivo';
  form.elements.objetivo.placeholder = partido ? 'Ej.: Celta B (fuera)' : 'Fuerza + juego reducido';
  if (partido && !form.elements.duracion_min.value) form.elements.duracion_min.placeholder = '90';
}

// Botones de arriba para elegir qué sesión del día editar
function pintarSelectorSesiones() {
  const caja = $('sesiones-del-dia');
  caja.innerHTML = '';
  const { sesiones, actual } = estado.editor;
  if (!sesiones.length) return;   // día vacío: se crea una sesión nueva directamente

  sesiones.forEach((s, i) => {
    const b = crear('button', s === actual ? 'activa' : '',
      `Sesión ${i + 1} · ${NOMBRES_TIPO_SESION[s.tipo] ?? s.tipo}`);
    b.type = 'button';
    b.addEventListener('click', () => elegirSesion(s));
    caja.appendChild(b);
  });
  const nueva = crear('button', actual === null ? 'activa' : '', '+ Otra sesión');
  nueva.type = 'button';
  nueva.addEventListener('click', () => elegirSesion(null));
  caja.appendChild(nueva);
}

// Carga una sesión (o una vacía) en el formulario
function elegirSesion(sesion) {
  const ed = estado.editor;
  ed.actual = sesion;
  ed.tareas = sesion ? tareasDeSesion(sesion) : [];

  const form = $('form-sesion');
  form.reset();
  mensaje('mensaje-sesion', '');
  $('opcion-individual').hidden = sesion?.tipo !== 'individual';
  form.elements.tipo.value = sesion?.tipo ?? 'entrenamiento';
  form.elements.objetivo.value = sesion?.objetivo ?? '';
  form.elements.duracion_min.value = sesion?.duracion_min ?? '';
  form.elements.visible_jugadores.checked = sesion?.visible_jugadores ?? false;
  $('campo-hora').hidden = !estado.hayHora;
  form.elements.hora.value = estado.hayHora ? (sesion?.hora?.slice(0, 5) ?? '') : '';
  $('boton-borrar-sesion').hidden = !sesion;
  $('nueva-tarea-nombre').value = '';

  pintarSelectorSesiones();
  pintarTareasEditor();
  pintarRepositorio();
  ajustarEditorAlTipo();
  pasoEditor(sesion ? 'datos' : 'tipo');   // sesión nueva: primero se elige el tipo
}

// Repositorio de ejercicios: los del catálogo del tipo elegido; al pulsar uno se añade
const tipoRepositorio = () => document.querySelector('#tipos-repositorio input:checked')?.value ?? Object.keys(TIPOS_TAREA)[0];
function pintarTiposRepositorio() {
  const caja = $('tipos-repositorio');
  if (caja.children.length) return;
  Object.entries(TIPOS_TAREA).forEach(([clave, info], n) => {
    const l = crear('label');
    const r = document.createElement('input');
    r.type = 'radio'; r.name = 'tipo-repositorio'; r.value = clave; r.checked = n === 0;
    r.addEventListener('change', () => { $('nueva-tarea-tipo').value = clave; pintarSugerencias(); pintarRepositorio(); });
    const span = crear('span', null, ' ' + info.nombre);
    span.prepend(icono(ICONOS_TAREA[clave]));
    l.append(r, span);
    caja.appendChild(l);
  });
}
function pintarRepositorio() {
  pintarTiposRepositorio();
  const tipo = tipoRepositorio();
  const caja = $('repositorio');
  caja.innerHTML = '';
  const ya = new Set(estado.editor.tareas.filter((t) => t.tipo === tipo).map((t) => t.nombre_tarea));
  let nombres = [...(estado.catalogo[tipo] ?? [])].filter((n) => !ya.has(n));
  if (tipo === 'tecnico_tactica') {
    // Filtro: todas, técnica, táctica o mixta
    const filtro = crear('div', 'filtro-orientacion');
    for (const [clave, texto] of [['todas', 'Todas'], ['tecnica', 'Técnica'], ['tactica', 'Táctica'], ['mixta', 'Mixta']]) {
      const b = crear('button', 'chip-boton' + ((estado.filtroTT ?? 'todas') === clave ? ' activo' : ''), texto);
      b.type = 'button';
      b.addEventListener('click', () => { estado.filtroTT = clave; pintarRepositorio(); });
      filtro.appendChild(b);
    }
    caja.appendChild(filtro);
    const f = estado.filtroTT ?? 'todas';
    if (f !== 'todas') nombres = nombres.filter((n) => (estado.catalogoTT?.get(n)?.orientacion ?? 'mixta') === f);
  }
  if (!nombres.length) caja.appendChild(crear('p', 'vacio-mini', 'No hay más ejercicios de este tipo: añade otro abajo.'));
  for (const nombre of nombres) {
    const b = crear('button', 'chip-ejercicio ' + tipo, ' ' + nombre);
    b.type = 'button';
    b.prepend(icono('ti-plus'));
    if (tipo === 'tecnico_tactica' && esquemaDe(nombre)) { const p = icono('ti-chalkboard', 'con-pizarra'); p.title = 'Tiene pizarra'; b.appendChild(p); }
    b.addEventListener('click', () => {
      estado.editor.tareas.push({ tipo, nombre_tarea: nombre });
      pintarTareasEditor();
      pintarRepositorio();
    });
    caja.appendChild(b);
  }
}

// Lista de tareas en el editor, con sus datos (series, reps…) editables
function pintarTareasEditor() {
  const lista = $('lista-tareas');
  lista.innerHTML = '';
  const tareas = estado.editor.tareas;

  tareas.forEach((t, i) => {
    const fila = crear('div', 'fila-tarea');

    const titulo = crear('div', 'fila-tarea-titulo');
    const quitar = crear('button', 'icono-boton', '✕');
    quitar.type = 'button';
    quitar.title = 'Quitar tarea';
    quitar.addEventListener('click', () => { tareas.splice(i, 1); pintarTareasEditor(); pintarRepositorio(); });
    titulo.append(crear('span', 'punto ' + t.tipo), crear('span', null, t.nombre_tarea),
      crear('span', 'tipo-tarea', TIPOS_TAREA[t.tipo].nombre));
    if (t.tipo === 'tecnico_tactica') {
      const tiene = !!esquemaDe(t.nombre_tarea);
      const pizarra = crear('button', 'boton secundario boton-pizarra', tiene ? ' Pizarra' : ' Dibujar');
      pizarra.prepend(icono('ti-chalkboard'));
      pizarra.type = 'button';
      pizarra.addEventListener('click', () => abrirPizarra(t.nombre_tarea));
      titulo.appendChild(pizarra);
    }
    titulo.appendChild(quitar);

    const campos = crear('div', 'fila-tarea-campos');
    for (const campo of TIPOS_TAREA[t.tipo].campos) {
      const label = crear('label', null, campo.texto);
      const input = document.createElement('input');
      input.type = campo.numero ? 'number' : 'text';
      if (campo.numero) { input.min = 0; input.step = 'any'; }
      if (campo.ejemplo) input.placeholder = campo.ejemplo;
      input.value = t[campo.col] ?? '';
      input.addEventListener('input', () => { t[campo.col] = input.value; });
      label.appendChild(input);
      campos.appendChild(label);
    }

    fila.append(titulo, campos);
    if (t.tipo === 'tecnico_tactica' && esquemaDe(t.nombre_tarea)) fila.appendChild(miniaturaEsquema(t.nombre_tarea, esquemaDe(t.nombre_tarea)));
    lista.appendChild(fila);
  });

  $('sin-tareas').hidden = tareas.length > 0;
  $('contador-ejercicios').textContent = tareas.length || '';
}

// Añadir una tarea a la sesión que se está editando
function anadirTarea() {
  const tipo = $('nueva-tarea-tipo').value;
  const nombre = $('nueva-tarea-nombre').value.trim();
  if (!nombre) return mensaje('mensaje-sesion', 'Escribe el nombre de la tarea.');
  if (estado.editor.tareas.some((t) => t.tipo === tipo && t.nombre_tarea === nombre)) {
    return mensaje('mensaje-sesion', 'Esa tarea ya está en la sesión.');
  }
  estado.editor.tareas.push({ tipo, nombre_tarea: nombre });
  $('nueva-tarea-nombre').value = '';
  mensaje('mensaje-sesion', '');
  pintarTareasEditor();
  pintarRepositorio();
}
$('boton-anadir-tarea').addEventListener('click', anadirTarea);
$('nueva-tarea-nombre').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); anadirTarea(); }   // Enter añade, no guarda
});

// Guardar la sesión y sus tareas
$('form-sesion').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const ed = estado.editor;
  const boton = $('boton-guardar-sesion');
  boton.disabled = true;

  const datos = datosFormulario(form);
  const sesion = {
    id_equipo: estado.equipoActual,
    fecha: ed.fecha,
    tipo: form.elements.tipo.value,
    objetivo: datos.objetivo,
    duracion_min: datos.duracion_min,
    visible_jugadores: form.elements.visible_jugadores.checked
  };
  const hora = form.elements.hora.value;
  if (estado.hayHora) sesion.hora = hora || null;
  // Un partido no tiene ejercicios
  if (sesion.tipo === 'partido') ed.tareas = [];

  try {
    // 1) La sesión: nueva (insert) o ya existente (update)
    let idSesion = ed.actual?.id_sesion;
    if (idSesion) {
      const { error } = await db.from('sesion').update(sesion).eq('id_sesion', idSesion);
      if (error) throw error;
    } else {
      const { data, error } = await db.from('sesion').insert(sesion).select('id_sesion').single();
      if (error) throw error;
      idSesion = data.id_sesion;
    }

    for (const tipo of Object.keys(TIPOS_TAREA)) {
      const deEsteTipo = ed.tareas.filter((t) => t.tipo === tipo);

      // 2) Tareas que no estaban en el catálogo: se añaden al catálogo
      const nuevas = deEsteTipo.filter((t) => !estado.catalogo[tipo]?.has(t.nombre_tarea));
      if (nuevas.length) {
        const { error } = await db.from('tarea_' + tipo)
          .upsert(nuevas.map((t) => ({ nombre_tarea: t.nombre_tarea })),
            { onConflict: 'nombre_tarea', ignoreDuplicates: true });
        if (error) throw error;
        nuevas.forEach((t) => estado.catalogo[tipo]?.add(t.nombre_tarea));
      }

      // 3) Tareas de la sesión: se borran las de antes y se guardan las de ahora
      const { error: errorBorrar } = await db.from('incluye_' + tipo).delete().eq('id_sesion', idSesion);
      if (errorBorrar) throw errorBorrar;

      if (deEsteTipo.length) {
        const filas = deEsteTipo.map((t) => {
          const fila = { id_sesion: idSesion, nombre_tarea: t.nombre_tarea };
          for (const campo of TIPOS_TAREA[tipo].campos) {
            const valor = t[campo.col];
            const vacio = valor == null || String(valor).trim() === '';
            fila[campo.col] = vacio ? null : (campo.numero ? Number(valor) : String(valor).trim());
          }
          return fila;
        });
        const { error } = await db.from('incluye_' + tipo).insert(filas);
        if (error) throw error;
      }
    }

    cerrarEditor();
    pintarSugerencias();
    await refrescar();
    avisoFlotante('Sesión guardada');
  } catch (error) {
    mensaje('mensaje-sesion', explicarError(error));
  } finally {
    boton.disabled = false;
  }
});

// Borrar la sesión elegida (sus tareas se borran solas, en cascada)
$('boton-borrar-sesion').addEventListener('click', async () => {
  const s = estado.editor.actual;
  if (!s || !confirm('¿Eliminar esta sesión y todas sus tareas?')) return;
  const { error } = await db.from('sesion').delete().eq('id_sesion', s.id_sesion);
  if (error) return mensaje('mensaje-sesion', explicarError(error));
  cerrarEditor();
  await refrescar();
});

// ---------------------------------------------------------------------
// 8. PLANTILLA
// Cifras rápidas, avisos y una tabla con el estado de cada jugador
// (lesión, wellness de hoy y carga). También altas y bajas de jugadores.
// ---------------------------------------------------------------------

// Umbrales usados para los colores (se pueden ajustar aquí)
const UMBRALES = {
  hooperMedio: 14,   // índice de Hooper (4-28): desde aquí, ámbar
  hooperAlto: 20,    // desde aquí, rojo
  itemMalo: 6,       // un ítem de wellness con 6 o 7 (mal / muy mal)
  acwrMedio: 1.3,    // agudo:crónico: zona segura aprox. 0,8 - 1,3
  acwrAlto: 1.5,     // por encima de 1,5 aumenta el riesgo de lesión
  diasHistorial: 21  // días de datos de carga necesarios para calcular agudo:crónico
};

// Consulta vacía (para no preguntar a Supabase si no hay jugadores)
const SIN_DATOS = Promise.resolve({ data: [], error: null });

async function cargarPlantilla() {
  const idEquipo = estado.equipoActual;
  mensaje('mensaje-plantilla', '');
  const hoyISO = fechaISO(new Date());

  const [datos, ultima, resultados] = await Promise.all([
    calcularEstadoEquipo(idEquipo),
    // Última sesión ya hecha (antes de hoy): para saber quién ha puesto su RPE
    db.from('sesion').select('id_sesion, fecha, objetivo').eq('id_equipo', idEquipo)
      .lt('fecha', hoyISO).neq('tipo', 'individual').order('fecha', { ascending: false }).limit(1),
    // Resultados de test del equipo (para la vista Test)
    db.from('resultado').select('dni, nombre_test, id_sesion, parametro, lado, resultado, sesion!inner(fecha, id_equipo)')
      .eq('sesion.id_equipo', idEquipo)
  ]);

  // Si mientras cargaba se cambió de equipo o de pestaña, no pintamos nada
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'plantilla') return;
  if (datos.error) return pintarErrorPlantilla(datos.error);

  let rpe = new Map();
  const sesionRpe = ultima.data?.[0] ?? null;
  if (sesionRpe) {
    const { data } = await db.from('realiza').select('dni, rpe').eq('id_sesion', sesionRpe.id_sesion);
    rpe = new Map((data ?? []).map((r) => [r.dni, r.rpe]));
  }
  if (estado.equipoActual !== idEquipo || estado.pestana !== 'plantilla') return;

  estado.plantilla = {
    ...datos, sesionRpe, rpe,
    tomas: resultados.error ? [] : agruparTomas(resultados.data),   // agruparTomas está en test.js
    vista: ['general', 'cargas'].includes(estado.plantilla?.vista) ? estado.plantilla.vista : 'general',
  };
  estado.filasEquipo = datos.filas;
  pintarResumenPlantilla(datos.filas);
  pintarVistaPlantilla();
}

// "8 disponibles de 10": pequeño, debajo del título
function pintarResumenPlantilla(filas) {
  const total = filas.length;
  const disponibles = filas.filter((f) => !f.lesion).length;
  $('resumen-plantilla').textContent = total ? `${disponibles}/${total} disponibles` : '';
}

// Cambiar de vista
document.querySelectorAll('#vistas-plantilla input').forEach((i) => i.addEventListener('change', () => {
  if (!estado.plantilla) return;
  estado.plantilla.vista = i.value;
  pintarVistaPlantilla();
}));

function pintarVistaPlantilla() {
  const p = estado.plantilla;
  document.querySelector(`#vistas-plantilla input[value="${p.vista}"]`).checked = true;
  const tabla = $('tabla-estado');
  tabla.querySelector('thead').innerHTML = '';
  tabla.querySelector('tbody').innerHTML = '';
  tabla.dataset.vista = p.vista;
  tabla.hidden = p.filas.length === 0;
  $('sin-plantilla').hidden = p.filas.length > 0;
  if (p.vista === 'cargas') pintarPlantillaCargas(p);
  else pintarPlantillaGeneral(p);
}

// Cabecera de la tabla y una fila por jugador. "columnas": [[texto, clase]]
function prepararTabla(columnas) {
  const tr = crear('tr');
  for (const [texto, clase] of columnas) {
    const th = crear('th', clase ?? null);
    if (texto instanceof Node) th.appendChild(texto); else th.textContent = texto;
    tr.appendChild(th);
  }
  $('tabla-estado').querySelector('thead').appendChild(tr);
  return columnas.map(([t]) => (t instanceof Node ? t.textContent : t));
}

function filaJugador(f, etiquetas, avisos = 0) {
  const tr = crear('tr', avisos ? 'con-aviso' : null);
  const celda = (contenido, clase) => {
    const td = crear('td', clase ?? null);
    td.dataset.etiqueta = etiquetas[tr.children.length] ?? '';
    if (contenido instanceof Node) td.appendChild(contenido);
    else td.textContent = contenido;
    tr.appendChild(td);
    return td;
  };
  celda(crear('span', 'dorsal', f.dorsal ?? '–'));
  const quien = crear('div', 'quien');
  const edad = calcularEdad(f.fecha_nacimiento);
  const nombre = crear('span', 'jugador-nombre', f.nombre_apellidos);
  // Las filas con algo que mirar ya van arriba y con el borde rojo: sin numeritos
  if (avisos) tr.title = avisos === 1 ? '1 cosa que mirar' : `${avisos} cosas que mirar`;
  quien.append(nombre, crear('span', 'jugador-datos', [f.posicion, edad != null ? edad + ' años' : null].filter(Boolean).join(' · ') || '—'));
  celda(quien);
  return { tr, celda };
}

// Etiqueta con icono: «✓ Cubierto», «✕ Sin cubrir»...
function estadoIcono(texto, color, nombreIcono) {
  const e = etiqueta(texto, color);
  e.prepend(icono(nombreIcono));
  return e;
}

// Ficha pequeña: icono + número (la frase entera sale al pasar el ratón)
function chip(texto, color, nombreIcono, titulo) {
  const e = etiqueta(texto === '' || texto == null ? '' : String(texto), color + ' chip');
  e.prepend(icono(nombreIcono));
  e.title = titulo;
  e.setAttribute('aria-label', titulo + (texto !== '' && texto != null ? ': ' + texto : ''));
  return e;
}

// Desglose del wellness de hoy de un jugador: sueño, fatiga, dolor y estrés (1-7) y horas
function abrirDesgloseWellness(f) {
  const w = f.wellness;
  $('wd-nombre').textContent = (f.dorsal ? f.dorsal + ' · ' : '') + f.nombre_apellidos;
  $('wd-fecha').textContent = 'Wellness de hoy';
  const caja = $('wd-contenido');
  caja.innerHTML = '';
  const nombres = { sueno: 'Sueño', fatiga: 'Fatiga', dolor_muscular: 'Dolor muscular', estres: 'Estrés' };
  for (const [k, nombre] of Object.entries(nombres)) {
    const v = w[k];
    const nivel = nivelItem(v);   // está en lesiones.js
    const fila = crear('div', 'wd-fila ' + nivel);
    const barra = crear('span', 'wd-barra');
    const relleno = crear('span', 'wd-relleno');
    relleno.style.width = `${(v / 7) * 100}%`;
    barra.appendChild(relleno);
    fila.append(icono(ICONOS_ITEM_WELLNESS[k], 'wd-icono'), crear('span', 'wd-nombre', nombre), barra, crear('strong', 'wd-valor', v));
    caja.appendChild(fila);
  }
  if (w.horas_sueno != null) {
    const fila = crear('div', 'wd-fila');
    fila.append(icono('ti-zzz', 'wd-icono'), crear('span', 'wd-nombre', 'Horas de sueño'), crear('span', 'wd-barra vacia'),
      crear('strong', 'wd-valor', String(w.horas_sueno).replace('.', ',') + ' h'));
    caja.appendChild(fila);
  }
  const total = crear('div', 'wd-total ' + nivelHooper(f.hooper));
  total.append(crear('span', null, 'Índice de Hooper'), crear('strong', null, `${f.hooper} / 28`));
  caja.appendChild(total);
  caja.appendChild(crear('p', 'pista-wd', '1 = muy bien · 7 = muy mal'));
  $('dialogo-wellness-detalle').showModal();
}

// VISTA 1 · Estado: lesión, wellness de hoy, RPE de la última sesión
function pintarPlantillaGeneral(p) {
  const textoRpe = p.sesionRpe ? 'RPE ' + aFecha(p.sesionRpe.fecha).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }) : 'RPE';
  const cab = (nombreIcono, texto) => { const s = crear('span', 'th-icono'); s.append(icono(nombreIcono), document.createTextNode(' ' + texto)); return s; };
  const etiquetas = prepararTabla([['#'], ['Jugador'], [cab('ti-activity', 'Estado')], [cab('ti-heart', 'Wellness')], [cab('ti-gauge', textoRpe)], ['', 'col-acciones']]);
  // Leyenda siempre a la vista: qué es cada icono
  const ley = $('leyenda-iconos');
  ley.innerHTML = '';
  for (const [ic, txt, cls] of [['ti-circle-check', 'Disponible', 'bien'], ['ti-first-aid-kit', 'Lesionado (días)', 'alto'],
    ['ti-alert-circle', 'Sin rellenar', 'medio']]) {
    const e = crear('span', 'leyenda-icono ' + cls);
    e.append(icono(ic), document.createTextNode(' ' + txt));
    ley.appendChild(e);
  }
  ley.hidden = false;
  const cuerpo = $('tabla-estado').querySelector('tbody');
  const hoyISO = fechaISO(new Date());

  // Primero los que tienen algo que mirar
  const avisosDe = (f) => {
    let n = f.lesion ? 1 : 0;
    if (!f.wellness || f.hooper >= UMBRALES.hooperAlto) n++;
    if (!f.lesion && p.sesionRpe && p.rpe.get(f.dni) == null) n++;
    if (!f.lesion && f.acwr != null && f.acwr > UMBRALES.acwrAlto) n++;
    return n;
  };
  const ordenadas = [...p.filas].sort((a, b) => avisosDe(b) - avisosDe(a));

  for (const f of ordenadas) {
    const { tr, celda } = filaJugador(f, etiquetas, avisosDe(f));

    if (f.lesion) {
      const dias = diasEntre(f.lesion.fecha_lesion, hoyISO);
      celda(chip(`${dias} d`, 'alto', 'ti-first-aid-kit', `Lesionado · ${f.lesion.zona_corporal.toLowerCase()} · ${dias} días`));
    } else if (f.acwr != null && f.acwr > UMBRALES.acwrAlto) {
      celda(chip('', 'alto', 'ti-trending-up', 'Carga muy alta'));
    } else {
      celda(chip('', 'bien', 'ti-circle-check', 'Disponible'));
    }

    // Wellness (también los lesionados): al pulsarlo se ve qué ha marcado en cada pregunta
    if (!f.wellness) celda(chip('', 'medio', 'ti-alert-circle', 'Wellness sin rellenar'));
    else {
      const nivel = f.hooper >= UMBRALES.hooperAlto ? 'alto' : f.hooper >= UMBRALES.hooperMedio ? 'medio' : 'bien';
      const b = crear('button', 'boton-chip');
      b.type = 'button';
      // En palabras (Bien / Regular / Mal); el número y cada pregunta, al pulsar
      b.appendChild(chip({ bien: 'Bien', medio: 'Regular', alto: 'Mal' }[nivel], nivel, 'ti-heart', `Hooper ${f.hooper} (4 = muy bien, 28 = muy mal) · ver el desglose`));
      b.appendChild(icono('ti-chevron-right', 'suave'));
      b.addEventListener('click', () => abrirDesgloseWellness(f));
      celda(b);
    }

    // RPE de la última sesión
    const r = p.rpe.get(f.dni);
    if (!p.sesionRpe || f.lesion) celda('—', 'suave');
    else if (r == null) celda(chip('', 'medio', 'ti-alert-circle', 'RPE sin poner'));
    else celda(chip(r, 'bien', 'ti-gauge', 'RPE de la última sesión'));

    const borrar = crear('button', 'icono-boton');
    borrar.appendChild(icono('ti-trash'));
    borrar.type = 'button';
    borrar.title = 'Borrar jugador';
    borrar.setAttribute('aria-label', 'Borrar a ' + f.nombre_apellidos);
    borrar.addEventListener('click', () => borrarJugador(f));
    celda(borrar, 'col-acciones');
    cuerpo.appendChild(tr);
  }
  $('leyenda-plantilla').textContent = 'Arriba, con el borde rojo, los jugadores con algo que mirar. ' +
    'Wellness de hoy: bien, regular o mal (pulsa para ver cada pregunta). El RPE lo pone cada jugador en su app; el de cada sesión está en Sesiones.' +
    (p.sesionRpe ? ` RPE: de la sesión del ${aFecha(p.sesionRpe.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}.` : ' Aún no hay sesiones pasadas para el RPE.');
}

// VISTA 3 · Cargas: semana, agudo:crónico y las 4 últimas semanas
function pintarPlantillaCargas(p) {
  $('leyenda-iconos').hidden = true;
  const etiquetas = prepararTabla([['#'], ['Jugador'], ['Carga 7 días', 'numero'], ['A:C'], ['Últimas 4 semanas']]);
  const cuerpo = $('tabla-estado').querySelector('tbody');
  const maximo = Math.max(1, ...p.filas.flatMap((f) => f.semanas));
  for (const f of p.filas) {
    const alto = !f.lesion && f.acwr != null && f.acwr > UMBRALES.acwrAlto;
    const { tr, celda } = filaJugador(f, etiquetas, alto ? 1 : 0);
    celda(f.carga7 ? f.carga7.toLocaleString('es-ES') + ' UA' : '–', 'numero');
    if (f.lesion) celda(estadoIcono('Lesionado', 'nada', 'ti-first-aid-kit'));
    else if (f.acwr == null) celda('–', 'suave');
    else celda(etiqueta(f.acwr.toFixed(2).replace('.', ','),
      f.acwr > UMBRALES.acwrAlto ? 'alto' : (f.acwr > UMBRALES.acwrMedio || f.acwr < 0.8) ? 'medio' : 'bien'));
    const barras = crear('span', 'mini-semanas');
    f.semanas.forEach((v, n) => {
      const b = crear('span', 'mini-barra' + (n === 3 ? ' actual' : ''));
      b.style.setProperty('--alto', Math.max(6, Math.round((v / maximo) * 100)) + '%');
      b.title = (n === 3 ? 'Esta semana' : `Hace ${3 - n} ${3 - n === 1 ? 'semana' : 'semanas'}`) + `: ${v.toLocaleString('es-ES')} UA`;
      barras.appendChild(b);
    });
    celda(barras);
    cuerpo.appendChild(tr);
  }
  $('leyenda-plantilla').textContent = (p.hayHistorial ? '' : `El A:C necesita 3 semanas de datos (ahora hay ${p.diasDeDatos} días). `) +
    'Carga = RPE × minutos. A:C = carga de esta semana ÷ media de las 4 últimas: verde entre 0,8 y 1,3, amarillo fuera de ese rango, rojo por encima de 1,5.';
}

// Estado de cada jugador del equipo hoy: lesión, wellness y carga.
// Lo usan la pestaña Plantilla y el panel «Estado del equipo hoy» de Inicio.
// Devuelve { filas, hoyISO, hayHistorial, diasDeDatos } o { error }.
async function calcularEstadoEquipo(idEquipo) {
  const hoy = new Date();
  const hoyISO = fechaISO(hoy);
  const hace7 = fechaISO(sumarDias(hoy, -6));    // últimos 7 días, hoy incluido
  const hace28 = fechaISO(sumarDias(hoy, -27));  // últimos 28 días, hoy incluido

  // 1) Jugadores del equipo
  const { data: jugadores, error } = await db
    .from('jugador')
    .select('dni, nombre_apellidos, dorsal, posicion, fecha_nacimiento')
    .eq('id_equipo', idEquipo)
    .order('dorsal', { nullsFirst: false })
    .order('nombre_apellidos');

  if (error) return { error };
  const dnis = jugadores.map((j) => j.dni);
  const hayJugadores = dnis.length > 0;

  // 2) El resto de datos, todos a la vez (Promise.all espera a que lleguen todos)
  const [lesiones, bienestar, cargas] = await Promise.all([
    // Lesiones sin fecha de alta = jugador todavía lesionado
    hayJugadores
      ? db.from('lesion').select('dni, fecha_lesion, zona_corporal, tipo')
          .in('dni', dnis).is('fecha_alta', null)
      : SIN_DATOS,
    // Wellness rellenado hoy
    hayJugadores
      ? db.from('bienestar').select('dni, sueno, fatiga, dolor_muscular, estres, horas_sueno')
          .in('dni', dnis).eq('fecha', hoyISO)
      : SIN_DATOS,
    // RPE y minutos de las sesiones del equipo de los últimos 28 días
    // ("sesion!inner" trae la fecha de la sesión y deja solo las que cumplen el filtro)
    db.from('realiza').select('dni, rpe, minutos, sesion!inner (fecha, id_equipo)')
      .eq('sesion.id_equipo', idEquipo)
      .gte('sesion.fecha', hace28)
      .lte('sesion.fecha', hoyISO)
  ]);

  const fallo = [lesiones, bienestar, cargas].find((r) => r.error);
  if (fallo) return { error: fallo.error };

  // 3) Calcular el estado de cada jugador
  const lesionPorDni = new Map(lesiones.data.map((l) => [l.dni, l]));
  const wellnessPorDni = new Map(bienestar.data.map((b) => [b.dni, b]));

  // ¿Desde cuándo hay datos de carga? (para saber si el agudo:crónico es fiable)
  const fechasCarga = cargas.data.map((c) => c.sesion.fecha).sort();
  const diasDeDatos = fechasCarga.length ? diasEntre(fechasCarga[0], hoyISO) + 1 : 0;
  const hayHistorial = diasDeDatos >= UMBRALES.diasHistorial;

  const filas = jugadores.map((j) => {
    const w = wellnessPorDni.get(j.dni);
    const hooper = w ? w.sueno + w.fatiga + w.dolor_muscular + w.estres : null;

    // Carga = RPE × minutos de cada sesión (las que tienen los dos datos)
    let carga7 = 0, carga28 = 0;
    const semanas = [0, 0, 0, 0];   // carga de cada una de las últimas 4 semanas (la última es la actual)
    for (const c of cargas.data) {
      if (c.dni !== j.dni || c.rpe == null || c.minutos == null) continue;
      const carga = c.rpe * c.minutos;
      carga28 += carga;
      if (c.sesion.fecha >= hace7) carga7 += carga;
      const hace = diasEntre(c.sesion.fecha, hoyISO);
      if (hace >= 0 && hace < 28) semanas[3 - Math.floor(hace / 7)] += carga;
    }
    const cronica = carga28 / 4;   // media semanal de las últimas 4 semanas
    const acwr = hayHistorial && cronica > 0 ? carga7 / cronica : null;

    return { ...j, lesion: lesionPorDni.get(j.dni), wellness: w, hooper, carga7, acwr, semanas };
  });

  return { filas, hoyISO, hayHistorial, diasDeDatos };
}

function pintarErrorPlantilla(error) {
  mensaje('mensaje-plantilla', 'No se han podido cargar los datos. ' + explicarError(error));
}

// Alta de jugador (ventana)
$('boton-nuevo-jugador').addEventListener('click', () => {
  $('form-jugador').reset();
  mensaje('mensaje-jugador', '');
  $('dialogo-jugador').showModal();
});

$('form-jugador').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;

  const jugador = datosFormulario(e.target);
  jugador.id_equipo = estado.equipoActual;
  jugador.dni = jugador.dni.toUpperCase();
  jugador.email = jugador.email.toLowerCase();

  const { error } = await db.from('jugador').insert(jugador);

  boton.disabled = false;
  if (error) return mensaje('mensaje-jugador', explicarError(error));

  $('dialogo-jugador').close();
  await cargarPlantilla();
});

async function borrarJugador(j) {
  if (!confirm(`¿Borrar a ${j.nombre_apellidos}? Se borrarán también sus resultados y su RPE.`)) return;
  const { error } = await db.from('jugador').delete().eq('dni', j.dni);
  if (error) return mensaje('mensaje-plantilla', explicarError(error));
  await cargarPlantilla();
}

// ---------------------------------------------------------------------
// 9. PRETEMPORADA DE SERIE
// Copia una de las plantillas de pretemporada.js (4 semanas con 3, 4 o
// 5 días de entreno) en la programación del equipo. Las sesiones creadas son normales: se cambian
// o se borran pinchando su día.
// ---------------------------------------------------------------------

// Días de la semana en el orden de aquí (lunes primero). "js" es el número
// que da Date.getDay() (0 = domingo).
const DIAS_SEMANA = [
  { js: 1, corto: 'L' }, { js: 2, corto: 'M' }, { js: 3, corto: 'X' }, { js: 4, corto: 'J' },
  { js: 5, corto: 'V' }, { js: 6, corto: 'S' }, { js: 0, corto: 'D' }
];

// La plantilla elegida (3, 4 o 5 días) y sus semanas
const plantilla = () => PRETEMPORADAS[estado.plantilla];

// Elegir 3, 4 o 5 días: se marcan los días por defecto y todas sus sesiones
function elegirPlantilla(n) {
  estado.plantilla = n;
  const p = plantilla();
  for (const input of $('pretemporada-dias').querySelectorAll('input')) {
    input.checked = p.diasPorDefecto.includes(Number(input.value));
  }
  $('pretemporada-cuantos').textContent = p.dias;
  $('pretemporada-para-quien').textContent = p.paraQuien;
  estado.pretemporada = p.semanas.map((sem) => sem.dias.map(() => true));
  mensaje('mensaje-pretemporada', '');
  pintarVistaPretemporada();
}
for (const input of document.querySelectorAll('#pretemporada-plantilla input')) {
  input.addEventListener('change', () => elegirPlantilla(Number(input.value)));
}

// Botones L M X J V S D (se crean una vez)
for (const d of DIAS_SEMANA) {
  const label = crear('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.value = d.js;
  input.addEventListener('change', pintarVistaPretemporada);
  label.append(input, crear('span', null, d.corto));
  $('pretemporada-dias').appendChild(label);
}
$('pretemporada-inicio').addEventListener('change', pintarVistaPretemporada);

// Próximo lunes (o hoy, si hoy es lunes)
function proximoLunes() {
  const hoy = new Date();
  return fechaISO(sumarDias(hoy, (8 - hoy.getDay()) % 7));
}

function abrirPretemporada() {
  $('form-pretemporada').reset();
  $('pretemporada-inicio').value = proximoLunes();
  $('form-pretemporada').elements.plantilla.value = String(estado.plantilla);
  elegirPlantilla(estado.plantilla);
  pasoPretemporada(1);
  $('dialogo-pretemporada').showModal();
}

// Pretemporada: 1) días y fecha  2) ver y quitar sesiones
function pasoPretemporada(n) {
  irAPaso($('dialogo-pretemporada'), n);
  $('pretemporada-atras').hidden = n === 1;
  $('pretemporada-siguiente').hidden = n !== 1;
  $('boton-crear-pretemporada').hidden = n === 1;
  mensaje('mensaje-pretemporada', '');
}
$('pretemporada-siguiente').addEventListener('click', () => {
  if (!fechasPretemporada()) return mensaje('mensaje-pretemporada', `Elige el primer día y ${plantilla().dias} días.`);
  pasoPretemporada(2);
});
$('pretemporada-atras').addEventListener('click', () => pasoPretemporada(1));
$('boton-pretemporada').addEventListener('click', abrirPretemporada);

// Fecha de cada sesión: semana s, día d -> "AAAA-MM-DD".
// Devuelve null si no hay fecha de inicio o no se han elegido tantos días
// como tiene la plantilla.
function fechasPretemporada() {
  const inicio = $('pretemporada-inicio').value;
  const elegidos = [...$('pretemporada-dias').querySelectorAll('input:checked')].map((i) => Number(i.value));
  const { dias: n, semanas } = plantilla();
  if (!inicio || elegidos.length !== n) return null;

  // Las fechas que caen en los días elegidos, desde el primer día, en orden
  const fechas = [];
  let dia = aFecha(inicio);
  while (fechas.length < semanas.length * n) {
    if (elegidos.includes(dia.getDay())) fechas.push(fechaISO(dia));
    dia = sumarDias(dia, 1);
  }
  return semanas.map((_, s) => fechas.slice(s * n, s * n + n));
}

function pintarVistaPretemporada() {
  const caja = $('vista-pretemporada');
  caja.innerHTML = '';
  $('aviso-pretemporada').hidden = true;
  const fechas = fechasPretemporada();
  if (!fechas) {
    caja.appendChild(crear('p', 'ayuda', `Elige la fecha de inicio y ${plantilla().dias} días de entrenamiento para ver el calendario.`));
    return;
  }

  plantilla().semanas.forEach((semana, s) => {
    const bloque = crear('div', 'semana-pretemporada');
    const titulo = crear('div', 'semana-pretemporada-titulo');
    titulo.append(crear('strong', null, `Semana ${semana.semana}`), crear('span', 'suave', semana.nombre));
    bloque.appendChild(titulo);

    semana.dias.forEach((d, i) => {
      const fecha = aFecha(fechas[s][i]);
      const fila = crear('label', 'sesion-pretemporada');
      const marcar = document.createElement('input');
      marcar.type = 'checkbox';
      marcar.checked = estado.pretemporada[s][i];
      marcar.addEventListener('change', () => {
        estado.pretemporada[s][i] = marcar.checked;
        fila.classList.toggle('quitada', !marcar.checked);
      });
      fila.classList.toggle('quitada', !marcar.checked);

      const cuando = crear('span', 'sesion-pretemporada-fecha',
        fecha.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''));

      const texto = crear('span', 'sesion-pretemporada-texto');
      const linea = crear('span');
      linea.append(crear('strong', null, d.objetivo), crear('span', 'sesion-meta', ` · ${d.duracion_min} min`));
      texto.appendChild(linea);
      const chips = crear('span', 'tareas');
      for (const [tipo, nombre, datos] of d.tareas) {
        const chip = crear('span', 'tarea');
        chip.append(crear('span', 'punto ' + tipo), document.createTextNode(resumenTarea({ nombre_tarea: nombre, ...datos })));
        chips.appendChild(chip);
      }
      texto.appendChild(chips);

      fila.append(marcar, cuando, texto);
      bloque.appendChild(fila);
    });
    caja.appendChild(bloque);
  });

  avisarSesionesExistentes(fechas.flat());
}

// Si ya hay sesiones en esas fechas, se avisa (no se borran)
async function avisarSesionesExistentes(dias) {
  const desde = dias[0], hasta = dias[dias.length - 1];
  const { count, error } = await db.from('sesion')
    .select('id_sesion', { count: 'exact', head: true })
    .eq('id_equipo', estado.equipoActual)
    .gte('fecha', desde)
    .lte('fecha', hasta);
  // Si mientras tanto se cambiaron las fechas, este aviso ya no vale
  const actuales = fechasPretemporada()?.flat();
  if (error || !count || actuales?.[0] !== desde || actuales?.at(-1) !== hasta) return;
  const aviso = $('aviso-pretemporada');
  aviso.textContent = `Ya hay ${count} ${count === 1 ? 'sesión' : 'sesiones'} entre esas fechas. ` +
    'No se borrarán: las de la pretemporada se añaden aparte.';
  aviso.hidden = false;
}

$('form-pretemporada').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fechas = fechasPretemporada();
  if (!fechas) return mensaje('mensaje-pretemporada', `Elige la fecha de inicio y exactamente ${plantilla().dias} días.`);

  // Sesiones marcadas, con su fecha
  const aCrear = [];
  plantilla().semanas.forEach((semana, s) => semana.dias.forEach((d, i) => {
    if (estado.pretemporada[s][i]) aCrear.push({ ...d, fecha: fechas[s][i] });
  }));
  if (!aCrear.length) return mensaje('mensaje-pretemporada', 'No hay ninguna sesión marcada.');

  const boton = $('boton-crear-pretemporada');
  boton.disabled = true;
  const visible = $('pretemporada-visible').checked;
  let creadas = 0;

  try {
    // 1) Tareas que no están en los catálogos: se añaden (todas a la vez)
    const altas = Object.keys(TIPOS_TAREA).map((tipo) => {
      const nombres = new Set(aCrear.flatMap((d) => d.tareas.filter((t) => t[0] === tipo).map((t) => t[1])));
      const nuevas = [...nombres].filter((n) => !estado.catalogo[tipo]?.has(n));
      if (!nuevas.length) return null;
      return db.from('tarea_' + tipo)
        .upsert(nuevas.map((n) => ({ nombre_tarea: n })), { onConflict: 'nombre_tarea', ignoreDuplicates: true })
        .then((r) => { if (!r.error) nuevas.forEach((n) => estado.catalogo[tipo]?.add(n)); return r; });
    }).filter(Boolean);
    const falloCatalogo = (await Promise.all(altas)).find((r) => r.error);
    if (falloCatalogo) throw falloCatalogo.error;

    // 2) Todas las sesiones de una vez (una sola petición)
    mensaje('mensaje-pretemporada', `Creando ${aCrear.length} sesiones…`, 'info');
    const { data: sesiones, error } = await db.from('sesion').insert(aCrear.map((d) => ({
      id_equipo: estado.equipoActual,
      fecha: d.fecha,
      tipo: 'entrenamiento',
      objetivo: d.objetivo,
      duracion_min: d.duracion_min,
      visible_jugadores: visible
    }))).select('id_sesion, fecha');
    if (error) throw error;
    creadas = sesiones.length;

    // Cada fecha tiene una sola sesión de la pretemporada: así se sabe qué id le tocó
    const idPorFecha = new Map(sesiones.map((s) => [s.fecha, s.id_sesion]));

    // 3) Las tareas: una petición por tipo de tarea (5 como mucho), todas a la vez
    const peticiones = Object.keys(TIPOS_TAREA).map((tipo) => {
      const filas = aCrear.flatMap((d) => d.tareas.filter((t) => t[0] === tipo)
        .map(([, nombre, datos]) => ({ id_sesion: idPorFecha.get(d.fecha), nombre_tarea: nombre, ...datos })));
      return filas.length ? db.from('incluye_' + tipo).insert(filas) : null;
    }).filter(Boolean);
    const fallo = (await Promise.all(peticiones)).find((r) => r.error);
    if (fallo) throw fallo.error;

    $('dialogo-pretemporada').close();
    pintarSugerencias();
    await cargarInicio();
    const primera = aFecha(aCrear[0].fecha), ultima = aFecha(aCrear.at(-1).fecha);
    const formato = { day: 'numeric', month: 'long' };
    mensaje('mensaje-semana',
      `Pretemporada creada: ${creadas} sesiones, del ${primera.toLocaleDateString('es-ES', formato)} ` +
      `al ${ultima.toLocaleDateString('es-ES', formato)}.`, 'ok');
  } catch (error) {
    const hechas = creadas ? ` Las ${creadas} sesiones se crearon, pero puede que falten tareas: revísalas desde su día.` : '';
    mensaje('mensaje-pretemporada', explicarError(error) + hechas);
    if (creadas) cargarInicio();
  } finally {
    boton.disabled = false;
  }
});

// ---------------------------------------------------------------------
// 10. ARRANQUE
// Supabase avisa cada vez que cambia la sesión: al abrir la página con
// la sesión ya iniciada, al entrar y al salir.
// ---------------------------------------------------------------------
db.auth.onAuthStateChange((evento, sesion) => {
  // setTimeout: Supabase recomienda no hacer consultas dentro del aviso mismo
  setTimeout(() => {
    if (!sesion) {
      estado.usuario = null;
      estado.equipos = [];
      estado.equipoActual = null;
      estado.pestana = 'inicio';
      estado.diaSesion = null;
      mostrarVista('login');
    } else if (evento === 'INITIAL_SESSION' || evento === 'SIGNED_IN') {
      if (estado.usuario?.id !== sesion.user.id) alEntrar(sesion.user);
    }
  }, 0);
});
