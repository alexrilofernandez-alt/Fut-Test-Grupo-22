// =====================================================================
// video-salto.js · Fut-Test (Grupo 22)
//
// Medir la altura de un salto (CMJ, SJ, Abalakov) con un vídeo, como la
// app My Jump: se marca el fotograma en el que despega y el fotograma en
// el que aterriza, y con el tiempo de vuelo se calcula la altura:
//     altura = 9,81 × tiempo² / 8
// (Balsalobre-Fernández, Glaister y Lockey, 2015, J Sports Sci).
//
// El vídeo se mira en el propio móvil: no se sube a ningún sitio. Solo
// se rellena la casilla del jugador en la ventana «Apuntar».
// =====================================================================

const TEST_CON_VIDEO = ['CMJ', 'SJ', 'Abalakov'];

const vs = {
  casilla: null,
  test: 'CMJ',     // <input> de la ventana Apuntar que se rellenará
  url: null,         // dirección temporal del vídeo (solo en este móvil)
  fpsVideo: 30,      // fotogramas por segundo del archivo (para avanzar de uno en uno)
  total: 0,          // número de fotogramas
  fotograma: 0,
  despega: null,
  aterriza: null,
  intentos: []       // alturas en cm
};

// Altura en cm a partir del tiempo de vuelo en segundos
const alturaPorVuelo = (t) => 9.81 * t * t / 8 * 100;
const cm1 = (v) => v.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Botón de cámara que se pone al lado de cada casilla en «Apuntar»
function botonVideoSalto(casilla, nombreJugador, nombreTest) {
  const b = crear('button', 'boton-video');
  b.type = 'button';
  b.title = 'Medir con vídeo';
  b.setAttribute('aria-label', `Medir con vídeo: ${nombreJugador}`);
  b.appendChild(icono('ti-video'));
  b.addEventListener('click', () => abrirMedidorSalto(casilla, nombreJugador, nombreTest));
  return b;
}

function abrirMedidorSalto(casilla, nombreJugador, nombreTest) {
  vs.casilla = casilla;
  vs.test = nombreTest;
  vs.intentos = [];
  $('vs-jugador').textContent = `${nombreTest} · ${nombreJugador}`;
  mostrarEleccionVideo();
  pintarIntentos();
  $('dialogo-video').showModal();
}

function mostrarEleccionVideo() {
  $('vs-elegir').hidden = false;
  $('vs-medir').hidden = true;
  $('vs-grabar').value = '';
  $('vs-galeria').value = '';
}

// Al elegir o grabar un vídeo
for (const id of ['vs-grabar', 'vs-galeria']) {
  $(id).addEventListener('change', (e) => {
    const archivo = e.target.files?.[0];
    if (archivo) cargarVideoSalto(archivo);
  });
}

async function cargarVideoSalto(archivo) {
  const video = $('vs-video');
  if (vs.url) URL.revokeObjectURL(vs.url);
  vs.url = URL.createObjectURL(archivo);
  vs.despega = vs.aterriza = null;
  $('vs-elegir').hidden = true;
  $('vs-medir').hidden = false;
  mensaje('vs-aviso', 'Cargando el vídeo…');
  video.src = vs.url;
  await new Promise((ok, mal) => {
    video.onloadeddata = ok;
    video.onerror = () => mal(new Error('Este vídeo no se puede abrir en el navegador.'));
  }).catch((e) => { mensaje('vs-aviso', e.message, 'error'); });
  if (!video.duration) return;

  vs.fpsVideo = await detectarFps(video);
  vs.total = Math.max(1, Math.floor(video.duration * vs.fpsVideo));
  $('vs-barra').max = vs.total - 1;
  // Por defecto, «grabado a» = los fps del archivo (en cámara lenta ya guardada a 30 fps se cambia a mano)
  const sel = $('vs-fps');
  if (![...sel.options].some((o) => Number(o.value) === vs.fpsVideo)) sel.appendChild(new Option(vs.fpsVideo, vs.fpsVideo));
  sel.value = String(vs.fpsVideo);
  mensaje('vs-aviso', '');
  irAFotograma(0);
  pintarMarcas();
}

// Fotogramas por segundo del archivo: se reproduce un momento y se mide
// el tiempo más corto entre dos fotogramas. Si el navegador no
// deja medirlo, se supone 30.
async function detectarFps(video) {
  if (!('requestVideoFrameCallback' in HTMLVideoElement.prototype)) return 30;
  const tiempos = [];
  const fps = await new Promise((ok) => {
    const fin = () => {
      video.pause();
      const difs = tiempos.slice(1).map((t, i) => t - tiempos[i]).filter((d) => d > 0.0005).sort((a, b) => a - b);
      if (difs.length < 3) return ok(30);
      // El salto más pequeño entre dos tiempos es un fotograma (los demás son fotogramas que el navegador se saltó)
      const crudo = 1 / difs[0];
      // Se redondea al valor típico más cercano
      const tipicos = [24, 25, 30, 48, 50, 60, 90, 100, 120, 240];
      ok(tipicos.reduce((a, b) => Math.abs(b - crudo) < Math.abs(a - crudo) ? b : a));
    };
    const tope = setTimeout(fin, 1500);
    const cada = (_, meta) => {
      tiempos.push(meta.mediaTime);
      if (tiempos.length >= 20) { clearTimeout(tope); fin(); } else video.requestVideoFrameCallback(cada);
    };
    video.requestVideoFrameCallback(cada);
    video.currentTime = 0;
    video.play().catch(() => { clearTimeout(tope); ok(30); });
  });
  video.pause();
  return fps;
}

