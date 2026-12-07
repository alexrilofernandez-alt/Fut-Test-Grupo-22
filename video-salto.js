// =====================================================================
// video-salto.js · Fut-Test (Grupo 22)
//
// Medir un test con un vídeo, contando fotogramas. Se marcan dos
// fotogramas y el tiempo entre ellos = fotogramas ÷ fps.
//  · Saltos (CMJ, SJ, Abalakov), como la app My Jump: se marca cuándo
//    despega y cuándo aterriza, y con el tiempo de vuelo
//        altura = 9,81 × tiempo² / 8
//    (Balsalobre-Fernández, Glaister y Lockey, 2015, J Sports Sci).
//  · Sprints (10 y 30 m), como la app My Sprint: se marca cuándo sale y
//    cuándo cruza la línea, y ese tiempo es el resultado.
//  · 505: con el móvil en la línea de los 5 m, se marca cuando la cruza
//    a la ida y cuando la vuelve a cruzar tras girar.
//
// El vídeo se mira en el propio móvil: no se sube a ningún sitio. Solo
// se rellena la casilla del jugador en la ventana «Apuntar».
// =====================================================================

// Cómo se mide cada tipo de test con vídeo
const MODOS_VIDEO = {
  salto: {
    tests: ['CMJ', 'SJ', 'Abalakov'],
    marcas: [['Despega', 'ti-arrow-bar-up'], ['Aterriza', 'ti-arrow-bar-to-down']],
    // segundos entre las dos marcas → resultado
    calcular: (t) => 9.81 * t * t / 8 * 100,
    unidad: 'cm', decimales: 1, mejor: Math.max,
    detalle: (t, f) => `${Math.round(t * 1000)} ms en el aire · ${f} fotogramas`,
    falta: 'Marca cuándo despega y cuándo aterriza',
    orden: 'El aterrizaje tiene que ir después del despegue.',
    consejo: 'De lado, a la altura de los pies y en cámara lenta',
    ayuda: 'Graba de lado, con el móvil quieto a la altura de los pies y en cámara lenta (120 o 240 fps): así el error es de menos de 1 cm; a 30 fps puede ser de unos 4 cm. Para la cámara lenta, graba con la cámara del móvil y elige el vídeo de la galería. Marca el primer fotograma con los dos pies en el aire y el primero en el que vuelven a tocar el suelo. Altura = 9,81 × tiempo de vuelo² / 8 (Balsalobre-Fernández et al., 2015, J Sports Sci). El vídeo no sale del móvil: solo se guardan los centímetros.'
  },
  sprint: {
    tests: ['Sprint 10 m', 'Sprint 30 m'],
    marcas: [['Sale', 'ti-flag'], ['Cruza', 'ti-flag-check']],
    calcular: (t) => t,
    unidad: 's', decimales: 2, mejor: Math.min,
    detalle: (t, f) => `${f} fotogramas`,
    falta: 'Marca cuándo sale y cuándo cruza la línea',
    orden: 'La llegada tiene que ir después de la salida.',
    consejo: 'De lado, a la altura de la línea de llegada y en cámara lenta',
    ayuda: 'Pon el móvil quieto, de lado y justo a la altura de la línea de llegada (si grabas en diagonal parece que cruza antes o después). Mejor en cámara lenta: a 240 fps cada fotograma son 4 milésimas; a 30 fps, 33. Que se vea también la salida o, si no cabe, al menos el primer movimiento. Marca «Sale» en el primer fotograma en que el jugador se mueve y «Cruza» cuando el pecho pasa la línea. Así se cuenta también el tiempo de reacción: los tiempos salen algo más lentos que con fotocélulas (que empiezan a contar cuando corta la primera). El vídeo no sale del móvil: solo se guarda el tiempo.'
  }
};
MODOS_VIDEO.giro = {
  ...MODOS_VIDEO.sprint,
  tests: ['505'],
  marcas: [['Ida', 'ti-arrow-right'], ['Vuelta', 'ti-arrow-back-up']],
  falta: 'Marca cuándo cruza la línea a la ida y a la vuelta',
  orden: 'La vuelta tiene que ir después de la ida.',
  consejo: 'De lado, a la altura de la línea de los 5 m y en cámara lenta',
  ayuda: 'Pon el móvil quieto, de lado y justo a la altura de la línea donde iría la fotocélula (a 5 m del giro). El jugador sale 10 m antes, cruza la línea, gira 180° en la línea de los 5 m y vuelve. Marca «Ida» cuando el pecho cruza la línea al ir y «Vuelta» cuando la vuelve a cruzar. Mejor en cámara lenta (120 o 240 fps). Se apunta cada pie de giro por separado. El vídeo no sale del móvil: solo se guarda el tiempo.'
};
const modoVideoDe = (nombreTest) => Object.values(MODOS_VIDEO).find((m) => m.tests.includes(nombreTest)) ?? null;
const TEST_CON_VIDEO = Object.values(MODOS_VIDEO).flatMap((m) => m.tests);

