// =====================================================================
// plan-test.js · Fut-Test (Grupo 22)
//
// TEST → PLAN → RETEST: cerrar el círculo.
//   1. Plan individual: desde la ficha del jugador, sus ejercicios
//      recomendados se convierten en sesiones individuales (4, 6 u 8
//      semanas, con progresión) y, al final, una sesión de retest.
//   2. ¿Ha funcionado?: en cada test se compara cuánto han mejorado los
//      que hicieron trabajo específico para ese test con los que no, y
//      cada ejercicio por separado (dosis: nº de sesiones con él).
//      Una diferencia «real» tiene que superar el cambio mínimo que
//      importa (Hopkins). Es orientativo: no es un experimento con un
//      grupo de control al azar.
// No cambia las tablas: usa sesiones de tipo «individual», sus tareas
// (incluye_*) y quién las hace (realiza), como ya hacía la app.
// =====================================================================

// ---------------------------------------------------------------------
// 1. EJERCICIOS DEL PLAN: tipo de tarea y progresión semana a semana
// (índice 0 = semana 1 … 3 = semana 4; en planes más largos cada
// escalón dura más semanas). Mismas progresiones que la pretemporada.
// ---------------------------------------------------------------------
const fuerzaPlan = (pasos, intensidad) => ['fuerza', (w) => ({ series: pasos[w][0], repeticiones: pasos[w][1], prescripcion_intensidad: pasos[w][2] ?? intensidad ?? null })];
const saltoPlan = (pasos) => ['salto', (w) => ({ series: pasos[w][0], repeticiones: pasos[w][1] })];
const sprintPlan = (reps, distancia, descanso) => ['sprint', (w) => ({ repeticiones: reps[w], distancia_m: distancia, descanso_seg: descanso })];
const cdPlan = (reps, descanso) => ['cambio_direccion', (w) => ({ repeticiones: reps[w], descanso_seg: descanso })];
const resistenciaPlan = (minutos, intensidad) => ['resistencia', (w) => ({ tiempo_min: minutos[w], prescripcion_intensidad: intensidad })];

const PROGRESION_FUERZA = [[3, 10, 'RIR 4'], [4, 8, 'RIR 3'], [4, 6, 'RIR 2'], [3, 5, 'RIR 3']];
const EJERCICIOS_PLAN = {
  'Sentadilla': fuerzaPlan([[3, 10, '60 % 1RM (RIR 4)'], [4, 8, '70 % 1RM (RIR 3)'], [4, 6, '80 % 1RM (RIR 2)'], [3, 5, '75 % 1RM (RIR 3)']]),
  'Peso muerto rumano': fuerzaPlan(PROGRESION_FUERZA),
  'Hip thrust': fuerzaPlan(PROGRESION_FUERZA),
  'Zancada búlgara': fuerzaPlan([[3, 8, 'Cada pierna, RIR 4'], [3, 8, 'Cada pierna, RIR 3'], [4, 6, 'Cada pierna, RIR 2'], [2, 6, 'Cada pierna, RIR 3']]),
  'Nórdico de isquiotibiales': fuerzaPlan([[1, 5], [2, 6], [3, 8], [2, 6]], 'Bajada lenta'),
  'Copenhague de aductores': fuerzaPlan([[2, 6, 'Palanca corta, cada lado'], [2, 8, 'Cada lado'], [3, 10, 'Palanca larga, cada lado'], [2, 8, 'Cada lado']]),
  'Puente de isquios': fuerzaPlan([[2, 10], [3, 10], [3, 12], [2, 10]], 'Cada pierna'),
  'Peso muerto rumano a una pierna': fuerzaPlan([[2, 8], [3, 8], [3, 10], [2, 8]], 'Cada pierna'),
  'Saltos con contramovimiento': saltoPlan([[3, 5], [3, 6], [4, 6], [3, 5]]),
  'Saltos al cajón': saltoPlan([[3, 5], [3, 6], [4, 6], [3, 5]]),
  'Drop jump': saltoPlan([[2, 5], [3, 5], [3, 6], [2, 5]]),
  'Aceleraciones': sprintPlan([4, 6, 8, 6], 10, 60),
  'Sprint lanzado': sprintPlan([3, 4, 5, 4], 30, 120),
  'Sprint repetido (RSA)': sprintPlan([6, 6, 6, 6], 30, 20),
  'Arrastre de trineo pesado': sprintPlan([4, 5, 6, 5], 15, 120),
  'Sprint con ayuda (cuesta abajo)': sprintPlan([3, 4, 4, 3], 30, 180),
  'Cambio de dirección 505': cdPlan([4, 6, 8, 6], 60),
  'Cambios de dirección en zigzag': cdPlan([4, 6, 8, 6], 60),
  'Intermitente 15-15': resistenciaPlan([8, 10, 12, 10], '95 % VIFT'),
  'HIIT 4×4′': resistenciaPlan([12, 16, 16, 12], '90-95 % FCmáx'),
  'Juego reducido 4c4': resistenciaPlan([12, 16, 16, 12], 'Alta intensidad')
};

