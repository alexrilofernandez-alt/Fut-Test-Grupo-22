// =====================================================================
// jugador.js · Fut-Test (Grupo 22)
//
// LA APP DEL JUGADOR (tema verde). Se carga después de app.js y test.js y
// usa sus utilidades ($, crear, db, fechaISO, aFecha, sumarDias, mensaje,
// explicarError, avisoFlotante, CONSULTA_SESION, tareasAgrupadas…).
//
// Qué ve el jugador:
//   · Inicio: la sesión de hoy (si el entrenador la deja ver), lo que tiene
//     que rellenar (wellness de hoy y RPE de las sesiones) y el calendario
//     del mes con qué es cada día.
//   · Mis test: sus resultados, si el entrenador lo permite.
//   · Readaptación: sus ejercicios, si está lesionado y están visibles.
//
// Algunas partes usan la migración 011 (ya aplicada): calendario con las
// sesiones ocultas, apuntar el RPE y el permiso de ver los test.
// =====================================================================

const J = {
  jugador: null,       // su ficha (dni, nombre, equipo…)
  pestana: 'inicio',
  mes: null,           // mes que enseña el calendario
  sesiones: [],        // sesiones visibles cercanas (con tareas)
  realiza: [],         // sus RPE apuntados
  bienestarHoy: null,  // su wellness de hoy (si ya lo rellenó)
  lesion: null,        // su lesión activa (si tiene)
  hayMigracion011: null
};

// Escala de RPE (CR-10 de Borg, adaptada por Foster)
const ESCALA_RPE = ['Reposo', 'Muy, muy fácil', 'Fácil', 'Moderado', 'Algo duro', 'Duro', 'Duro', 'Muy duro', 'Muy duro', 'Muy, muy duro', 'Máximo'];

// Preguntas del wellness (índice de Hooper): 1 = muy bien … 7 = muy mal
const PREGUNTAS_WELLNESS = [
  ['sueno', '¿Cómo has dormido?', 'Muy bien', 'Muy mal'],
  ['fatiga', '¿Cómo de cansado estás?', 'Nada', 'Muchísimo'],
  ['dolor_muscular', '¿Tienes agujetas o dolor muscular?', 'Nada', 'Muchísimo'],
  ['estres', '¿Cómo de estresado estás?', 'Nada', 'Muchísimo']
];

// ---------------------------------------------------------------------
// ENTRAR
// ---------------------------------------------------------------------
async function entrarJugador(jugador) {
  J.jugador = jugador;
  pintarCabeceraJugador();
  mostrarVista('jugador');
  if (typeof cargarTestsProgramados === 'function') await cargarTestsProgramados();   // test.js (incluye_test)
  await jMostrarPestana('inicio');
}

function pintarCabeceraJugador() {
  const j = J.jugador;
  const partes = j.nombre_apellidos.trim().split(/\s+/);
  const hora = new Date().getHours();
  const saludo = hora < 6 ? 'Buenas noches' : hora < 14 ? 'Buenos días' : hora < 21 ? 'Buenas tardes' : 'Buenas noches';
  $('j-saludo').textContent = `${saludo}, ${partes[0]}`;
  $('j-nombre').textContent = j.nombre_apellidos;
  $('j-datos').textContent = [j.equipo?.nombre, j.dorsal ? 'Dorsal ' + j.dorsal : null, j.posicion].filter(Boolean).join(' · ');
  $('j-avatar').textContent = (partes[0][0] + (partes[1]?.[0] ?? '')).toUpperCase();
}

$('j-salir').addEventListener('click', () => db.auth.signOut());

// Pestañas del jugador
for (const b of document.querySelectorAll('#j-pestanas button')) {
  b.addEventListener('click', () => jMostrarPestana(b.dataset.jpestana));
}
async function jMostrarPestana(nombre) {
  J.pestana = nombre;
  for (const b of document.querySelectorAll('#j-pestanas button')) b.classList.toggle('activa', b.dataset.jpestana === nombre);
  $('j-seccion-inicio').hidden = nombre !== 'inicio';
  $('j-seccion-test').hidden = nombre !== 'test';
  $('j-seccion-readaptacion').hidden = nombre !== 'readaptacion';
  jMoverIndicador();
  if (nombre === 'inicio') await jCargarInicio();
  else if (nombre === 'test') await jCargarTest();
  else await jCargarReadaptacion();
}
function jMoverIndicador() {
  const activa = document.querySelector('#j-pestanas button.activa');
  const ind = document.querySelector('#j-pestanas .indicador-pestana');
  if (!activa || !ind || !activa.offsetWidth) return;
  ind.style.width = activa.offsetWidth + 'px';
  ind.style.height = activa.offsetHeight + 'px';
  ind.style.transform = `translate(${activa.offsetLeft}px, ${activa.offsetTop}px)`;
  ind.classList.add('listo');
}
window.addEventListener('resize', jMoverIndicador);

// ¿Es un error de "esto todavía no existe en la base de datos"? (migración 011)
const faltaMigracion = (error) => !!error && /PGRST202|42703|42883|PGRST204/.test(error.code ?? '') ;
const sinPermiso = (error) => !!error && (error.code === '42501' || /row-level security/i.test(error.message ?? ''));

