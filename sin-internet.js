// =====================================================================
// SIN INTERNET (cola de cambios) e INSTALAR EN EL MÓVIL
// ---------------------------------------------------------------------
// Si no hay conexión, el wellness, el RPE y los resultados de test no se pierden:
// se guardan en el navegador (localStorage, clave «futtest-cola») y se mandan a
// Supabase solos en cuanto vuelve internet. Abajo sale un aviso con lo pendiente.
// El «service worker» (sw.js) guarda una copia de la página para que abra sin red.
// =====================================================================
const CLAVE_COLA = 'futtest-cola';

function leerCola() {
  try { return JSON.parse(localStorage.getItem(CLAVE_COLA) || '[]'); } catch { return []; }
}
function escribirCola(cola) {
  try { localStorage.setItem(CLAVE_COLA, JSON.stringify(cola)); } catch { /* sin sitio: no pasa nada */ }
  pintarAvisoConexion();
}

// ¿El error es por no tener internet? (no por permisos ni datos mal)
function esFalloDeRed(error) {
  if (!navigator.onLine) return true;
  const m = String(error?.message ?? error ?? '');
  return /failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(m);
}

// Cada tipo de cambio sabe cómo mandarse a Supabase
const ENVIOS_COLA = {
  async bienestar(fila) {
    return db.from('bienestar').upsert(fila, { onConflict: 'dni,fecha' });
  },
  async rpe({ id_sesion, dni, rpe, minutos, existe }) {
    if (existe) return db.from('realiza').update({ rpe, minutos }).eq('id_sesion', id_sesion).eq('dni', dni);
    const r = await db.from('realiza').insert({ id_sesion, dni, rpe, minutos });
    // Si ya estaba (por ejemplo, la creó el entrenador mientras), se actualiza
    if (r.error?.code === '23505') return db.from('realiza').update({ rpe, minutos }).eq('id_sesion', id_sesion).eq('dni', dni);
    return r;
  },
  async test({ nueva, id_sesion, guardar, borrar, nombre_test }) {
    let id = id_sesion;
    if (nueva) {
      const { data, error } = await db.from('sesion').insert(nueva.sesion).select('id_sesion').single();
      if (error) return { error };
      id = data.id_sesion;
      const r = await db.from('realiza').insert(nueva.dnis.map((dni) => ({ id_sesion: id, dni })));
      if (r.error) return r;
    }
    if (guardar.length) {
      const r = await db.from('resultado').upsert(guardar.map((g) => ({ ...g, id_sesion: id })),
        { onConflict: 'dni,nombre_test,id_sesion,parametro,lado' });
      if (r.error) return r;
    }
    for (const f of borrar) {
      const r = await db.from('resultado').delete().eq('dni', f.dni).eq('nombre_test', f.nombre_test)
        .eq('id_sesion', id).eq('parametro', f.parametro).eq('lado', f.lado);
      if (r.error) return r;
    }
    if (guardar.length) {
      await db.from('incluye_test').upsert({ id_sesion: id, nombre_test, orden: 99 },
        { onConflict: 'id_sesion,nombre_test', ignoreDuplicates: true });
    }
    return { error: null };
  }
};

// Apunta un cambio en la cola (lo usa quien detecta que no hay red)
function encolar(tipo, datos, texto) {
  const cola = leerCola();
  cola.push({ tipo, datos, texto, cuando: new Date().toISOString() });
  escribirCola(cola);
}

// Intenta guardar; si no hay internet, lo deja en la cola.
// Devuelve { error } como Supabase, y enCola = true si se guardó para después.
async function guardarOEncolar(tipo, datos, texto) {
  if (!navigator.onLine) { encolar(tipo, datos, texto); return { error: null, enCola: true }; }
  try {
    const r = await ENVIOS_COLA[tipo](datos);
    if (r?.error && esFalloDeRed(r.error)) { encolar(tipo, datos, texto); return { error: null, enCola: true }; }
    return { error: r?.error ?? null };
  } catch (error) {
    if (esFalloDeRed(error)) { encolar(tipo, datos, texto); return { error: null, enCola: true }; }
    return { error };
  }
}

