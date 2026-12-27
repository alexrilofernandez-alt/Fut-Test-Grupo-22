// =====================================================================
// pretemporada-motor.js · Fut-Test (Grupo 22) · 27/12/2026
// CREAR PRETEMPORADA CON EL MOTOR (Sesiones → Programar → «Crear pretemporada»)
//
// El entrenador pone: día de inicio y de fin, días de entreno, partidos
// (amistosos: ese día no se entrena, pero cuenta como carga), duración,
// qué test quiere hacer, el enfoque y una pequeña descripción. El motor:
//  1. Reparte las semanas en fases: adaptación → desarrollo → carga máxima →
//     descarga (la última). Más semanas = más desarrollo y carga máxima.
//  2. Coloca los TEST (base de la app): batería completa al principio (salto,
//     sprint, cambio de dirección y nórdico descansados un día; resistencia otro
//     día), un retest corto a mitad (CMJ y sprint 10 m) y la batería completa
//     en la última semana, en las mismas condiciones, para ver la mejora real.
//     Orden según la NSCA (Haff y Triplett, 2016); pretemporada según McMahon,
//     Comfort y Turner. Nunca el día antes ni el día después de un partido.
//  3. Cada día de entreno = una sesión por bloques (sesion-bloques.js) con la
//     carga de su fase (FASES_CARGA) y los mínimos de la semana (propuesta.js).
//  4. Todo se ve día a día y se puede cambiar (foco, «Otra», «Mejorar con IA»,
//     «Abrir en el editor», «Quitar») antes de «Guardar la pretemporada».
// Justificación: docs/justificacion-cientifica.pdf, apartado 12.
// =====================================================================

const pt = {
  inicio: null, fin: null, dias: new Set([0, 1, 3, 4]), partidos: [], duracion: 90, enfoque: 'equilibrada', texto: '',
  tests: new Set(['CMJ', 'Sprint 10 m', 'Sprint 30 m', '505', 'Nórdico', '30-15 IFT']), plan: null, base: null, semillas: {}
};
const PT_TEST_NEURO = ['CMJ', 'SJ', 'Abalakov', 'Salto horizontal', 'Sprint 10 m', 'Sprint 30 m', 'Perfil F-v sprint', '505', 'Nórdico', '1RM sentadilla'];
const TEST_RESISTENCIA = ['30-15 IFT', 'Yo-Yo IR1', 'RSA 6×30 m'];
const RETEST_CORTO = ['CMJ', 'Sprint 10 m'];
const NOMBRE_FASE = { adaptacion: 'Adaptación', desarrollo: 'Desarrollo', maxima: 'Carga máxima', descarga: 'Descarga' };
const FACTOR_FASE = { adaptacion: 0.9, desarrollo: 1, maxima: 1, descarga: 0.8 };   // minutos de cada sesión

// Fases de cada semana según cuántas hay
function fasesPretemporada(n) {
  if (n <= 1) return ['adaptacion'];
  if (n === 2) return ['adaptacion', 'descarga'];
  if (n === 3) return ['adaptacion', 'desarrollo', 'descarga'];
  const medio = [];
  for (let k = 0; k < n - 2; k++) medio.push(k % 2 === 0 ? 'desarrollo' : 'maxima');
  if (medio[medio.length - 1] !== 'maxima') medio[medio.length - 1] = 'maxima';
  return ['adaptacion', ...medio, 'descarga'];
}

function lunesPt(fecha) { const d = aFecha(fecha); return fechaISO(sumarDias(d, -((d.getDay() + 6) % 7))); }

async function abrirPretemporadaMotor() {
  pr.modo = 'pretemporada';
  modoPantallaPropuesta();
  $('propuesta-semana').hidden = true;
  $('propuesta-pretemporada').hidden = false;
  const hoy = new Date();
  if (!pt.inicio) { let d = sumarDias(hoy, 7); while (d.getDay() !== 1) d = sumarDias(d, 1); pt.inicio = fechaISO(d); pt.fin = fechaISO(sumarDias(d, 26)); }
  pt.plan = null;
  $('propuesta-sesion').textContent = 'Sesiones';
  document.querySelector('#propuesta-titulo').innerHTML = '<i class="ti ti-calendar-event" aria-hidden="true"></i> Crear pretemporada';
  $('seccion-sesion').hidden = true;
  $('seccion-propuesta').hidden = false;
  pintarPretemporadaMotor();
  window.scrollTo({ top: 0 });
}