// Ejercicios que trabajan lo que mide cada test (para «¿Ha funcionado?»):
// los de EJERCICIOS_POR_DEBILIDAD (test.js) más los de las recomendaciones
const EJERCICIOS_EXTRA_TEST = {
  'Nórdico': ['Puente de isquios', 'Peso muerto rumano a una pierna'],
  '505': ['Copenhague de aductores'],
  'CMJ': ['Drop jump'], 'SJ': ['Hip thrust'],
  'Perfil F-v sprint': ['Hip thrust', 'Sprint con ayuda (cuesta abajo)'],
  'Sprint 30 m': ['Sprint con ayuda (cuesta abajo)']
};
const ejerciciosDelTest = (test) => [...new Set([...(EJERCICIOS_POR_DEBILIDAD[test] ?? []), ...(EJERCICIOS_EXTRA_TEST[test] ?? [])])];

// Días de la semana con sesión según cuántos días (0 = el día que empieza)
const DIAS_PLAN = { 1: [0], 2: [0, 3], 3: [0, 2, 4] };
const esPlan = (s) => s.tipo === 'individual' && /^plan individual/i.test(s.objetivo ?? '');
const esRetest = (s) => s.tipo === 'individual' && /^retest/i.test(s.objetivo ?? '');

// ---------------------------------------------------------------------
// 2. DATOS: sesiones del equipo con sus ejercicios y quién las hizo
// ---------------------------------------------------------------------
async function cargarTrabajo(forzar = false) {
  const id = estado.equipoActual;
  if (!forzar && estado.trabajo?.idEquipo === id) return estado.trabajo;
  const tablas = Object.keys(TIPOS_TAREA).map((t) => `incluye_${t} (nombre_tarea)`).join(', ');
  const { data, error } = await db.from('sesion')
    .select(`id_sesion, fecha, tipo, objetivo, ${tablas}, realiza (dni, rpe)`)
    .eq('id_equipo', id)
    .gte('fecha', fechaISO(sumarDias(new Date(), -400))).lte('fecha', fechaISO(sumarDias(new Date(), 120)))
    .order('fecha');
  if (error) return { error };
  const sesiones = data.map((s) => ({
    ...s,
    ejercicios: new Set(Object.keys(TIPOS_TAREA).flatMap((t) => (s['incluye_' + t] ?? []).map((x) => x.nombre_tarea))),
    quien: new Map((s.realiza ?? []).map((r) => [r.dni, r.rpe]))
  }));
  estado.trabajo = { idEquipo: id, sesiones };
  return estado.trabajo;
}

// ¿Cuenta esta sesión para el jugador? Las individuales, si está en «realiza».
// Las de equipo, si nadie apuntó asistencia o si él la apuntó.
const haceLaSesion = (s, dni) => s.tipo === 'individual' ? s.quien.has(dni) : s.tipo !== 'partido' && (!s.quien.size || s.quien.has(dni));

// Sesiones con alguno de los ejercicios entre dos fechas (desde, hasta]
function exposicion(dni, ejercicios, desde, hasta) {
  const lista = estado.trabajo.sesiones.filter((s) => s.fecha > desde && s.fecha <= hasta && haceLaSesion(s, dni) &&
    ejercicios.some((e) => s.ejercicios.has(e)));
  return {
    total: lista.length,
    individuales: lista.filter((s) => s.tipo === 'individual').length,
    porEjercicio: new Map(ejercicios.map((e) => [e, lista.filter((s) => s.ejercicios.has(e)).length]))
  };
}

// ---------------------------------------------------------------------
// 3. VENTANA «PLAN INDIVIDUAL»
// ---------------------------------------------------------------------
let planActual = null;