// ---------------------------------------------------------------------
// INICIO DEL JUGADOR
// ---------------------------------------------------------------------
async function jCargarInicio() {
  mensaje('j-mensaje', '');
  const hoy = new Date();
  const hoyISO = fechaISO(hoy);
  if (!J.mes) J.mes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);

  if (!estado.catalogoTT) await cargarCatalogoTT(false);   // pizarras de técnica-táctica
  const [sesiones, realiza, bienestar, lesion] = await Promise.all([
    // Sesiones que el entrenador le deja ver (de la semana pasada al próximo mes)
    db.from('sesion').select(CONSULTA_SESION)
      .gte('fecha', fechaISO(sumarDias(hoy, -7))).lte('fecha', fechaISO(sumarDias(hoy, 35)))
      .order('fecha').order('id_sesion'),
    db.from('realiza').select('id_sesion, rpe, minutos').eq('dni', J.jugador.dni),
    db.from('bienestar').select('*').eq('dni', J.jugador.dni).eq('fecha', hoyISO).maybeSingle(),
    db.from('lesion').select('id, fecha_lesion, zona_corporal, se_prescribe(nombre_tarea, series, repeticiones)')
      .eq('dni', J.jugador.dni).is('fecha_alta', null)
      .order('fecha_lesion', { ascending: false }).limit(1)
  ]);
  if (J.pestana !== 'inicio') return;
  const fallo = [sesiones, realiza, bienestar, lesion].find((r) => r.error);
  if (fallo) return mensaje('j-mensaje', explicarError(fallo.error));

  J.sesiones = sesiones.data;
  J.realiza = realiza.data;
  J.bienestarHoy = bienestar.data;
  J.lesion = lesion.data[0] ?? null;

  pintarHoyJugador();
  pintarCuestionarios();
  await jCargarCalendario();
}

// Tarjeta grande: la sesión de hoy (o la próxima visible)
function pintarHoyJugador() {
  const caja = $('j-hoy');
  caja.innerHTML = LINEAS_CAMPO;
  const hoyISO = fechaISO(new Date());
  const deHoy = J.sesiones.filter((s) => s.fecha === hoyISO);
  const proxima = deHoy[0] ?? J.sesiones.find((s) => s.fecha > hoyISO);
  const ocultaHoy = (J.calendario ?? []).some((d) => d.fecha === hoyISO && !d.visible);

  const titulo = (f) => aFecha(f).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(/^./, (l) => l.toUpperCase());

  if (!deHoy.length) {
    // Hoy no hay sesión visible: puede que esté oculta o que sea descanso
    const cab = crear('div', 'proxima-cuando');
    cab.append(crear('span', 'proxima-cuenta', titulo(hoyISO)),
      crear('span', 'proxima-fecha', ocultaHoy ? 'Hoy hay sesión' : 'Hoy no tienes sesión'));
    caja.appendChild(cab);
    if (ocultaHoy) caja.appendChild(avisoOculto('Sesión oculta por tu entrenador'));
    if (proxima) {
      caja.appendChild(crear('h4', 'proxima-siguiente', 'Tu próxima sesión'));
      caja.appendChild(tarjetaSesionJugador(proxima, titulo(proxima.fecha)));
    } else if (!ocultaHoy) {
      caja.appendChild(crear('p', 'suave', 'No tienes sesiones visibles en los próximos días.'));
    }
    return;
  }

  for (const s of deHoy) caja.appendChild(tarjetaSesionJugador(s, titulo(s.fecha), true));
}

