// =====================================================================
// ift3015.js · Fut-Test (Grupo 22)
//
// 30-15 IFT (Buchheit, 2008): un test que sirve para programar.
//   1. Pitidos dentro de la app: etapas de 30 s de carrera y 15 s de
//      recuperación, empezando a 8 km/h y subiendo 0,5 km/h cada etapa.
//      El entrenador marca quién se retira y los resultados pasan solos
//      a «Apuntar».
//   2. Con la VIFT (velocidad de la última etapa completa) se calculan las
//      distancias de los intervalos de carrera de cada jugador:
//      distancia = VIFT (m/s) × segundos de trabajo × % de la VIFT.
//      Sale en el apartado «Entrenar con la VIFT» del test y al abrir un
//      intermitente (15-15, 30-30…) en una sesión.
// Usa las utilidades de app.js y test.js ($, crear, icono, estado,
// prepararTest, abrirApuntar…). No guarda nada nuevo en la base de datos:
// la VIFT es un resultado normal del test «30-15 IFT».
// =====================================================================

const IFT = {
  inicio: 8,          // km/h de la primera etapa
  subida: 0.5,        // km/h que sube cada etapa
  carrera: 30,        // segundos corriendo
  recuperacion: 15,   // segundos andando
  tramo: 20           // metros entre pitidos (extremos y centro de los 40 m)
};
const ETAPA_IFT = IFT.carrera + IFT.recuperacion;
const velocidadEtapa = (k) => IFT.inicio + k * IFT.subida;   // k = 0 es la primera etapa

// Distancia (m) que corre un jugador con esa VIFT en «segundos» al «pct» %
function distanciaVIFT(vift, segundos, pct) {
  return vift / 3.6 * segundos * pct / 100;
}

// ---------------------------------------------------------------------
// 1. PITIDOS
// El reloj es el del audio (AudioContext): es exacto y al pausar el
// audio se para todo. Los pitidos de cada etapa se programan un poco
// antes de que empiece.
// ---------------------------------------------------------------------
const ift = { ctx: null, t0: null, programadas: new Set(), fuera: new Map(), jugadores: [], bucle: null, voz: true };

async function abrir3015() {
  if (!estado.test || estado.test.idEquipo !== estado.equipoActual) {
    const error = await prepararTest();
    if (error) return avisoFlotante(explicarError(error), 'error');
  }
  pararPitidos();
  ift.t0 = null;
  ift.fuera = new Map();
  ift.jugadores = estado.test.jugadores.map((j) => ({ ...j, juega: true }));
  pintarMarcador3015();
  pintarJugadores3015();
  $('ift-empezar').hidden = false;
  $('ift-pausa').hidden = true;
  $('ift-terminar').hidden = true;
  $('ift-apuntar').disabled = true;
  $('dialogo-3015').showModal();
}

// Un pitido: frecuencia (Hz), cuándo (reloj del audio) y cuánto dura (s)
function pitido(frecuencia, cuando, duracion = 0.12, volumen = 0.5) {
  const o = ift.ctx.createOscillator();
  const g = ift.ctx.createGain();
  o.type = 'square';
  o.frequency.value = frecuencia;
  g.gain.setValueAtTime(0.0001, cuando);
  g.gain.exponentialRampToValueAtTime(volumen, cuando + 0.01);
  g.gain.setValueAtTime(volumen, cuando + duracion - 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);
  o.connect(g).connect(ift.ctx.destination);
  o.start(cuando);
  o.stop(cuando + duracion + 0.02);
}

// Pitidos de la etapa k: salida larga, uno cada 20 m y doble pitido al acabar
function programarEtapa(k) {
  if (ift.programadas.has(k)) return;
  ift.programadas.add(k);
  const inicio = ift.t0 + k * ETAPA_IFT;
  const v = velocidadEtapa(k) / 3.6;
  const cada = IFT.tramo / v;
  pitido(1320, inicio, 0.45, 0.6);                             // ¡Sale!
  for (let t = cada; t < IFT.carrera - 0.25; t += cada) pitido(880, inicio + t);
  pitido(1320, inicio + IFT.carrera, 0.15, 0.6);               // Fin de la carrera
  pitido(1320, inicio + IFT.carrera + 0.25, 0.15, 0.6);
  for (const s of [3, 2, 1]) pitido(660, inicio + ETAPA_IFT - s, 0.08, 0.35);   // Cuenta atrás de la siguiente
}