// La pantalla de propuesta tiene ahora tres modos: sesión, semana y pretemporada
const modoPantallaPropuestaOriginal = modoPantallaPropuesta;
modoPantallaPropuesta = function () {
  modoPantallaPropuestaOriginal();
  const esPt = pr.modo === 'pretemporada';
  const caja = $('propuesta-pretemporada');
  if (caja) caja.hidden = !esPt;
  if (esPt) {
    $('propuesta-semana').hidden = true;
    for (const id of ['propuesta-opciones', 'propuesta-resultado', 'propuesta-acciones']) $(id).hidden = true;
  }
};
const cerrarPropuestaOriginal = cerrarPropuesta;
cerrarPropuesta = function () {
  if (pr.modo === 'pretemporada') {
    $('propuesta-pretemporada').hidden = true;
    pr.modo = 'semana';   // cerrarPropuesta vuelve a Sesiones en modo semana
  }
  return cerrarPropuestaOriginal();
};
{ const v = $('propuesta-volver'); const n = v.cloneNode(true); v.replaceWith(n); n.addEventListener('click', () => cerrarPropuesta()); }

function chipsPt(contenedor, opciones, activo, alPulsar, multiple = false) {
  for (const [v, t] of opciones) {
    const on = multiple ? activo.has(v) : activo === v;
    const b = crear('button', 'chip-boton' + (on ? ' activo' : ''), t);
    b.type = 'button'; b.setAttribute('aria-pressed', String(on)); b.dataset.valor = v;
    b.addEventListener('click', () => alPulsar(v));
    contenedor.appendChild(b);
  }
}