// Una sesión vista por el jugador: título, objetivo, test y tareas
function tarjetaSesionJugador(s, tituloDia, grande = false) {
  const cont = crear('div', 'sesion-jugador' + (grande ? ' grande' : ''));
  const cab = crear('div', 'proxima-cuando');
  cab.append(crear('span', grande ? 'proxima-cuenta' : 'sesion-jugador-dia', tituloDia));
  if (s.duracion_min) {
    const min = crear('span', 'proxima-fecha');
    min.append(icono('ti-clock'), document.createTextNode(` ${s.duracion_min} min`));
    cab.appendChild(min);
  }
  cont.appendChild(cab);

  const etiquetas = crear('div', 'sesion-cabecera');
  if (s.tipo !== 'entrenamiento') etiquetas.appendChild(crear('span', 'tipo ' + s.tipo, NOMBRES_TIPO_SESION[s.tipo] ?? s.tipo));
  if (esSesionDeTest(s)) etiquetas.appendChild(crear('span', 'tipo test', 'Día de test'));
  if (etiquetas.children.length) cont.appendChild(etiquetas);

  cont.appendChild(crear('h3', 'proxima-titulo', s.objetivo || 'Sesión'));
  const tests = testsDeSesion(s);
  if (tests.length) cont.appendChild(crear('p', 'ayuda', 'Test: ' + tests.map((t) => t.nombre).join(', ')));

  // Si está lesionado, su readaptación va primero (solo salen los ejercicios
  // que el entrenador le deja ver) y lo del grupo queda plegado debajo
  const lesionado = J.lesion && s.fecha >= J.lesion.fecha_lesion;
  const readap = lesionado ? J.lesion.se_prescribe ?? [] : [];
  if (lesionado) {
    const caja = crear('div', 'readap-sesion');
    caja.appendChild(crear('strong', null, 'Tu readaptación · ' + J.lesion.zona_corporal));
    if (readap.length) {
      const ul = crear('ul');
      for (const e of readap) {
        const li = crear('li', null, e.nombre_tarea);
        if (e.series) li.appendChild(crear('span', 'dosis-readap', ` ${e.series} × ${e.repeticiones ?? '?'}`));
        ul.appendChild(li);
      }
      caja.appendChild(ul);
      const ver = crear('button', 'enlace-texto', 'Ver cómo se hace cada ejercicio');
      ver.type = 'button';
      ver.addEventListener('click', () => { $('dialogo-dia-jugador').open && $('dialogo-dia-jugador').close(); jMostrarPestana('readaptacion'); });
      caja.appendChild(ver);
    } else {
      caja.appendChild(crear('p', 'ayuda', 'Tu entrenador aún no te ha mandado ejercicios (o los tiene ocultos). Pregúntale qué hacer hoy.'));
    }
    cont.appendChild(caja);
  }
  // En el detalle de un día: los ejercicios en orden, con su animación al tocarlos
  if (!grande && tareasDeSesion(s).length) {
    if (lesionado) cont.appendChild(crear('p', 'ayuda', 'Lo que hace el grupo:'));
    cont.appendChild(listaSesion(tareasDeSesion(s)));
  } else if (tareasDeSesion(s).length) {
    const t = crear('div', 'proxima-tareas');
    if (lesionado) t.appendChild(crear('p', 'ayuda', 'Lo que hace el grupo:'));
    // Iconos por tipo; al tocar uno se abre el detalle del día
    t.appendChild(fichasTareas(s, () => abrirDiaJugador(s.fecha, J.sesiones.filter((x) => x.fecha === s.fecha))));
    // Pizarras de los ejercicios de técnica-táctica (al tocar, se ven en grande)
    const conPizarra = tareasDeSesion(s).filter((x) => x.tipo === 'tecnico_tactica' && esquemaDe(x.nombre_tarea));
    if (conPizarra.length) {
      const fila = crear('div', 'pizarras-sesion');
      for (const x of conPizarra) {
        const item = crear('div', 'pizarra-item');
        item.append(miniaturaEsquema(x.nombre_tarea, esquemaDe(x.nombre_tarea)), crear('span', null, x.nombre_tarea));
        fila.appendChild(item);
      }
      t.appendChild(fila);
    }
    cont.appendChild(t);
  }
  // RPE de esta sesión: solo si ya lo puso (para cambiarlo). Si falta, sale una
  // sola vez, en «Para rellenar», junto al wellness
  const yaPuesto = J.realiza.find((x) => x.id_sesion === s.id_sesion)?.rpe != null;
  if (s.fecha <= fechaISO(new Date()) && yaPuesto) {
    const r = J.realiza.find((x) => x.id_sesion === s.id_sesion);
    const b = crear('button', r?.rpe != null ? 'boton secundario' : 'boton', r?.rpe != null ? `RPE ${r.rpe} · cambiar` : 'Poner mi RPE');
    b.prepend(icono('ti-gauge'));
    b.type = 'button';
    b.addEventListener('click', () => abrirRpe(s));
    const acciones = crear('div', 'proxima-acciones');
    acciones.appendChild(b);
    cont.appendChild(acciones);
  }
  return cont;
}

function avisoOculto(texto) {
  const a = crear('div', 'aviso-oculto');
  a.append(crear('span', 'candado', ''), crear('span', null, texto));
  return a;
}

// ---------------------------------------------------------------------
// PARA RELLENAR: wellness de hoy, RPE pendientes y readaptación
// ---------------------------------------------------------------------
function textosCuestionario(titulo, detalle) {
  const t = crear('span', 'cuestionario-textos');
  t.append(crear('strong', null, titulo), crear('span', null, detalle));
  return t;
}

// Icono de cada pregunta del wellness
const ICONOS_WELLNESS = { sueno: 'ti-moon', fatiga: 'ti-battery-2', dolor_muscular: 'ti-bone', estres: 'ti-brain' };

