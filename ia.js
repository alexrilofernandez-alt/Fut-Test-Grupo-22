// =====================================================================
// ia.js · Fut-Test (Grupo 22) · 22/12/2026
//
// Funciones nuevas con IA (Gemini, por la función «ia» de Supabase; ver
// pedirIA() en propuesta.js). Todas funcionan también sin IA: la app
// calcula y la IA explica o redacta. A la IA nunca le llegan nombres.
//   1. Planificador de test: qué test toca y qué día hacerlos.
//   2. Comparar por posición (sin IA).
// No cambia las tablas: usa sesion, incluye_test y resultado como ya estaban.
// =====================================================================

// ---------------------------------------------------------------------
// 1. PLANIFICADOR DE TEST
// ---------------------------------------------------------------------
// Grupos de test que se hacen el mismo día, cada cuánto (días) y en qué días de la
// semana de partido (MD-x) es mejor: los neuromusculares con los jugadores frescos
// (lejos del partido anterior y del siguiente), la resistencia otro día.
const GRUPOS_TEST = [
  { clave: 'neuro', nombre: 'Saltos, velocidad y fuerza excéntrica', icono: 'ti-bolt', cada: 28, md: [4, 5, 3],
    tests: ['CMJ', 'SJ', 'Abalakov', 'Salto horizontal', 'Sprint 10 m', 'Sprint 30 m', 'Perfil F-v sprint', '505', 'Nórdico'],
    basicos: ['CMJ', 'Sprint 10 m', 'Sprint 30 m', '505'],
    orden: 'Tras un buen calentamiento: primero los saltos, luego los sprints y el 505, y el nórdico al final (es el que más fatiga).' },
  { clave: 'resistencia', nombre: 'Resistencia', icono: 'ti-heartbeat', cada: 42, md: [3, 4],
    tests: ['30-15 IFT', 'Yo-Yo IR1', 'RSA 6×30 m'], basicos: ['30-15 IFT'],
    orden: 'Un solo test de resistencia por día, al principio de la sesión y con el equipo descansado.' },
  { clave: 'fuerza', nombre: 'Fuerza máxima', icono: 'ti-barbell', cada: 56, md: [5, 4], tests: ['1RM sentadilla'], basicos: [],
    orden: 'En el gimnasio, con calentamiento progresivo y siempre con alguien ayudando.' }
];

const diasDesde = (f) => Math.round((aFecha(fechaISO(new Date())) - aFecha(f)) / 86400000);

// Cuándo se hizo cada test por última vez (en el equipo)
function ultimaVezTest(nombre) {
  let ultima = null;
  for (const t of estado.test.tomas ?? []) if (t.test === nombre && (!ultima || t.fecha > ultima)) ultima = t.fecha;
  return ultima;
}

// Test programados en el futuro (incluye_test) → Map test → fecha
function testsYaProgramados() {
  const hoy = fechaISO(new Date());
  const m = new Map();
  for (const s of estado.trabajo?.sesiones ?? []) {
    if (s.fecha < hoy) continue;
    for (const t of estado.testsProgramados?.get(s.id_sesion) ?? []) if (!m.has(t) || s.fecha < m.get(t)) m.set(t, s.fecha);
  }
  return m;
}

// Calcula el plan: por grupo, qué test tocan, cuándo vencen y qué día se recomienda
function planDeTests() {
  const hoy = fechaISO(new Date());
  const sesiones = estado.trabajo?.sesiones ?? [];
  const partidos = sesiones.filter((s) => s.tipo === 'partido');
  const programados = testsYaProgramados();
  // Días de entreno habituales (últimas 4 semanas)
  const habituales = new Map();
  for (const s of sesiones) if (s.tipo === 'entrenamiento' && s.fecha < hoy && diasDesde(s.fecha) <= 28) {
    const d = aFecha(s.fecha).getDay(); habituales.set(d, (habituales.get(d) ?? 0) + 1);
  }
  const esDiaHabitual = (f) => (habituales.get(aFecha(f).getDay()) ?? 0) >= 2;
  const mdDe = (f) => {
    const sig = partidos.find((s) => s.fecha >= f);
    const ant = [...partidos].reverse().find((s) => s.fecha < f);
    return { md: sig ? diasHasta(f, sig.fecha) : null, mas: ant ? diasHasta(ant.fecha, f) : null };
  };
  const usados = new Set();
  const plan = [];
  for (const g of GRUPOS_TEST) {
    const conocidos = g.tests.filter((t) => BATERIA.some((b) => b.nombre === t));
    const hechos = conocidos.filter((t) => ultimaVezTest(t));
    const tests = hechos.length ? hechos : g.basicos.filter((t) => conocidos.includes(t));
    if (!tests.length) continue;
    const ultimas = tests.map((t) => ultimaVezTest(t)).filter(Boolean);
    const ultima = ultimas.length ? ultimas.sort()[0] : null;            // el más antiguo manda
    const vence = ultima ? fechaISO(sumarDias(aFecha(ultima), g.cada)) : hoy;
    const yaProgramado = tests.map((t) => programados.get(t)).filter(Boolean).sort()[0] ?? null;
    // Día recomendado: de hoy (o una semana antes de que venza) a 4 semanas vista
    const desde = vence > hoy ? fechaISO(sumarDias(aFecha(vence), -7)) : hoy;
    let mejor = null;
    for (let k = 0; k <= 28; k++) {
      const f = fechaISO(sumarDias(aFecha(desde < hoy ? hoy : desde), k));
      if (usados.has(f)) continue;
      const delDia = sesiones.filter((s) => s.fecha === f);
      if (delDia.some((s) => s.tipo === 'partido')) continue;
      const entreno = delDia.find((s) => s.tipo === 'entrenamiento');
      if (!entreno && !esDiaHabitual(f)) continue;
      const { md, mas } = mdDe(f);
      if (md != null && md <= 1) continue;                 // nunca el día antes del partido
      if (mas != null && mas <= 1) continue;               // ni el día después
      const pos = md == null ? 1.5 : g.md.indexOf(md) >= 0 ? g.md.indexOf(md) : 3;
      const puntos = pos + k * 0.08 + (entreno ? 0 : 0.3);
      if (!mejor || puntos < mejor.puntos) mejor = { fecha: f, md, puntos, entreno };
    }
    if (mejor) usados.add(mejor.fecha);
    const estadoGrupo = yaProgramado ? 'programado' : !ultima ? 'nunca' : vence <= hoy ? 'toca' : diasHasta(hoy, vence) <= 7 ? 'pronto' : 'al-dia';
    plan.push({ grupo: g, tests, ultima, vence, yaProgramado, recomendado: mejor, estado: estadoGrupo });
  }
  return plan;
}

const ESTADO_GRUPO = {
  programado: ['Programado', 'ok'], nunca: ['Sin hacer', 'alto'], toca: ['Toca ya', 'alto'], pronto: ['Pronto', 'medio'], 'al-dia': ['Al día', 'ok']
};