function empezarPitidos() {
  try {
    ift.ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return avisoFlotante('Este navegador no puede reproducir los pitidos', 'error');
  }
  ift.programadas = new Set();
  ift.t0 = ift.ctx.currentTime + 5;   // 5 s para colocarse (con cuenta atrás)
  for (const s of [3, 2, 1]) pitido(660, ift.t0 - s, 0.08, 0.35);
  programarEtapa(0);
  pedirPantallaEncendida();
  $('ift-empezar').hidden = true;
  $('ift-pausa').hidden = false;
  $('ift-terminar').hidden = false;
  ift.bucle = setInterval(tic3015, 100);
}

// Cada décima: programa la siguiente etapa, anuncia la velocidad y pinta el marcador
function tic3015() {
  if (!ift.ctx || ift.t0 == null) return;
  const t = ift.ctx.currentTime - ift.t0;
  if (t >= 0) {
    const k = Math.floor(t / ETAPA_IFT);
    programarEtapa(k + 1);
    // Al empezar la recuperación, la voz dice la velocidad de la siguiente etapa
    const dentro = t - k * ETAPA_IFT;
    if (dentro > IFT.carrera + 1 && ift.anunciada !== k + 1) {
      ift.anunciada = k + 1;
      decir(`Etapa ${k + 2}: ${velocidadEtapa(k + 1).toLocaleString('es-ES')} kilómetros por hora`);
    }
  }
  pintarMarcador3015();
  if (ift.jugadores.some((j) => j.juega) && ift.jugadores.filter((j) => j.juega).every((j) => ift.fuera.has(j.dni))) terminarPitidos();
}