function pintarCuestionarios() {
  const caja = $('j-cuestionarios');
  caja.innerHTML = '';
  const hoyISO = fechaISO(new Date());
  let pendientes = 0;

  // Wellness de hoy
  if (!J.bienestarHoy) {
    pendientes++;
    const b = crear('button', 'cuestionario pendiente');
    b.type = 'button';
    b.append(icono('ti-heart-rate-monitor', 'icono-cuestionario'), textosCuestionario('Wellness de hoy', '4 preguntas · 20 s'));
    b.addEventListener('click', () => abrirWellnessJugador());
    caja.appendChild(b);
  } else {
    const hecho = crear('div', 'cuestionario hecho');
    const h = J.bienestarHoy;
    const total = h.sueno + h.fatiga + h.dolor_muscular + h.estres;
    // Anillo con el índice de Hooper (4 = muy bien, 28 = muy mal)
    const nivel = total >= UMBRALES.hooperAlto ? 'alto' : total >= UMBRALES.hooperMedio ? 'medio' : 'bien';
    const r = 15, circ = 2 * Math.PI * r, pct = (28 - total) / 24;
    const anillo = crear('span', 'anillo-jugador ' + nivel);
    anillo.innerHTML = `<svg class="anillo" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${r}" class="anillo-fondo"/>
      <circle cx="18" cy="18" r="${r}" class="anillo-valor" stroke-dasharray="${(pct * circ).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 18 18)"/>
      <text x="18" y="21" text-anchor="middle">${total}</text></svg>`;
    const textos = crear('span', 'cuestionario-textos');
    textos.append(crear('strong', null, 'Wellness hecho'),
      crear('span', null, (nivel === 'bien' ? 'Bien' : nivel === 'medio' ? 'Regular' : 'Mal: avisa a tu entrenador') +
        (h.horas_sueno ? ` · ${String(h.horas_sueno).replace('.', ',')} h` : '')));
    hecho.append(anillo, textos);
    const cambiar = crear('button', 'icono-boton');
    cambiar.appendChild(icono('ti-pencil'));
    cambiar.title = 'Cambiar';
    cambiar.setAttribute('aria-label', 'Cambiar el wellness de hoy');
    cambiar.type = 'button';
    cambiar.addEventListener('click', () => abrirWellnessJugador(h));
    hecho.appendChild(cambiar);
    caja.appendChild(hecho);
  }

  // RPE de las sesiones de esta semana que aún no ha puesto
  const sinRpe = J.sesiones.filter((s) => s.fecha <= hoyISO && s.fecha >= fechaISO(sumarDias(new Date(), -6)) &&
    !J.realiza.some((r) => r.id_sesion === s.id_sesion && r.rpe != null));
  for (const s of sinRpe) {
    pendientes++;
    const b = crear('button', 'cuestionario pendiente');
    b.type = 'button';
    const dia = s.fecha === hoyISO ? 'hoy' : aFecha(s.fecha).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' });
    b.append(icono('ti-gauge', 'icono-cuestionario'), textosCuestionario(`RPE · ${dia}`, s.objetivo || NOMBRES_TIPO_SESION[s.tipo]));
    b.addEventListener('click', () => abrirRpe(s));
    caja.appendChild(b);
  }

  // Ficha sin completar (dorsal, altura, peso...)
  const faltan = CAMPOS_FICHA.filter(([c]) => J.jugador[c] == null).map(([, n]) => n);
  if (faltan.length) {
    pendientes++;
    const b = crear('button', 'cuestionario pendiente');
    b.type = 'button';
    b.append(icono('ti-id-badge-2', 'icono-cuestionario'), textosCuestionario('Tu ficha', `Faltan ${faltan.length} ${faltan.length === 1 ? 'dato' : 'datos'}`));
    b.title = 'Falta: ' + faltan.join(', ');
    b.addEventListener('click', abrirFicha);
    caja.appendChild(b);
  }

  // Readaptación
  if (J.lesion) {
    const b = crear('button', 'cuestionario info');
    b.type = 'button';
    b.append(icono('ti-first-aid-kit', 'icono-cuestionario'), textosCuestionario('Readaptación', J.lesion.zona_corporal));
    b.addEventListener('click', () => jMostrarPestana('readaptacion'));
    caja.appendChild(b);
  }

  if (!pendientes) {
    const ok = crear('p', 'todo-hecho');
    ok.append(icono('ti-circle-check'), document.createTextNode(' Todo al día'));
    caja.appendChild(ok);
  }
  const c = $('j-contador');
  c.hidden = !pendientes;
  c.textContent = pendientes;
}

// Wellness de hoy en su ventana: una pregunta en cada pantalla, con dibujos.
// Al elegir un número pasa sola a la siguiente; la última son las horas de sueño.
const CARA_WELLNESS = (n) => n <= 2 ? 'ti-mood-happy' : n === 3 ? 'ti-mood-smile' : n === 4 ? 'ti-mood-empty' : n === 5 ? 'ti-mood-sad' : 'ti-mood-cry';
function abrirWellnessJugador(previo = null) {
  const valores = { ...(previo ?? {}) };
  let horas = previo?.horas_sueno ?? 8;
  let paso = 0;
  const total = PREGUNTAS_WELLNESS.length + 1;
  const puntos = $('wj-pasos');
  puntos.innerHTML = '';
  for (let i = 0; i < total; i++) puntos.appendChild(crear('li', null, ''));

  const botonAtras = () => {
    const b = crear('button', 'boton secundario', ' Atrás');
    b.prepend(icono('ti-arrow-left'));
    b.type = 'button';
    b.hidden = paso === 0;
    b.addEventListener('click', () => { paso--; pintar(); });
    return b;
  };

  function pintar() {
    [...puntos.children].forEach((li, i) => li.classList.toggle('activo', i <= paso));
    const c = $('wj-contenido');
    c.innerHTML = '';
    mensaje('mensaje-wj', '');
    const nav = crear('div', 'dialogo-acciones');

    if (paso < PREGUNTAS_WELLNESS.length) {
      const [campo, pregunta, bien, mal] = PREGUNTAS_WELLNESS[paso];
      const dibujo = crear('div', 'wj-dibujo');
      dibujo.appendChild(icono(ICONOS_WELLNESS[campo] ?? 'ti-point'));
      const botones = crear('div', 'botones-1-7');
      botones.setAttribute('role', 'radiogroup');
      botones.setAttribute('aria-label', pregunta);
      for (let n = 1; n <= 7; n++) {
        const b = crear('button', 'valor-wellness v' + n + (valores[campo] === n ? ' elegido' : ''), n);
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(valores[campo] === n));
        b.addEventListener('click', () => {
          valores[campo] = n;
          for (const o of botones.children) o.classList.toggle('elegido', o === b);
          setTimeout(() => { paso++; pintar(); }, 220);
        });
        botones.appendChild(b);
      }
      const extremos = crear('div', 'extremos');
      const izq = crear('span', null, ' ' + bien); izq.prepend(icono('ti-mood-happy'));
      const der = crear('span', null, mal + ' '); der.appendChild(icono('ti-mood-cry'));
      extremos.append(izq, der);
      c.append(dibujo, crear('h2', 'wj-pregunta', pregunta), botones, extremos);
      if (paso > 0) { nav.appendChild(botonAtras()); c.appendChild(nav); }
      return;
    }

    // Último paso: horas de sueño, con botones − y +
    const dibujo = crear('div', 'wj-dibujo');
    dibujo.appendChild(icono('ti-zzz'));
    const contador = crear('div', 'wj-horas');
    const menos = crear('button', 'icono-redondo', '−');
    const mas = crear('button', 'icono-redondo', '+');
    menos.type = mas.type = 'button';
    menos.setAttribute('aria-label', 'Media hora menos');
    mas.setAttribute('aria-label', 'Media hora más');
    const valor = crear('span', 'wj-horas-valor');
    const pinta = () => { valor.textContent = String(horas).replace('.', ',') + ' h'; };
    menos.addEventListener('click', () => { horas = Math.max(0, horas - 0.5); pinta(); });
    mas.addEventListener('click', () => { horas = Math.min(24, horas + 0.5); pinta(); });
    pinta();
    contador.append(menos, valor, mas);

    const enviar = crear('button', 'boton', ' Enviar');
    enviar.prepend(icono('ti-send'));
    enviar.type = 'button';
    enviar.addEventListener('click', async () => {
      if (PREGUNTAS_WELLNESS.some(([k]) => !valores[k])) return mensaje('mensaje-wj', 'Responde las 4 preguntas.');
      enviar.disabled = true;
      const fila = { dni: J.jugador.dni, fecha: fechaISO(new Date()), sueno: valores.sueno, fatiga: valores.fatiga,
        dolor_muscular: valores.dolor_muscular, estres: valores.estres, horas_sueno: horas };
      const { error, enCola } = await guardarOEncolar('bienestar', fila, 'wellness');
      enviar.disabled = false;
      if (error) return mensaje('mensaje-wj', explicarError(error));
      J.bienestarHoy = fila;
      $('dialogo-wellness-jugador').close();
      avisoFlotante(enCola ? 'Sin internet: el wellness se enviará al volver la conexión' : 'Wellness guardado. ¡Gracias!');
      pintarCuestionarios();
    });
    nav.append(botonAtras(), crear('span', 'hueco'), enviar);
    c.append(dibujo, crear('h2', 'wj-pregunta', '¿Cuántas horas has dormido?'), contador, nav);
  }

  pintar();
  $('dialogo-wellness-jugador').showModal();
}