// Tarjeta en Test → Equipo
function tarjetaPlanificador() {
  const t = crear('section', 'tarjeta planificador-test');
  const cab = crear('div', 'planificador-cabecera');
  const h = crear('h3'); h.append(icono('ti-calendar-stats'), document.createTextNode(' Cuándo hacer los test'));
  cab.appendChild(h);
  const explicar = crear('button', 'enlace-texto', ' ¿Por qué esos días?');
  explicar.type = 'button'; explicar.prepend(icono('ti-sparkles'));
  cab.appendChild(explicar);
  t.appendChild(cab);
  const nota = crear('div', 'planificador-explicacion'); nota.hidden = true;
  t.appendChild(nota);
  const caja = crear('div', 'planificador-lista');
  t.appendChild(caja);
  const pintar = () => {
    caja.innerHTML = '';
    const plan = planDeTests();
    if (!plan.length) { caja.appendChild(crear('p', 'vacio-mini', 'No hay test en la batería para planificar.')); return plan; }
    for (const p of plan) caja.appendChild(filaPlan(p, pintar));
    return plan;
  };
  cargarTrabajo().then(() => { if (t.isConnected) pintar(); });
  explicar.addEventListener('click', async () => {
    const plan = planDeTests();
    nota.hidden = false; nota.innerHTML = '';
    nota.append(icono('ti-loader-2 girar'), document.createTextNode(' Pensando…'));
    const datos = plan.map((p) => ({
      grupo: p.grupo.nombre, tests: p.tests, ultima_vez: p.ultima, cada_dias: p.grupo.cada, vence: p.vence,
      ya_programado: p.yaProgramado, fecha_recomendada: p.recomendado?.fecha ?? null, dias_al_partido: p.recomendado?.md ?? null
    }));
    const r = await pedirIA('explicar_test', { hoy: fechaISO(new Date()), plan: datos }, { sinIA: 'te dejo la explicación de la app' });
    nota.innerHTML = '';
    const sello = crear('span', 'propuesta-sello');
    sello.append(icono(r.ok ? 'ti-sparkles' : 'ti-settings-automation'), document.createTextNode(r.ok ? ' Explicado por IA' : ' Explicación automática'));
    nota.appendChild(sello);
    if (r.ok) {
      nota.appendChild(crear('p', null, r.datos.explicacion));
      for (const n of r.datos.notas ?? []) nota.appendChild(crear('p', 'suave', `${n.grupo}: ${n.texto}`));
    } else {
      nota.appendChild(crear('p', null, 'Los test de saltos, velocidad y nórdico se colocan lejos de los partidos (4-5 días antes) para que los jugadores estén frescos y los resultados se puedan comparar; la resistencia, otro día. Cada grupo se repite cuando han pasado sus semanas (4 para saltos y velocidad, 6 para resistencia, 8 para fuerza máxima).'));
      for (const p of plan) nota.appendChild(crear('p', 'suave', `${p.grupo.nombre}: ${p.grupo.orden}`));
      nota.appendChild(crear('p', 'suave', r.motivo));
    }
  });
  return t;
}

