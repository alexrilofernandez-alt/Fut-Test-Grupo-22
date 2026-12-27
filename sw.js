// Service worker de Fut-Test: guarda una copia de la app para que abra sin internet.
// - Archivos de la app (html, css, js): primero la red; si no hay, la copia guardada.
// - Librerías y letras de CDN: la copia guardada al momento y se actualiza por detrás.
// - Lecturas de Supabase (GET /rest/v1): primero la red; sin red, lo último que se vio.
//   Se borran al cerrar sesión. Lo que se escribe (POST, PATCH…) nunca pasa por aquí.
const VERSION = 'futtest-v12';
const APP = [
  './', 'index.html', 'estilos.css', 'tema-jugador.css', 'logo.svg', 'manifest.webmanifest', 'iconos/icono-192.png',
  'app.js', 'sin-internet.js', 'pizarra.js', 'catalogo-serie.js', 'animaciones.js', 'referencias.js',
  'test.js', 'ift3015.js', 'perfil-fv.js', 'plan-test.js', 'usos-ejercicio.js', 'propuesta.js', 'sesion-bloques.js', 'pretemporada-motor.js', 'ia.js', 'informes.js', 'video-salto.js',
  'riesgo.js', 'lesiones.js', 'jugador.js', 'guia.js', 'ejercicios.js', 'readaptacion-motor.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((claves) => Promise.all(
    claves.filter((k) => k !== VERSION && k !== 'futtest-cdn' && k !== 'futtest-datos').map((k) => caches.delete(k))
  )).then(() => self.clients.claim()));
});

async function redPrimero(peticion, cache) {
  const c = await caches.open(cache);
  try {
    const r = await fetch(peticion);
    if (r.ok) c.put(peticion, r.clone());
    return r;
  } catch (error) {
    const guardada = await c.match(peticion, { ignoreSearch: peticion.mode === 'navigate' });
    if (guardada) return guardada;
    if (peticion.mode === 'navigate') return (await c.match('index.html')) ?? Response.error();
    throw error;
  }
}

async function copiaPrimero(peticion) {
  const c = await caches.open('futtest-cdn');
  const guardada = await c.match(peticion);
  // Se pide también a la red para tener la copia al día la próxima vez
  const nueva = fetch(peticion).then((r) => { if (r.ok || r.type === 'opaque') c.put(peticion, r.clone()); return r; });
  if (guardada) { nueva.catch(() => {}); return guardada; }
  return nueva;
}

self.addEventListener('fetch', (e) => {
  const p = e.request;
  if (p.method !== 'GET') return;
  const url = new URL(p.url);
  if (url.origin === location.origin) return e.respondWith(redPrimero(p, VERSION));
  if (/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.host)) return e.respondWith(copiaPrimero(p));
  if (url.host.endsWith('.supabase.co') && url.pathname.startsWith('/rest/v1/')) return e.respondWith(redPrimero(p, 'futtest-datos'));
});
