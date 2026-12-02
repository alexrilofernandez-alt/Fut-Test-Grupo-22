// Conexión a Supabase con la publishable key (pública por diseño).
// La seguridad de los datos depende de las políticas RLS de Supabase.
//
// Ojo: la librería de Supabase ya ocupa el nombre global "supabase",
// por eso nuestro cliente se llama "db". Si lo llamamos "supabase",
// el navegador da un error y la página se queda en "Comprobando…".
const db = window.supabase.createClient(
  'https://zvgqkhwbwewmsgueramu.supabase.co',
  'sb_publishable_gveFQF3Uw3biwSR5XVy-oA_lyjIsjJd'
);

async function cargarJugadores() {
  const estado = document.getElementById('estado');
  const lista = document.getElementById('lista-jugadores');

  const { data, error } = await db
    .from('jugador')
    .select('nombre_apellidos, dorsal, posicion')
    .order('dorsal');

  // 42501 = "permiso denegado": Supabase responde, pero los datos
  // solo se pueden ver con sesión iniciada (así lo decidimos en 002_seguridad).
  if (error && error.code === '42501') {
    estado.textContent = 'Conectado a Supabase. Para ver los datos hay que iniciar sesión (todavía no está hecho).';
    estado.className = 'ok';
    lista.innerHTML = '<li>Sin sesión iniciada no se pueden ver los jugadores.</li>';
    return;
  }

  if (error) {
    estado.textContent = 'Error al conectar con Supabase: ' + error.message;
    estado.className = 'error';
    return;
  }

  estado.textContent = 'Conectado a Supabase correctamente.';
  estado.className = 'ok';

  if (data.length === 0) {
    lista.innerHTML = '<li>Todavía no hay jugadores registrados.</li>';
    return;
  }

  for (const j of data) {
    const li = document.createElement('li');
    li.textContent = `${j.dorsal ?? '–'} · ${j.nombre_apellidos} (${j.posicion ?? 'sin posición'})`;
    lista.appendChild(li);
  }
}

cargarJugadores();
