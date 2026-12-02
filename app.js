// =====================================================================
// app.js · Fut-Test (Grupo 22)
// Inicio de sesión, creación de equipos y alta de jugadores.
//
// Cómo está organizado:
//   1. Conexión a Supabase
//   2. Utilidades (mostrar vistas y mensajes)
//   3. Sesión: entrar, salir y ficha del cuerpo técnico
//   4. Equipos
//   5. Jugadores
//   6. Arranque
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

// Datos que la app recuerda mientras está abierta
const estado = {
  usuario: null,        // cuenta con la sesión iniciada (Supabase Auth)
  equipos: [],          // equipos que lleva este usuario
  equipoActual: null    // id_equipo del equipo seleccionado
};

// ---------------------------------------------------------------------
// 2. UTILIDADES
// ---------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

// Enseña una de las vistas principales y oculta las demás
function mostrarVista(nombre) {
  for (const v of ['cargando', 'login', 'perfil', 'app']) {
    $('vista-' + v).hidden = (v !== nombre);
  }
  $('usuario').hidden = (nombre === 'login' || nombre === 'cargando');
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
    return 'Ya existe un jugador con ese DNI.';
  }
  if (error.code === '23514') return 'Algún dato no es válido (revisa dorsal, altura, peso o temporada).';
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
  if (!fecha) return '–';
  const hoy = new Date();
  const nac = new Date(fecha);
  let edad = hoy.getFullYear() - nac.getFullYear();
  const aunNoCumple = hoy.getMonth() < nac.getMonth() ||
    (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate());
  return aunNoCumple ? edad - 1 : edad;
}

// ---------------------------------------------------------------------
// 3. SESIÓN
// ---------------------------------------------------------------------

// Entrar con email y contraseña
$('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button');
  boton.disabled = true;
  mensaje('mensaje-login', '');

  const { email, password } = datosFormulario(e.target);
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
    // ¿Es un jugador? (su email está en la tabla "jugador")
    const { data: jugador } = await db
      .from('jugador')
      .select('nombre_apellidos')
      .maybeSingle();
    if (jugador) {
      estado.usuario = null;
      await db.auth.signOut();
      mensaje('mensaje-login', `Hola, ${jugador.nombre_apellidos}. La parte de la app para jugadores todavía no está lista.`, 'ok');
      return;
    }
    // Primera vez del cuerpo técnico: pedimos el nombre para crear su ficha
    mostrarVista('perfil');
    return;
  }

  $('usuario-nombre').textContent = ficha.nombre_apellidos;
  mostrarVista('app');
  await cargarEquipos();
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
// 4. EQUIPOS
// ---------------------------------------------------------------------

// Equipos que lleva el usuario (a través de la tabla "dirige")
async function cargarEquipos() {
  const { data, error } = await db
    .from('dirige')
    .select('rol, equipo (id_equipo, nombre, categoria, temporada)')
    .eq('id_usuario', estado.usuario.id);

  if (error) return mensaje('mensaje-equipo', explicarError(error));

  estado.equipos = data
    .map((fila) => ({ ...fila.equipo, rol: fila.rol }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const select = $('select-equipo');
  select.innerHTML = '';
  for (const eq of estado.equipos) {
    const opcion = document.createElement('option');
    opcion.value = eq.id_equipo;
    opcion.textContent = eq.nombre + (eq.temporada ? ` (${eq.temporada})` : '');
    select.appendChild(opcion);
  }

  const hayEquipos = estado.equipos.length > 0;
  $('selector-equipo').hidden = !hayEquipos;
  $('sin-equipos').hidden = hayEquipos;
  $('form-equipo').hidden = hayEquipos;   // sin equipos, el formulario sale abierto
  $('seccion-jugadores').hidden = !hayEquipos;

  if (hayEquipos) {
    // Mantener el equipo que estaba elegido, si sigue existiendo
    const sigue = estado.equipos.some((eq) => eq.id_equipo === estado.equipoActual);
    estado.equipoActual = sigue ? estado.equipoActual : estado.equipos[0].id_equipo;
    select.value = estado.equipoActual;
    await cargarJugadores();
  }
}

$('select-equipo').addEventListener('change', async (e) => {
  estado.equipoActual = Number(e.target.value);
  await cargarJugadores();
});

$('boton-nuevo-equipo').addEventListener('click', () => {
  $('form-equipo').hidden = false;
  mensaje('mensaje-equipo', '');
});

$('cancelar-equipo').addEventListener('click', () => {
  $('form-equipo').reset();
  $('form-equipo').hidden = estado.equipos.length > 0;
});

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

  e.target.reset();
  estado.equipoActual = idEquipo;
  await cargarEquipos();
  $('form-equipo').hidden = true;
});