// Formulario antiguo del wellness (todas las preguntas juntas). Ya no se usa en
// Inicio: se deja por si se quiere volver a él.
function formularioWellness(previo = null) {
  const form = document.createElement('form');
  form.className = 'cuestionario wellness';
  form.appendChild(crear('strong', 'wellness-titulo', 'Wellness de hoy'));
  const valores = { ...(previo ?? {}) };

  for (const [campo, pregunta, bien, mal] of PREGUNTAS_WELLNESS) {
    const fila = crear('div', 'pregunta-wellness');
    const p = crear('span', 'pregunta');
    p.append(icono(ICONOS_WELLNESS[campo] ?? 'ti-point'), document.createTextNode(' ' + pregunta));
    fila.appendChild(p);
    const botones = crear('div', 'botones-1-7');
    botones.setAttribute('role', 'radiogroup');
    botones.setAttribute('aria-label', pregunta);
    for (let n = 1; n <= 7; n++) {
      const b = crear('button', 'valor-wellness v' + n, n);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(valores[campo] === n));
      b.classList.toggle('elegido', valores[campo] === n);
      b.addEventListener('click', () => {
        valores[campo] = n;
        for (const o of botones.children) {
          o.classList.toggle('elegido', o === b);
          o.setAttribute('aria-checked', String(o === b));
        }
      });
      botones.appendChild(b);
    }
    const extremos = crear('div', 'extremos');
    extremos.append(crear('span', null, '1 · ' + bien), crear('span', null, mal + ' · 7'));
    fila.append(botones, extremos);
    form.appendChild(fila);
  }

  const horas = crear('label', 'horas-sueno');
  const textoHoras = crear('span');
  textoHoras.append(icono('ti-zzz'), document.createTextNode(' Horas de sueño'));
  horas.appendChild(textoHoras);
  const input = document.createElement('input');
  input.type = 'number'; input.min = '0'; input.max = '24'; input.step = '0.5'; input.inputMode = 'decimal';
  input.value = previo?.horas_sueno ?? '';
  horas.appendChild(input);
  form.appendChild(horas);

  const msg = crear('p', 'mensaje');
  const enviar = crear('button', 'boton', 'Enviar wellness');
  enviar.type = 'submit';
  form.append(enviar, msg);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const faltan = PREGUNTAS_WELLNESS.filter(([c]) => !valores[c]);
    if (faltan.length) { msg.textContent = 'Responde las 4 preguntas.'; msg.className = 'mensaje error'; return; }
    enviar.disabled = true;
    const fila = { dni: J.jugador.dni, fecha: fechaISO(new Date()), sueno: valores.sueno, fatiga: valores.fatiga,
      dolor_muscular: valores.dolor_muscular, estres: valores.estres, horas_sueno: input.value === '' ? null : Number(input.value) };
    const { error, enCola } = await guardarOEncolar('bienestar', fila, 'wellness');
    enviar.disabled = false;
    if (error) { msg.textContent = explicarError(error); msg.className = 'mensaje error'; return; }
    J.bienestarHoy = fila;
    avisoFlotante(enCola ? 'Sin internet: el wellness se enviará al volver la conexión' : 'Wellness guardado. ¡Gracias!');
    pintarCuestionarios();
  });
  return form;
}