function irAFotograma(n) {
  vs.fotograma = Math.min(Math.max(0, n), vs.total - 1);
  // Se va al centro del fotograma para no caer en el anterior por redondeos
  $('vs-video').currentTime = (vs.fotograma + 0.5) / vs.fpsVideo;
  $('vs-barra').value = vs.fotograma;
  $('vs-fotograma').textContent = vs.fotograma;
}

$('vs-barra').addEventListener('input', (e) => irAFotograma(Number(e.target.value)));
for (const b of document.querySelectorAll('[data-vs-paso]')) {
  b.addEventListener('click', () => irAFotograma(vs.fotograma + Number(b.dataset.vsPaso)));
}
$('vs-despega').addEventListener('click', () => { vs.despega = vs.fotograma; pintarMarcas(); });
$('vs-aterriza').addEventListener('click', () => { vs.aterriza = vs.fotograma; pintarMarcas(); });
$('vs-fps').addEventListener('change', pintarMarcas);

// Altura del intento que se está marcando (o null)
function alturaActual() {
  if (vs.despega == null || vs.aterriza == null || vs.aterriza <= vs.despega) return null;
  const fps = Number($('vs-fps').value);
  return { cm: alturaPorVuelo((vs.aterriza - vs.despega) / fps), ms: (vs.aterriza - vs.despega) / fps * 1000, fotogramas: vs.aterriza - vs.despega };
}

function pintarMarcas() {
  $('vs-despega').querySelector('span').textContent = vs.despega ?? '—';
  $('vs-aterriza').querySelector('span').textContent = vs.aterriza ?? '—';
  $('vs-despega').classList.toggle('marcado', vs.despega != null);
  $('vs-aterriza').classList.toggle('marcado', vs.aterriza != null);
  const a = alturaActual();
  $('vs-cm').textContent = a ? `${cm1(a.cm)} cm` : '— cm';
  $('vs-vuelo').textContent = a ? `${Math.round(a.ms)} ms en el aire · ${a.fotogramas} fotogramas` : 'Marca cuándo despega y cuándo aterriza';
  $('vs-guardar-intento').disabled = !a;
  pintarIntentos();
  if (vs.despega != null && vs.aterriza != null && vs.aterriza <= vs.despega) {
    mensaje('vs-aviso', 'El aterrizaje tiene que ir después del despegue.', 'aviso');
  } else if (a && Number($('vs-fps').value) < 100 && a.cm > 60) {
    mensaje('vs-aviso', '¿Era cámara lenta? Si el vídeo va lento, cambia «Grabado a» a 120 o 240 fps.', 'aviso');
  } else if (a && !valorPosible(vs.test, a.cm)) {
    mensaje('vs-aviso', 'Esa altura no parece posible: revisa las marcas o los fps.', 'aviso');
  } else mensaje('vs-aviso', '');
}

$('vs-guardar-intento').addEventListener('click', () => {
  const a = alturaActual();
  if (!a) return;
  vs.intentos.push(Math.round(a.cm * 10) / 10);
  vs.despega = vs.aterriza = null;
  pintarMarcas();
  pintarIntentos();
});

$('vs-otro').addEventListener('click', mostrarEleccionVideo);

// Intentos guardados: se usa el mejor
function pintarIntentos() {
  const caja = $('vs-intentos');
  caja.innerHTML = '';
  const mejor = vs.intentos.length ? Math.max(...vs.intentos) : null;
  const total = mejorAltura();
  vs.intentos.forEach((cm, i) => {
    const chip = crear('span', 'vs-intento' + (cm === mejor ? ' mejor' : ''));
    if (cm === mejor) chip.appendChild(icono('ti-trophy'));
    chip.appendChild(document.createTextNode(` ${i + 1}º · ${cm1(cm)} cm `));
    const quitar = crear('button', 'vs-quitar');
    quitar.type = 'button';
    quitar.setAttribute('aria-label', `Quitar el intento ${i + 1}`);
    quitar.appendChild(icono('ti-x'));
    quitar.addEventListener('click', () => { vs.intentos.splice(i, 1); pintarIntentos(); });
    chip.appendChild(quitar);
    caja.appendChild(chip);
  });
  const usar = $('vs-usar');
  usar.disabled = total == null;
  usar.textContent = total == null ? 'Usar' : `Usar ${cm1(total)} cm`;
}

// El mejor de los intentos guardados y del que se está marcando ahora
function mejorAltura() {
  const a = alturaActual();
  const todos = [...vs.intentos, ...(a ? [Math.round(a.cm * 10) / 10] : [])];
  return todos.length ? Math.max(...todos) : null;
}

$('vs-usar').addEventListener('click', () => {
  const mejor = mejorAltura();
  if (mejor == null || !vs.casilla) return;
  vs.casilla.value = mejor;
  vs.casilla.dispatchEvent(new Event('input', { bubbles: true }));
  $('dialogo-video').close();
});

// Al cerrar, se suelta el vídeo de la memoria
$('dialogo-video').addEventListener('close', () => {
  const video = $('vs-video');
  video.pause();
  video.removeAttribute('src');
  video.load();
  if (vs.url) { URL.revokeObjectURL(vs.url); vs.url = null; }
});