// Manda lo pendiente, en orden. Para en cuanto falla la red; si Supabase rechaza
// un cambio (permisos, datos), lo quita para no atascar la cola y avisa.
let enviandoCola = false;
async function vaciarCola() {
  if (enviandoCola || !navigator.onLine) return;
  let cola = leerCola();
  if (!cola.length) return;
  enviandoCola = true;
  let enviados = 0;
  const rechazados = [];
  try {
    while (cola.length) {
      const c = cola[0];
      let r;
      try { r = await ENVIOS_COLA[c.tipo]?.(c.datos) ?? { error: { message: 'tipo desconocido' } }; }
      catch (error) { r = { error }; }
      if (r.error && esFalloDeRed(r.error)) break;
      if (r.error) rechazados.push(c.texto || c.tipo); else enviados++;
      cola = cola.slice(1);
      escribirCola(cola);
    }
  } finally { enviandoCola = false; }
  if (typeof avisoFlotante === 'function') {
    if (enviados) avisoFlotante(`Ya hay internet: ${enviados} ${enviados === 1 ? 'cambio enviado' : 'cambios enviados'}`);
    if (rechazados.length) avisoFlotante(`No se pudo guardar: ${rechazados.join(', ')}`);
  }
}

// Aviso abajo: «Sin internet» y/o «N cambios por enviar»
function pintarAvisoConexion() {
  let aviso = document.getElementById('aviso-conexion');
  if (!aviso) {
    aviso = document.createElement('div');
    aviso.id = 'aviso-conexion';
    aviso.setAttribute('role', 'status');
    document.body.appendChild(aviso);
  }
  const pendientes = leerCola().length;
  const sinRed = !navigator.onLine;
  aviso.hidden = !sinRed && !pendientes;
  aviso.innerHTML = '';
  const i = document.createElement('i');
  i.className = 'ti ' + (sinRed ? 'ti-wifi-off' : 'ti-cloud-upload');
  aviso.appendChild(i);
  const partes = [];
  if (sinRed) partes.push('Sin internet');
  if (pendientes) partes.push(`${pendientes} ${pendientes === 1 ? 'cambio' : 'cambios'} por enviar`);
  else if (sinRed) partes.push('lo que guardes se enviará al volver');
  aviso.appendChild(document.createTextNode(' ' + partes.join(' · ')));
}

window.addEventListener('online', () => { pintarAvisoConexion(); vaciarCola(); });
window.addEventListener('offline', pintarAvisoConexion);
setInterval(() => { if (leerCola().length) vaciarCola(); }, 30000);
pintarAvisoConexion();

// Al entrar con la cuenta se manda lo pendiente; al salir se borran los datos guardados para leer sin red
db.auth.onAuthStateChange((evento, sesion) => {
  if (sesion) setTimeout(vaciarCola, 500);
  if (evento === 'SIGNED_OUT' && 'caches' in window) caches.delete('futtest-datos').catch(() => {});
});

// ---------------------------------------------------------------------
// INSTALAR EN EL MÓVIL (service worker + botón «Instalar»)
// ---------------------------------------------------------------------
// Solo en la web publicada (https): en local y en las pruebas no se registra.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Android/Chrome: guarda el aviso de instalación para lanzarlo con el botón
let avisoInstalar = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  avisoInstalar = e;
  document.querySelectorAll('.boton-instalar').forEach((b) => { b.hidden = false; });
});
window.addEventListener('appinstalled', () => {
  avisoInstalar = null;
  document.querySelectorAll('.boton-instalar').forEach((b) => { b.hidden = true; });
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('.boton-instalar');
  if (!b) return;
  if (avisoInstalar) { avisoInstalar.prompt(); await avisoInstalar.userChoice; avisoInstalar = null; return; }
  const texto = /iphone|ipad|ipod/i.test(navigator.userAgent)
    ? 'En Safari: pulsa Compartir (el cuadrado con la flecha) y luego «Añadir a pantalla de inicio».'
    : 'En el menú del navegador (⋮), pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».';
  if (typeof confirmar === 'function') confirmar({ titulo: 'Instalar Fut-Test', texto, boton: 'Entendido', icono: 'ti-download', peligro: false });
  else alert(texto);
});
// iPhone: no hay aviso automático; el botón explica cómo hacerlo con Safari
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone) {
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('.boton-instalar').forEach((b) => { b.hidden = false; }));
}
