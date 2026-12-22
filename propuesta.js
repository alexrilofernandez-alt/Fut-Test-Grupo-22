// =====================================================================
// propuesta.js · Fut-Test (Grupo 22)
//
// «PROPONER SESIÓN» (22/12/2026): el editor propone una sesión entera.
//   1. MOTOR PROPIO (siempre funciona, sin internet de terceros): reglas
//      que miran los test de cada jugador (puntos débiles, recomendaciones
//      de test.js), si un plan anterior no le hizo mejorar en el retest,
//      la carga (A:C), el wellness, los lesionados y los días que faltan
//      para el partido. Elige ejercicios del repositorio y les pone carga.
//   2. GEMINI (opcional): si en Supabase está el secreto GEMINI_API_KEY,
//      la función «ia» (supabase/functions/ia) explica la propuesta y
//      atiende lo que escriba el entrenador. Solo puede cambiar ejercicios
//      por otros de la lista de candidatos; la carga y las reglas de
//      seguridad las vuelve a poner este archivo. Los jugadores le llegan
//      como J1, J2… (sin nombre, DNI ni email).
// No guarda nada: «Usar esta sesión» la pasa al editor y se guarda con
// «Guardar» como cualquier otra. No cambia las tablas.
// =====================================================================

const OBJETIVOS_PROPUESTA = [
  ['auto', 'Según los test', 'ti-sparkles'],
  ['fuerza', 'Fuerza', 'ti-barbell'],
  ['velocidad', 'Velocidad', 'ti-bolt'],
  ['cambio_direccion', 'Cambio de dirección', 'ti-arrows-shuffle'],
  ['resistencia', 'Resistencia', 'ti-heartbeat'],
  ['tecnico_tactica', 'Técnica y táctica', 'ti-ball-football'],
  ['recuperacion', 'Recuperación', 'ti-leaf']
];
const NOMBRE_OBJETIVO = Object.fromEntries(OBJETIVOS_PROPUESTA.map(([c, n]) => [c, n]));
NOMBRE_OBJETIVO.activacion = 'Activación prepartido';

// Qué tipos de tarea trabajan cada objetivo
const TIPOS_OBJETIVO = {
  fuerza: ['fuerza', 'salto'], velocidad: ['sprint'], cambio_direccion: ['cambio_direccion'],
  resistencia: ['resistencia'], tecnico_tactica: ['tecnico_tactica']
};
const LIMITE_IA_DIA = 20;   // usos de Gemini al día en este navegador

// ---------------------------------------------------------------------
// 1. DATOS QUE MIRA EL MOTOR
// ---------------------------------------------------------------------
const diasHasta = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 86400000);

async function contextoPropuesta(fecha, dnisElegidos) {
  const id = estado.equipoActual;
  if (estado.test?.idEquipo !== id || !estado.test?.tomas) {
    const error = await prepararTest(id);
    if (error) throw error;
  }
  await cargarDatosRiesgo(id);
  const trabajo = await cargarTrabajo(true);
  if (trabajo.error) throw trabajo.error;
  if (!estado.catalogo || !Object.keys(estado.catalogo).length || !estado.infoTarea) await cargarCatalogo();

  const R = estado.test.riesgo;
  let jugadores = estado.test.jugadores;
  if (dnisElegidos?.size) jugadores = jugadores.filter((j) => dnisElegidos.has(j.dni));
  const est = (j) => R.estadoPorDni.get(j.dni) ?? {};
  const lesionados = jugadores.filter((j) => est(j).lesion);
  const disponibles = jugadores.filter((j) => !est(j).lesion);

  // Código anónimo para la IA (J + dorsal, o J + número de lista)
  const usados = new Set();
  const codigo = new Map();
  disponibles.forEach((j, i) => {
    let c = 'J' + (j.dorsal ?? i + 1);
    while (usados.has(c)) c += '+';
    usados.add(c);
    codigo.set(j.dni, c);
  });

  // Calendario: partido anterior y siguiente
  const sesiones = trabajo.sesiones;
  const partidos = sesiones.filter((s) => s.tipo === 'partido');
  const siguiente = partidos.find((s) => s.fecha >= fecha);
  const anterior = [...partidos].reverse().find((s) => s.fecha < fecha);
  const diasAlPartido = siguiente ? diasHasta(fecha, siguiente.fecha) : null;
  const diasDesdePartido = anterior ? diasHasta(anterior.fecha, fecha) : null;

  // Ejercicios de los 3 días anteriores (para no repetir)
  const desde = fechaISO(sumarDias(aFecha(fecha), -3));
  const recientes = new Set(sesiones.filter((s) => s.fecha >= desde && s.fecha < fecha && s.tipo !== 'partido').flatMap((s) => [...s.ejercicios]));
  const ultimaPrincipal = [...sesiones].reverse().find((s) => s.fecha < fecha && s.tipo === 'entrenamiento');

  // Carga y wellness de los disponibles
  const acwrs = disponibles.map((j) => est(j).acwr).filter((x) => x != null);
  const acwrMedio = acwrs.length ? mediaDe(acwrs) : null;
  const cargaAlta = disponibles.filter((j) => est(j).acwr != null && est(j).acwr > UMBRALES_TEST.acwrAlto);
  const wellnessMal = disponibles.filter((j) => est(j).hooper != null && est(j).hooper >= UMBRALES_TEST.hooperMal);

  // NECESIDADES: cada recomendación suma puntos a sus ejercicios
  const necesidad = new Map();   // ejercicio → { puntos, jugadores: Set dni, motivos: Map motivo → Set dni }
  const estancados = [];          // { dni, test, ejercicios }: hizo trabajo para ese test y no mejoró
  const sumar = (e, puntos, dni, motivo) => {
    if (!necesidad.has(e)) necesidad.set(e, { puntos: 0, jugadores: new Set(), motivos: new Map() });
    const n = necesidad.get(e);
    n.puntos += puntos;
    if (puntos > 0) {
      n.jugadores.add(dni);
      if (!n.motivos.has(motivo)) n.motivos.set(motivo, new Set());
      n.motivos.get(motivo).add(dni);
    }
  };
  for (const j of disponibles) {
    let recs = [];
    try { recs = recomendaciones(j); } catch { recs = []; }
    for (const r of recs) {
      // ¿Ya entrenó esto y el retest no mejoró? Entonces se cambia el estímulo
      const sinEfecto = new Set();
      for (const t of r.tests) {
        const par = typeof inicialFinal === 'function' ? inicialFinal(t, j.dni) : null;
        if (!par) continue;
        const exp = exposicion(j.dni, r.ejercicios, par.inicial.fecha, par.final.fecha);
        if (exp.total < 3) continue;
        const def = definicionTest(t);
        const swc = cambioMinimo(t) ?? 0;
        const dif = (par.final.valor - par.inicial.valor) * (def.mas_es_mejor ? 1 : -1);
        if (dif <= swc) {
          const usados = r.ejercicios.filter((e) => exp.porEjercicio.get(e) > 0);
          usados.forEach((e) => sinEfecto.add(e));
          estancados.push({ dni: j.dni, test: t, ejercicios: usados });
        }
      }
      r.ejercicios.forEach((e, i) => {
        const peso = Math.max(0.4, 1 - 0.2 * i);
        sumar(e, sinEfecto.has(e) ? -peso : peso, j.dni, r.motivo);
      });
    }
  }

  return {
    fecha, jugadores, disponibles, lesionados, codigo, siguiente, anterior, diasAlPartido, diasDesdePartido,
    recientes, ultimaPrincipal, acwrMedio, cargaAlta, wellnessMal, necesidad, estancados,
    hayTest: estado.test.tomas.some((t) => disponibles.some((j) => j.dni === t.dni))
  };
}