const vs = {
  casilla: null,
  test: 'CMJ',
  modo: MODOS_VIDEO.salto,     // <input> de la ventana Apuntar que se rellenará
  url: null,         // dirección temporal del vídeo (solo en este móvil)
  fpsVideo: 30,      // fotogramas por segundo del archivo (para avanzar de uno en uno)
  total: 0,          // número de fotogramas
  fotograma: 0,
  despega: null,
  aterriza: null,
  intentos: []       // resultados (cm o s)
};

// Altura en cm a partir del tiempo de vuelo en segundos
const alturaPorVuelo = (t) => MODOS_VIDEO.salto.calcular(t);
const redondearVideo = (v) => Number(v.toFixed(vs.modo.decimales));
const conUnidadVideo = (v) => `${v.toLocaleString('es-ES', { minimumFractionDigits: vs.modo.decimales, maximumFractionDigits: vs.modo.decimales })} ${vs.modo.unidad}`;

// Botón de cámara que se pone al lado de cada casilla en «Apuntar»
function botonVideoSalto(casilla, nombreJugador, nombreTest, lado = null) {
  const b = crear('button', 'boton-video');
  b.type = 'button';
  b.title = 'Medir con vídeo';
  b.setAttribute('aria-label', `Medir con vídeo: ${nombreJugador}${lado ? ', ' + lado : ''}`);
  b.appendChild(icono('ti-video'));
  b.addEventListener('click', () => abrirMedidorSalto(casilla, nombreJugador + (lado ? ' · ' + lado : ''), nombreTest));
  return b;
}

function abrirMedidorSalto(casilla, nombreJugador, nombreTest) {
  vs.casilla = casilla;
  vs.test = nombreTest;
  vs.modo = modoVideoDe(nombreTest) ?? MODOS_VIDEO.salto;
  $('vs-ayuda').textContent = vs.modo.ayuda;
  $('vs-consejo').textContent = vs.modo.consejo;
  for (const [id, [texto, ic]] of [['vs-despega', vs.modo.marcas[0]], ['vs-aterriza', vs.modo.marcas[1]]]) {
    $(id).querySelector('b').textContent = texto;
    $(id).querySelector('.ti').className = 'ti ' + ic;
  }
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

// Resultado del intento que se está marcando (o null)
function alturaActual() {
  if (vs.despega == null || vs.aterriza == null || vs.aterriza <= vs.despega) return null;
  const fps = Number($('vs-fps').value);
  const t = (vs.aterriza - vs.despega) / fps;
  return { valor: vs.modo.calcular(t), segundos: t, fotogramas: vs.aterriza - vs.despega };
}

function pintarMarcas() {
  $('vs-despega').querySelector('span').textContent = vs.despega ?? '—';
  $('vs-aterriza').querySelector('span').textContent = vs.aterriza ?? '—';
  $('vs-despega').classList.toggle('marcado', vs.despega != null);
  $('vs-aterriza').classList.toggle('marcado', vs.aterriza != null);
  const a = alturaActual();
  $('vs-cm').textContent = a ? conUnidadVideo(a.valor) : `— ${vs.modo.unidad}`;
  $('vs-vuelo').textContent = a ? vs.modo.detalle(a.segundos, a.fotogramas) : vs.modo.falta;
  $('vs-guardar-intento').disabled = !a;
  pintarIntentos();
  if (vs.despega != null && vs.aterriza != null && vs.aterriza <= vs.despega) {
    mensaje('vs-aviso', vs.modo.orden, 'aviso');
  } else if (a && Number($('vs-fps').value) < 100 && !valorPosible(vs.test, a.valor) && (vs.modo === MODOS_VIDEO.sprint || a.valor > 60)) {
    mensaje('vs-aviso', '¿Era cámara lenta? Si el vídeo va lento, cambia «Grabado a» a 120 o 240 fps.', 'aviso');
  } else if (a && !valorPosible(vs.test, a.valor)) {
    mensaje('vs-aviso', 'Esa altura no parece posible: revisa las marcas o los fps.', 'aviso');
  } else mensaje('vs-aviso', '');
}

$('vs-guardar-intento').addEventListener('click', () => {
  const a = alturaActual();
  if (!a) return;
  vs.intentos.push(redondearVideo(a.valor));
  vs.despega = vs.aterriza = null;
  pintarMarcas();
  pintarIntentos();
});

$('vs-otro').addEventListener('click', mostrarEleccionVideo);

// Intentos guardados: se usa el mejor
function pintarIntentos() {
  const caja = $('vs-intentos');
  caja.innerHTML = '';
  const mejor = vs.intentos.length ? vs.modo.mejor(...vs.intentos) : null;
  const total = mejorAltura();
  vs.intentos.forEach((cm, i) => {
    const chip = crear('span', 'vs-intento' + (cm === mejor ? ' mejor' : ''));
    if (cm === mejor) chip.appendChild(icono('ti-trophy'));
    chip.appendChild(document.createTextNode(` ${i + 1}º · ${conUnidadVideo(cm)} `));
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
  usar.textContent = total == null ? 'Usar' : `Usar ${conUnidadVideo(total)}`;
}

// El mejor de los intentos guardados y del que se está marcando ahora
function mejorAltura() {
  const a = alturaActual();
  const todos = [...vs.intentos, ...(a ? [redondearVideo(a.valor)] : [])];
  return todos.length ? vs.modo.mejor(...todos) : null;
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