function abrirPlanIndividual(j) {
  const recs = recomendaciones(j).filter((r) => r.ejercicios.some((e) => EJERCICIOS_PLAN[e]));
  if (!recs.length) return avisoFlotante('No tiene recomendaciones para un plan', 'error');
  planActual = { j, recs };
  $('plan-jugador').textContent = j.nombre_apellidos;
  const form = $('form-plan');
  form.reset();
  // Empieza el próximo lunes
  const hoy = new Date();
  form.elements.inicio.value = fechaISO(sumarDias(hoy, ((8 - hoy.getDay()) % 7) || 7));

  // Ejercicios, agrupados por motivo (marcados los dos primeros de cada uno, sin repetir)
  const caja = $('plan-ejercicios');
  caja.innerHTML = '';
  const marcados = new Set();
  for (const r of recs) {
    const bloque = crear('fieldset', 'plan-motivo');
    bloque.appendChild(crear('legend', null, r.motivo));
    let n = 0;
    for (const e of r.ejercicios.filter((x) => EJERCICIOS_PLAN[x])) {
      const l = crear('label', 'plan-ejercicio');
      const c = document.createElement('input');
      c.type = 'checkbox';
      c.value = e;
      c.dataset.tests = (r.tests ?? []).join('|');
      c.checked = n < 2 && !marcados.has(e);
      if (c.checked) { marcados.add(e); n++; }
      c.addEventListener('change', () => {
        // El mismo ejercicio en otro motivo se marca igual
        for (const otro of caja.querySelectorAll(`input[value="${CSS.escape(e)}"]`)) otro.checked = c.checked;
        resumenPlan();
      });
      const [tipo] = EJERCICIOS_PLAN[e];
      l.append(c, crear('span', 'punto ' + tipo), document.createTextNode(' ' + e));
      bloque.appendChild(l);
    }
    caja.appendChild(bloque);
  }
  resumenPlan();
  mensaje('mensaje-plan', '');
  $('dialogo-plan').showModal();
}

// Lo que se va a crear: ejercicios, fechas y test del retest
function datosPlan() {
  const form = $('form-plan');
  const marcadas = [...$('plan-ejercicios').querySelectorAll('input:checked')];
  const ejercicios = [...new Set(marcadas.map((c) => c.value))];
  const tests = [...new Set(marcadas.flatMap((c) => c.dataset.tests.split('|')).filter(Boolean))];
  const semanas = Number(form.elements.semanas.value);
  const dias = Number(form.elements.dias.value);
  const inicio = form.elements.inicio.value;
  const fechas = [];
  if (inicio) for (let w = 0; w < semanas; w++) for (const d of DIAS_PLAN[dias]) fechas.push({ fecha: fechaISO(sumarDias(aFecha(inicio), w * 7 + d)), semana: w });
  const retest = fechas.length && form.elements.retest.checked && tests.length ? fechaISO(sumarDias(aFecha(fechas.at(-1).fecha), 3)) : null;
  return { ejercicios, tests, semanas, fechas, retest, visible: form.elements.visible.checked };
}

function resumenPlan() {
  const d = datosPlan();
  const caja = $('plan-resumen');
  caja.innerHTML = '';
  if (!d.ejercicios.length || !d.fechas.length) { caja.textContent = 'Elige al menos un ejercicio y la fecha de inicio.'; return; }
  const f = (x) => aFecha(x).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  caja.append(icono('ti-calendar-event'), document.createTextNode(
    ` ${d.fechas.length} sesiones de ${d.ejercicios.length} ${d.ejercicios.length === 1 ? 'ejercicio' : 'ejercicios'}, del ${f(d.fechas[0].fecha)} al ${f(d.fechas.at(-1).fecha)}` +
    (d.retest ? ` · retest el ${f(d.retest)} (${d.tests.join(', ')})` : '')));
}
for (const nombre of ['semanas', 'dias', 'inicio', 'retest']) $('form-plan').elements[nombre].addEventListener('change', resumenPlan);