function pintarPretemporadaMotor() {
  const caja = $('propuesta-pretemporada');
  caja.innerHTML = '';
  const op = crear('div', 'tarjeta propuesta-opciones');
  op.appendChild(crear('p', 'suave propuesta-nota', 'Fases de carga, test al principio, a mitad y al final, y cada sesión con sus bloques. Antes de guardar puedes cambiarlo todo.'));
  const fechas = crear('div', 'propuesta-fila-datos');
  const fecha = (id, etiqueta, valor, fn) => {
    const l = crear('label', 'dato-corto'); l.appendChild(crear('span', null, etiqueta));
    const i = crear('input'); i.type = 'date'; i.id = id; i.value = valor; i.addEventListener('change', () => { fn(i.value); pt.plan = null; pintarPretemporadaMotor(); });
    l.appendChild(i); fechas.appendChild(l);
  };
  fecha('pt-inicio', 'Empieza', pt.inicio, (v) => { if (v) pt.inicio = v; });
  fecha('pt-fin', 'Termina', pt.fin, (v) => { if (v) pt.fin = v; });
  op.appendChild(fechas);
  const semanas = Math.max(1, Math.ceil((diasHasta(lunesPt(pt.inicio), pt.fin) + 1) / 7));
  op.appendChild(crear('p', 'suave propuesta-nota', `${semanas} ${semanas === 1 ? 'semana' : 'semanas'}: ${fasesPretemporada(semanas).map((f) => NOMBRE_FASE[f]).join(' → ')}`));

  op.appendChild(crear('h3', 'subtitulo-editor', 'Días de entreno'));
  const dias = crear('div', 'propuesta-chips'); dias.id = 'pt-dias';
  chipsPt(dias, LETRAS_SEMANA.map((d, i) => [i, d]), pt.dias, (i) => { pt.dias.has(i) ? pt.dias.delete(i) : pt.dias.add(i); pt.plan = null; pintarPretemporadaMotor(); }, true);
  op.appendChild(dias);

  op.appendChild(crear('h3', 'subtitulo-editor', 'Partidos (ese día no se entrena)'));
  const lista = crear('div', 'pt-partidos'); lista.id = 'pt-partidos';
  pt.partidos.forEach((p, k) => {
    const fila = crear('div', 'pt-partido');
    const f = crear('input'); f.type = 'date'; f.value = p.fecha; f.setAttribute('aria-label', 'Día del partido ' + (k + 1));
    f.addEventListener('change', () => { p.fecha = f.value; pt.plan = null; });
    const r = crear('input'); r.placeholder = 'Rival (opcional)'; r.value = p.rival ?? ''; r.maxLength = 60;
    r.addEventListener('input', () => { p.rival = r.value; });
    const x = crear('button', 'icono-redondo pequeno'); x.type = 'button'; x.title = 'Quitar partido'; x.appendChild(icono('ti-x'));
    x.addEventListener('click', () => { pt.partidos.splice(k, 1); pt.plan = null; pintarPretemporadaMotor(); });
    fila.append(icono('ti-ball-football'), f, r, x);
    lista.appendChild(fila);
  });
  const mas = crear('button', 'enlace-texto', '+ Añadir partido'); mas.type = 'button'; mas.id = 'pt-anadir-partido';
  mas.addEventListener('click', () => {
    // Por defecto, el sábado siguiente al último partido (o al inicio)
    const ultimo = pt.partidos.length ? pt.partidos[pt.partidos.length - 1].fecha : fechaISO(sumarDias(aFecha(pt.inicio), 4));
    let d = sumarDias(aFecha(ultimo), 1); while (d.getDay() !== 6) d = sumarDias(d, 1);
    pt.partidos.push({ fecha: fechaISO(d), rival: '' }); pt.plan = null; pintarPretemporadaMotor();
  });
  lista.appendChild(mas);
  op.appendChild(lista);

  op.appendChild(crear('h3', 'subtitulo-editor', 'Duración de cada sesión'));
  const dur = crear('div', 'propuesta-chips');
  chipsPt(dur, [60, 75, 90, 105].map((m) => [m, m + '′']), pt.duracion, (m) => { pt.duracion = m; pt.plan = null; pintarPretemporadaMotor(); });
  op.appendChild(dur);

  op.appendChild(crear('h3', 'subtitulo-editor', 'Test'));
  const tests = crear('div', 'propuesta-chips'); tests.id = 'pt-tests';
  const disponibles = [...PT_TEST_NEURO, ...TEST_RESISTENCIA].filter((t) => !(estado.catalogoTest?.length) || estado.catalogoTest.some((x) => x.nombre_test === t));
  chipsPt(tests, disponibles.map((t) => [t, t]), pt.tests, (t) => { pt.tests.has(t) ? pt.tests.delete(t) : pt.tests.add(t); pt.plan = null; pintarPretemporadaMotor(); }, true);
  op.appendChild(tests);
  op.appendChild(crear('p', 'suave propuesta-nota', 'Semana 1: salto, sprint, cambio de dirección y nórdico un día (descansados) y resistencia otro. A mitad: CMJ y sprint 10 m. Última semana: los mismos que al principio.'));

  op.appendChild(crear('h3', 'subtitulo-editor', 'Enfoque'));
  const enf = crear('div', 'propuesta-chips');
  chipsPt(enf, ENFOQUES_SEMANA, pt.enfoque, (v) => { pt.enfoque = v; pt.plan = null; pintarPretemporadaMotor(); });
  op.appendChild(enf);
  const l = crear('label'); l.appendChild(crear('span', null, 'Qué quieres trabajar (opcional)'));
  const area = crear('textarea'); area.rows = 2; area.maxLength = 500; area.id = 'pt-texto'; area.value = pt.texto;
  area.placeholder = 'Ej.: mucha resistencia las primeras semanas y presión tras pérdida como tema táctico';
  area.addEventListener('input', () => { pt.texto = area.value; });
  l.appendChild(area); op.appendChild(l);
  const crearB = crear('button', 'boton', ' Crear pretemporada'); crearB.type = 'button'; crearB.id = 'pt-crear'; crearB.prepend(icono('ti-settings-automation'));
  crearB.addEventListener('click', calcularPretemporada);
  op.appendChild(crearB);
  caja.appendChild(op);
  const msg = crear('p', 'mensaje'); msg.id = 'mensaje-pt'; caja.appendChild(msg);
  if (pt.plan) pintarPlanPretemporada(caja);
}