// ---------------------------------------------------------------------
// 2. EL MOTOR: arma la sesión por partes
// ---------------------------------------------------------------------
// Número pseudoaleatorio fijo para una semilla (así «Otra propuesta» cambia y
// la misma semilla da siempre lo mismo, lo que también ayuda en las pruebas)
function azar(semilla, texto) {
  let h = 2166136261 ^ semilla;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

function textoTarea(tipo, nombre) {
  const info = estado.infoTarea?.get(tipo + '|' + nombre) ?? {};
  return normalizar([nombre, ...(info.etiquetas ?? []), info.orientacion ?? ''].join(' '));
}
const tipoDeEjercicio = (nombre) => Object.keys(TIPOS_TAREA).find((t) => estado.catalogo[t]?.has(nombre)) ?? null;

// Elige n ejercicios de un tipo. "quiere" y "evita": palabras del nombre o etiquetas.
function elegirEjercicios(ctx, prop, tipo, n, { quiere = [], evita = [], necesarias = false, soloQuiere = false } = {}) {
  const ya = new Set(prop.tareas.map((t) => t.nombre_tarea));
  const lista = [...(estado.catalogo[tipo] ?? [])].filter((nombre) => {
    if (ya.has(nombre) || prefDe(tipo, nombre).oculta) return false;
    const txt = textoTarea(tipo, nombre);
    if (evita.some((p) => txt.includes(normalizar(p)))) return false;
    if (soloQuiere && quiere.length && !quiere.some((p) => txt.includes(normalizar(p)))) return false;
    return true;
  });
  const puntua = (nombre) => {
    const txt = textoTarea(tipo, nombre);
    const nec = ctx.necesidad.get(nombre)?.puntos ?? 0;
    return nec * 3 +
      (quiere.some((p) => txt.includes(normalizar(p))) ? 2 : 0) +
      (prefDe(tipo, nombre).favorita ? 1 : 0) -
      (ctx.recientes.has(nombre) ? 2 : 0) +
      azar(prop.semilla, nombre) * 1.5;
  };
  let candidatos = lista.map((nombre) => ({ nombre, p: puntua(nombre) }));
  if (necesarias) {
    const conNecesidad = candidatos.filter((c) => (ctx.necesidad.get(c.nombre)?.puntos ?? 0) > 0);
    if (conNecesidad.length) candidatos = conNecesidad;
  }
  return candidatos.sort((a, b) => b.p - a.p).slice(0, n).map((c) => c.nombre);
}

// Minutos aproximados de un ejercicio (para cuadrar la duración)
function minutosEstimados(t) {
  if (t.tiempo_min) return Number(t.tiempo_min);
  if (t.tipo === 'fuerza') return (t.series ?? 3) * 2.5;
  if (t.tipo === 'salto') return (t.series ?? 3) * 1.5;
  if (t.tipo === 'sprint') return Math.round((t.repeticiones ?? 5) * ((t.descanso_seg ?? 60) + 10) / 60);
  if (t.tipo === 'cambio_direccion') return Math.round((t.repeticiones ?? 6) * ((t.descanso_seg ?? 60) + 10) / 60);
  return 10;
}

// Reglas fijas de seguridad: bajan el volumen. Se aplican siempre, también
// después de los cambios de la IA.
function ajustarCarga(t, factor) {
  if (factor >= 1) return t;
  const bajar = (v, min = 1) => (v == null ? v : Math.max(min, Math.round(v * factor)));
  const out = { ...t };
  if (t.tipo === 'fuerza' || t.tipo === 'salto') out.series = bajar(t.series, 2);
  else if (t.tipo === 'sprint' || t.tipo === 'cambio_direccion') out.repeticiones = bajar(t.repeticiones, 3);
  else if (t.tiempo_min) out.tiempo_min = bajar(t.tiempo_min, 5);
  return out;
}

function anadir(prop, tipo, nombre, parte, porque, ctx) {
  if (!nombre) return null;
  // Si el ejercicio está en los planes individuales (plan-test.js), su carga de la semana 2
  const plan = parte === 'principal' && EJERCICIOS_PLAN[nombre]?.[0] === tipo ? EJERCICIOS_PLAN[nombre][1](1) : null;
  let t = { tipo, nombre_tarea: nombre, parte, ...valoresPorDefecto(tipo, nombre, parte), ...(plan ?? {}) };
  t = ajustarCarga(t, parte === 'principal' ? prop.factor : 1);
  const nec = ctx.necesidad.get(nombre);
  t._para = nec && nec.puntos > 0 ? [...nec.motivos].sort((a, b) => b[1].size - a[1].size)[0] : null;   // [motivo, Set dni]
  t._porque = porque;
  prop.tareas.push(t);
  return t;
}

function proponerSesion(ctx, { objetivo = 'auto', duracion = 75, semilla = 0 } = {}) {
  const prop = { tareas: [], avisos: [], resumen: [], semilla, duracion, factor: 1 };

  // --- Reglas fijas (calendario, carga, wellness, lesiones) ---
  const md = ctx.diasAlPartido, mdMas = ctx.diasDesdePartido;
  if (md === 0) prop.avisos.push({ nivel: 'alto', texto: 'Ese día hay partido: la propuesta es solo una activación.' });
  if (md === 1) { prop.factor = Math.min(prop.factor, 0.6); prop.avisos.push({ nivel: 'medio', texto: 'Mañana hay partido: sesión corta, sin fuerza pesada ni resistencia larga.' }); }
  else if (md === 2) { prop.factor = Math.min(prop.factor, 0.85); prop.avisos.push({ nivel: 'medio', texto: 'Partido en 2 días: volumen algo más bajo.' }); }
  if (mdMas === 1) { prop.factor = Math.min(prop.factor, 0.7); prop.avisos.push({ nivel: 'medio', texto: 'Ayer hubo partido: toca recuperar.' }); }
  if (ctx.acwrMedio != null && ctx.acwrMedio > UMBRALES_TEST.acwrAlto) { prop.factor = Math.min(prop.factor, 0.7); prop.avisos.push({ nivel: 'alto', texto: `Carga del equipo muy alta (A:C ${ctx.acwrMedio.toFixed(2).replace('.', ',')}): se baja el volumen.` }); }
  else if (ctx.acwrMedio != null && ctx.acwrMedio > UMBRALES_TEST.acwrVigilar) { prop.factor = Math.min(prop.factor, 0.85); prop.avisos.push({ nivel: 'medio', texto: `Carga subiendo (A:C ${ctx.acwrMedio.toFixed(2).replace('.', ',')}): no se sube más.` }); }
  if (ctx.disponibles.length && ctx.wellnessMal.length / ctx.disponibles.length >= 0.3) {
    prop.factor = Math.min(prop.factor, 0.8);
    prop.avisos.push({ nivel: 'medio', texto: `${ctx.wellnessMal.length} de ${ctx.disponibles.length} con el wellness mal hoy: menos volumen.` });
  }
  if (ctx.lesionados.length) prop.avisos.push({ nivel: 'info', texto: `${ctx.lesionados.length === 1 ? '1 lesionado' : ctx.lesionados.length + ' lesionados'}: hacen su readaptación, no esta sesión.` });
  if (!ctx.hayTest) prop.avisos.push({ nivel: 'info', texto: 'No hay test de estos jugadores: la propuesta es general.' });

  // --- Objetivo ---
  let obj = objetivo;
  if (md === 0 || md === 1) obj = obj === 'recuperacion' ? obj : 'activacion';
  else if (obj === 'auto') {
    if (mdMas === 1) obj = 'recuperacion';
    else {
      // El grupo de tipos con más necesidad (sin repetir el de la última sesión si empata)
      const puntos = {};
      for (const [e, n] of ctx.necesidad) {
        const tipo = tipoDeEjercicio(e);
        const grupo = Object.entries(TIPOS_OBJETIVO).find(([, ts]) => ts.includes(tipo))?.[0];
        if (grupo && n.puntos > 0) puntos[grupo] = (puntos[grupo] ?? 0) + n.puntos;
      }
      const ultimo = ctx.ultimaPrincipal ? [...ctx.ultimaPrincipal.ejercicios].map(tipoDeEjercicio) : [];
      const orden = Object.entries(puntos).sort((a, b) => b[1] - a[1] ||
        (ultimo.includes(TIPOS_OBJETIVO[a[0]][0]) ? 1 : 0) - (ultimo.includes(TIPOS_OBJETIVO[b[0]][0]) ? 1 : 0));
      // «Otra propuesta» va probando el segundo y el tercero
      obj = orden.length ? orden[semilla % Math.min(orden.length, 3)][0] : 'tecnico_tactica';
      if (md === 2 && obj === 'resistencia') obj = 'velocidad';
    }
  }
  prop.objetivo = obj;

  // --- Duración de cada parte ---
  // La activación prepartido es corta aunque se pida más (como mucho 60′)
  const D = obj === 'activacion' ? Math.min(60, Math.max(30, duracion)) : Math.max(30, duracion);
  const minCalent = obj === 'activacion' ? Math.min(15, Math.round(D * 0.25)) : D <= 60 ? 12 : 15;
  const minCalma = obj === 'recuperacion' ? 15 : D <= 60 ? 6 : 10;
  let minPrincipal = D - minCalent - minCalma;

  // --- Calentamiento: uno con balón + activación ---
  const ttCalent = elegirEjercicios(ctx, prop, 'tecnico_tactica', 1, { quiere: ['calentamiento', 'rondo'], soloQuiere: true });
  const tC = anadir(prop, 'tecnico_tactica', ttCalent[0], 'calentamiento', 'Calentamiento con balón', ctx);
  if (tC) tC.tiempo_min = Math.max(8, minCalent - 5);
  const tipoActivacion = obj === 'velocidad' || obj === 'activacion' ? 'salto' : 'fuerza';
  const act = elegirEjercicios(ctx, prop, tipoActivacion, 1, {
    quiere: tipoActivacion === 'salto' ? ['calentamiento', 'tobillo', 'skipping'] : ['activacion', 'prevencion'],
    evita: ['fuerza maxima', 'potencia'], soloQuiere: true
  });
  anadir(prop, tipoActivacion, act[0], 'calentamiento', tipoActivacion === 'salto' ? 'Activa tobillos y pies antes de correr' : 'Activación y prevención', ctx);

  // --- Parte principal ---
  const principal = (tipo, n, opciones, porque) =>
    elegirEjercicios(ctx, prop, tipo, n, opciones).map((nombre) => anadir(prop, tipo, nombre, 'principal', porque, ctx));
  const sinPesado = { evita: ['fuerza maxima', '1rm'] };
  if (obj === 'fuerza') {
    principal('fuerza', md === 2 ? 2 : 3, { necesarias: true, evita: ['calentamiento', 'iniciacion', 'activacion'] }, 'Fuerza para lo que falta en los test');
    principal('salto', 1, { necesarias: true, evita: ['calentamiento'] }, 'Pasar la fuerza a potencia');
  } else if (obj === 'velocidad') {
    principal('sprint', 2, { necesarias: true, evita: ['calentamiento'] }, 'Velocidad');
    principal('salto', 1, { necesarias: true, evita: ['calentamiento'] }, 'Potencia de piernas');
  } else if (obj === 'cambio_direccion') {
    principal('cambio_direccion', 2, { necesarias: true, evita: ['calentamiento'] }, 'Frenar y girar más rápido');
    principal('fuerza', 1, { quiere: ['unilateral', 'zancada', 'copenhague', 'aductor'], necesarias: true }, 'Fuerza de una pierna para los giros');
  } else if (obj === 'resistencia') {
    principal('resistencia', 1, { quiere: ['intermitente', '15-15', 'hiit', 'interval'], necesarias: true, evita: ['calentamiento', 'regenerativ', 'continua'] }, 'Resistencia para repetir esfuerzos');
  } else if (obj === 'tecnico_tactica') {
    principal('tecnico_tactica', 1, { quiere: ['tactica', 'posesion', 'transicion', 'presion'], evita: ['calentamiento', 'iniciacion'], soloQuiere: true }, 'Trabajo táctico');
  } else if (obj === 'activacion') {
    principal('sprint', 1, { quiere: ['aceleracion', 'reaccion', '10 m', '5 m'], evita: ['trineo', 'repetido', 'rsa', 'cuesta', 'calentamiento'] }, 'Velocidad corta para llegar despierto al partido');
    principal('tecnico_tactica', 1, { quiere: ['balon parado', 'finalizacion', 'tiro'], evita: ['calentamiento'], soloQuiere: true }, 'Repasar el partido sin cansarse');
  } else if (obj === 'recuperacion') {
    principal('tecnico_tactica', 1, { quiere: ['pase', 'tecnica', 'control'], evita: ['presion', 'juego reducido', 'calentamiento', 'juego', '1 vs 1'], soloQuiere: true }, 'Balón sin intensidad');
    principal('fuerza', 1, { quiere: ['core', 'movilidad', 'activacion'], evita: ['fuerza maxima', 'potencia'], soloQuiere: true }, 'Trabajo suave de tronco');
  }
  // Siempre un juego con balón para cerrar la parte principal (salvo recuperación)
  const usados = prop.tareas.filter((t) => t.parte === 'principal').reduce((a, t) => a + minutosEstimados(t), 0);
  let resto = minPrincipal - usados;
  if (obj !== 'recuperacion' && resto >= 8) {
    const quiere = obj === 'resistencia' ? ['juego reducido', 'partido'] : obj === 'velocidad' ? ['finalizacion', 'transicion', 'contraataque'] :
      obj === 'activacion' ? ['rondo', 'posesion'] : ['juego reducido', 'partido', 'posesion'];
    const juego = elegirEjercicios(ctx, prop, 'tecnico_tactica', 1, { quiere, evita: ['calentamiento', 'iniciacion'], soloQuiere: true });
    const t = anadir(prop, 'tecnico_tactica', juego[0], 'principal', 'Juego con balón para meterlo en el partido', ctx);
    if (t) t.tiempo_min = Math.min(obj === 'activacion' ? 15 : 30, Math.max(8, Math.round(resto)));
  }
  // Si sobra mucho tiempo (sesiones largas), otro ejercicio técnico-táctico
  resto = minPrincipal - prop.tareas.filter((t) => t.parte === 'principal').reduce((a, t) => a + minutosEstimados(t), 0);
  if (resto >= 12 && obj !== 'activacion' && obj !== 'recuperacion') {
    const extra = elegirEjercicios(ctx, prop, 'tecnico_tactica', 1, { quiere: ['tactica', 'posesion', 'finalizacion'], evita: ['calentamiento', 'iniciacion'], soloQuiere: true });
    const t = anadir(prop, 'tecnico_tactica', extra[0], 'principal', 'Más balón para completar la sesión', ctx);
    if (t) t.tiempo_min = Math.min(20, Math.round(resto));
  }

  // En recuperación, el técnico suave ocupa el tiempo que queda (sin juegos intensos)
  if (obj === 'recuperacion') {
    const suave = prop.tareas.find((t) => t.parte === 'principal' && t.tipo === 'tecnico_tactica');
    if (suave) suave.tiempo_min = Math.min(25, Math.max(10, Math.round(minPrincipal - prop.tareas.filter((t) => t.parte === 'principal' && t !== suave).reduce((a, t) => a + minutosEstimados(t), 0))));
  }

  // --- Vuelta a la calma: mejor la carrera regenerativa ---
  let calma = elegirEjercicios(ctx, prop, 'resistencia', 1, { quiere: ['regenerativ'], soloQuiere: true });
  if (!calma.length) calma = elegirEjercicios(ctx, prop, 'resistencia', 1, { quiere: ['recuperacion'], soloQuiere: true });
  const tCalma = anadir(prop, 'resistencia', calma[0], 'vuelta_calma', 'Bajar pulsaciones', ctx);
  if (tCalma) { tCalma.tiempo_min = minCalma; tCalma.prescripcion_intensidad = '60-70 % FCmáx'; }

  // --- Resumen: los datos que han decidido la propuesta ---
  const nombreCorto = (dni) => (ctx.jugadores.find((j) => j.dni === dni)?.nombre_apellidos ?? '').split(' ')[0];
  if (md != null) prop.resumen.push({ icono: 'ti-ball-football', texto: md === 0 ? 'Día de partido' : `Partido en ${md} ${md === 1 ? 'día' : 'días'} (${ctx.siguiente.objetivo || 'rival sin poner'})` });
  if (ctx.acwrMedio != null) prop.resumen.push({ icono: 'ti-trending-up', texto: `A:C medio ${ctx.acwrMedio.toFixed(2).replace('.', ',')}` });
  prop.resumen.push({ icono: 'ti-mood-smile', texto: `Wellness mal: ${ctx.wellnessMal.length} de ${ctx.disponibles.length}` });
  const top = [...ctx.necesidad].filter(([, n]) => n.puntos > 0).sort((a, b) => b[1].jugadores.size - a[1].jugadores.size)[0];
  if (top) prop.resumen.push({ icono: 'ti-target-arrow', texto: `Lo que más falta: ${minusculaInicial([...top[1].motivos.keys()][0])} (${top[1].jugadores.size} jug.)` });
  for (const e of ctx.estancados.slice(0, 2)) {
    prop.resumen.push({ icono: 'ti-refresh-alert', texto: `${nombreCorto(e.dni)} no mejoró el ${e.test} con ${e.ejercicios.join(', ')}: se cambia el estímulo` });
  }

  prop.explicacion = explicacionAutomatica(ctx, prop);
  prop.duracionReal = Math.round(prop.tareas.reduce((a, t) => a + minutosEstimados(t), 0));
  return prop;
}

// Frase preparada (cuando no hay IA)
function explicacionAutomatica(ctx, prop) {
  const partes = [`Sesión de ${NOMBRE_OBJETIVO[prop.objetivo].toLowerCase()}`];
  if (prop.objetivo === 'activacion') partes.push('porque el partido está muy cerca');
  else if (prop.objetivo === 'recuperacion' && ctx.diasDesdePartido === 1) partes.push('porque ayer hubo partido');
  else {
    const conPara = prop.tareas.filter((t) => t._para);
    const jugadores = new Set(conPara.flatMap((t) => [...t._para[1]]));
    if (jugadores.size) partes.push(`porque es lo que más necesitan ${jugadores.size} jugadores según sus test`);
  }
  let txt = partes.join(' ') + '.';
  if (prop.factor < 1) txt += ` El volumen está bajado (${Math.round(prop.factor * 100)} %) por ${prop.avisos.filter((a) => a.nivel !== 'info').map((a) => a.texto.split(':')[0].toLowerCase()).join(' y ')}.`;
  return txt;
}

// ---------------------------------------------------------------------
// 3. GEMINI (opcional)
// ---------------------------------------------------------------------
function usosIAHoy() {
  try {
    const g = JSON.parse(localStorage.getItem('futtest-ia-usos') ?? '{}');
    return g.dia === fechaISO(new Date()) ? g.n : 0;
  } catch { return 0; }
}
function contarUsoIA() {
  try { localStorage.setItem('futtest-ia-usos', JSON.stringify({ dia: fechaISO(new Date()), n: usosIAHoy() + 1 })); } catch { /* sin almacenamiento */ }
}

// Datos sin nombres para Gemini
function datosParaIA(ctx, prop, peticion) {
  const cod = (dni) => ctx.codigo.get(dni) ?? 'J?';
  const necesidades = [];
  for (const j of ctx.disponibles) {
    const motivos = new Set();
    for (const [, n] of ctx.necesidad) for (const [m, dnis] of n.motivos) if (dnis.has(j.dni)) motivos.add(m);
    if (motivos.size) necesidades.push({ jugador: cod(j.dni), le_falta: [...motivos].slice(0, 4) });
  }
  // Candidatos: los mejores de cada tipo (la IA solo puede elegir de aquí)
  const candidatos = [];
  for (const tipo of Object.keys(TIPOS_TAREA)) {
    const nombres = [...(estado.catalogo[tipo] ?? [])].filter((n) => !prefDe(tipo, n).oculta);
    nombres.sort((a, b) => (ctx.necesidad.get(b)?.puntos ?? 0) - (ctx.necesidad.get(a)?.puntos ?? 0));
    candidatos.push(...nombres.slice(0, tipo === 'tecnico_tactica' ? 40 : 15).map((n) => ({ tipo, nombre: n })));
  }
  return {
    peticion_del_entrenador: peticion || null,
    objetivo: NOMBRE_OBJETIVO[prop.objetivo],
    duracion_min: prop.duracion,
    dias_al_partido: ctx.diasAlPartido,
    dias_desde_partido: ctx.diasDesdePartido,
    avisos: prop.avisos.map((a) => a.texto),
    a_c_medio: ctx.acwrMedio,
    jugadores_disponibles: ctx.disponibles.length,
    wellness_mal: ctx.wellnessMal.map((j) => cod(j.dni)),
    carga_alta: ctx.cargaAlta.map((j) => cod(j.dni)),
    necesidades,
    sin_mejora_tras_entrenarlo: ctx.estancados.map((e) => ({ jugador: cod(e.dni), test: e.test, ejercicios: e.ejercicios })),
    sesion: prop.tareas.map((t) => ({ parte: t.parte, tipo: t.tipo, nombre: t.nombre_tarea, para: t._para ? { motivo: t._para[0], jugadores: [...t._para[1]].map(cod) } : null })),
    candidatos
  };
}

// Pide a la función «ia» que revise la propuesta. Devuelve { ok, motivo }
async function revisarConIA(ctx, prop, peticion) {
  if (!db.functions?.invoke) return { ok: false, motivo: 'La IA no está disponible.' };
  if (usosIAHoy() >= LIMITE_IA_DIA) return { ok: false, motivo: `Has usado la IA ${LIMITE_IA_DIA} veces hoy (límite diario).` };
  let r;
  try {
    // Como mucho 45 s esperando: si no, se queda la propuesta del motor
    const espera = new Promise((ok) => setTimeout(() => ok({ data: { error: 'lento' } }), 45000));
    r = await Promise.race([db.functions.invoke('ia', { body: { accion: 'revisar_sesion', datos: datosParaIA(ctx, prop, peticion) } }), espera]);
  } catch { return { ok: false, motivo: 'La IA no responde.' }; }
  const d = r?.data;
  if (r?.error || !d) return { ok: false, motivo: 'La IA no responde.' };
  if (d.error === 'sin_clave') return { ok: false, motivo: 'Falta configurar la IA (la llave de Gemini en Supabase).' };
  if (d.error === 'lento') return { ok: false, motivo: 'La IA ha tardado demasiado: esta es la propuesta del motor.' };
  if (d.error === 'limite') return { ok: false, motivo: 'Gemini ha llegado a su límite gratuito; prueba más tarde.' };
  if (d.error) return { ok: false, motivo: 'La IA no ha podido responder.' };
  contarUsoIA();

  // De J7 a nombre
  const nombrePorCodigo = new Map([...ctx.codigo].map(([dni, c]) => [c, (ctx.jugadores.find((j) => j.dni === dni)?.nombre_apellidos ?? c).split(' ')[0]]));
  const traducir = (txt) => String(txt ?? '').replace(/\bJ\d+\+*/g, (c) => nombrePorCodigo.get(c) ?? c);

  // Cambios: solo ejercicios que existen, sin repetir, como mucho 3
  let hechos = 0;
  for (const c of (d.cambios ?? []).slice(0, 3)) {
    const i = prop.tareas.findIndex((t) => t.nombre_tarea === c.quitar);
    const tipo = Object.keys(TIPOS_TAREA).includes(c.tipo) ? c.tipo : tipoDeEjercicio(c.poner);
    if (i < 0 || !tipo || !estado.catalogo[tipo]?.has(c.poner) || prop.tareas.some((t) => t.nombre_tarea === c.poner)) continue;
    const vieja = prop.tareas[i];
    let nueva = { tipo, nombre_tarea: c.poner, parte: vieja.parte, ...valoresPorDefecto(tipo, c.poner, vieja.parte) };
    nueva = ajustarCarga(nueva, vieja.parte === 'principal' ? prop.factor : 1);   // las reglas de seguridad, otra vez
    if (vieja.tiempo_min && nueva.tiempo_min) nueva.tiempo_min = vieja.tiempo_min;
    nueva._porque = traducir(c.motivo) || 'Cambio pedido a la IA';
    nueva._ia = true;
    prop.tareas[i] = nueva;
    hechos++;
  }
  for (const p of d.porque ?? []) {
    const t = prop.tareas.find((x) => x.nombre_tarea === p.ejercicio);
    if (t && p.texto) t._textoIA = traducir(p.texto);
  }
  if (d.explicacion) prop.explicacion = traducir(d.explicacion);
  prop.conIA = true;
  prop.cambiosIA = hechos;
  prop.duracionReal = Math.round(prop.tareas.reduce((a, t) => a + minutosEstimados(t), 0));
  return { ok: true };
}

// ---------------------------------------------------------------------
// 4. PANTALLA «PROPONER SESIÓN» (propia, como el repositorio; no una ventana encima)
// ---------------------------------------------------------------------
const pr = { objetivo: 'auto', duracion: 75, semilla: 0, ctx: null, prop: null };

function abrirPropuesta() {
  pr.semilla = 0;
  pr.prop = null;
  const dur = Number($('form-sesion').elements.duracion_min.value);
  pr.duracion = [60, 75, 90].includes(dur) ? dur : 75;
  $('propuesta-peticion').value = '';
  $('propuesta-opciones').hidden = false;
  $('propuesta-resultado').hidden = true;
  $('propuesta-usar').hidden = true;
  $('propuesta-otra').hidden = true;
  $('propuesta-proponer').hidden = false;
  mensaje('mensaje-propuesta', '');
  pintarOpcionesPropuesta();
  $('propuesta-sesion').textContent = $('titulo-dialogo-dia').textContent;
  $('seccion-editor').hidden = true;
  $('seccion-propuesta').hidden = false;
  window.scrollTo({ top: 0 });
}

function cerrarPropuesta() {
  $('seccion-propuesta').hidden = true;
  $('seccion-editor').hidden = false;
  window.scrollTo({ top: 0 });
}

function pintarOpcionesPropuesta() {
  const caja = $('propuesta-objetivos');
  caja.innerHTML = '';
  for (const [c, n, ic] of OBJETIVOS_PROPUESTA) {
    const b = crear('button', 'chip-boton' + (pr.objetivo === c ? ' activo' : ''));
    b.type = 'button';
    b.dataset.objetivo = c;
    b.setAttribute('aria-pressed', String(pr.objetivo === c));
    b.append(icono(ic), document.createTextNode(' ' + n));
    b.addEventListener('click', () => { pr.objetivo = c; pintarOpcionesPropuesta(); });
    caja.appendChild(b);
  }
  const dur = $('propuesta-duracion');
  dur.innerHTML = '';
  for (const m of [60, 75, 90]) {
    const b = crear('button', 'chip-boton' + (pr.duracion === m ? ' activo' : ''), m + '′');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(pr.duracion === m));
    b.addEventListener('click', () => { pr.duracion = m; pintarOpcionesPropuesta(); });
    dur.appendChild(b);
  }
}