$('form-plan').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { j } = planActual;
  const d = datosPlan();
  if (!d.ejercicios.length || !d.fechas.length) return mensaje('mensaje-plan', 'Elige al menos un ejercicio y la fecha de inicio.');
  const boton = e.target.querySelector('button[type=submit]');
  boton.disabled = true;
  let creadas = 0;
  try {
    // 1) Ejercicios que aún no estén en los catálogos
    const porTipo = new Map();
    for (const nombre of d.ejercicios) {
      const [tipo] = EJERCICIOS_PLAN[nombre];
      if (!porTipo.has(tipo)) porTipo.set(tipo, []);
      porTipo.get(tipo).push(nombre);
    }
    for (const [tipo, nombres] of porTipo) {
      const { error } = await db.from('tarea_' + tipo).upsert(nombres.map((n) => ({ nombre_tarea: n })), { onConflict: 'nombre_tarea', ignoreDuplicates: true });
      if (error) throw error;
      nombres.forEach((n) => estado.catalogo?.[tipo]?.add(n));
    }

    // 2) Las sesiones individuales (y la de retest)
    const objetivo = `Plan individual: ${planActual.recs.filter((r) => r.ejercicios.some((x) => d.ejercicios.includes(x))).map((r) => r.motivo).join(' · ')}`.slice(0, 300);
    const filas = d.fechas.map(({ fecha }) => ({ id_equipo: estado.equipoActual, fecha, tipo: 'individual', objetivo, duracion_min: 30 + 5 * Math.max(0, d.ejercicios.length - 3), visible_jugadores: d.visible }));
    if (d.retest) filas.push({ id_equipo: estado.equipoActual, fecha: d.retest, tipo: 'individual', objetivo: `Retest: ${d.tests.join(', ')}`, duracion_min: 45, visible_jugadores: d.visible });
    const { data: sesiones, error } = await db.from('sesion').insert(filas).select('id_sesion, fecha, objetivo');
    if (error) throw error;
    creadas = sesiones.length;

    // 3) Quién las hace (solo este jugador) y sus ejercicios, con la progresión de cada semana
    const { error: errorRealiza } = await db.from('realiza').insert(sesiones.map((s) => ({ id_sesion: s.id_sesion, dni: j.dni })));
    if (errorRealiza) throw errorRealiza;
    const delPlan = sesiones.filter((s) => !/^retest/i.test(s.objetivo));
    const semanaDe = new Map(d.fechas.map((x) => [x.fecha, x.semana]));
    const tareas = new Map();
    for (const s of delPlan) {
      const escalon = Math.min(3, Math.floor(semanaDe.get(s.fecha) * 4 / d.semanas));
      d.ejercicios.forEach((nombre, k) => {
        const [tipo, datos] = EJERCICIOS_PLAN[nombre];
        if (!tareas.has(tipo)) tareas.set(tipo, []);
        tareas.get(tipo).push({ id_sesion: s.id_sesion, nombre_tarea: nombre, orden: k + 1, parte: 'principal', ...datos(escalon) });
      });
    }
    const fallo = (await Promise.all([...tareas].map(([tipo, f]) => db.from('incluye_' + tipo).insert(f)))).find((r) => r.error);
    if (fallo) throw fallo.error;
    // El retest lleva sus test en incluye_test
    const retest = sesiones.find((s) => /^retest/i.test(s.objetivo));
    if (retest && d.tests.length && typeof guardarTestsDeSesion === 'function') await guardarTestsDeSesion(retest.id_sesion, d.tests);

    $('dialogo-plan').close();
    avisoFlotante(`Plan creado: ${delPlan.length} sesiones${d.retest ? ' y el retest' : ''}`);
    await cargarTrabajo(true);
    pintarVistaTest();
  } catch (error) {
    mensaje('mensaje-plan', explicarError(error) + (creadas ? ` Se crearon ${creadas} sesiones: revísalas en Sesiones.` : ''));
  } finally {
    boton.disabled = false;
  }
});