// ---------------------------------------------------------------------
// RPE
// ---------------------------------------------------------------------
function abrirRpe(s) {
  J.sesionRpe = s;
  const previo = J.realiza.find((r) => r.id_sesion === s.id_sesion);
  J.rpeElegido = previo?.rpe ?? null;
  mensaje('mensaje-rpe', '');
  $('rpe-sesion').textContent = aFecha(s.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) +
    (s.objetivo ? ' · ' + s.objetivo : '');
  $('rpe-minutos').value = previo?.minutos ?? s.duracion_min ?? '';
  const escala = $('escala-rpe');
  escala.innerHTML = '';
  for (let n = 0; n <= 10; n++) {
    const b = crear('button', 'valor-rpe r' + n, n);
    b.type = 'button';
    b.title = ESCALA_RPE[n];
    b.classList.toggle('elegido', J.rpeElegido === n);
    b.addEventListener('click', () => {
      J.rpeElegido = n;
      for (const o of escala.children) o.classList.toggle('elegido', o === b);
      $('texto-rpe').textContent = `${n} · ${ESCALA_RPE[n]}`;
    });
    escala.appendChild(b);
  }
  $('texto-rpe').textContent = J.rpeElegido != null ? `${J.rpeElegido} · ${ESCALA_RPE[J.rpeElegido]}` : 'Elige un número';
  $('dialogo-rpe').showModal();
}

$('form-rpe').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (J.rpeElegido == null) return mensaje('mensaje-rpe', 'Elige un número del 0 al 10.');
  const s = J.sesionRpe;
  const minutos = Number($('rpe-minutos').value);
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;
  const existe = J.realiza.some((r) => r.id_sesion === s.id_sesion);
  const { error, enCola } = await guardarOEncolar('rpe',
    { id_sesion: s.id_sesion, dni: J.jugador.dni, rpe: J.rpeElegido, minutos, existe }, 'RPE');
  boton.disabled = false;
  if (error) {
    return mensaje('mensaje-rpe', sinPermiso(error)
      ? 'Todavía no puedes apuntar el RPE: falta un permiso en la base de datos que tiene que aprobar el grupo (migración 011).'
      : explicarError(error));
  }
  $('dialogo-rpe').close();
  if (enCola) {
    // Sin internet: se marca como hecho en la pantalla y se manda al volver
    const r = J.realiza.find((x) => x.id_sesion === s.id_sesion);
    if (r) Object.assign(r, { rpe: J.rpeElegido, minutos }); else J.realiza.push({ id_sesion: s.id_sesion, rpe: J.rpeElegido, minutos });
    avisoFlotante('Sin internet: el RPE se enviará al volver la conexión');
    if (typeof pintarCuestionarios === 'function') pintarCuestionarios();
    return;
  }
  avisoFlotante('RPE guardado');
  await jCargarInicio();
});

// ---------------------------------------------------------------------
// CALENDARIO DEL JUGADOR
// Con la migración 011 sabe qué es cada día aunque la sesión esté oculta;
// sin ella, solo ve los días con sesiones visibles.
// ---------------------------------------------------------------------
async function jCargarCalendario() {
  const mes = J.mes;
  const desde = fechaISO(mes);
  const hasta = fechaISO(new Date(mes.getFullYear(), mes.getMonth() + 1, 0));
  $('j-cal-titulo').textContent = mes.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, (l) => l.toUpperCase());

  const [cal, visibles] = await Promise.all([
    db.rpc('calendario_jugador', { p_desde: desde, p_hasta: hasta }),
    db.from('sesion').select('id_sesion, fecha, tipo, objetivo').gte('fecha', desde).lte('fecha', hasta)
  ]);
  if (J.mes !== mes || J.pestana !== 'inicio') return;

  let dias;
  if (!cal.error) {
    J.hayMigracion011 = true;
    J.calendario = cal.data;
    dias = cal.data.map((d) => ({ fecha: d.fecha, tipo: d.tipo, es_test: d.es_test, visible: d.visible }));
    $('j-cal-nota').hidden = true;
  } else {
    J.hayMigracion011 = false;
    J.calendario = [];
    dias = (visibles.data ?? []).map((s) => ({ fecha: s.fecha, tipo: s.tipo, es_test: esSesionDeTest(s), visible: true }));
    $('j-cal-nota').textContent = 'Solo ves los días con sesiones que tu entrenador ha hecho visibles.';
    $('j-cal-nota').hidden = false;
  }
  // La tarjeta de hoy depende de si la sesión de hoy está oculta
  pintarHoyJugador();

  const rejilla = $('j-cal-rejilla');
  rejilla.innerHTML = '';
  const hoyISO = fechaISO(new Date());
  const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  for (let i = 0; i < (mes.getDay() + 6) % 7; i++) rejilla.appendChild(crear('span', 'cal-vacio'));
  for (let d = 1; d <= diasMes; d++) {
    const dia = fechaISO(new Date(mes.getFullYear(), mes.getMonth(), d));
    const delDia = dias.filter((x) => x.fecha === dia);
    const tipo = !delDia.length ? 'descanso' : delDia.some((x) => x.tipo === 'partido') ? 'partido' : delDia.some((x) => x.es_test) ? 'test' : 'entreno';
    const b = crear('button', 'cal-dia ' + tipo, d);
    b.type = 'button';
    if (delDia.length && delDia.every((x) => !x.visible)) b.classList.add('oculta');
    if (dia === hoyISO) b.classList.add('hoy');
    if (dia < hoyISO) b.classList.add('pasado');
    b.title = NOMBRES_DIA[tipo] + (b.classList.contains('oculta') ? ' (oculta por tu entrenador)' : '');
    b.setAttribute('aria-label', `${d}, ${b.title}`);
    b.addEventListener('click', () => abrirDiaJugador(dia, delDia));
    rejilla.appendChild(b);
  }
}
$('j-cal-anterior').addEventListener('click', () => { J.mes = new Date(J.mes.getFullYear(), J.mes.getMonth() - 1, 1); jCargarCalendario(); });
$('j-cal-siguiente').addEventListener('click', () => { J.mes = new Date(J.mes.getFullYear(), J.mes.getMonth() + 1, 1); jCargarCalendario(); });