async function calcularPropuesta() {
  const ed = estado.editor;
  const boton = $('propuesta-proponer');
  const otra = $('propuesta-otra');
  boton.disabled = otra.disabled = true;
  mensaje('mensaje-propuesta', '');
  $('propuesta-pensando').hidden = false;
  try {
    pr.ctx = await contextoPropuesta(ed.fecha, ed.paraQuien === 'elegir' ? ed.elegidos : null);
    const prop = proponerSesion(pr.ctx, { objetivo: pr.objetivo, duracion: pr.duracion, semilla: pr.semilla });
    pr.prop = prop;
    // Primero sale la propuesta del motor (al instante) y luego la revisión de la IA
    prop.iaPensando = true;
    $('propuesta-pensando').hidden = true;
    pintarPropuesta();
    const peticion = $('propuesta-peticion').value.trim();
    const ia = await revisarConIA(pr.ctx, prop, peticion);
    prop.iaPensando = false;
    prop.motivoSinIA = ia.ok ? null : ia.motivo;
    if (pr.prop === prop) pintarPropuesta();
  } catch (error) {
    mensaje('mensaje-propuesta', explicarError(error));
  } finally {
    boton.disabled = otra.disabled = false;
    $('propuesta-pensando').hidden = true;
  }
}

function pintarPropuesta() {
  const p = pr.prop;
  $('propuesta-opciones').hidden = true;
  $('propuesta-proponer').hidden = true;
  $('propuesta-otra').hidden = false;
  $('propuesta-usar').hidden = !p.tareas.length;
  const caja = $('propuesta-resultado');
  caja.hidden = false;
  caja.innerHTML = '';

  const cab = crear('div', 'propuesta-cabecera');
  cab.append(crear('strong', null, NOMBRE_OBJETIVO[p.objetivo]), crear('span', 'suave', ` · ${p.tareas.length} ejercicios · ≈${p.duracionReal}′`));
  const volver = crear('button', 'enlace-texto', 'Cambiar opciones');
  volver.type = 'button';
  volver.addEventListener('click', () => {
    $('propuesta-opciones').hidden = false; caja.hidden = true;
    $('propuesta-proponer').hidden = false; $('propuesta-otra').hidden = true; $('propuesta-usar').hidden = true;
  });
  cab.appendChild(volver);
  caja.appendChild(cab);

  // Avisos de las reglas fijas
  if (p.avisos.length) {
    const av = crear('div', 'propuesta-avisos');
    for (const a of p.avisos) {
      const el = crear('p', 'propuesta-aviso ' + a.nivel);
      el.append(icono(a.nivel === 'info' ? 'ti-info-circle' : 'ti-alert-triangle'), document.createTextNode(' ' + a.texto));
      av.appendChild(el);
    }
    caja.appendChild(av);
  }

  // Explicación
  const exp = crear('div', 'propuesta-explicacion' + (p.conIA ? ' con-ia' : ''));
  const sello = crear('span', 'propuesta-sello');
  sello.append(icono(p.conIA ? 'ti-sparkles' : 'ti-settings-automation'), document.createTextNode(p.conIA ? ' Explicado por IA' : ' Explicación automática'));
  exp.append(sello, crear('p', null, p.explicacion));
  if (p.iaPensando) {
    const nota = crear('p', 'suave propuesta-sin-ia');
    nota.append(icono('ti-loader-2 girar'), document.createTextNode(' La IA está revisando la propuesta (unos segundos)…'));
    exp.appendChild(nota);
  }
  if (p.motivoSinIA) exp.appendChild(crear('p', 'suave propuesta-sin-ia', p.motivoSinIA));
  if (p.conIA && p.cambiosIA) exp.appendChild(crear('p', 'suave', `La IA ha cambiado ${p.cambiosIA} ${p.cambiosIA === 1 ? 'ejercicio' : 'ejercicios'} por tu petición.`));
  caja.appendChild(exp);

  // Datos que han decidido
  if (p.resumen.length) {
    const r = crear('ul', 'propuesta-resumen');
    for (const x of p.resumen) { const li = crear('li'); li.append(icono(x.icono), document.createTextNode(' ' + x.texto)); r.appendChild(li); }
    caja.appendChild(r);
  }

  // Ejercicios por partes
  const nombreCorto = (dni) => (pr.ctx.jugadores.find((j) => j.dni === dni)?.nombre_apellidos ?? '').split(' ')[0];
  for (const [parte, nombreParte, ic] of PARTES_SESION) {
    const tareas = p.tareas.filter((t) => t.parte === parte);
    if (!tareas.length) continue;
    const bloque = crear('section', 'propuesta-parte parte-' + parte);
    const h = crear('h4');
    h.append(icono(ic), document.createTextNode(' ' + nombreParte), crear('span', 'suave', ` · ${Math.round(tareas.reduce((a, t) => a + minutosEstimados(t), 0))}′`));
    bloque.appendChild(h);
    for (const t of tareas) {
      const fila = crear('div', 'propuesta-ejercicio ' + t.tipo);
      fila.dataset.ejercicio = t.nombre_tarea;
      fila.appendChild(dibujoPropuesta(t.tipo, t.nombre_tarea));
      const textos = crear('div', 'propuesta-textos');
      const linea = crear('div', 'propuesta-linea');
      linea.append(crear('span', 'punto ' + t.tipo), crear('strong', null, t.nombre_tarea), crear('span', 'suave', ' ' + datoCorto(t)));
      if (t._ia) linea.appendChild(crear('span', 'etiqueta-ia', 'IA'));
      let porque = t._textoIA ?? t._porque ?? '';
      if (!t._textoIA && t._para) {
        const quien = [...t._para[1]].map(nombreCorto);
        porque = `Para ${quien.slice(0, 3).join(', ')}${quien.length > 3 ? ` y ${quien.length - 3} más` : ''}: ${minusculaInicial(t._para[0])}`;
      }
      textos.append(linea, crear('p', 'propuesta-porque', porque));
      fila.appendChild(textos);
      bloque.appendChild(fila);
    }
    caja.appendChild(bloque);
  }
  if (!p.tareas.length) caja.appendChild(crear('p', 'vacio-mini', 'No hay ejercicios suficientes en el repositorio para esta propuesta.'));
}