// ---------------------------------------------------------------------
// 4. FICHA DEL JUGADOR: su plan y si ha funcionado
// ---------------------------------------------------------------------
function bloquePlanJugador(j, paraImprimir = false) {
  const t = crear('div', 'tarjeta plan-jugador');
  const cab = crear('div', 'cabecera-grafica');
  tituloInfo(cab, 'Plan individual', 'Sesiones individuales creadas con sus recomendaciones. «Hechas» son las que tienen su RPE apuntado. Al terminar, el retest dice si ha mejorado de verdad (más que el cambio mínimo que importa).', paraImprimir);
  if (!paraImprimir) {
    const b = crear('button', 'boton secundario', ' Crear plan');
    b.prepend(icono('ti-calendar-plus'));
    b.type = 'button';
    b.addEventListener('click', () => abrirPlanIndividual(j));
    cab.appendChild(b);
  }
  t.appendChild(cab);
  const cuerpo = crear('div');
  t.appendChild(cuerpo);
  const pintar = () => {
    cuerpo.innerHTML = '';
    const suyas = estado.trabajo.sesiones.filter((s) => s.quien.has(j.dni));
    const plan = suyas.filter(esPlan);
    if (!plan.length) { cuerpo.appendChild(crear('p', 'ayuda', 'Sin plan individual todavía.')); return; }
    const hoy = fechaISO(new Date());
    const hechas = plan.filter((s) => s.quien.get(j.dni) != null).length;
    const pasadas = plan.filter((s) => s.fecha <= hoy).length;
    const retest = suyas.filter(esRetest).at(-1);
    const f = (x) => aFecha(x).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const cifras = crear('div', 'cifras');
    const cifra = (titulo, valor, nota) => { const c = crear('div', 'cifra'); c.append(crear('span', 'cifra-titulo', titulo), crear('span', 'cifra-valor', valor)); if (nota) c.appendChild(crear('span', 'cifra-nota', nota)); return c; };
    cifras.append(
      cifra('Sesiones', `${plan.length}`, `del ${f(plan[0].fecha)} al ${f(plan.at(-1).fecha)}`),
      cifra('Hechas', `${hechas} de ${pasadas}`, pasadas ? `${Math.round(hechas / pasadas * 100)} % de cumplimiento` : 'aún no ha empezado'),
      cifra('Retest', retest ? f(retest.fecha) : '—', retest ? retest.objetivo.replace(/^retest:\s*/i, '') : 'sin retest')
    );
    cuerpo.appendChild(cifras);
    // ¿Ha funcionado? Para cada test del retest: última toma antes del plan y primera después
    const tests = retest ? retest.objetivo.replace(/^retest:\s*/i, '').split(',').map((x) => x.trim()).filter(Boolean) : [];
    for (const test of tests) {
      const def = definicionTest(test);
      const tomas = (tomasPorJugador(test).get(j.dni) ?? []);
      const antes = tomas.filter((x) => x.fecha < plan[0].fecha).at(-1);
      const despues = tomas.filter((x) => x.fecha > plan.at(-1).fecha)[0];
      const linea = crear('p', 'resultado-plan');
      linea.appendChild(crear('strong', null, test + ': '));
      if (!antes || !despues) {
        linea.appendChild(document.createTextNode(!antes ? 'falta una toma antes del plan.' : 'falta el retest.'));
      } else {
        const swc = cambioMinimo(test);
        const dif = (despues.valor - antes.valor) * (def.mas_es_mejor ? 1 : -1);
        const grupo = swc == null ? (dif > 0 ? 'mejora' : dif < 0 ? 'empeora' : 'igual') : dif > swc ? 'mejora' : dif < -swc ? 'empeora' : 'igual';
        linea.append(document.createTextNode(`${conUnidad(antes.valor, def)} → ${conUnidad(despues.valor, def)} `),
          crear('span', 'etiqueta ' + ({ mejora: 'bien', igual: 'nada', empeora: 'alto' })[grupo], ({ mejora: 'Mejora real', igual: 'Error de medida', empeora: 'Empeora' })[grupo]));
      }
      cuerpo.appendChild(linea);
    }
  };
  if (estado.trabajo?.idEquipo === estado.equipoActual) pintar();
  else {
    cuerpo.appendChild(crear('p', 'ayuda', 'Cargando…'));
    cargarTrabajo().then((r) => { if (r.error) cuerpo.textContent = explicarError(r.error); else pintar(); });
  }
  return t;
}

// ---------------------------------------------------------------------
// 5. APARTADO «¿HA FUNCIONADO?» EN CADA TEST
// ---------------------------------------------------------------------
APARTADOS_TEST.push({ clave: 'eficacia', nombre: '¿Ha funcionado?', icono: 'ti-flask', pintar: 'pintarApartadoEficacia', resumen: 'resumenApartadoEficacia' });

function resumenApartadoEficacia(def) {
  const n = estado.test.jugadores.filter((j) => inicialFinal(def.nombre, j.dni)).length;
  return n ? 'El trabajo de cada uno y su mejora' : 'Hace falta una 2ª toma';
}

function pintarApartadoEficacia(caja, def) {
  const cont = crear('div', 'pila');
  caja.appendChild(cont);
  if (estado.trabajo?.idEquipo === estado.equipoActual) contenidoEficacia(cont, def);
  else {
    cont.appendChild(crear('p', 'ayuda', 'Cargando sesiones…'));
    cargarTrabajo().then((r) => { cont.innerHTML = ''; if (r.error) cont.textContent = explicarError(r.error); else contenidoEficacia(cont, def); });
  }
}