// Detalle de un día (ventana)
async function abrirDiaJugador(dia, delDia) {
  const fecha = aFecha(dia);
  $('jdia-semana').textContent = fecha.toLocaleDateString('es-ES', { weekday: 'long' });
  $('jdia-titulo').textContent = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  const caja = $('jdia-contenido');
  caja.innerHTML = '';
  caja.appendChild(crear('p', 'ayuda', 'Cargando…'));
  $('dialogo-dia-jugador').showModal();

  const { data, error } = await db.from('sesion').select(CONSULTA_SESION).eq('fecha', dia).eq('visible_jugadores', true).order('id_sesion');
  caja.innerHTML = '';
  if (error) return caja.appendChild(crear('p', 'mensaje error', explicarError(error)));
  for (const s of data) caja.appendChild(tarjetaSesionJugador(s, NOMBRES_TIPO_SESION[s.tipo] ?? 'Sesión'));
  const ocultas = delDia.filter((x) => !x.visible).length;
  if (ocultas) caja.appendChild(avisoOculto(ocultas === 1
    ? 'Este día hay una sesión que tu entrenador tiene oculta.'
    : `Este día hay ${ocultas} sesiones que tu entrenador tiene ocultas.`));
  if (!data.length && !ocultas) caja.appendChild(crear('p', 'suave', 'Descanso: no tienes sesión este día.'));
}

// ---------------------------------------------------------------------
// MI FICHA: el jugador rellena sus datos (el entrenador solo pone DNI,
// nombre y email). Se guarda con la función actualizar_mi_ficha() de
// Supabase, que solo deja cambiar estos campos y solo de su propia ficha.
// ---------------------------------------------------------------------
const CAMPOS_FICHA = [
  ['fecha_nacimiento', 'fecha de nacimiento'], ['dorsal', 'dorsal'], ['posicion', 'posición'],
  ['pierna_dominante', 'pierna dominante'], ['altura_cm', 'altura'], ['peso_kg', 'peso'],
];

function abrirFicha() {
  const form = $('form-ficha');
  form.reset();
  for (const [c] of CAMPOS_FICHA) form.elements[c].value = J.jugador[c] ?? '';
  $('ficha-nombre').textContent = J.jugador.nombre_apellidos;
  mensaje('mensaje-ficha', '');
  $('dialogo-ficha').showModal();
}
$('j-mi-ficha').addEventListener('click', abrirFicha);

$('form-ficha').addEventListener('submit', async (e) => {
  e.preventDefault();
  const boton = e.target.querySelector('button[type=submit]');
  const d = datosFormulario(e.target);
  const num = (v) => (v == null ? null : Number(String(v).replace(',', '.')));
  const nuevos = {
    fecha_nacimiento: d.fecha_nacimiento, dorsal: num(d.dorsal), posicion: d.posicion,
    pierna_dominante: d.pierna_dominante, altura_cm: num(d.altura_cm), peso_kg: num(d.peso_kg),
  };
  boton.disabled = true;
  const { error } = await db.rpc('actualizar_mi_ficha', {
    p_fecha_nacimiento: nuevos.fecha_nacimiento, p_dorsal: nuevos.dorsal, p_posicion: nuevos.posicion,
    p_pierna_dominante: nuevos.pierna_dominante, p_altura_cm: nuevos.altura_cm, p_peso_kg: nuevos.peso_kg,
  });
  boton.disabled = false;
  if (error) {
    return mensaje('mensaje-ficha', faltaMigracion(error)
      ? 'Todavía no puedes guardar tu ficha: falta un cambio en la base de datos (migración 012) que tiene que aprobar el grupo.'
      : explicarError(error));
  }
  Object.assign(J.jugador, nuevos);
  $('dialogo-ficha').close();
  pintarCabeceraJugador();
  if (J.pestana === 'inicio') pintarCuestionarios();
  avisoFlotante('Ficha guardada');
});

