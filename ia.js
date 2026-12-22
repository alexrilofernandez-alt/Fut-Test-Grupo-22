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