function filaPlan(p, repintar) {
  const fila = crear('div', 'planificador-fila');
  fila.dataset.grupo = p.grupo.clave;
  const cab = crear('div', 'planificador-fila-cabecera');
  const [txt, nivel] = ESTADO_GRUPO[p.estado];
  cab.append(icono(p.grupo.icono), crear('strong', null, p.grupo.nombre), crear('span', 'pastilla-estado ' + nivel, txt));
  fila.appendChild(cab);
  const chips = crear('div', 'planificador-tests');
  for (const t of p.tests) {
    const u = ultimaVezTest(t);
    chips.appendChild(crear('span', 'chip-test-plan', u ? `${t} · hace ${diasDesde(u)} d` : `${t} · nunca`));
  }
  fila.appendChild(chips);
  const pie = crear('div', 'planificador-pie');
  if (p.yaProgramado) {
    pie.appendChild(crear('span', 'suave', `Programado el ${aFecha(p.yaProgramado).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })}.`));
  } else if (p.recomendado) {
    const r = p.recomendado;
    const fecha = aFecha(r.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
    pie.appendChild(crear('span', null, `Recomendado: ${fecha}${r.md != null ? ` (${r.md} días antes del partido)` : ''}${r.entreno ? '' : ' · día de entreno habitual'}`));
  } else pie.appendChild(crear('span', 'suave', 'No encuentro un día bueno en las próximas semanas: elige tú.'));
  if (!p.yaProgramado) {
    const acciones = crear('div', 'planificador-acciones');
    if (p.recomendado) {
      const prog = crear('button', 'boton', ' Programar');
      prog.type = 'button'; prog.prepend(icono('ti-calendar-plus'));
      prog.addEventListener('click', async () => { prog.disabled = true; await programarTests(p.recomendado.fecha, p.tests); repintar(); });
      acciones.appendChild(prog);
    }
    const otro = crear('input'); otro.type = 'date'; otro.min = fechaISO(new Date()); otro.setAttribute('aria-label', 'Otro día');
    const ponerOtro = crear('button', 'boton secundario', ' Otro día');
    ponerOtro.type = 'button';
    ponerOtro.addEventListener('click', async () => {
      if (!otro.value) { otro.focus(); otro.showPicker?.(); return; }
      ponerOtro.disabled = true; await programarTests(otro.value, p.tests); repintar();
    });
    acciones.append(otro, ponerOtro);
    pie.appendChild(acciones);
  }
  fila.appendChild(pie);
  fila.appendChild(crear('p', 'suave planificador-orden', p.grupo.orden));
  return fila;
}

// Pone los test en la sesión de ese día (o crea una sesión de test si no hay)
async function programarTests(fecha, tests) {
  try {
    await cargarTrabajo();
    const sesion = (estado.trabajo?.sesiones ?? []).find((s) => s.fecha === fecha && s.tipo === 'entrenamiento');
    let id = sesion?.id_sesion;
    if (!id) {
      const { data, error } = await db.from('sesion').insert({
        id_equipo: estado.equipoActual, fecha, tipo: 'entrenamiento', objetivo: 'Test: ' + tests.join(', '), duracion_min: 60, visible_jugadores: true
      }).select('id_sesion').single();
      if (error) throw error;
      id = data.id_sesion;
    }
    const antes = estado.testsProgramados?.get(id) ?? [];
    await guardarTestsDeSesion(id, [...new Set([...antes, ...tests])]);
    await cargarTrabajo(true);
    avisoFlotante(`Test programados el ${fechaCorta(fecha)}`);
  } catch (error) {
    avisoFlotante(explicarError(error));
  }
}

// ---------------------------------------------------------------------
// 2. COMPARAR POR POSICIÓN (media de cada test por posición y del equipo)
// ---------------------------------------------------------------------
function tarjetaPorPosicion() {
  const jugadores = estado.test.jugadores ?? [];
  const posiciones = [...new Set(jugadores.map((j) => j.posicion).filter(Boolean))];
  const tests = BATERIA.filter((b) => (estado.test.tomas ?? []).some((t) => t.test === b.nombre));
  if (posiciones.length < 2 || !tests.length) return null;
  const t = crear('section', 'tarjeta por-posicion');
  const h = crear('h3'); h.append(icono('ti-users-group'), document.createTextNode(' Por posición'));
  t.appendChild(h);
  t.appendChild(crear('p', 'suave', 'Media del último resultado de cada jugador. En azul, la mejor posición en cada test.'));
  const tabla = crear('table', 'tabla-posicion');
  const cab = crear('tr');
  cab.appendChild(crear('th', null, 'Test'));
  for (const p of posiciones) cab.appendChild(crear('th', null, p.charAt(0).toUpperCase() + p.slice(1)));
  cab.appendChild(crear('th', null, 'Equipo'));
  tabla.appendChild(cab);
  const media = (lista) => lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : null;
  for (const def of tests) {
    const fila = crear('tr');
    fila.appendChild(crear('td', null, def.nombre));
    const medias = posiciones.map((p) => media(jugadores.filter((j) => j.posicion === p).map((j) => ultimaToma(def.nombre, j.dni)?.valor).filter((v) => v != null)));
    const validas = medias.filter((m) => m != null);
    const mejor = validas.length ? (def.mas_es_mejor ? Math.max(...validas) : Math.min(...validas)) : null;
    medias.forEach((m) => fila.appendChild(crear('td', m != null && m === mejor && validas.length > 1 ? 'destacada' : null, m == null ? '—' : formatoValor(m, def))));
    fila.appendChild(crear('td', 'suave', formatoValor(media(jugadores.map((j) => ultimaToma(def.nombre, j.dni)?.valor).filter((v) => v != null)), def)));
    tabla.appendChild(fila);
  }
  const envoltorio = crear('div', 'tabla-desliza'); envoltorio.appendChild(tabla);
  t.appendChild(envoltorio);
  return t;
}

// ---------------------------------------------------------------------
// 3. READAPTACIÓN POR FASES (Lesiones → «Crear con IA»)
// ---------------------------------------------------------------------
// La app arma 4 fases con los ejercicios de readaptación de esa zona (de menos a más
// carga) y marca la fase que toca por los días de baja; si hay IA, Gemini la ajusta
// a la lesión concreta, pero solo con ejercicios del catálogo. Siempre con el aviso
// de que la revise el fisioterapeuta o el médico. «Mandar esta fase» la guarda en se_prescribe.
const FASES_READAP = [
  { fase: 'Fase 1 · Proteger y activar', objetivo: 'Calmar el dolor y mantener la zona activa sin cargarla.', criterio_paso: 'Sin dolor al caminar y en los isométricos.',
    busca: /isometric|alfabeto|movilidad|bicicleta|puente de gluteo|plancha|dead bug|bird/, series: 3, repeticiones: 8 },
  { fase: 'Fase 2 · Fuerza progresiva', objetivo: 'Recuperar la fuerza de la zona con ejercicios controlados.', criterio_paso: 'Fuerza parecida a la otra pierna y sin dolor al día siguiente.',
    busca: /puente|excentric|elevacion|goma|copenhagen|abduccion|isometric|sentado/, series: 3, repeticiones: 10 },
  { fase: 'Fase 3 · Fuerza alta y carrera', objetivo: 'Cargar como en el fútbol y volver a correr.', criterio_paso: 'Correr al 90 % y cambiar de dirección sin molestias.',
    busca: /rumano|bulgara|step|carrera|desplazamientos|equilibrio|elevacion de talones a una|copenhagen/, series: 3, repeticiones: 8 },
  { fase: 'Fase 4 · Vuelta al equipo', objetivo: 'Gestos del fútbol a máxima intensidad y vuelta progresiva al grupo.', criterio_paso: 'Entrenar completo con el grupo 2-3 sesiones sin molestias (alta).',
    busca: /nordico|comba|rondos|carrera|desplazamientos|equilibrio/, series: 3, repeticiones: 6 }
];
// Días orientativos en los que se pasa a cada fase, por tipo de lesión
const DIAS_FASE = { muscular: [0, 4, 11, 19], tendinosa: [0, 7, 18, 30], ligamentosa: [0, 6, 16, 28], articular: [0, 6, 16, 28], osea: [0, 21, 42, 60], contusion: [0, 2, 5, 9], otra: [0, 5, 12, 20] };
const R = { l: null, plan: null };

function planReadaptacionApp(l, catalogo) {
  const zona = normalizarZona(l.zona_corporal);
  const deLaZona = (nombre) => (zonasDeEjercicio(nombre) ?? []).some((z) => normalizarZona(z) === zona);
  const sirve = (nombre) => {
    const zonas = zonasDeEjercicio(nombre);
    return zonas == null || zonas.length === 0 || deLaZona(nombre);
  };
  const usados = new Set();
  const fases = FASES_READAP.map((f, i) => {
    const candidatos = catalogo.filter((c) => f.busca.test(normalizar(c.nombre_tarea)) && sirve(c.nombre_tarea) && !usados.has(c.nombre_tarea));
    // Primero los específicos de la zona, después los generales
    candidatos.sort((a, b) => (deLaZona(b.nombre_tarea) ? 1 : 0) - (deLaZona(a.nombre_tarea) ? 1 : 0));
    const elegidos = candidatos.slice(0, i === 0 ? 3 : 4);
    elegidos.forEach((c) => usados.add(c.nombre_tarea));
    return { fase: f.fase, objetivo: f.objetivo, criterio_paso: f.criterio_paso,
      ejercicios: elegidos.map((c) => ({ nombre: c.nombre_tarea, series: f.series, repeticiones: f.repeticiones })) };
  });
  const dias = diasDesde(l.fecha_lesion);
  const limites = DIAS_FASE[l.tipo] ?? DIAS_FASE.otra;
  let actual = 1;
  limites.forEach((d, i) => { if (dias >= d) actual = i + 1; });
  return { fases, fase_actual: actual, explicacion: `Plan en 4 fases para ${l.zona_corporal.toLowerCase()}: se pasa de una a otra cuando se cumple el criterio, no solo por los días. Lleva ${dias} ${dias === 1 ? 'día' : 'días'} de baja, así que lo normal es estar en la fase ${actual}.` };
}

async function abrirReadaptacionIA(l) {
  R.l = l; R.plan = null;
  $('readap-ia-jugador').textContent = `${l.jugador.nombre_apellidos} · ${l.zona_corporal}${l.lado && l.lado !== 'bilateral' ? ' ' + l.lado : ''} · ${diasDesde(l.fecha_lesion)} días`;
  mensaje('mensaje-readap-ia', '');
  const caja = $('readap-ia-contenido');
  caja.innerHTML = '';
  caja.append(icono('ti-loader-2 girar'), document.createTextNode(' Preparando la readaptación…'));
  $('dialogo-readap-ia').showModal();
  await prepararCatalogoReadaptacion();
  const { data: catalogo, error } = await db.from('tarea_readaptacion').select('nombre_tarea, explicacion, material').order('nombre_tarea');
  if (error) { caja.innerHTML = ''; return mensaje('mensaje-readap-ia', explicarError(error)); }
  R.catalogo = catalogo;
  // 1) La de la app, al momento
  R.plan = { ...planReadaptacionApp(l, catalogo), conIA: false, pensando: true };
  pintarReadapIA();
  // 2) La IA la ajusta (sin nombre del jugador)
  const r = await pedirIA('readaptacion', {
    lesion: { zona: l.zona_corporal, lado: l.lado, tipo: l.tipo, mecanismo: l.mecanismo, contexto: l.contexto, dias_de_baja: diasDesde(l.fecha_lesion), recaida: !!l.recaida },
    catalogo: catalogo.map((c) => ({ nombre: c.nombre_tarea, zonas: zonasDeEjercicio(c.nombre_tarea) ?? [] }))
  }, { sinIA: 'te dejo la readaptación de la app' });
  if (R.l !== l) return;
  if (r.ok && Array.isArray(r.datos.fases)) {
    const nombres = new Set(catalogo.map((c) => c.nombre_tarea));
    const fases = r.datos.fases.map((f) => ({ ...f, ejercicios: (f.ejercicios ?? []).filter((e) => nombres.has(e.nombre)).slice(0, 5)
      .map((e) => ({ ...e, series: Math.min(5, Math.max(1, e.series ?? 3)), repeticiones: Math.min(30, Math.max(1, e.repeticiones ?? 10)) })) }))
      .filter((f) => f.ejercicios.length);
    if (fases.length >= 2) {
      R.plan = { fases, fase_actual: Math.min(fases.length, Math.max(1, r.datos.fase_actual ?? 1)), explicacion: r.datos.explicacion ?? '', aviso: r.datos.aviso, conIA: true };
    } else R.plan = { ...R.plan, pensando: false, motivo: 'La IA no ha devuelto ejercicios del catálogo: te dejo la de la app.' };
  } else R.plan = { ...R.plan, pensando: false, motivo: r.motivo };
  pintarReadapIA();
}

function pintarReadapIA() {
  const p = R.plan;
  const caja = $('readap-ia-contenido');
  caja.innerHTML = '';
  const exp = crear('div', 'propuesta-explicacion' + (p.conIA ? ' con-ia' : ''));
  const sello = crear('span', 'propuesta-sello');
  sello.append(icono(p.conIA ? 'ti-sparkles' : 'ti-settings-automation'), document.createTextNode(p.conIA ? ' Hecha con IA' : ' Hecha por la app'));
  exp.append(sello, crear('p', null, p.explicacion));
  if (p.pensando) { const n = crear('p', 'suave'); n.append(icono('ti-loader-2 girar'), document.createTextNode(' La IA la está ajustando a esta lesión…')); exp.appendChild(n); }
  if (p.motivo) exp.appendChild(crear('p', 'suave', p.motivo));
  caja.appendChild(exp);
  const aviso = crear('p', 'propuesta-aviso medio');
  aviso.append(icono('ti-stethoscope'), document.createTextNode(' ' + (p.aviso || 'Es una propuesta: la readaptación la tiene que revisar y decidir el fisioterapeuta o el médico.')));
  caja.appendChild(aviso);
  p.fases.forEach((f, i) => {
    const t = crear('section', 'readap-fase' + (i + 1 === p.fase_actual ? ' actual' : ''));
    const cab = crear('div', 'readap-fase-cabecera');
    cab.appendChild(crear('strong', null, f.fase));
    if (i + 1 === p.fase_actual) cab.appendChild(crear('span', 'pastilla-estado ok', 'Toca ahora'));
    t.appendChild(cab);
    if (f.objetivo) t.appendChild(crear('p', 'suave', f.objetivo));
    const ul = crear('ul', 'readap-fase-ejercicios');
    for (const e of f.ejercicios) {
      const li = crear('li');
      li.append(crear('span', null, e.nombre), crear('span', 'suave', ` ${e.series}×${e.repeticiones}`));
      if (e.nota) li.appendChild(crear('span', 'suave readap-nota', ' · ' + e.nota));
      ul.appendChild(li);
    }
    t.appendChild(ul);
    if (f.criterio_paso) { const c = crear('p', 'readap-criterio'); c.append(icono('ti-flag'), document.createTextNode(' Pasa de fase cuando: ' + f.criterio_paso)); t.appendChild(c); }
    const mandar = crear('button', i + 1 === p.fase_actual ? 'boton' : 'boton secundario', ' Mandar esta fase');
    mandar.type = 'button'; mandar.prepend(icono('ti-send'));
    mandar.addEventListener('click', () => mandarFase(f, mandar));
    t.appendChild(mandar);
    caja.appendChild(t);
  });
}

// Sustituye los ejercicios mandados por los de esa fase (los ve el jugador)
async function mandarFase(f, boton) {
  const l = R.l;
  const ok = await confirmar({ titulo: 'Mandar ' + f.fase.split('·')[0].trim().toLowerCase(), texto: `Se cambian los ejercicios de readaptación de ${l.jugador.nombre_apellidos.split(' ')[0]} por los ${f.ejercicios.length} de esta fase (los verá en su app).`, boton: 'Mandar', icono: 'ti-send', peligro: false });
  if (!ok) return;
  boton.disabled = true;
  try {
    const { error: e1 } = await db.from('se_prescribe').delete().eq('id_lesion', l.id);
    if (e1) throw e1;
    const { error: e2 } = await db.from('se_prescribe').insert(f.ejercicios.map((e) => ({ id_lesion: l.id, nombre_tarea: e.nombre, series: e.series, repeticiones: e.repeticiones, visible_jugador: true })));
    if (e2) throw e2;
    l.se_prescribe = f.ejercicios.map((e) => ({ nombre_tarea: e.nombre, series: e.series, repeticiones: e.repeticiones, visible_jugador: true }));
    $('dialogo-readap-ia').close();
    avisoFlotante('Readaptación mandada');
    if (estado.pestana === 'lesiones') pintarLesionados();
  } catch (error) {
    mensaje('mensaje-readap-ia', explicarError(error));
    boton.disabled = false;
  }
}

// ---------------------------------------------------------------------
// 4. RESUMEN DEL JUGADOR (ficha → Resumen, y en los PDF)
// ---------------------------------------------------------------------
// Un párrafo para el cuerpo técnico y otro, en positivo, para el propio jugador.
// La app escribe uno automático; «Redactar con IA» pide a Gemini uno mejor (sin el
// nombre) y se guarda en este navegador hasta que haya test nuevos.
const claveResumen = (j) => {
  const ultima = (estado.test.tomas ?? []).filter((t) => t.dni === j.dni).map((t) => t.fecha).sort().pop() ?? '';
  return `futtest-resumen:${j.dni}:${ultima}`;
};
function resumenGuardado(j) { try { return JSON.parse(localStorage.getItem(claveResumen(j)) ?? 'null'); } catch { return null; } }

function resumenAutomatico(j) {
  const nombre = j.nombre_apellidos.split(' ')[0];
  const { fuertes, debiles } = fuertesYDebiles(j.dni);
  const lista = (xs) => xs.slice(0, 3).map((x) => x.test).join(', ').replace(/, ([^,]*)$/, ' y $1');
  const partes = [];
  partes.push(fuertes.length ? `${nombre} destaca en ${lista(fuertes)} respecto a su equipo.` : `${nombre} está en la media del equipo en sus test.`);
  if (debiles.length) partes.push(`Lo que más le falta es ${lista(debiles)}: ahí está su margen de mejora.`);
  const mejoras = [];
  for (const n of nombresConDatos()) {
    const par = inicialFinal(n, j.dni);
    const swc = cambioMinimo(n);
    if (!par || swc == null) continue;
    const def = definicionTest(n);
    const dif = (par.final.valor - par.inicial.valor) * (def.mas_es_mejor ? 1 : -1);
    if (dif > swc) mejoras.push(n);
  }
  if (mejoras.length) partes.push(`Ha mejorado de verdad en ${mejoras.slice(0, 3).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`);
  const factores = typeof perfilRiesgo === 'function' ? perfilRiesgo(j).factores ?? [] : [];
  if (factores.some((f) => f.nivel === 'alto')) partes.push(`Ojo con el riesgo de lesión: ${factores.filter((f) => f.nivel === 'alto').map((f) => f.nombre.toLowerCase()).join(', ')}.`);
  const paraEl = fuertes.length
    ? `${nombre}, tu punto fuerte es ${lista(fuertes.slice(0, 2))}. ${debiles.length ? `Vamos a trabajar ${lista(debiles.slice(0, 2))} para que des el siguiente paso.` : 'Sigue así.'}`
    : `${nombre}, tienes una base equilibrada. ${debiles.length ? `Si mejoras ${lista(debiles.slice(0, 2))}, vas a notar el salto.` : 'Sigue así.'}`;
  return { resumen: partes.join(' '), para_el_jugador: paraEl };
}

function datosResumenJugador(j) {
  const est = estado.test.riesgo?.estadoPorDni.get(j.dni) ?? {};
  const tests = nombresConDatos().filter((n) => ultimaToma(n, j.dni)).map((n) => {
    const def = definicionTest(n);
    const z = puntuacionesZ(n)?.z.get(j.dni);
    const par = inicialFinal(n, j.dni);
    const swc = cambioMinimo(n);
    const dif = par ? (par.final.valor - par.inicial.valor) * (def.mas_es_mejor ? 1 : -1) : null;
    return { test: n, ultimo: +ultimaToma(n, j.dni).valor.toFixed(3), unidad: def.unidad, mas_es_mejor: def.mas_es_mejor,
      z_frente_al_equipo: z != null ? Math.round(z * 100) / 100 : null,
      evolucion: par ? { primero: +par.inicial.valor.toFixed(3), ultimo: +par.final.valor.toFixed(3), mejora_real: swc != null ? dif > swc : null } : null };
  });
  let recs = [];
  try { recs = recomendaciones(j).map((r) => ({ motivo: r.motivo, ejercicios: r.ejercicios.slice(0, 3) })); } catch { /* sin recomendaciones */ }
  const factores = typeof perfilRiesgo === 'function' ? (perfilRiesgo(j).factores ?? []).map((f) => f.nombre) : [];
  return { categoria: categoriaJugador(j) ?? null, posicion: j.posicion ?? null, tests, recomendaciones: recs,
    factores_de_riesgo: factores, carga_a_c: est.acwr != null ? +est.acwr.toFixed(2) : null, lesionado: !!est.lesion };
}

function bloqueResumenJugador(j, paraImprimir) {
  const t = crear('div', 'tarjeta resumen-jugador');
  const guardado = resumenGuardado(j);
  const datos = guardado ?? resumenAutomatico(j);
  const h = crear('h3'); h.append(icono(guardado ? 'ti-sparkles' : 'ti-file-text'), document.createTextNode(' Resumen'));
  t.appendChild(h);
  t.appendChild(crear('p', 'resumen-texto', datos.resumen));
  if (paraImprimir) return t;
  const pie = crear('div', 'propuesta-mini-acciones');
  pie.appendChild(crear('span', 'suave', guardado ? 'Redactado por IA' : 'Resumen automático'));
  const boton = crear('button', 'enlace-texto', guardado ? ' Volver a redactar' : ' Redactar con IA');
  boton.type = 'button'; boton.prepend(icono('ti-sparkles'));
  boton.addEventListener('click', async () => {
    boton.disabled = true;
    boton.lastChild.textContent = ' Redactando…';
    const r = await pedirIA('resumen_jugador', datosResumenJugador(j), { sinIA: 'se queda el resumen automático' });
    if (r.ok && r.datos.resumen) {
      try { localStorage.setItem(claveResumen(j), JSON.stringify({ resumen: r.datos.resumen, para_el_jugador: r.datos.para_el_jugador ?? null })); } catch { /* sin almacenamiento */ }
      t.replaceWith(bloqueResumenJugador(j, false));
    } else {
      boton.disabled = false; boton.lastChild.textContent = ' Redactar con IA';
      avisoFlotante(r.motivo);
    }
  });
  pie.appendChild(boton);
  t.appendChild(pie);
  return t;
}

// ---------------------------------------------------------------------
// 5. CREAR UN EJERCICIO DESDE UNA FRASE (Repositorio → «Crear con IA»)
// ---------------------------------------------------------------------
// Escribes el ejercicio con tus palabras y la IA lo convierte en ficha (tipo,
// nombre, explicación, material, etiquetas) y, si es de técnica-táctica, en pizarra.
// Lo revisas, lo cambias si quieres y se guarda en tu repositorio (es tuyo: creado_por).
const TIPOS_PIZARRA = new Set(['zona', 'jugador', 'balon', 'cono', 'porteria', 'minip', 'pase', 'carrera', 'conduccion', 'tiro', 'pica', 'valla', 'aro', 'maniqui', 'texto']);
const C = { propuesta: null };

function limpiarPizarra(p) {
  if (!p || !Array.isArray(p.elementos)) return null;
  const cx = (v) => Math.min(100, Math.max(0, Number(v) || 0)), cy = (v) => Math.min(64, Math.max(0, Number(v) || 0));
  const elementos = p.elementos.filter((e) => TIPOS_PIZARRA.has(e.t)).slice(0, 40).map((e) => {
    const n = { t: e.t };
    if (['pase', 'carrera', 'conduccion', 'tiro'].includes(e.t)) Object.assign(n, { x1: cx(e.x1), y1: cy(e.y1), x2: cx(e.x2), y2: cy(e.y2) });
    else Object.assign(n, { x: cx(e.x), y: cy(e.y) });
    if (e.t === 'zona') Object.assign(n, { w: Math.min(100 - n.x, Math.max(4, Number(e.w) || 20)), h: Math.min(64 - n.y, Math.max(4, Number(e.h) || 15)) });
    if (e.t === 'jugador') { n.eq = ['a', 'b', 'c', 'p'].includes(e.eq) ? e.eq : 'a'; if (e.n) n.n = Math.min(99, Math.max(1, Math.round(e.n))); }
    if (e.t === 'porteria' || e.t === 'minip') n.rot = Number(e.rot) === 90 ? 90 : 0;
    return n;
  });
  if (!elementos.length) return null;
  return { v: 1, campo: ['libre', 'medio', 'completo'].includes(p.campo) ? p.campo : 'libre', elementos };
}

function abrirCrearIA() {
  C.propuesta = null;
  $('crear-ia-frase').value = $('repo-buscar').value.trim();
  $('crear-ia-resultado').innerHTML = '';
  $('crear-ia-guardar').hidden = true;
  mensaje('mensaje-crear-ia', '');
  $('dialogo-crear-ia').showModal();
  $('crear-ia-frase').focus();
}

async function generarEjercicioIA() {
  const frase = $('crear-ia-frase').value.trim();
  if (frase.length < 8) return mensaje('mensaje-crear-ia', 'Describe el ejercicio con un poco más de detalle (espacio, jugadores, qué se busca…).');
  const boton = $('crear-ia-generar'); boton.disabled = true;
  mensaje('mensaje-crear-ia', '');
  const caja = $('crear-ia-resultado');
  caja.innerHTML = ''; caja.append(icono('ti-loader-2 girar'), document.createTextNode(' La IA está creando el ejercicio…'));
  const r = await pedirIA('crear_ejercicio', { descripcion: frase, tipos_validos: Object.keys(TIPOS_TAREA) }, { sinIA: 'puedes crearlo a mano con «Crear» en el repositorio' });
  boton.disabled = false;
  caja.innerHTML = '';
  if (!r.ok) return mensaje('mensaje-crear-ia', r.motivo);
  const d = r.datos;
  const tipo = Object.keys(TIPOS_TAREA).includes(d.tipo) ? d.tipo : 'tecnico_tactica';
  C.propuesta = {
    tipo, nombre: String(d.nombre ?? '').slice(0, 70).trim() || 'Ejercicio nuevo',
    orientacion: ['tecnica', 'tactica', 'mixta'].includes(d.orientacion) ? d.orientacion : 'mixta',
    explicacion: String(d.explicacion ?? '').trim(), material: String(d.material ?? '').trim(),
    etiquetas: (d.etiquetas ?? []).map((e) => String(e).toLowerCase().trim()).filter(Boolean).slice(0, 6),
    esquema: tipo === 'tecnico_tactica' ? limpiarPizarra(d.pizarra) : null
  };
  pintarCrearIA();
}

function pintarCrearIA() {
  const p = C.propuesta;
  const caja = $('crear-ia-resultado');
  caja.innerHTML = '';
  if (p.esquema) {
    const marco = crear('div', 'crear-ia-pizarra');
    marco.appendChild(dibujarEsquema(p.esquema));
    caja.appendChild(marco);
  }
  const campo = (etiqueta, nodo) => { const l = crear('label'); l.append(crear('span', null, etiqueta), nodo); caja.appendChild(l); return nodo; };
  const nombre = campo('Nombre', crear('input')); nombre.value = p.nombre; nombre.maxLength = 70;
  nombre.addEventListener('input', () => { p.nombre = nombre.value; });
  caja.appendChild(crear('p', 'suave', `Tipo: ${TIPOS_TAREA[p.tipo].nombre}${p.tipo === 'tecnico_tactica' ? ' · ' + { tecnica: 'técnica', tactica: 'táctica', mixta: 'mixta' }[p.orientacion] : ''}${p.etiquetas.length ? ' · ' + p.etiquetas.join(', ') : ''}`));
  const exp = campo('Explicación', crear('textarea')); exp.rows = 4; exp.value = p.explicacion;
  exp.addEventListener('input', () => { p.explicacion = exp.value; });
  const mat = campo('Material', crear('input')); mat.value = p.material;
  mat.addEventListener('input', () => { p.material = mat.value; });
  if (p.tipo !== 'tecnico_tactica') caja.appendChild(crear('p', 'suave', 'Los ejercicios físicos nuevos salen sin dibujo (las animaciones se hacen a mano).'));
  $('crear-ia-guardar').hidden = false;
}

async function guardarEjercicioIA() {
  const p = C.propuesta;
  const nombre = p.nombre.trim();
  if (!nombre) return mensaje('mensaje-crear-ia', 'Ponle un nombre.');
  if (estado.catalogo[p.tipo]?.has(nombre)) return mensaje('mensaje-crear-ia', 'Ya hay un ejercicio con ese nombre: cámbialo.');
  const boton = $('crear-ia-guardar'); boton.disabled = true;
  const fila = { nombre_tarea: nombre, explicacion: p.explicacion || null, material: p.material || null, etiquetas: p.etiquetas, creado_por: estado.usuario?.id ?? null };
  if (p.tipo === 'tecnico_tactica') Object.assign(fila, { orientacion: p.orientacion, esquema: p.esquema });
  const { error } = await db.from('tarea_' + p.tipo).insert(fila);
  boton.disabled = false;
  if (error) return mensaje('mensaje-crear-ia', explicarError(error));
  // Al catálogo de la app sin recargar
  estado.catalogo[p.tipo]?.add(nombre);
  estado.infoTarea?.set(p.tipo + '|' + nombre, { ...fila });
  if (p.tipo === 'tecnico_tactica') { if (!estado.catalogoTT) estado.catalogoTT = new Map(); estado.catalogoTT.set(nombre, fila); }
  $('dialogo-crear-ia').close();
  $('repo-buscar').value = nombre;
  if (typeof pintarRepositorio === 'function') pintarRepositorio();
  avisoFlotante(`«${nombre}» guardado en el repositorio`);
}

$('boton-crear-ia').addEventListener('click', abrirCrearIA);
$('crear-ia-generar').addEventListener('click', generarEjercicioIA);
$('crear-ia-guardar').addEventListener('click', guardarEjercicioIA);

// ---------------------------------------------------------------------
// 6. INFORME MENSUAL DEL EQUIPO (Test → Equipo → «Informe del mes», PDF)
// ---------------------------------------------------------------------
// La app calcula los números del mes (sesiones, partidos, carga, wellness, lesiones,
// test y mejoras reales) y la IA redacta el resumen y las recomendaciones (sin nombres).
async function datosDelMes(desde, hasta) {
  const id = estado.equipoActual;
  const [ses, bien] = await Promise.all([
    db.from('sesion').select('fecha, tipo, objetivo, duracion_min, goles_favor, goles_contra, realiza (dni, rpe, minutos)')
      .eq('id_equipo', id).gte('fecha', desde).lte('fecha', hasta).order('fecha'),
    db.from('bienestar').select('dni, fecha, sueno, fatiga, dolor_muscular, estres')
      .in('dni', estado.test.jugadores.map((j) => j.dni)).gte('fecha', desde).lte('fecha', hasta)
  ]);
  if (ses.error) throw ses.error;
  const sesiones = ses.data ?? [];
  const jugadores = estado.test.jugadores;
  const entrenos = sesiones.filter((s) => s.tipo !== 'partido');
  const partidos = sesiones.filter((s) => s.tipo === 'partido');
  const rpes = entrenos.flatMap((s) => (s.realiza ?? []).map((r) => r.rpe)).filter((x) => x != null);
  let carga = 0;
  for (const s of sesiones) for (const r of s.realiza ?? []) if (r.rpe != null) carga += r.rpe * (r.minutos ?? s.duracion_min ?? 0);
  const semanas = Math.max(1, (aFecha(hasta) - aFecha(desde)) / 86400000 / 7);
  const filasW = (bien.data ?? []);
  const hooper = filasW.map((w) => (w.sueno ?? 0) + (w.fatiga ?? 0) + (w.dolor_muscular ?? 0) + (w.estres ?? 0));
  const dias = Math.max(1, Math.round((Math.min(aFecha(hasta), new Date()) - aFecha(desde)) / 86400000) + 1);
  const R = estado.test.riesgo;
  const lesionesNuevas = (R?.lesiones ?? []).filter((l) => l.fecha_lesion >= desde && l.fecha_lesion <= hasta);
  const tomasMes = (estado.test.tomas ?? []).filter((t) => t.fecha >= desde && t.fecha <= hasta);
  const testsMes = [...new Set(tomasMes.map((t) => t.test))];
  const mejoras = [];
  for (const t of testsMes) {
    const def = definicionTest(t);
    const swc = cambioMinimo(t);
    if (swc == null) continue;
    for (const j of jugadores) {
      const suyas = (estado.test.tomas ?? []).filter((x) => x.test === t && x.dni === j.dni && x.valor != null && !x.sospechosa);
      const enMes = suyas.filter((x) => x.fecha >= desde && x.fecha <= hasta).at(-1);
      const antes = suyas.filter((x) => x.fecha < desde).at(-1);
      if (enMes && antes && (enMes.valor - antes.valor) * (def.mas_es_mejor ? 1 : -1) > swc) mejoras.push({ dni: j.dni, test: t });
    }
  }
  const media = (v) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  return {
    desde, hasta, jugadores: jugadores.length,
    entrenos: entrenos.length, minutos: entrenos.reduce((a, s) => a + (s.duracion_min ?? 0), 0), rpe_medio: media(rpes),
    carga_semanal_por_jugador: jugadores.length ? Math.round(carga / jugadores.length / semanas) : null,
    partidos: partidos.map((p) => ({ fecha: p.fecha, rival: p.objetivo, gf: p.goles_favor, gc: p.goles_contra })),
    wellness_rellenado: Math.min(100, Math.round(100 * filasW.length / Math.max(1, jugadores.length * dias))),
    hooper_medio: media(hooper), dias_wellness_malo: hooper.filter((h) => h >= UMBRALES_TEST.hooperMal).length,
    lesiones_nuevas: lesionesNuevas.map((l) => ({ dni: l.dni, zona: l.zona_corporal, fecha: l.fecha_lesion })),
    lesionados_ahora: jugadores.filter((j) => R?.estadoPorDni.get(j.dni)?.lesion).length,
    carga_alta_ahora: jugadores.filter((j) => (R?.estadoPorDni.get(j.dni)?.acwr ?? 0) > UMBRALES_TEST.acwrAlto).map((j) => j.dni),
    tests_hechos: testsMes, mejoras_reales: mejoras
  };
}

const codigoDe = (dni) => { const j = estado.test.jugadores.find((x) => x.dni === dni); return 'J' + (j?.dorsal ?? dni); };
const nombreCortoDe = (dni) => (estado.test.jugadores.find((x) => x.dni === dni)?.nombre_apellidos ?? '').split(' ')[0];
// De «J7» al nombre (solo en la pantalla del entrenador)
function nombresDeCodigos(txt) {
  const mapa = new Map(estado.test.jugadores.map((j) => ['J' + (j.dorsal ?? j.dni), j.nombre_apellidos.split(' ')[0]]));
  return String(txt ?? '').replace(/\bJ\d+\b/g, (c) => mapa.get(c) ?? c);
}

function textoAutomaticoMes(d) {
  const f = (n, dec = 1) => n == null ? '—' : n.toLocaleString('es-ES', { maximumFractionDigits: dec });
  const g = d.partidos.filter((p) => p.gf != null && p.gc != null);
  const v = g.filter((p) => p.gf > p.gc).length, e = g.filter((p) => p.gf === p.gc).length, l = g.filter((p) => p.gf < p.gc).length;
  return {
    resumen: `En este periodo hubo ${d.entrenos} entrenamientos (${d.minutos} min) y ${d.partidos.length} partidos${g.length ? ` (${v} ganados, ${e} empatados y ${l} perdidos)` : ''}. El RPE medio fue ${f(d.rpe_medio)} y la carga media de ${f(d.carga_semanal_por_jugador, 0)} UA por jugador y semana. El wellness se rellenó el ${d.wellness_rellenado} % de los días. Lesiones nuevas: ${d.lesiones_nuevas.length}; lesionados ahora: ${d.lesionados_ahora}.${d.tests_hechos.length ? ` Se hicieron ${d.tests_hechos.length} test y hubo ${d.mejoras_reales.length} mejoras reales.` : ''}`,
    puntos_fuertes: [d.mejoras_reales.length ? `${d.mejoras_reales.length} mejoras reales en los test.` : null, d.wellness_rellenado >= 70 ? 'Buen seguimiento del wellness.' : null].filter(Boolean),
    a_mejorar: [d.wellness_rellenado < 70 ? 'Rellenar más el wellness (por debajo del 70 %).' : null, d.lesiones_nuevas.length >= 2 ? 'Varias lesiones nuevas: revisar cargas y prevención.' : null, d.carga_alta_ahora.length ? `Carga alta ahora en ${d.carga_alta_ahora.length} jugadores.` : null].filter(Boolean),
    recomendaciones: ['Programar los test que tocan (Test → Equipo → «Cuándo hacer los test»).', 'Mantener el trabajo preventivo de isquios y aductores dos veces por semana.']
  };
}

function tarjetaInforme() {
  const t = crear('section', 'tarjeta informe-mes');
  const h = crear('h3'); h.append(icono('ti-report-analytics'), document.createTextNode(' Informe del mes'));
  t.appendChild(h);
  t.appendChild(crear('p', 'suave', 'Sesiones, partidos, carga, wellness, lesiones y test del periodo, con un resumen y recomendaciones de la IA. Se abre para imprimir o guardar en PDF.'));
  const fila = crear('div', 'planificador-acciones');
  const hoy = new Date();
  const desde = crear('input'); desde.type = 'date'; desde.value = fechaISO(sumarDias(hoy, -30)); desde.setAttribute('aria-label', 'Desde');
  const hasta = crear('input'); hasta.type = 'date'; hasta.value = fechaISO(hoy); hasta.setAttribute('aria-label', 'Hasta');
  const boton = crear('button', 'boton', ' Hacer informe'); boton.type = 'button'; boton.prepend(icono('ti-file-analytics'));
  fila.append(desde, crear('span', 'suave', 'a'), hasta, boton);
  t.appendChild(fila);
  const estadoTxt = crear('p', 'suave'); t.appendChild(estadoTxt);
  boton.addEventListener('click', async () => {
    boton.disabled = true; estadoTxt.textContent = 'Calculando y redactando…';
    try {
      await cargarDatosRiesgo();
      const d = await datosDelMes(desde.value, hasta.value);
      const paraIA = { ...d, lesiones_nuevas: d.lesiones_nuevas.map((l) => ({ ...l, dni: undefined, jugador: codigoDe(l.dni) })),
        carga_alta_ahora: d.carga_alta_ahora.map(codigoDe), mejoras_reales: d.mejoras_reales.map((m) => ({ jugador: codigoDe(m.dni), test: m.test })) };
      const r = await pedirIA('informe', paraIA, { sinIA: 'el informe va con el texto automático' });
      const texto = r.ok ? r.datos : textoAutomaticoMes(d);
      imprimirInformeMes(d, texto, r.ok);
      estadoTxt.textContent = r.ok ? '' : r.motivo;
    } catch (error) { estadoTxt.textContent = explicarError(error); }
    boton.disabled = false;
  });
  return t;
}

function imprimirInformeMes(d, texto, conIA) {
  const f = (n, dec = 1) => n == null ? '—' : n.toLocaleString('es-ES', { maximumFractionDigits: dec });
  const nodos = [];
  const cab = crear('div', 'informe-cabecera');
  const equipo = estado.equipos?.find?.((e) => e.id_equipo === estado.equipoActual);
  cab.append(crear('h1', null, 'Informe del equipo'), crear('p', null, `${equipo?.nombre ?? ''} · del ${aFecha(d.desde).toLocaleDateString('es-ES')} al ${aFecha(d.hasta).toLocaleDateString('es-ES')}`));
  nodos.push(cab);
  const cifras = crear('div', 'informe-cifras');
  for (const [n, txt] of [[d.entrenos, 'entrenos'], [d.partidos.length, 'partidos'], [f(d.rpe_medio), 'RPE medio'], [f(d.carga_semanal_por_jugador, 0), 'UA/semana por jugador'],
    [d.wellness_rellenado + ' %', 'wellness rellenado'], [d.lesiones_nuevas.length, 'lesiones nuevas'], [d.mejoras_reales.length, 'mejoras reales en test']]) {
    const c = crear('div', 'informe-cifra'); c.append(crear('strong', null, String(n)), crear('span', null, txt)); cifras.appendChild(c);
  }
  nodos.push(cifras);
  const bloque = (titulo, lineas) => {
    if (!lineas?.length) return;
    const b = crear('div', 'tarjeta'); b.appendChild(crear('h3', null, titulo));
    const ul = crear('ul'); for (const x of lineas) ul.appendChild(crear('li', null, nombresDeCodigos(x))); b.appendChild(ul); nodos.push(b);
  };
  const res = crear('div', 'tarjeta'); res.append(crear('h3', null, conIA ? 'Resumen (IA)' : 'Resumen'), crear('p', null, nombresDeCodigos(texto.resumen))); nodos.push(res);
  bloque('Puntos fuertes', texto.puntos_fuertes);
  bloque('A mejorar', texto.a_mejorar);
  bloque('Para el mes que viene', texto.recomendaciones);
  if (d.partidos.length) bloque('Partidos', d.partidos.map((p) => `${aFecha(p.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} · ${p.rival || 'rival'}${p.gf != null ? ` · ${p.gf}-${p.gc}` : ''}`));
  if (d.lesiones_nuevas.length) bloque('Lesiones nuevas', d.lesiones_nuevas.map((l) => `${nombreCortoDe(l.dni)} · ${l.zona} (${aFecha(l.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })})`));
  if (d.mejoras_reales.length) {
    const porTest = new Map();
    for (const m of d.mejoras_reales) porTest.set(m.test, [...(porTest.get(m.test) ?? []), nombreCortoDe(m.dni)]);
    bloque('Mejoras reales (más que el error de medida)', [...porTest].map(([t, ns]) => `${t}: ${ns.length} ${ns.length === 1 ? 'jugador' : 'jugadores'} (${ns.join(', ')})`));
  }
  imprimirHoja(nodos, 'informe-equipo');
}

// ---------------------------------------------------------------------
// 7. PREGUNTAR A TUS DATOS (Test → Equipo)
// ---------------------------------------------------------------------
// Se manda a la IA un resumen de los datos (sin nombres): últimos test de cada jugador,
// carga, wellness de la semana, lesiones y sesiones de los últimos 30 días.
async function datosParaPregunta() {
  await cargarDatosRiesgo();
  const R = estado.test.riesgo;
  const desde = fechaISO(sumarDias(new Date(), -30));
  const [ses, bien] = await Promise.all([
    db.from('sesion').select('fecha, tipo, objetivo, duracion_min, realiza (dni, rpe)').eq('id_equipo', estado.equipoActual).gte('fecha', desde).order('fecha'),
    db.from('bienestar').select('dni, fecha, sueno, fatiga, dolor_muscular, estres').in('dni', estado.test.jugadores.map((j) => j.dni)).gte('fecha', fechaISO(sumarDias(new Date(), -7)))
  ]);
  const red = (v) => v == null ? null : +Number(v).toFixed(2);
  return {
    hoy: fechaISO(new Date()),
    jugadores: estado.test.jugadores.map((j) => {
      const tests = {};
      for (const n of nombresConDatos()) {
        const suyas = (estado.test.tomas ?? []).filter((t) => t.test === n && t.dni === j.dni && t.valor != null && !t.sospechosa);
        if (!suyas.length) continue;
        tests[n] = { ultimo: red(suyas.at(-1).valor), fecha: suyas.at(-1).fecha, primero: suyas.length > 1 ? red(suyas[0].valor) : undefined, unidad: definicionTest(n).unidad };
      }
      const w = (bien.data ?? []).filter((x) => x.dni === j.dni).map((x) => (x.sueno ?? 0) + (x.fatiga ?? 0) + (x.dolor_muscular ?? 0) + (x.estres ?? 0));
      const est = R?.estadoPorDni.get(j.dni) ?? {};
      return { jugador: codigoDe(j.dni), posicion: j.posicion ?? null, categoria: categoriaJugador(j) ?? null, tests,
        a_c: red(est.acwr), wellness_hooper_7_dias: w.length ? red(w.reduce((a, b) => a + b, 0) / w.length) : null, lesionado: !!est.lesion };
    }),
    lesiones: (R?.lesiones ?? []).map((l) => ({ jugador: codigoDe(l.dni), zona: l.zona_corporal, desde: l.fecha_lesion, alta: l.fecha_alta })),
    sesiones_30_dias: (ses.data ?? []).map((s) => {
      const r = (s.realiza ?? []).map((x) => x.rpe).filter((x) => x != null);
      return { fecha: s.fecha, tipo: s.tipo, objetivo: s.objetivo, minutos: s.duracion_min, rpe_medio: r.length ? red(r.reduce((a, b) => a + b, 0) / r.length) : null };
    }),
    nota: 'Hooper = sueño + fatiga + dolor + estrés (4-28; más alto = peor). A:C = carga aguda/crónica (> 1,5 alto).'
  };
}

function tarjetaPregunta() {
  const t = crear('section', 'tarjeta pregunta-datos');
  const h = crear('h3'); h.append(icono('ti-message-question'), document.createTextNode(' Pregunta a tus datos'));
  t.appendChild(h);
  const form = crear('form', 'propuesta-retoque');
  const entrada = crear('input'); entrada.maxLength = 300; entrada.id = 'pregunta-datos';
  entrada.placeholder = '¿Quién ha mejorado más en sprint? ¿Quién va más cargado esta semana?';
  const boton = crear('button', 'boton', ' Preguntar'); boton.type = 'submit'; boton.prepend(icono('ti-sparkles'));
  form.append(entrada, boton);
  t.appendChild(form);
  const ejemplos = crear('div', 'propuesta-chips');
  for (const ej of ['¿Quién ha mejorado más en CMJ?', '¿Quién tiene peor wellness esta semana?', '¿Qué delanteros son más lentos en 10 m?']) {
    const b = crear('button', 'chip-boton', ej); b.type = 'button';
    b.addEventListener('click', () => { entrada.value = ej; form.requestSubmit(); });
    ejemplos.appendChild(b);
  }
  t.appendChild(ejemplos);
  const respuesta = crear('div', 'pregunta-respuesta'); respuesta.id = 'pregunta-respuesta';
  t.appendChild(respuesta);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pregunta = entrada.value.trim();
    if (!pregunta) return;
    boton.disabled = true;
    respuesta.innerHTML = ''; respuesta.append(icono('ti-loader-2 girar'), document.createTextNode(' Mirando los datos…'));
    let r;
    try { r = await pedirIA('pregunta', { pregunta, ...(await datosParaPregunta()) }, { sinIA: 'esta función necesita la IA' }); }
    catch (error) { r = { ok: false, motivo: explicarError(error) }; }
    boton.disabled = false;
    respuesta.innerHTML = '';
    if (!r.ok) { respuesta.appendChild(crear('p', 'suave', r.motivo)); return; }
    respuesta.appendChild(crear('p', null, nombresDeCodigos(r.datos.respuesta)));
    const tb = r.datos.tabla;
    if (tb?.columnas?.length && tb.filas?.length) {
      const tabla = crear('table', 'tabla-posicion');
      const cab = crear('tr'); tb.columnas.forEach((c) => cab.appendChild(crear('th', null, c))); tabla.appendChild(cab);
      tb.filas.slice(0, 15).forEach((f) => { const tr = crear('tr'); f.forEach((c) => tr.appendChild(crear('td', null, nombresDeCodigos(c)))); tabla.appendChild(tr); });
      const env = crear('div', 'tabla-desliza'); env.appendChild(tabla); respuesta.appendChild(env);
    }
    respuesta.appendChild(crear('p', 'suave', 'Respuesta de la IA con tus datos: compruébala si vas a tomar una decisión importante.'));
  });
  return t;
}