// ---------------------------------------------------------------------
// 5. JUGADORES
// ---------------------------------------------------------------------

async function cargarJugadores() {
  const equipo = estado.equipos.find((eq) => eq.id_equipo === estado.equipoActual);
  $('titulo-jugadores').textContent = 'Jugadores · ' + equipo.nombre;

  const { data, error } = await db
    .from('jugador')
    .select('dni, nombre_apellidos, dorsal, posicion, fecha_nacimiento, altura_cm, peso_kg, pierna_dominante')
    .eq('id_equipo', estado.equipoActual)
    .order('dorsal', { nullsFirst: false })
    .order('nombre_apellidos');

  if (error) return mensaje('mensaje-jugador', explicarError(error));

  const cuerpo = $('tabla-jugadores').querySelector('tbody');
  cuerpo.innerHTML = '';

  for (const j of data) {
    const fila = document.createElement('tr');
    const celdas = [
      j.dorsal ?? '–',
      j.nombre_apellidos,
      j.posicion ?? '–',
      calcularEdad(j.fecha_nacimiento),
      j.altura_cm ? j.altura_cm + ' cm' : '–',
      j.peso_kg ? j.peso_kg + ' kg' : '–',
      j.pierna_dominante ?? '–'
    ];
    for (const valor of celdas) {
      const td = document.createElement('td');
      td.textContent = valor;   // textContent: el texto nunca se interpreta como código
      fila.appendChild(td);
    }

    const tdBorrar = document.createElement('td');
    const boton = document.createElement('button');
    boton.textContent = 'Borrar';
    boton.className = 'peligro';
    boton.addEventListener('click', () => borrarJugador(j));
    tdBorrar.appendChild(boton);
    fila.appendChild(tdBorrar);

    cuerpo.appendChild(fila);
  }

  $('tabla-jugadores').hidden = data.length === 0;
  $('sin-jugadores').hidden = data.length > 0;
}

$('boton-nuevo-jugador').addEventListener('click', () => {
  $('form-jugador').hidden = false;
  mensaje('mensaje-jugador', '');
});

$('cancelar-jugador').addEventListener('click', () => {
  $('form-jugador').reset();
  $('form-jugador').hidden = true;
});

// Dar de alta: el jugador se guarda en el equipo seleccionado
$('form-jugador').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;

  const jugador = datosFormulario(e.target);
  jugador.id_equipo = estado.equipoActual;
  jugador.dni = jugador.dni.toUpperCase();

  const { error } = await db.from('jugador').insert(jugador);

  boton.disabled = false;
  if (error) return mensaje('mensaje-jugador', explicarError(error));

  e.target.reset();
  mensaje('mensaje-jugador', 'Jugador guardado.', 'ok');
  await cargarJugadores();
});

async function borrarJugador(j) {
  if (!confirm(`¿Borrar a ${j.nombre_apellidos}? Se borrarán también sus resultados y su RPE.`)) return;
  const { error } = await db.from('jugador').delete().eq('dni', j.dni);
  if (error) return mensaje('mensaje-jugador', explicarError(error));
  await cargarJugadores();
}

// ---------------------------------------------------------------------
// 6. ARRANQUE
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
      mostrarVista('login');
    } else if (evento === 'INITIAL_SESSION' || evento === 'SIGNED_IN') {
      if (estado.usuario?.id !== sesion.user.id) alEntrar(sesion.user);
    }
  }, 0);
});
