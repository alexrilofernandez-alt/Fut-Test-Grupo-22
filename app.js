// Conexión a Supabase con la publishable key (pública por diseño).
// La seguridad de los datos depende de las políticas RLS de Supabase.
const supabase = window.supabase.createClient(
  'https://zvgqkhwbwewmsgueramu.supabase.co',
  'sb_publishable_gveFQF3Uw3biwSR5XVy-oA_lyjIsjJd'
);

async function cargarJugadores() {
  const estado = document.getElementById('estado');
  const lista = document.getElementById('lista-jugadores');

  const { data, error } = await supabase
    .from('jugador')
    .select('nombre_apellidos, dorsal, posicion')
    .order('dorsal');

  if (error) {
    estado.textContent = 'No se pudo leer la tabla jugador: ' + error.message;
    estado.className = 'error';
    return;
  }

  estado.textContent = 'Conectado a Supabase correctamente.';
  estado.className = 'ok';

  if (data.length === 0) {
    lista.innerHTML = '<li>Todavía no hay jugadores registrados (o las políticas RLS no permiten verlos sin iniciar sesión).</li>';
    return;
  }

  for (const j of data) {
    const li = document.createElement('li');
    li.textContent = `${j.dorsal ?? '–'} · ${j.nombre_apellidos} (${j.posicion ?? 'sin posición'})`;
    lista.appendChild(li);
  }
}

cargarJugadores();