function contenidoEficacia(caja, def) {
  const ejercicios = ejerciciosDelTest(def.nombre);
  const swc = cambioMinimo(def.nombre);
  const filas = estado.test.jugadores.map((j) => ({ j, par: inicialFinal(def.nombre, j.dni) })).filter((f) => f.par).map((f) => {
    const dif = (f.par.final.valor - f.par.inicial.valor) * (def.mas_es_mejor ? 1 : -1);
    return { ...f, dif, pct: mejoraPct(f.par.inicial.valor, f.par.final.valor, def),
      exp: exposicion(f.j.dni, ejercicios, f.par.inicial.fecha, f.par.final.fecha),
      grupo: swc == null ? (dif > 0 ? 'mejora' : dif < 0 ? 'empeora' : 'igual') : dif > swc ? 'mejora' : dif < -swc ? 'empeora' : 'igual' };
  });
  if (!filas.length) {
    caja.appendChild(vacioTest('Hace falta una segunda toma', 'Cuando los jugadores repitan el test verás si el trabajo ha funcionado.'));
    return;
  }
  if (!ejercicios.length) {
    caja.appendChild(vacioTest('Sin ejercicios asociados', 'Este test no tiene ejercicios de mejora en la app.'));
    return;
  }

  // Comparación: con plan individual frente a sin plan. Si nadie tiene plan,
  // los que hicieron más sesiones específicas frente a los que hicieron menos.
  const conPlan = filas.filter((f) => f.exp.individuales > 0);
  let a, b, nombreA, nombreB;
  if (conPlan.length && conPlan.length < filas.length) {
    a = conPlan; b = filas.filter((f) => !f.exp.individuales);
    nombreA = 'Con plan individual'; nombreB = 'Sin plan';
  } else {
    const mediana = [...filas].sort((x, y) => x.exp.total - y.exp.total)[Math.floor(filas.length / 2)].exp.total;
    a = filas.filter((f) => f.exp.total >= mediana && f.exp.total > 0); b = filas.filter((f) => f.exp.total < mediana || f.exp.total === 0);
    nombreA = `Más trabajo (≥ ${mediana} ses.)`; nombreB = 'Menos trabajo';
  }

  const tarjeta = crear('div', 'tarjeta');
  tituloInfo(tarjeta, 'Trabajo específico frente al resto',
    `Compara la mejora (primera → última toma) de quienes hicieron trabajo específico con la del resto. Ejercicios que cuentan: ${ejercicios.join(', ')}. Cuenta las sesiones individuales del jugador y las de equipo a las que fue (si se apuntó la asistencia o el RPE). Una diferencia solo es clara si supera el cambio mínimo que importa${swc != null ? ` (${conUnidad(swc, def)})` : ''} (${citaCorta('hopkins')}). Es orientativo: no es un experimento con grupos hechos al azar.`);
  const media = (lista) => lista.length ? mediaDe(lista.map((f) => f.pct)) : null;
  const mediaDif = (lista) => lista.length ? mediaDe(lista.map((f) => f.dif)) : null;
  const pctTxt = (v) => v == null ? '—' : `${v > 0 ? '+' : ''}${v.toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;
  const cifras = crear('div', 'cifras');
  const cifra = (titulo, valor, nota) => { const c = crear('div', 'cifra'); c.append(crear('span', 'cifra-titulo', titulo), crear('span', 'cifra-valor', valor)); if (nota) c.appendChild(crear('span', 'cifra-nota', nota)); return c; };
  cifras.append(
    cifra(nombreA, pctTxt(media(a)), `${a.length} jugadores · ${a.filter((f) => f.grupo === 'mejora').length} mejora real`),
    cifra(nombreB, pctTxt(media(b)), `${b.length} jugadores · ${b.filter((f) => f.grupo === 'mejora').length} mejora real`)
  );
  tarjeta.appendChild(cifras);

  // Veredicto
  const veredicto = crear('p', 'veredicto');
  if (!a.length || !b.length) {
    veredicto.append(icono('ti-info-circle'), document.createTextNode(' Todos han hecho el mismo trabajo: no hay con quién comparar.'));
  } else {
    const diferencia = mediaDif(a) - mediaDif(b);
    const clara = swc != null && Math.abs(diferencia) > swc;
    veredicto.classList.add(clara && diferencia > 0 ? 'bien' : clara ? 'alto' : 'nada');
    veredicto.append(icono(clara && diferencia > 0 ? 'ti-circle-check' : clara ? 'ti-alert-triangle' : 'ti-equal'), document.createTextNode(' ' + (
      clara && diferencia > 0 ? `Parece que funciona: ${conUnidad(Math.abs(diferencia), def)} más de mejora que el resto.`
        : clara ? `Mejoraron menos los que más trabajaron (${conUnidad(Math.abs(diferencia), def)}). Revisa carga y técnica.`
          : `Sin diferencia clara (${conUnidad(Math.abs(diferencia), def)}${swc != null ? `; mínimo que importa: ${conUnidad(swc, def)}` : ''}).`)));
  }
  tarjeta.appendChild(veredicto);
  caja.appendChild(tarjeta);

  // Por ejercicio: quienes lo hicieron frente a quienes no
  const porEj = crear('div', 'tarjeta tabla-contenedor');
  tituloInfo(porEj, 'Por ejercicio', 'Para cada ejercicio: cuántos jugadores lo hicieron entre las dos tomas, cuántas sesiones de media y su mejora media («Mejora si») frente a la de quienes no lo hicieron («Si no»).');
  const tabla = document.createElement('table');
  tabla.className = 'tabla-test';
  tabla.innerHTML = '<thead><tr><th>Ejercicio</th><th class="numero">Jugadores</th><th class="numero solo-pc">Sesiones</th><th class="numero">Mejora si</th><th class="numero">Si no</th></tr></thead>';
  const tbody = document.createElement('tbody');
  for (const e of ejercicios) {
    const si = filas.filter((f) => f.exp.porEjercicio.get(e) > 0), no = filas.filter((f) => !f.exp.porEjercicio.get(e));
    if (!si.length) continue;
    const tr = document.createElement('tr');
    tr.append(crear('td', 'jugador-nombre', e), crear('td', 'numero', `${si.length}`),
      crear('td', 'numero solo-pc', mediaDe(si.map((f) => f.exp.porEjercicio.get(e))).toLocaleString('es-ES', { maximumFractionDigits: 1 })),
      crear('td', 'numero', pctTxt(media(si))), crear('td', 'numero', pctTxt(media(no))));
    tbody.appendChild(tr);
  }
  if (!tbody.children.length) {
    const tr = document.createElement('tr');
    const td = crear('td', 'ayuda', 'Ningún jugador ha hecho estos ejercicios entre las dos tomas.');
    td.colSpan = 5;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
  tabla.appendChild(tbody);
  porEj.appendChild(tabla);
  caja.appendChild(porEj);

  // Cada jugador: sesiones específicas y su cambio
  const porJug = crear('div', 'tarjeta tabla-contenedor');
  porJug.appendChild(crear('h3', null, 'Cada jugador'));
  const t2 = document.createElement('table');
  t2.className = 'tabla-test';
  t2.innerHTML = '<thead><tr><th>Jugador</th><th class="numero">Sesiones</th><th class="numero">Cambio</th><th>¿Real?</th></tr></thead>';
  const tb2 = document.createElement('tbody');
  for (const f of filas.sort((x, y) => y.exp.total - x.exp.total || y.pct - x.pct)) {
    const tr = document.createElement('tr');
    const nombre = crear('td');
    nombre.append(crear('span', 'jugador-nombre', f.j.nombre_apellidos), crear('span', 'jugador-datos', `${fechaCorta(f.par.inicial.fecha)} → ${fechaCorta(f.par.final.fecha)}`));
    const ses = crear('td', 'numero', `${f.exp.total}`);
    if (f.exp.individuales) ses.appendChild(crear('span', 'jugador-datos', `${f.exp.individuales} individuales`));
    const real = crear('td');
    real.appendChild(crear('span', 'etiqueta ' + ({ mejora: 'bien', igual: 'nada', empeora: 'alto' })[f.grupo], ({ mejora: 'Mejora real', igual: 'Error de medida', empeora: 'Empeora' })[f.grupo]));
    tr.append(nombre, ses, celdaCambio(f.pct), real);
    tb2.appendChild(tr);
  }
  t2.appendChild(tb2);
  porJug.appendChild(t2);
  caja.appendChild(porJug);
}