// ---------------------------------------------------------------------
// MIS TEST (si el entrenador lo permite)
// ---------------------------------------------------------------------
async function jCargarTest() {
  const caja = $('j-test');
  caja.innerHTML = '';
  const { data: eq, error: errEq } = await db.from('equipo').select('jugadores_ven_test').eq('id_equipo', J.jugador.id_equipo).maybeSingle();
  if (J.pestana !== 'test') return;
  if (errEq || !eq?.jugadores_ven_test) {
    caja.appendChild(avisoOculto(faltaMigracion(errEq)
      ? 'Todavía no disponible'
      : 'Tu entrenador las tiene ocultas'));
    return;
  }
  const { data, error } = await db.from('resultado')
    .select('nombre_test, id_sesion, parametro, lado, resultado, unidad_medida, sesion(fecha)')
    .eq('dni', J.jugador.dni);
  if (J.pestana !== 'test') return;
  if (error) return caja.appendChild(crear('p', 'mensaje error', explicarError(error)));
  if (!data.length) return caja.appendChild(vacioTest('Sin test todavía', 'Cuando tu entrenador apunte tus resultados, los verás aquí.'));

  // (los resultados de una sesión oculta no traen la fecha: esos no se pueden ordenar y no se enseñan)
  const tomas = agruparTomas(data.filter((r) => r.sesion?.fecha).map((r) => ({ ...r, dni: J.jugador.dni })));
  const nombres = [...new Set(tomas.map((t) => t.test))];
  const rejilla = crear('div', 'rejilla-indicadores');
  for (const n of nombres) {
    const def = definicionTest(n);
    const deEste = tomas.filter((t) => t.test === n && t.valor != null);
    if (!deEste.length) continue;
    const ult = deEste.at(-1), pri = deEste[0];
    const tarjeta = crear('div', 'indicador ' + (deEste.length > 1 ? ((mejoraPct(pri.valor, ult.valor, def) ?? 0) >= 0 ? 'bien' : 'medio') : 'neutro'));
    tarjeta.append(crear('span', 'indicador-nombre', n), crear('span', 'indicador-valor', conUnidad(ult.valor, def)));
    const cambio = deEste.length > 1 ? mejoraPct(pri.valor, ult.valor, def) : null;
    const pct = cambio == null ? null : Math.abs(cambio).toLocaleString('es-ES', { maximumFractionDigits: 1 });
    tarjeta.title = cambio == null ? `Primera toma: ${fechaCorta(ult.fecha)}`
      : `${cambio >= 0 ? 'Has mejorado' : 'Has bajado'} un ${pct} % desde el ${fechaCorta(pri.fecha)} (${conUnidad(pri.valor, def)})`;
    const nota = crear('span', 'indicador-cambio ' + (cambio == null ? 'igual' : cambio >= 0 ? 'mejora' : 'empeora'));
    if (cambio == null) nota.append(icono('ti-point'), document.createTextNode(' 1.ª toma'));
    else nota.append(icono(cambio >= 0 ? 'ti-trending-up' : 'ti-trending-down'), document.createTextNode(` ${pct} %`));
    tarjeta.appendChild(nota);
    rejilla.appendChild(tarjeta);
  }
  const t = crear('div', 'tarjeta');
  t.appendChild(rejilla);
  caja.appendChild(t);
}

// ---------------------------------------------------------------------
// READAPTACIÓN (si está lesionado y el cuerpo técnico la deja ver)
// ---------------------------------------------------------------------
async function jCargarReadaptacion() {
  const caja = $('j-readaptacion');
  caja.innerHTML = '';
  const [lesion, ejercicios] = await Promise.all([
    db.from('lesion').select('id, fecha_lesion, zona_corporal, lado').eq('dni', J.jugador.dni).is('fecha_alta', null)
      .order('fecha_lesion', { ascending: false }).limit(1),
    db.from('se_prescribe').select('id_lesion, nombre_tarea, series, repeticiones, tarea_readaptacion(explicacion, material, video_url)')
  ]);
  if (J.pestana !== 'readaptacion') return;
  if (lesion.error || ejercicios.error) return caja.appendChild(crear('p', 'mensaje error', explicarError(lesion.error ?? ejercicios.error)));

  const activa = lesion.data[0];
  if (!activa) {
    const v = vacioTest('Sin lesiones', 'Si te lesionas, aquí verás los ejercicios que te mande el cuerpo técnico.');
    v.querySelector('.dibujo-vacio')?.classList.replace('ti-chart-bar-off', 'ti-mood-happy');
    caja.appendChild(v);
    return;
  }
  const dias = diasEntre(activa.fecha_lesion, fechaISO(new Date()));
  const cab = crear('div', 'tarjeta');
  const baja = crear('p', 'datos-iconos');
  baja.append(icono('ti-calendar'), document.createTextNode(` ${dias} ${dias === 1 ? 'día' : 'días'}`));
  baja.title = 'Desde el ' + fechaCorta(activa.fecha_lesion);
  const titulo = crear('h3', null, ` ${activa.zona_corporal}${activa.lado && activa.lado !== 'bilateral' ? ' ' + activa.lado : ''}`);
  titulo.prepend(icono('ti-first-aid-kit'));
  cab.append(titulo, baja);
  caja.appendChild(cab);

  const mios = ejercicios.data.filter((e) => e.id_lesion === activa.id);
  if (!mios.length) {
    caja.appendChild(avisoOculto('Sin ejercicios visibles'));
    return;
  }
  const lista = crear('div', 'tarjeta');
  const ul = crear('ul', 'lista-detalle');
  for (const e of mios) {
    const li = crear('li');
    const dosis = crear('span', 'datos-iconos');
    if (e.series && e.repeticiones) dosis.append(icono('ti-repeat'), document.createTextNode(` ${e.series} × ${e.repeticiones}`));
    if (e.tarea_readaptacion?.material) dosis.append(icono('ti-tool'), document.createTextNode(' ' + e.tarea_readaptacion.material));
    li.append(crear('strong', null, e.nombre_tarea), dosis);
    // Cómo se hace: plegado, se abre al tocarlo
    if (e.tarea_readaptacion?.explicacion) {
      const d = crear('details', 'como-se-hace');
      const sum = crear('summary', null, ' Cómo se hace');
      sum.prepend(icono('ti-info-circle'));
      d.append(sum, crear('span', 'explicacion', e.tarea_readaptacion.explicacion));
      li.appendChild(d);
    }
    if (e.tarea_readaptacion?.video_url) {
      const a = crear('a', 'enlace-video', 'Ver vídeo');
      a.href = e.tarea_readaptacion.video_url; a.target = '_blank'; a.rel = 'noopener';
      li.appendChild(a);
    }
    ul.appendChild(li);
  }
  lista.appendChild(ul);
  caja.appendChild(lista);
}