function decir(textoVoz) {
  if (!ift.voz || !window.speechSynthesis) return;
  try {
    const u = new SpeechSynthesisUtterance(textoVoz);
    u.lang = 'es-ES';
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { /* sin voz no pasa nada: los pitidos siguen */ }
}

async function pausarPitidos() {
  if (!ift.ctx) return;
  const b = $('ift-pausa');
  b.innerHTML = '';
  if (ift.ctx.state === 'running') {
    await ift.ctx.suspend();
    b.append(icono('ti-player-play'), document.createTextNode(' Seguir'));
  } else {
    await ift.ctx.resume();
    b.append(icono('ti-player-pause'), document.createTextNode(' Pausa'));
  }
  pintarMarcador3015();
}

function terminarPitidos() {
  // Los que seguían corriendo se quedan con la última etapa completa
  const etapa = etapaActual3015();
  for (const j of ift.jugadores) if (j.juega && !ift.fuera.has(j.dni)) ift.fuera.set(j.dni, viftAlRetirarse(etapa));
  pararPitidos();
  $('ift-empezar').hidden = true;
  $('ift-pausa').hidden = true;
  $('ift-terminar').hidden = true;
  pintarMarcador3015(true);
  pintarJugadores3015();
}

function pararPitidos() {
  clearInterval(ift.bucle);
  ift.bucle = null;
  try { window.speechSynthesis?.cancel(); } catch { /* nada */ }
  if (ift.ctx) { ift.ctx.close().catch(() => {}); ift.ctx = null; }
  ift.luz?.release?.().catch(() => {});
  ift.luz = null;
}

// Que la pantalla no se apague durante el test (si el navegador lo permite)
async function pedirPantallaEncendida() {
  try { ift.luz = await navigator.wakeLock?.request('screen'); } catch { /* no pasa nada */ }
}

// { k, fase: 'espera' | 'carrera' | 'recuperacion', queda } según el reloj
function etapaActual3015() {
  if (!ift.ctx || ift.t0 == null) return { k: -1, fase: 'espera', queda: 0 };
  const t = ift.ctx.currentTime - ift.t0;
  if (t < 0) return { k: -1, fase: 'espera', queda: -t };
  const k = Math.floor(t / ETAPA_IFT);
  const dentro = t - k * ETAPA_IFT;
  return dentro < IFT.carrera ? { k, fase: 'carrera', queda: IFT.carrera - dentro } : { k, fase: 'recuperacion', queda: ETAPA_IFT - dentro };
}

// VIFT de quien se retira: la última etapa completa
// (corriendo la etapa k → la anterior; en la recuperación de k → la k)
function viftAlRetirarse({ k, fase }) {
  const completa = fase === 'recuperacion' ? k : k - 1;
  return completa >= 0 ? velocidadEtapa(completa) : null;
}

function pintarMarcador3015(final = false) {
  const caja = $('ift-marcador');
  caja.innerHTML = '';
  const e = etapaActual3015();
  const pausado = ift.ctx?.state === 'suspended';
  if (final) {
    caja.className = 'ift-marcador final';
    const corrieron = [...ift.fuera.values()].filter((v) => v != null);
    caja.append(crear('span', 'ift-fase', 'Terminado'),
      crear('strong', 'ift-velocidad', corrieron.length ? `${Math.max(...corrieron).toLocaleString('es-ES')} km/h` : '—'),
      crear('span', 'ift-detalle', corrieron.length ? 'mejor velocidad del grupo · pulsa «Pasar a Apuntar»' : 'Nadie completó una etapa'));
    $('ift-apuntar').disabled = !corrieron.length;
    return;
  }
  const k = e.fase === 'espera' ? 0 : e.k;
  const v = velocidadEtapa(e.fase === 'recuperacion' ? k + 1 : k);
  caja.className = 'ift-marcador ' + e.fase + (pausado ? ' pausado' : '');
  const fase = { espera: ift.t0 == null ? 'Preparados' : 'Colocaos', carrera: '¡Corre!', recuperacion: 'Recupera andando' }[e.fase];
  caja.append(
    crear('span', 'ift-fase', pausado ? 'En pausa' : fase),
    crear('strong', 'ift-reloj', ift.t0 == null ? '0:30' : `0:${String(Math.ceil(e.queda)).padStart(2, '0')}`),
    crear('span', 'ift-velocidad', `${v.toLocaleString('es-ES')} km/h`),
    crear('span', 'ift-detalle', `${e.fase === 'recuperacion' ? 'Siguiente: e' : 'E'}tapa ${(e.fase === 'recuperacion' ? k + 1 : k) + 1} · ${Math.round(v / 3.6 * IFT.carrera)} m en 30 s · pitido cada ${(IFT.tramo / (v / 3.6)).toLocaleString('es-ES', { maximumFractionDigits: 1 })} s`)
  );
}

// Lista de jugadores: quién hace el test y botón «Fuera» para quien se retira
function pintarJugadores3015() {
  const caja = $('ift-jugadores');
  caja.innerHTML = '';
  const empezado = ift.t0 != null;
  for (const j of ift.jugadores) {
    const fila = crear('div', 'ift-jugador' + (ift.fuera.has(j.dni) ? ' fuera' : '') + (j.juega ? '' : ' no-juega'));
    fila.append(crear('span', 'dorsal', j.dorsal ?? '—'), crear('span', 'jugador-nombre', j.nombre_apellidos));
    if (!empezado) {
      // Antes de empezar: marcar quién lo hace
      const l = crear('label', 'ift-juega');
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = j.juega;
      c.setAttribute('aria-label', `${j.nombre_apellidos} hace el test`);
      c.addEventListener('change', () => { j.juega = c.checked; fila.classList.toggle('no-juega', !c.checked); });
      l.appendChild(c);
      fila.appendChild(l);
    } else if (!j.juega) {
      fila.appendChild(crear('span', 'ift-resultado', 'No lo hace'));
    } else if (ift.fuera.has(j.dni)) {
      const v = ift.fuera.get(j.dni);
      const res = crear('span', 'ift-resultado', v != null ? `${v.toLocaleString('es-ES')} km/h` : 'Sin etapa');
      const deshacer = crear('button', 'icono-boton', null);
      deshacer.type = 'button';
      deshacer.title = 'Deshacer';
      deshacer.setAttribute('aria-label', `Deshacer: ${j.nombre_apellidos} sigue corriendo`);
      deshacer.appendChild(icono('ti-arrow-back-up'));
      deshacer.hidden = !ift.ctx;   // al terminar ya no se deshace
      deshacer.addEventListener('click', () => { ift.fuera.delete(j.dni); pintarJugadores3015(); });
      fila.append(res, deshacer);
    } else {
      const b = crear('button', 'boton peligro ift-fuera', ' Fuera');
      b.prepend(icono('ti-hand-stop'));
      b.type = 'button';
      b.addEventListener('click', () => {
        ift.fuera.set(j.dni, viftAlRetirarse(etapaActual3015()));
        pintarJugadores3015();
      });
      fila.appendChild(b);
    }
    caja.appendChild(fila);
  }
}

$('ift-empezar').addEventListener('click', () => {
  if (!ift.jugadores.some((j) => j.juega)) return avisoFlotante('Marca al menos un jugador', 'error');
  empezarPitidos();
  pintarJugadores3015();
});
$('ift-pausa').addEventListener('click', pausarPitidos);
$('ift-terminar').addEventListener('click', terminarPitidos);
$('ift-voz').addEventListener('change', (e) => { ift.voz = e.target.checked; });
$('ift-cerrar').addEventListener('click', () => $('dialogo-3015').close());
$('dialogo-3015').addEventListener('close', pararPitidos);

// Pasa las VIFT a la ventana «Apuntar» (el entrenador revisa y guarda)
$('ift-apuntar').addEventListener('click', async () => {
  const resultados = new Map([...ift.fuera].filter(([, v]) => v != null));
  $('dialogo-3015').close();
  await abrirApuntar('30-15 IFT');
  for (const [dni, v] of resultados) {
    const input = $('apuntar-tabla').querySelector(`input[data-dni="${CSS.escape(dni)}"]`);
    if (input) { input.value = v; input.dispatchEvent(new Event('input')); }
  }
  mensaje('mensaje-apuntar', `${resultados.size} resultados del 30-15 IFT listos: revisa y pulsa «Guardar».`, 'info');
});

// ---------------------------------------------------------------------
// 2. ENTRENAR CON LA VIFT
// ---------------------------------------------------------------------
// Formatos de intervalos cortos: segundos de trabajo y de pausa
const FORMATOS_VIFT = [[15, 15], [30, 30], [10, 20], [20, 20]];
const PCT_VIFT = [90, 95, 100, 105];

function resumenApartadoVIFT(def, filas) {
  const d = filas.map((f) => distanciaVIFT(f.ultima.valor, 15, 95));
  return `15-15 al 95 %: ${Math.round(Math.min(...d))}-${Math.round(Math.max(...d))} m`;
}

// Apartado del test: elegir formato e intensidad → distancia de cada jugador, en grupos
function pintarApartadoVIFT(caja, def, filas) {
  const elegido = estado.test.vift ?? (estado.test.vift = { formato: 0, pct: 95 });
  const tarjeta = crear('div', 'tarjeta');
  tituloInfo(tarjeta, 'Distancias de cada jugador',
    `Cada jugador corre a su propio ritmo: distancia = su velocidad final en el 30-15 (VIFT, en m/s) × segundos de trabajo × % de la VIFT. En los intervalos cortos se suele trabajar entre el 90 y el 105 % de la VIFT (${citaCorta('buchheit2008')}; ${citaCorta('buchheitLaursen2013')}). Los grupos juntan a quienes corren casi la misma distancia, para poner un cono por grupo.`);

  // Formato (15-15, 30-30…) e intensidad
  const controles = crear('div', 'vift-controles');
  const chips = (lista, actual, texto, alElegir) => {
    const g = crear('div', 'chips');
    lista.forEach((x, i) => {
      const b = crear('button', 'chip-boton' + (actual(x, i) ? ' activo' : ''), texto(x));
      b.type = 'button';
      b.addEventListener('click', () => { alElegir(x, i); pintarVistaTest(); });
      g.appendChild(b);
    });
    return g;
  };
  controles.append(
    chips(FORMATOS_VIFT, (x, i) => i === elegido.formato, ([t, p]) => `${t}″-${p}″`, (x, i) => { elegido.formato = i; }),
    chips(PCT_VIFT, (x) => x === elegido.pct, (x) => `${x} %`, (x) => { elegido.pct = x; })
  );
  tarjeta.appendChild(controles);

  const [trabajo, pausa] = FORMATOS_VIFT[elegido.formato];
  const conDist = filas.map((f) => ({ ...f, dist: distanciaVIFT(f.ultima.valor, trabajo, elegido.pct) }))
    .sort((a, b) => b.dist - a.dist);

  // Grupos: distancias redondeadas de 5 en 5 m
  const grupos = new Map();
  for (const f of conDist) {
    const m = Math.round(f.dist / 5) * 5;
    if (!grupos.has(m)) grupos.set(m, []);
    grupos.get(m).push(f);
  }
  const lista = crear('div', 'grupos-vift');
  for (const [m, quienes] of grupos) {
    const g = crear('div', 'grupo-vift');
    const cabeza = crear('div', 'grupo-vift-cabeza');
    cabeza.append(crear('strong', 'grupo-vift-metros', `${m} m`),
      crear('span', null, `en ${trabajo}″ · ${pausa}″ de pausa`));
    const nombres = crear('div', 'tareas');
    for (const f of quienes) {
      const chip = crear('span', 'tarea', `${f.j.nombre_apellidos.split(' ')[0]} · ${formatoValor(f.ultima.valor, def)}`);
      chip.title = `${f.j.nombre_apellidos}: ${conUnidad(f.ultima.valor, def)} → ${f.dist.toLocaleString('es-ES', { maximumFractionDigits: 1 })} m`;
      nombres.appendChild(chip);
    }
    g.append(cabeza, nombres);
    lista.appendChild(g);
  }
  tarjeta.appendChild(lista);
  tarjeta.appendChild(crear('p', 'nota-grafica', `${filas.length} jugadores en ${grupos.size} ${grupos.size === 1 ? 'grupo' : 'grupos'} · ${trabajo}″ al ${elegido.pct} % de su velocidad en el 30-15`));
  caja.appendChild(tarjeta);
}

// ---------------------------------------------------------------------
// En una sesión: al abrir un intermitente («Intermitente 15-15», «30-30»…)
// salen las distancias de cada jugador con su VIFT.
// ---------------------------------------------------------------------
// ¿Es un intermitente? Devuelve { trabajo, pct } o null
function intermitenteDe(t) {
  if (t.tipo !== 'resistencia') return null;
  const m = /(\d{1,2})\s*[-–/]\s*(\d{1,2})/.exec(t.nombre_tarea);
  if (!m) return null;
  const trabajo = Number(m[1]);
  if (trabajo < 5 || trabajo > 60) return null;
  // Intensidad: solo vale si está en % de la VIFT («95 % VIFT», «90-100 % VIFT»: el centro del rango).
  // Un % de la VAM no es lo mismo (la VIFT sale más alta que la VAM): entonces se usa el 95 %
  const p = /(\d{2,3})\s*(?:[-–]\s*(\d{2,3}))?\s*%\s*(?:de\s*la\s*)?VIFT/i.exec(t.prescripcion_intensidad ?? '');
  const pct = p ? (p[2] ? (Number(p[1]) + Number(p[2])) / 2 : Number(p[1])) : 95;
  return { trabajo, pct, supuesto: !p };
}

// Bloque con las distancias (se rellena cuando están los datos de los test)
function bloqueDistanciasVIFT(t) {
  const inter = intermitenteDe(t);
  if (!inter) return null;
  const caja = crear('div', 'distancias-vift');
  const pintar = () => {
    caja.innerHTML = '';
    const def = definicionTest('30-15 IFT');
    const filas = estado.test.jugadores.map((j) => ({ j, toma: ultimaToma('30-15 IFT', j.dni) })).filter((f) => f.toma);
    const titulo = crear('p', 'distancias-vift-titulo');
    titulo.append(icono('ti-run'), document.createTextNode(` Distancia de cada uno en ${inter.trabajo}″ al ${inter.pct.toLocaleString('es-ES')} % de su velocidad en el 30-15`));
    caja.appendChild(titulo);
    if (inter.supuesto) caja.appendChild(crear('p', 'ayuda', 'El ejercicio no dice a qué % de la velocidad del 30-15 (VIFT) se corre: se usa el 95 %. Para otra, escribe p. ej. «90 % VIFT» en la intensidad del ejercicio.'));
    if (!filas.length) {
      caja.appendChild(crear('p', 'ayuda', 'Haz el 30-15 IFT (pestaña Test) y aquí saldrá cuántos metros tiene que correr cada jugador.'));
      return;
    }
    const chips = crear('div', 'tareas');
    for (const f of filas.sort((a, b) => b.toma.valor - a.toma.valor)) {
      const d = distanciaVIFT(f.toma.valor, inter.trabajo, inter.pct);
      const c = crear('span', 'tarea', `${f.j.nombre_apellidos.split(' ')[0]} · ${Math.round(d)} m`);
      c.title = `30-15: ${conUnidad(f.toma.valor, def)}`;
      chips.appendChild(c);
    }
    caja.appendChild(chips);
  };
  if (estado.test && estado.test.idEquipo === estado.equipoActual) pintar();
  else {
    caja.appendChild(crear('p', 'ayuda', 'Calculando distancias…'));
    prepararTest().then((error) => { if (error) caja.innerHTML = ''; else pintar(); });
  }
  return caja;
}