// ---------------------------------------------------------------------
// EL MOTOR
// ---------------------------------------------------------------------
async function calcularPretemporada() {
  mensaje('mensaje-pt', '');
  if (!pt.dias.size) return mensaje('mensaje-pt', 'Marca al menos un día de entreno.');
  if (!pt.inicio || !pt.fin || pt.fin < pt.inicio) return mensaje('mensaje-pt', 'Revisa las fechas: el final tiene que ser después del inicio.');
  if (diasHasta(pt.inicio, pt.fin) > 84) return mensaje('mensaje-pt', 'Como mucho 12 semanas.');
  const boton = $('pt-crear'); boton.disabled = true;
  try {
    const base = await contextoPropuesta(pt.inicio, null);
    const partidos = pt.partidos.filter((p) => p.fecha && p.fecha >= pt.inicio && p.fecha <= fechaISO(sumarDias(aFecha(pt.fin), 7)));
    base.partidos = [...base.partidos, ...partidos.map((p) => ({ fecha: p.fecha, tipo: 'partido', objetivo: p.rival, supuesto: true }))]
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    pt.base = base;
    // Enfoque y tema según el texto
    const t = normalizar(pt.texto);
    const enfoque = pt.enfoque !== 'equilibrada' ? pt.enfoque : /resistencia|fisic|aerobic|fuerza/.test(t) ? 'fisico' : /tactic|presion|posesion|transicion/.test(t) ? 'tactico' : 'equilibrada';
    const lunes = lunesPt(pt.inicio);
    const nSemanas = Math.max(1, Math.ceil((diasHasta(lunes, pt.fin) + 1) / 7));
    const fases = fasesPretemporada(nSemanas);
    const plan = [];
    const usados = new Set();
    for (let s = 0; s < nSemanas; s++) {
      const semana = { numero: s + 1, fase: fases[s], dias: [] };
      const fechasSemana = [];
      for (let k = 0; k < 7; k++) {
        const f = fechaISO(sumarDias(aFecha(lunes), s * 7 + k));
        if (f < pt.inicio || f > pt.fin) continue;
        const partido = partidos.find((p) => p.fecha === f);
        if (partido) { semana.dias.push({ fecha: f, partido }); continue; }
        if (!pt.dias.has(diaSemanaDe(f))) continue;
        const yaHay = base.sesiones.filter((x) => x.fecha === f);
        if (yaHay.length) { semana.dias.push({ fecha: f, yaHay }); continue; }
        fechasSemana.push(f);
      }
      // Focos de la semana con el mismo reparto que «Proponer la semana»
      const infos = fechasSemana.map((fecha) => ({ fecha, ctx: contextoDelDia(base, fecha, new Set()) }));
      const trabajoTodo = infos.filter((x) => ![0, 1].includes(x.ctx.diasAlPartido) && x.ctx.diasDesdePartido !== 1);
      // Test de la semana: primero se colocan; los días de batería completa no cuentan para el reparto
      const testsDia = testsDeLaSemana(s, nSemanas, trabajoTodo.map((x) => x.fecha));
      const completos = new Set([...testsDia].filter(([, ts]) => ts.some((t) => !RETEST_CORTO.includes(t))).map(([f]) => f));
      const trabajo = trabajoTodo.filter((x) => !completos.has(x.fecha));
      const pool = [...(REPARTO_SEMANA[Math.min(6, Math.max(1, trabajo.length))] ?? [])];
      const focoAuto = new Map();
      const iVel = pool.indexOf('velocidad');
      if (iVel >= 0 && trabajo.length) { focoAuto.set(trabajo[trabajo.length - 1].fecha, 'velocidad'); pool.splice(iVel, 1); }
      for (const x of trabajo) if (!focoAuto.has(x.fecha)) focoAuto.set(x.fecha, pool.shift() ?? 'tecnico_tactica');
      for (const x of trabajo) if (x.ctx.diasAlPartido === 2 && /fuerza|resistencia/.test(focoAuto.get(x.fecha))) focoAuto.set(x.fecha, 'tecnico_tactica');
      for (const fecha of fechasSemana) {
        const ctx = contextoDelDia(base, fecha, usados);
        const foco = ctx.diasDesdePartido === 1 ? 'recuperacion' : ctx.diasAlPartido === 1 ? 'activacion' : focoAuto.get(fecha) ?? 'tecnico_tactica';
        const d = { fecha, ctx, foco, fase: semana.fase, tests: testsDia.get(fecha) ?? [], enfoque };
        d.prop = propuestaDiaPretemporada(d, usados);
        d.prop.tareas.filter((x) => x.tipo === 'tecnico_tactica').forEach((x) => usados.add(x.nombre_tarea));
        semana.dias.push(d);
      }
      semana.dias.sort((a, b) => a.fecha.localeCompare(b.fecha));
      plan.push(semana);
    }
    pt.plan = plan;
    pintarPretemporadaMotor();
    document.querySelector('.pt-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    mensaje('mensaje-pt', explicarError(error));
  } finally { boton.disabled = false; }
}

// Qué test van cada día de la semana s (0 = primera)
function testsDeLaSemana(s, n, diasTrabajo) {
  const out = new Map();
  const elegidos = [...pt.tests];
  const neuro = PT_TEST_NEURO.filter((t) => elegidos.includes(t));
  const resist = TEST_RESISTENCIA.filter((t) => elegidos.includes(t));
  if (!diasTrabajo.length) return out;
  const completa = s === 0 || (s === n - 1 && n > 1);
  if (completa) {
    if (neuro.length) out.set(diasTrabajo[0], neuro);
    if (resist.length) {
      const dia = diasTrabajo[1] ?? diasTrabajo[0];
      out.set(dia, [...(out.get(dia) ?? []), ...resist]);
    }
  } else if (n >= 4 && s === Math.floor(n / 2)) {
    const corto = RETEST_CORTO.filter((t) => elegidos.includes(t));
    if (corto.length) out.set(diasTrabajo[0], corto);
  }
  return out;
}

// La sesión de un día: si hay test, el test va después del calentamiento y el resto de la sesión es suave
function propuestaDiaPretemporada(d, usados) {
  const dur = Math.round(pt.duracion * (FACTOR_FASE[d.fase] ?? 1) / 5) * 5;
  let bloques;
  const soloCorto = d.tests.length && d.tests.every((t) => RETEST_CORTO.includes(t));
  if (soloCorto) {
    // Retest corto (CMJ y sprint 10 m, ≈ 15′) tras el calentamiento y después la sesión de su día, más corta
    const minTest = d.tests.length * 7;
    bloques = completarEstructura(estructuraDeFoco(d.foco, dur - minTest), d.foco, d.enfoque, dur - minTest, d.ctx.diasAlPartido);
  } else if (d.tests.length) {
    const resistencia = d.tests.some((t) => TEST_RESISTENCIA.includes(t));
    const minTest = Math.min(dur - 25, d.tests.length * 8 + (resistencia ? 12 : 0));
    bloques = [{ contenido: 'calentamiento', min: 15 }, { contenido: 'tecnica', min: Math.max(8, Math.min(resistencia ? 15 : 20, dur - 15 - minTest - 5)) }, { contenido: 'vuelta_calma', min: 5 }];
    if (!resistencia && dur - 15 - minTest - 5 > 25) bloques.splice(2, 0, { contenido: 'preventivo', min: 8 });
    d.minTest = minTest;
  } else {
    bloques = completarEstructura(estructuraDeFoco(d.foco, dur), d.foco, d.enfoque, dur, d.ctx.diasAlPartido);
  }
  const prop = sesionPorBloques(d.ctx, bloques, { objetivo: d.foco.split('+')[0], duracion: bloques.reduce((a, b) => a + b.min, 0),
    semilla: pt.semillas[d.fecha] ?? 0, peticion: pt.texto, excluir: [...usados], fase: d.fase });
  prop.nombreObjetivo = d.tests.length ? 'Test: ' + d.tests.join(', ') + (soloCorto ? ` + ${NOMBRE_FOCO[d.foco] ?? ''}` : '') : `${NOMBRE_FOCO[d.foco] ?? prop.nombreObjetivo} · ${NOMBRE_FASE[d.fase]}`;
  // Día de test: la sesión dura lo que los bloques más el tiempo de los test (sin estirar la técnica)
  if (d.tests.length && !soloCorto) prop.duracion = bloques.reduce((a, b) => a + b.min, 0) + d.minTest;
  else if (soloCorto) prop.duracion = dur;
  prop.tests = d.tests;
  return prop;
}

// ---------------------------------------------------------------------
// EL RESULTADO: semana a semana, todo se puede cambiar
// ---------------------------------------------------------------------
function pintarPlanPretemporada(caja) {
  const cont = crear('div', 'pt-plan');
  const total = pt.plan.flatMap((s) => s.dias).filter((d) => d.prop).length;
  const nTest = pt.plan.flatMap((s) => s.dias).filter((d) => d.prop?.tests?.length).length;
  cont.appendChild(crear('p', 'pastilla-estado', `Hecha con el motor · ${pt.plan.length} semanas · ${total} sesiones (${nTest} con test) · puedes cambiar lo que quieras`));
  for (const s of pt.plan) {
    const sec = crear('section', 'pt-semana');
    sec.appendChild(crear('h3', 'subtitulo-lista', `Semana ${s.numero} · ${NOMBRE_FASE[s.fase]}`));
    for (const d of s.dias) sec.appendChild(tarjetaDiaPretemporada(d));
    cont.appendChild(sec);
  }
  const partidos = pt.plan.flatMap((s) => s.dias).filter((d) => d.partido).length;
  const guardar = crear('button', 'boton grande', ` Guardar la pretemporada (${total} ${total === 1 ? 'sesión' : 'sesiones'}${partidos ? ` y ${partidos} ${partidos === 1 ? 'partido' : 'partidos'}` : ''})`);
  guardar.type = 'button'; guardar.id = 'pt-guardar'; guardar.prepend(icono('ti-device-floppy'));
  guardar.addEventListener('click', guardarPretemporada);
  const pie = crear('div', 'propuesta-acciones'); pie.appendChild(guardar);
  cont.appendChild(pie);
  caja.appendChild(cont);
}

function tarjetaDiaPretemporada(d) {
  const tarjeta = crear('section', 'tarjeta semana-dia');
  tarjeta.dataset.fecha = d.fecha;
  const cab = crear('div', 'semana-dia-cabecera');
  cab.appendChild(crear('strong', null, aFecha(d.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })));
  if (d.partido) { cab.appendChild(crear('span', 'semana-objetivo', ` · Partido${d.partido.rival ? ' contra ' + d.partido.rival : ''}`)); tarjeta.classList.add('pt-dia-partido'); tarjeta.appendChild(cab); return tarjeta; }
  if (d.yaHay) { cab.appendChild(crear('span', 'suave', ' · Ya hay sesión: ' + d.yaHay.map((x) => x.objetivo || x.tipo).join(', '))); tarjeta.appendChild(cab); return tarjeta; }
  const p = d.prop;
  if (p.tests?.length) {
    tarjeta.classList.add('pt-dia-test');
    cab.append(crear('span', 'etiqueta-test', 'TEST'), crear('span', 'semana-objetivo', p.tests.join(' · ')));
  } else {
    const sel = document.createElement('select'); sel.className = 'semana-objetivo-select'; sel.setAttribute('aria-label', 'Qué toca este día');
    for (const [v, t] of FOCOS_DIA.filter(([v]) => v !== 'auto')) sel.appendChild(new Option(t, v, false, v === d.foco));
    sel.addEventListener('change', () => { d.foco = sel.value; rehacerDia(d); });
    cab.appendChild(sel);
  }
  const md = d.ctx.diasAlPartido;
  cab.appendChild(crear('span', 'suave', ` · ${md != null && md <= 5 ? 'MD-' + md + ' · ' : ''}${p.duracion}′`));
  tarjeta.appendChild(cab);
  if (p.conIA) tarjeta.appendChild(crear('p', 'suave semana-aviso', `Revisada por la IA: ${p.explicacion}`));
  const ejercicios = crear('div', 'semana-ejercicios');
  for (const t of p.tareas) {
    const e = crear('div', 'semana-ejercicio');
    e.appendChild(dibujoPropuesta(t.tipo, t.nombre_tarea));
    e.append(crear('span', 'semana-ej-nombre', t.nombre_tarea), crear('span', 'suave', datoCorto(t)));
    ejercicios.appendChild(e);
  }
  tarjeta.appendChild(ejercicios);
  const acciones = crear('div', 'propuesta-mini-acciones');
  const b = (ic, txt, fn) => { const x = crear('button', 'enlace-texto', ' ' + txt); x.type = 'button'; x.prepend(icono(ic)); x.addEventListener('click', () => fn(x)); acciones.appendChild(x); return x; };
  b('ti-refresh', 'Otra para este día', () => { pt.semillas[d.fecha] = (pt.semillas[d.fecha] ?? 0) + 1; rehacerDia(d); });
  b('ti-sparkles', 'Mejorar con IA', async (x) => {
    x.disabled = true; x.lastChild.textContent = ' La IA lo está mirando…';
    const r = await revisarConIA(d.ctx, d.prop, `${pt.texto} · pretemporada, semana de ${NOMBRE_FASE[d.fase].toLowerCase()}`.trim());
    x.disabled = false;
    if (!r.ok) { x.lastChild.textContent = ' Mejorar con IA'; return avisoFlotante(r.motivo); }
    repintarConScroll();
  });
  b('ti-pencil', 'Abrir en el editor', () => abrirDiaPretemporadaEnEditor(d));
  b('ti-x', 'Quitar este día', () => { for (const s of pt.plan) s.dias = s.dias.filter((x) => x !== d); repintarConScroll(); });
  tarjeta.appendChild(acciones);
  return tarjeta;
}
function repintarConScroll() { const y = window.scrollY; pintarPretemporadaMotor(); window.scrollTo({ top: y }); }
function rehacerDia(d) {
  const usados = new Set(pt.plan.flatMap((s) => s.dias).filter((x) => x !== d && x.prop).flatMap((x) => x.prop.tareas.filter((t) => t.tipo === 'tecnico_tactica').map((t) => t.nombre_tarea)));
  d.prop = propuestaDiaPretemporada(d, usados);
  repintarConScroll();
}
function abrirDiaPretemporadaEnEditor(d) {
  abrirDiaEnEditor({ fecha: d.fecha, prop: d.prop });
  if (d.prop.tests?.length && estado.editor) { estado.editor.tests = [...d.prop.tests]; if (typeof pintarTestsEditor === 'function') pintarTestsEditor(); }
  $('propuesta-pretemporada').hidden = true;
}