// Dibujo del ejercicio (el mismo del repositorio): un toque, se ve la animación
function dibujoPropuesta(tipo, nombre) {
  const marco = crear('div', 'repo-dibujo propuesta-dibujo ' + tipo);
  const quieto = () => {
    marco.innerHTML = '';
    const mini = miniaturaEjercicio(tipo, nombre);
    marco.appendChild(mini ?? icono(ICONOS_TAREA[tipo]));
    if (tieneAnimacion(tipo, nombre)) marco.appendChild(icono('ti-player-play-filled', 'repo-play'));
  };
  quieto();
  if (tieneAnimacion(tipo, nombre)) {
    marco.setAttribute('role', 'button');
    marco.setAttribute('aria-label', 'Ver cómo se hace: ' + nombre);
    marco.addEventListener('click', () => {
      if (marco.classList.toggle('animando')) {
        marco.innerHTML = '';
        const anim = animacionEjercicio(tipo, nombre);
        if (anim) marco.appendChild(anim); else quieto();
      } else quieto();
    });
  }
  return marco;
}

// «Sprint 10 m…» → «sprint 10 m…», pero «CMJ…» se queda igual
const minusculaInicial = (txt) => /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(txt) ? txt.charAt(0).toLowerCase() + txt.slice(1) : txt;

function usarPropuesta() {
  const ed = estado.editor;
  const p = pr.prop;
  ed.tareas = p.tareas.map(({ _para, _porque, _textoIA, _ia, ...t }) => t);
  const form = $('form-sesion');
  if (!form.elements.objetivo.value.trim()) form.elements.objetivo.value = NOMBRE_OBJETIVO[p.objetivo];
  form.elements.duracion_min.value = p.duracion;
  ed.abierta = null;
  pintarTareasEditor();
  cerrarPropuesta();
  avisoFlotante(`Propuesta pasada al editor: revísala y pulsa «Guardar»`);
}

$('boton-proponer-sesion').addEventListener('click', abrirPropuesta);
$('propuesta-volver').addEventListener('click', cerrarPropuesta);
$('propuesta-proponer').addEventListener('click', calcularPropuesta);
$('propuesta-otra').addEventListener('click', () => { pr.semilla++; calcularPropuesta(); });
$('propuesta-usar').addEventListener('click', usarPropuesta);