async function guardarPretemporada() {
  const dias = pt.plan.flatMap((s) => s.dias);
  const sesiones = dias.filter((d) => d.prop), partidos = dias.filter((d) => d.partido);
  const ok = await confirmar({ titulo: 'Guardar la pretemporada',
    texto: `Se van a crear ${sesiones.length} ${sesiones.length === 1 ? 'sesión' : 'sesiones'}${partidos.length ? ` y ${partidos.length} ${partidos.length === 1 ? 'partido' : 'partidos'}` : ''} (las sesiones las ven los jugadores). Después cada una se cambia en Sesiones.`,
    boton: 'Guardar', icono: 'ti-calendar-plus', peligro: false });
  if (!ok) return;
  const boton = $('pt-guardar'); boton.disabled = true;
  try {
    for (const d of partidos) {
      const { error } = await db.from('sesion').insert({ id_equipo: estado.equipoActual, fecha: d.fecha, tipo: 'partido', objetivo: d.partido.rival || 'Amistoso', visible_jugadores: true });
      if (error) throw error;
    }
    for (const d of sesiones) {
      const { data, error } = await db.from('sesion').insert({
        id_equipo: estado.equipoActual, fecha: d.fecha, tipo: 'entrenamiento', objetivo: d.prop.nombreObjetivo,
        duracion_min: d.prop.duracion, visible_jugadores: true
      }).select('id_sesion').single();
      if (error) throw error;
      const tareas = tareasLimpias(d.prop);
      for (const [clave] of PARTES_SESION) tareas.filter((t) => parteDe(t) === clave).forEach((t, k) => { t.orden = k + 1; });
      for (const tipo of Object.keys(TIPOS_TAREA)) {
        const filas = tareas.filter((t) => t.tipo === tipo).map((t) => {
          const fila = { id_sesion: data.id_sesion, nombre_tarea: t.nombre_tarea, orden: t.orden, parte: parteDe(t) };
          for (const campo of TIPOS_TAREA[tipo].campos) {
            const v = t[campo.col];
            fila[campo.col] = v == null || String(v).trim() === '' ? null : (campo.numero ? Number(v) : String(v).trim());
          }
          return fila;
        });
        if (filas.length) { const { error: e2 } = await db.from('incluye_' + tipo).insert(filas); if (e2) throw e2; }
      }
      if (d.prop.tests?.length) await guardarTestsDeSesion(data.id_sesion, d.prop.tests);
    }
    estado.trabajo = null;
    if (typeof cargarTestsProgramados === 'function') cargarTestsProgramados().catch(() => {});
    avisoFlotante(`Pretemporada guardada: ${sesiones.length} sesiones${partidos.length ? ` y ${partidos.length} partidos` : ''}`);
    pt.plan = null;
    cerrarPropuesta();
  } catch (error) {
    mensaje('mensaje-pt', explicarError(error));
    boton.disabled = false;
  }
}

$('boton-crear-pretemporada')?.addEventListener('click', abrirPretemporadaMotor);
