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
  ['salto', 'Saltos', 'ti-jump-rope'],
  ['resistencia', 'Resistencia', 'ti-heartbeat'],
  ['tecnico_tactica', 'Técnica y táctica', 'ti-ball-football'],
  ['recuperacion', 'Recuperación', 'ti-leaf']
];
const NOMBRE_OBJETIVO = Object.fromEntries(OBJETIVOS_PROPUESTA.map(([c, n]) => [c, n]));
NOMBRE_OBJETIVO.activacion = 'Activación prepartido';

// Qué tipos de tarea trabajan cada objetivo
const TIPOS_OBJETIVO = {
  fuerza: ['fuerza'], salto: ['salto'], velocidad: ['sprint'], cambio_direccion: ['cambio_direccion'],
  resistencia: ['resistencia'], tecnico_tactica: ['tecnico_tactica']
};
const LIMITE_IA_DIA = 200;   // usos de Gemini al día en este navegador (el límite de verdad lo pone Google)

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
  // Lo que el equipo suele usar (últimos 60 días): pequeño premio a lo que gusta al entrenador
  const hace60 = fechaISO(sumarDias(aFecha(fecha), -60));
  const usadosEquipo = new Map();
  for (const s of sesiones) if (s.fecha >= hace60 && s.fecha < fecha && s.tipo !== 'partido') for (const e of s.ejercicios) usadosEquipo.set(e, (usadosEquipo.get(e) ?? 0) + 1);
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
    partidos, sesiones, recientes, ultimaPrincipal, acwrMedio, usados: usadosEquipo, rechazos: rechazos(), cargaAlta, wellnessMal, necesidad, estancados,
    hayTest: estado.test.tomas.some((t) => disponibles.some((j) => j.dni === t.dni))
  };
}

// ---------------------------------------------------------------------
// 2. EL MOTOR: plantillas de sesión por día de la semana (22/12/2026)
// ---------------------------------------------------------------------
// Basado en la periodización táctica (MD-4 fuerza/tensión con juegos en espacio
// reducido; MD-3 resistencia/duración con espacios grandes y transiciones; MD-2
// velocidad: calidad antes que cantidad; MD-1 activación y reactividad; MD+1
// recuperación) y en las pautas de los juegos reducidos (formato, series y pausas).
// Cada bloque dice qué buscar en el repositorio (rol), cuánto dura y con qué carga.
// Los ejercicios se eligen por: lo que necesitan los jugadores según sus test,
// el rol del bloque, el tema táctico del día, tus favoritos y lo que sueles usar,
// y se evita lo que has quitado otras veces y lo que se hizo los 3 días anteriores.

const TEMAS_TACTICOS = {
  posesion: { nombre: 'posesión', palabras: ['posesion', 'juego de posicion', 'conservar', 'circulacion', 'tercer hombre'] },
  transicion: { nombre: 'transiciones', palabras: ['transicion', 'contraataque', 'tras robo', 'tras perdida'] },
  presion: { nombre: 'presión tras pérdida', palabras: ['presion', 'robo', 'tras perdida', 'pressing'] },
  finalizacion: { nombre: 'finalización', palabras: ['finalizacion', 'tiro', 'remate', 'centro'] },
  salida: { nombre: 'salida de balón', palabras: ['salida', 'construccion', 'iniciacion del juego'] },
  defensa: { nombre: 'defensa organizada', palabras: ['defensa', 'basculacion', 'coberturas', 'bloque'] }
};
// Temas que encajan con cada día (el primero manda si no hay petición)
const TEMAS_DIA = {
  fuerza: ['presion', 'transicion', 'finalizacion'], resistencia: ['posesion', 'transicion', 'salida'],
  velocidad: ['transicion', 'finalizacion'], cambio_direccion: ['presion', 'finalizacion'], salto: ['transicion', 'presion'],
  tecnico_tactica: ['posesion', 'salida', 'defensa', 'transicion', 'presion'], activacion: ['finalizacion', 'posesion'],
  recuperacion: ['posesion']
};

const SSG = (formato, espacio, extra) => `${formato} · ${espacio}${extra ? ' · ' + extra : ''}`;
const PLANTILLAS = {
  fuerza: {
    idea: 'Día de fuerza y tensión: fuerza en el gimnasio y juegos en espacio reducido, con muchas aceleraciones, frenadas y duelos.',
    bloques: [
      { parte: 'calentamiento', tipo: 'fuerza', quiere: ['activacion', 'prevencion', 'gluteo', 'abduccion', 'aductor'], evita: ['nordico', 'copenhague'], carga: { series: 2, repeticiones: 12, prescripcion_intensidad: 'Activación, sin fatiga' }, porque: 'Activar glúteo y cadera' },
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo'], min: 10, carga: { series: 2, observaciones: '2 × 4′, 1′ de pausa · el que pierde el balón defiende' }, porque: 'Rondo para entrar en calor con balón' },
      { parte: 'principal', nucleo: 1, tipo: 'fuerza', quiere: ['sentadilla', 'hip thrust', 'peso muerto', 'prensa', 'bilateral'], evita: ['pica', 'tecnica', 'isometric', 'una pierna', 'goblet'], carga: { series: 4, repeticiones: 5, prescripcion_intensidad: '80 % 1RM · RIR 2 · 2′ de pausa' }, porque: 'Fuerza máxima de piernas' },
      { parte: 'principal', nucleo: 3, tipo: 'fuerza', quiere: ['bulgara', 'zancada', 'step', 'unilateral', 'una pierna'], evita: ['zancada lateral', 'equilibrio', 'pases', 'isometric', 'peso muerto', 'rumano'], carga: { series: 3, repeticiones: 6, prescripcion_intensidad: '6 por pierna · RIR 2' }, porque: 'Fuerza de una pierna para frenar y girar' },
      { parte: 'principal', nucleo: 2, tipo: 'fuerza', quiere: ['nordico', 'copenhague'], evita: ['curl', 'corto'], carga: { series: 3, repeticiones: 5, prescripcion_intensidad: 'Bajada lenta (4 s)' }, porque: 'Prevención de isquios y aductores' },
      { parte: 'principal', nucleo: 4, tipo: 'salto', quiere: ['cajon', 'cmj', 'contramovimiento', 'vallas', 'drop', 'horizontal'], evita: ['comba', 'pogo', 'skipping'], carga: { series: 3, repeticiones: 5 }, porque: 'Pasar la fuerza a potencia (salto tras la fuerza)' },
      { parte: 'principal', juego: true, tipo: 'tecnico_tactica', ssg: true, quiere: ['3 vs 3', '4 vs 4', '2 vs 2', 'juego reducido', 'porterias'], evita: ['rondo', '11 vs', '10 vs', '9 vs', '8 vs'], min: 18,
        carga: { series: 4, observaciones: SSG('4 × 3′, 2′ de pausa', 'espacio pequeño (≈ 30 × 20 m)', 'máximo 2 toques, reposición rápida del balón') }, porque: 'Juego reducido: aceleraciones, frenadas y duelos' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 8, carga: { prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }, porque: 'Bajar pulsaciones' }
    ]
  },
  resistencia: {
    idea: 'Día de resistencia: espacios grandes, más jugadores y tareas largas con transiciones.',
    bloques: [
      { parte: 'calentamiento', tipo: 'resistencia', quiere: ['fifa 11', 'calentamiento'], min: 10, carga: { prescripcion_intensidad: 'Progresivo · FIFA 11+ (carrera y movilidad)' }, porque: 'Calentamiento preventivo FIFA 11+' },
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rueda de pases', 'pase', 'calentamiento'], evita: ['rondo'], min: 8, carga: { series: 1, observaciones: 'Ritmo creciente · pase tenso al pie bueno del compañero' }, porque: 'Pase y control con movilidad' },
      { parte: 'principal', tipo: 'tecnico_tactica', tema: true, quiere: ['posesion', 'juego de posicion', 'conservar', 'comodin'], evita: ['rondo', '1 vs 1', '2 vs 2'], min: 18,
        carga: { series: 3, observaciones: SSG('3 × 5′, 1′30″ de pausa', 'espacio medio (≈ 40 × 30 m)', '10 pases seguidos = punto') }, porque: 'Posesión en espacio medio: mucho volumen con balón' },
      { parte: 'principal', nucleo: 1, tipo: 'resistencia', quiere: ['15-15', '30-30', 'intermitente', '10-20'], evita: ['regenerativ', 'continua'], min: 12, carga: { prescripcion_intensidad: '2 × 6′ de 15″-15″ al 95 % VIFT · 3′ de pausa' }, porque: 'Intermitente para repetir esfuerzos (con los metros de su VIFT)' },
      { parte: 'principal', juego: true, tipo: 'tecnico_tactica', tema: true, quiere: ['partido', 'transicion', 'ataque contra defensa', '7 vs 7', '8 vs 8', '6 vs 6'], evita: ['rondo', '1 vs 1', '2 vs 2'], min: 20,
        carga: { series: 2, observaciones: SSG('2 × 9′, 2′ de pausa', 'espacio grande (≈ 60 × 45 m)', 'gol en los 8″ tras robo vale doble') }, porque: 'Partido condicionado en espacio grande: duración y transiciones' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 7, carga: { prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }, porque: 'Bajar pulsaciones' }
    ]
  },
  velocidad: {
    idea: 'Día de velocidad: calidad antes que cantidad, esfuerzos cortos al máximo y descansos completos.',
    bloques: [
      { parte: 'calentamiento', tipo: 'salto', quiere: ['skipping', 'tobillo', 'pogo', 'comba'], carga: { series: 2, repeticiones: 15 }, porque: 'Técnica de carrera y tobillos reactivos' },
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo'], min: 8, carga: { series: 2, observaciones: '2 × 3′ · uno o dos toques' }, porque: 'Rondo corto para activar' },
      { parte: 'principal', nucleo: 1, tipo: 'sprint', quiere: ['aceleracion', 'salida', '10 m', '5 m', 'trineo'], evita: ['lanzado', 'repetido', 'rsa', 'cuesta abajo'], carga: { repeticiones: 6, distancia_m: 15, descanso_seg: 90 }, porque: 'Aceleración (primeros 10-15 m)' },
      { parte: 'principal', nucleo: 2, tipo: 'sprint', quiere: ['lanzado', 'maxima', '30 m', 'velocidad maxima'], evita: ['repetido', 'rsa'], carga: { repeticiones: 4, distancia_m: 30, descanso_seg: 150 }, porque: 'Velocidad máxima con descanso completo' },
      { parte: 'principal', nucleo: 3, tipo: 'cambio_direccion', quiere: ['reactiv', '505', 'agilidad', 'senal', 'espejo'], carga: { repeticiones: 6, descanso_seg: 60 }, porque: 'Cambio de dirección y reacción' },
      { parte: 'principal', juego: true, tipo: 'tecnico_tactica', tema: true, quiere: ['finalizacion', 'tiro', 'centro', 'contraataque', 'transicion'], evita: ['rondo', 'posesion'], min: 15,
        carga: { series: 3, observaciones: '3 series · acción rápida y remate en menos de 6″ · descanso completo entre repeticiones' }, porque: 'Velocidad con balón hasta el remate' },
      { parte: 'principal', tipo: 'tecnico_tactica', ssg: true, opcional: true, quiere: ['1 vs 1', '2 vs 2', '3 vs 3', 'duelo'], evita: ['rondo', 'posesion'], min: 8,
        carga: { series: 4, observaciones: SSG('4 × 1′, 2′ de pausa', 'espacio pequeño (≈ 20 × 15 m)', 'a máxima intensidad') }, porque: 'Duelos cortos a máxima intensidad' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 6, carga: { prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }, porque: 'Bajar pulsaciones' }
    ]
  },
  cambio_direccion: {
    idea: 'Día de cambio de dirección: frenar y girar rápido, fuerza de una pierna y duelos.',
    bloques: [
      { parte: 'calentamiento', tipo: 'fuerza', quiere: ['activacion', 'abduccion', 'aductor', 'gluteo medio'], carga: { series: 2, repeticiones: 12, prescripcion_intensidad: 'Activación, sin fatiga' }, porque: 'Activar cadera para los apoyos' },
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo', 'conduccion'], min: 8, carga: { series: 2 }, porque: 'Balón y cambios de ritmo' },
      { parte: 'principal', nucleo: 1, tipo: 'cambio_direccion', quiere: ['505', 'zigzag', 't-test', 'giro'], evita: ['reactiv'], carga: { repeticiones: 6, descanso_seg: 60 }, porque: 'Técnica de frenada y giro' },
      { parte: 'principal', nucleo: 2, tipo: 'cambio_direccion', quiere: ['reactiv', 'senal', 'espejo', 'agilidad'], carga: { repeticiones: 6, descanso_seg: 60 }, porque: 'Cambio de dirección reaccionando (como en el partido)' },
      { parte: 'principal', nucleo: 3, tipo: 'fuerza', quiere: ['bulgara', 'zancada', 'copenhague', 'lateral', 'unilateral'], carga: { series: 3, repeticiones: 6, prescripcion_intensidad: '6 por pierna · RIR 2' }, porque: 'Fuerza de una pierna y aductores para los giros' },
      { parte: 'principal', tipo: 'tecnico_tactica', quiere: ['1 vs 1', 'regate', 'duelo', '2 vs 2'], min: 12, carga: { series: 4, observaciones: SSG('4 × 2′, 1′30″ de pausa', 'carril de 15 × 10 m') }, porque: 'Duelos para usar los cambios de dirección' },
      { parte: 'principal', juego: true, tipo: 'tecnico_tactica', ssg: true, tema: true, quiere: ['4 vs 4', '5 vs 5', 'juego reducido', 'porterias'], evita: ['rondo'], min: 14, carga: { series: 3, observaciones: SSG('3 × 4′, 2′ de pausa', 'espacio pequeño (≈ 35 × 25 m)') }, porque: 'Juego reducido' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 6, carga: { prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }, porque: 'Bajar pulsaciones' }
    ]
  },
  salto: {
    idea: 'Día de saltos (pliometría): pocos saltos y de calidad, buen aterrizaje y descanso completo entre series.',
    bloques: [
      { parte: 'calentamiento', tipo: 'salto', quiere: ['pogo', 'tobillo', 'comba', 'skipping'], carga: { series: 2, repeticiones: 15 }, porque: 'Tobillos y pies reactivos' },
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo'], min: 8, carga: { series: 2, observaciones: '2 × 3′ · uno o dos toques' }, porque: 'Rondo para activar' },
      { parte: 'principal', nucleo: 1, tipo: 'salto', quiere: ['cmj', 'contramovimiento', 'cajon', 'vertical'], evita: ['comba', 'pogo', 'una pierna', 'unipodal'], carga: { series: 4, repeticiones: 5 }, porque: 'Salto vertical máximo' },
      { parte: 'principal', nucleo: 2, tipo: 'salto', quiere: ['horizontal', 'longitud', 'triple', 'zancada', 'bound'], evita: ['comba', 'pogo'], carga: { series: 3, repeticiones: 5 }, porque: 'Salto horizontal (empuje hacia delante, como en el sprint)' },
      { parte: 'principal', nucleo: 3, tipo: 'salto', quiere: ['drop', 'reactiv', 'rebote', 'vallas'], evita: ['comba'], carga: { series: 3, repeticiones: 5 }, porque: 'Saltos reactivos: poco tiempo en el suelo' },
      { parte: 'principal', nucleo: 4, tipo: 'salto', quiere: ['una pierna', 'unipodal', 'lateral'], carga: { series: 3, repeticiones: 4 }, porque: 'Saltos a una pierna (control y prevención)' },
      { parte: 'principal', juego: true, tipo: 'tecnico_tactica', ssg: true, tema: true, quiere: ['juego aereo', 'cabeceo', '3 vs 3', '4 vs 4', 'juego reducido'], evita: ['rondo'], min: 16,
        carga: { series: 4, observaciones: SSG('4 × 3′, 2′ de pausa', 'espacio pequeño (≈ 30 × 20 m)', 'gol de cabeza vale doble') }, porque: 'Juego reducido con duelos y saltos' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 6, carga: { prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }, porque: 'Bajar pulsaciones' }
    ]
  },
  tecnico_tactica: {
    idea: 'Día técnico-táctico: un tema y tres tareas que van de lo sencillo al partido (analítico → situación de juego → global).',
    bloques: [
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo'], min: 10, carga: { series: 2, observaciones: '2 × 4′ · máximo 2 toques' }, porque: 'Rondo de entrada' },
      { parte: 'calentamiento', tipo: 'fuerza', quiere: ['activacion', 'prevencion', 'gluteo', 'abduccion'], evita: ['nordico'], carga: { series: 2, repeticiones: 10, prescripcion_intensidad: 'Activación, sin fatiga' }, porque: 'Activación y prevención' },
      { parte: 'principal', tipo: 'tecnico_tactica', tema: true, quiere: ['rueda', 'pase', 'tecnica', 'oleada', 'combinacion'], evita: ['rondo', 'partido'], min: 12, carga: { series: 1, observaciones: 'Tarea analítica del tema · ritmo alto y corrección de detalles' }, porque: 'Paso 1 · el gesto del tema sin oposición' },
      { parte: 'principal', nucleo: 1, tipo: 'tecnico_tactica', tema: true, quiere: ['vs', 'superioridad', 'comodin'], evita: ['rondo', 'partido', '11 vs'], min: 16, carga: { series: 3, observaciones: SSG('3 × 4′, 1′30″ de pausa', 'espacio medio') }, porque: 'Paso 2 · el tema con oposición, en superioridad' },
      { parte: 'principal', nucleo: 1, tipo: 'tecnico_tactica', tema: true, quiere: ['partido', '7 vs 7', '8 vs 8', 'ataque contra defensa', 'condicionado'], evita: ['rondo'], min: 20, carga: { series: 2, observaciones: SSG('2 × 9′, 2′ de pausa', 'campo grande', 'punto extra si sale lo trabajado') }, porque: 'Paso 3 · el tema dentro del partido' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 7, carga: { prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }, porque: 'Bajar pulsaciones' }
    ]
  },
  activacion: {
    idea: 'Activación prepartido: corta, rápida y sin fatiga; reacción, balón parado y llegar fresco.',
    duracionMax: 60,
    bloques: [
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo'], min: 10, carga: { series: 2, observaciones: '2 × 4′ · un toque, ritmo alto' }, porque: 'Rondo para activar' },
      { parte: 'calentamiento', tipo: 'salto', quiere: ['pogo', 'tobillo', 'skipping'], carga: { series: 2, repeticiones: 10 }, porque: 'Tobillos reactivos' },
      { parte: 'principal', tipo: 'sprint', quiere: ['reaccion', 'senal', 'salida', '5 m', '10 m', 'aceleracion'], evita: ['trineo', 'cuesta', 'repetido', 'rsa', 'lanzado'], carga: { repeticiones: 5, distancia_m: 10, descanso_seg: 90 }, porque: 'Reacción y velocidad corta, sin fatiga' },
      { parte: 'principal', tipo: 'tecnico_tactica', quiere: ['balon parado', 'corner', 'falta', 'saque'], min: 12, carga: { series: 1, observaciones: 'Repasar las jugadas para el partido · intensidad baja' }, porque: 'Balón parado para el partido' },
      { parte: 'principal', tipo: 'tecnico_tactica', quiere: ['posesion', 'rondo', 'juego de posicion'], evita: ['3 vs 3', '1 vs 1'], min: 10, carga: { series: 2, observaciones: SSG('2 × 4′, 2′ de pausa', 'espacio medio', 'pocos contactos') }, porque: 'Ritmo con balón sin cansarse' },
      { parte: 'principal', tipo: 'tecnico_tactica', quiere: ['finalizacion', 'tiro', 'remate'], min: 8, carga: { series: 1, observaciones: 'Pocos remates por jugador, con calidad' }, porque: 'Acabar con confianza de cara a gol' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 5, carga: { prescripcion_intensidad: 'Suave + estiramientos' }, porque: 'Cerrar sin fatiga' }
    ]
  },
  recuperacion: {
    idea: 'Recuperación: poco volumen, nada de intensidad alta; movilidad, balón suave y prevención.',
    duracionMax: 60,
    bloques: [
      { parte: 'calentamiento', tipo: 'tecnico_tactica', quiere: ['rondo'], evita: ['presion'], min: 10, carga: { series: 2, observaciones: 'Ritmo bajo · sin presión intensa' }, porque: 'Rondo suave' },
      { parte: 'principal', tipo: 'fuerza', quiere: ['dead bug', 'bird dog', 'plancha'], evita: ['rueda', 'copenhague', 'toques'], carga: { series: 2, prescripcion_intensidad: '2 × 30″ · controlado' }, porque: 'Tronco y movilidad' },
      { parte: 'principal', tipo: 'fuerza', quiere: ['copenhague', 'abduccion', 'gemelo', 'tibial'], evita: ['nordico', 'peso muerto', 'sentadilla'], carga: { series: 2, repeticiones: 10, prescripcion_intensidad: 'Suave, prevención' }, porque: 'Prevención sin fatiga' },
      { parte: 'principal', tipo: 'tecnico_tactica', quiere: ['pase', 'control', 'tecnica', 'rueda'], evita: ['presion', 'vs', 'partido'], min: 15, carga: { series: 2, observaciones: 'Técnica a ritmo suave' }, porque: 'Balón sin intensidad' },
      { parte: 'vuelta_calma', tipo: 'resistencia', quiere: ['regenerativ'], min: 12, carga: { prescripcion_intensidad: '60-70 % FCmáx' }, porque: 'Carrera regenerativa' }
    ]
  }
};

// Varios objetivos a la vez (p. ej. fuerza + velocidad o táctica + saltos): se juntan los
// bloques clave de cada plantilla en orden de fatiga (primero lo rápido y explosivo, después
// la fuerza, luego la táctica y al final la resistencia) y se cierra con un juego con balón.
const ORDEN_FATIGA = ['velocidad', 'cambio_direccion', 'salto', 'fuerza', 'fuerza_superior', 'tecnico_tactica', 'resistencia'];
function combinarPlantillas(objs) {
  const ord = [...objs].sort((a, b) => ORDEN_FATIGA.indexOf(a) - ORDEN_FATIGA.indexOf(b));
  const limite = ord.length >= 3 ? 1 : 2;   // bloques clave de cada objetivo
  const bloques = [...PLANTILLAS[ord[0]].bloques.filter((b) => b.parte === 'calentamiento')];
  for (const o of ord) {
    const lim = o === 'tecnico_tactica' ? 2 : limite;
    bloques.push(...PLANTILLAS[o].bloques.filter((b) => b.parte === 'principal' && b.nucleo && b.nucleo <= lim)
      .sort((a, b) => a.nucleo - b.nucleo).slice(0, lim).map((b) => ({ ...b })));
  }
  if (!ord.includes('tecnico_tactica')) {
    const conJuego = [...ord].reverse().find((o) => PLANTILLAS[o].bloques.some((b) => b.juego));
    const juego = PLANTILLAS[conJuego ?? 'fuerza'].bloques.find((b) => b.juego);
    if (juego) bloques.push({ ...juego });
  }
  bloques.push({ ...PLANTILLAS[ord[ord.length - 1]].bloques.find((b) => b.parte === 'vuelta_calma') });
  const nombres = ord.map((o) => NOMBRE_OBJETIVO[o].toLowerCase());
  return {
    idea: `Sesión combinada de ${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}. Va en orden de fatiga: primero lo rápido y explosivo, sin cansancio, después la fuerza y al final lo más largo; se cierra con un juego con balón.`,
    bloques, orden: ord
  };
}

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

// Lo que la app aprende de ti (en este navegador): ejercicios que quitas de las propuestas
const claveRechazos = () => 'futtest-rechazos:' + (estado.usuario?.id ?? '');
function rechazos() { try { return JSON.parse(localStorage.getItem(claveRechazos()) ?? '{}'); } catch { return {}; } }
function anotarRechazo(nombre) {
  try { const r = rechazos(); r[nombre] = (r[nombre] ?? 0) + 1; localStorage.setItem(claveRechazos(), JSON.stringify(r)); } catch { /* sin almacenamiento */ }
}

// ¿El texto tiene esta palabra (o algo que EMPIEZA por ella)? (27/12/2026)
// Antes se buscaba en cualquier sitio y «tibial» salía en «isquiotibiales» o «lateral» en «unilateral».
// Ahora tiene que empezar palabra: «reactiv» sigue valiendo para «reactivo» y «reactividad».
const _regPalabra = new Map();
function contienePalabra(txt, p) {
  if (!p) return false;
  let r = _regPalabra.get(p);
  if (!r) { r = new RegExp('(^|[^a-z0-9])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); _regPalabra.set(p, r); }
  return r.test(txt);
}

// Elige n ejercicios de un tipo. "quiere" y "evita": palabras del nombre, etiquetas u orientación.
// orientacion: solo técnica-táctica de esa orientación (tecnica / tactica / mixta), si se conoce.
// uso: para qué tiene que servir (usos-ejercicio.js). Si el ejercicio tiene usos conocidos, manda el uso;
// si no (ejercicio nuevo sin etiqueta «uso:»), se miran las palabras como antes.
function elegirEjercicios(ctx, prop, tipo, n, { quiere = [], evita = [], necesarias = false, soloQuiere = false, tema = null, excluir = [], conNecesidad = true, orientacion = null, uso = null, soloTema = false, jugadoresEntre = null } = {}) {
  const usosPedidos = uso ? [].concat(uso) : [];
  const conocidos = (nombre) => (usosPedidos.length && typeof usosDe === 'function' ? usosDe(tipo, nombre) : null);
  const encajaUso = (nombre) => { const u = conocidos(nombre); return u ? usosPedidos.some((x) => u.includes(x)) : null; };
  const ya = new Set([...prop.tareas.map((t) => t.nombre_tarea), ...excluir]);
  const norm = (l) => l.map(normalizar);
  const q = norm(quiere), ev = norm(evita), tem = tema ? norm(TEMAS_TACTICOS[tema]?.palabras ?? []) : [];
  const rech = ctx.rechazos ?? {};
  const lista = [...(estado.catalogo[tipo] ?? [])].filter((nombre) => {
    if (ya.has(nombre) || prefDe(tipo, nombre).oculta) return false;
    const txt = textoTarea(tipo, nombre);
    const porUso = encajaUso(nombre);   // true / false / null (no se sabe)
    if (porUso === null && ev.some((p) => contienePalabra(txt, p))) return false;
    if (soloQuiere && porUso === false) return false;
    if (soloQuiere && porUso === null && q.length && !q.some((p) => contienePalabra(txt, p))) return false;
    if (orientacion) { const o = estado.infoTarea?.get(tipo + '|' + nombre)?.orientacion; if (o && o !== orientacion && o !== 'mixta') return false; }
    if (typeof materialDisponible === 'function' && !materialDisponible(tipo, nombre)) return false;   // material del club
    if (soloTema && tem.length && !tem.some((p) => contienePalabra(txt, p))) return false;   // solo del tema del día
    if (jugadoresEntre && typeof jugadoresDelEjercicio === 'function') {   // formato del día (nº de jugadores)
      const nj = jugadoresDelEjercicio(nombre);
      if (nj != null && (nj < jugadoresEntre[0] || nj > jugadoresEntre[1])) return false;
    }
    return true;
  });
  const puntua = (nombre) => {
    const txt = textoTarea(tipo, nombre);
    const nec = conNecesidad ? ctx.necesidad.get(nombre)?.puntos ?? 0 : 0;
    const porUso = encajaUso(nombre);
    const aciertos = porUso === true ? 3 : porUso === false ? 0 : q.filter((p) => contienePalabra(txt, p)).length;
    return nec * 3 +
      (aciertos ? 3 + Math.min(aciertos - 1, 2) * 0.5 : 0) +
      (tem.some((p) => contienePalabra(txt, p)) ? 2 : 0) +
      (prefDe(tipo, nombre).favorita ? 2 : 0) +
      Math.min(ctx.usados?.get(nombre) ?? 0, 4) * 0.25 -
      Math.min(rech[nombre] ?? 0, 3) * 1.5 -
      (ctx.recientes.has(nombre) ? 2.5 : 0) +
      azar(prop.semilla, nombre) * 1.2;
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
  if (out.tipo === 'tecnico_tactica' && out.series > 1 && factor < 0.9) out.series = Math.max(1, Math.round(out.series * factor));
  return out;
}

function anadir(prop, tipo, nombre, parte, porque, ctx, carga = null) {
  if (!nombre) return null;
  // Carga: la del bloque de la plantilla; si no tiene, la del plan individual o la de partida
  const plan = !carga && parte === 'principal' && EJERCICIOS_PLAN[nombre]?.[0] === tipo ? EJERCICIOS_PLAN[nombre][1](1) : null;
  let t = { tipo, nombre_tarea: nombre, parte, ...valoresPorDefecto(tipo, nombre, parte), ...(plan ?? {}), ...(carga ?? {}) };
  if (tipo !== 'tecnico_tactica') delete t.observaciones;
  t = ajustarCarga(t, parte === 'principal' ? prop.factor : 1);
  const nec = ctx.necesidad.get(nombre);
  t._para = nec && nec.puntos > 0 ? [...nec.motivos].sort((a, b) => b[1].size - a[1].size)[0] : null;   // [motivo, Set dni]
  t._porque = porque;
  prop.tareas.push(t);
  return t;
}

// Objetivo del día según el calendario (periodización táctica) o la necesidad
function objetivoDelDia(ctx, objetivo, semilla) {
  const md = ctx.diasAlPartido, mdMas = ctx.diasDesdePartido;
  if (Array.isArray(objetivo)) objetivo = objetivo.length === 0 ? 'auto' : objetivo.length === 1 ? objetivo[0] : objetivo;
  if (md === 0 || md === 1) return objetivo === 'recuperacion' ? objetivo : 'activacion';
  if (Array.isArray(objetivo)) return objetivo;
  if (objetivo !== 'auto') return objetivo;
  if (mdMas === 1) return 'recuperacion';   // solo el día después del partido (27/12/2026)
  const porCalendario = md === 2 ? 'velocidad' : md === 3 ? 'resistencia' : md === 4 || md === 5 ? 'fuerza' : null;
  // Necesidad de los test: el grupo de tipos con más puntos
  const puntos = {};
  for (const [e, n] of ctx.necesidad) {
    const tipo = tipoDeEjercicio(e);
    const grupo = Object.entries(TIPOS_OBJETIVO).find(([, ts]) => ts.includes(tipo))?.[0];
    if (grupo && n.puntos > 0) puntos[grupo] = (puntos[grupo] ?? 0) + n.puntos;
  }
  const orden = Object.entries(puntos).sort((a, b) => b[1] - a[1]).map(([g]) => g);
  const opciones = [...new Set([porCalendario, ...orden, 'tecnico_tactica'].filter(Boolean))];
  // «Otra propuesta» prueba la siguiente opción; el día antes del partido nunca resistencia
  let obj = opciones[semilla % Math.min(opciones.length, 3)];
  if (md === 2 && (obj === 'resistencia' || obj === 'fuerza')) obj = 'velocidad';
  return obj;
}

function proponerSesion(ctx, { objetivo = 'auto', duracion = 75, semilla = 0, peticion = '' } = {}) {
  const prop = { tareas: [], avisos: [], resumen: [], semilla, duracion, factor: 1 };

  // --- Reglas fijas (calendario, carga, wellness, lesiones) ---
  const md = ctx.diasAlPartido, mdMas = ctx.diasDesdePartido;
  if (md === 0) prop.avisos.push({ nivel: 'alto', texto: 'Ese día hay partido: la propuesta es solo una activación.' });
  if (md === 1) { prop.factor = Math.min(prop.factor, 0.7); prop.avisos.push({ nivel: 'medio', texto: 'Mañana hay partido: sesión corta, sin fuerza pesada ni resistencia larga.' }); }
  else if (md === 2) { prop.factor = Math.min(prop.factor, 0.9); prop.avisos.push({ nivel: 'medio', texto: 'Partido en 2 días: calidad y velocidad, sin mucho volumen.' }); }
  if (mdMas === 1) { prop.factor = Math.min(prop.factor, 0.7); prop.avisos.push({ nivel: 'medio', texto: 'Ayer hubo partido: toca recuperar.' }); }
  if (ctx.acwrMedio != null && ctx.acwrMedio > UMBRALES_TEST.acwrAlto) { prop.factor = Math.min(prop.factor, 0.7); prop.avisos.push({ nivel: 'alto', texto: `Carga del equipo muy alta (A:C ${ctx.acwrMedio.toFixed(2).replace('.', ',')}): se baja el volumen.` }); }
  else if (ctx.acwrMedio != null && ctx.acwrMedio > UMBRALES_TEST.acwrVigilar) { prop.factor = Math.min(prop.factor, 0.85); prop.avisos.push({ nivel: 'medio', texto: `Carga subiendo (A:C ${ctx.acwrMedio.toFixed(2).replace('.', ',')}): no se sube más.` }); }
  if (ctx.disponibles.length && ctx.wellnessMal.length / ctx.disponibles.length >= 0.3) {
    prop.factor = Math.min(prop.factor, 0.8);
    prop.avisos.push({ nivel: 'medio', texto: `${ctx.wellnessMal.length} de ${ctx.disponibles.length} con el wellness mal hoy: menos volumen.` });
  } else if (ctx.wellnessMal.length) {
    const nombres = ctx.wellnessMal.map((j) => j.nombre_apellidos.split(' ')[0]).join(', ');
    prop.avisos.push({ nivel: 'info', texto: `Wellness mal hoy: ${nombres}. Vigílalos o bájales la carga.` });
  }
  if (ctx.lesionados.length) prop.avisos.push({ nivel: 'info', texto: `${ctx.lesionados.length === 1 ? '1 lesionado' : ctx.lesionados.length + ' lesionados'}: hacen su readaptación, no esta sesión.` });
  if (!ctx.hayTest) prop.avisos.push({ nivel: 'info', texto: 'No hay test de estos jugadores: la propuesta sigue la plantilla del día, sin ajustar a nadie.' });

  // --- Objetivo y plantilla ---
  const elegido = objetivoDelDia(ctx, objetivo, semilla);
  const combinada = Array.isArray(elegido);
  const plantilla = combinada ? combinarPlantillas(elegido) : PLANTILLAS[elegido] ?? PLANTILLAS.tecnico_tactica;
  const obj = combinada ? (elegido.includes('tecnico_tactica') ? 'tecnico_tactica' : plantilla.orden[0]) : elegido;
  prop.objetivo = obj;
  prop.objetivos = combinada ? plantilla.orden : [obj];
  prop.nombreObjetivo = prop.objetivos.map((o) => NOMBRE_OBJETIVO[o]).join(' + ');
  if (Array.isArray(objetivo) && objetivo.length > 1 && !combinada) prop.avisos.push({ nivel: 'medio', texto: 'Por la cercanía del partido se propone una activación en vez de lo que marcaste.' });
  prop.idea = plantilla.idea;
  const D = Math.max(40, Math.min(plantilla.duracionMax ?? 120, duracion));
  prop.duracion = D;

  // Tema táctico: el que se pida («posesión», «transiciones»…) o el del día
  const pet = normalizar(peticion ?? '');
  const temaPedido = Object.entries(TEMAS_TACTICOS).find(([, t]) => t.palabras.some((p) => pet.includes(p)))?.[0];
  const temas = TEMAS_DIA[obj] ?? ['posesion'];
  prop.tema = temaPedido ?? temas[semilla % temas.length];

  // Petición sencilla sin IA: «más balón», «sin fuerza», «sin gimnasio»…
  const sinTipo = new Set();
  if (/sin (fuerza|gimnasio|pesas)|quita(r)? (la )?fuerza/.test(pet)) sinTipo.add('fuerza');
  if (/sin (saltos|salto)/.test(pet)) sinTipo.add('salto');
  if (/sin (sprint|carrera)/.test(pet)) sinTipo.add('sprint');
  const masBalon = /mas balon|con balon|balon/.test(pet);

  // --- Bloques ---
  let bloques = plantilla.bloques.filter((b) => !sinTipo.has(b.tipo));
  if (masBalon) bloques = bloques.filter((b) => !(b.tipo === 'resistencia' && b.parte === 'principal'));
  const minutosBloque = (b) => b.min ?? minutosEstimados({ tipo: b.tipo, ...b.carga });
  // Quitar opcionales si no caben; después repartir el tiempo que sobre/falte en las tareas con balón
  let total = bloques.reduce((a, b) => a + minutosBloque(b), 0);
  if (total > D) bloques = bloques.filter((b) => !b.opcional);
  total = bloques.reduce((a, b) => a + minutosBloque(b), 0);
  const ajustables = bloques.filter((b) => b.min && b.parte === 'principal' && b.tipo === 'tecnico_tactica');
  const sumaAjustable = ajustables.reduce((a, b) => a + b.min, 0);
  const escala = sumaAjustable ? Math.max(0.5, Math.min(1.3, (sumaAjustable + (D - total)) / sumaAjustable)) : 1;
  // Si aun así sobra tiempo, se añade otra tarea con balón (no se estiran los juegos de más)
  let sobra = D - (total + sumaAjustable * (escala - 1));
  const iCalma = bloques.findIndex((b) => b.parte === 'vuelta_calma');
  for (let k = 0; sobra >= 10 && k < 2; k++) {
    const min = Math.min(20, Math.round(sobra));
    const extra = { parte: 'principal', tipo: 'tecnico_tactica', tema: true, min,
      quiere: k === 0 ? ['finalizacion', 'tiro', 'remate', 'centro'] : ['posesion', 'juego de posicion', 'rondo'], evita: ['calentamiento'],
      carga: { series: 2, observaciones: `2 × ${Math.round(min / 2 - 1)}′, 1′ de pausa · tema del día` }, porque: k === 0 ? 'Más balón: llegar al remate' : 'Más balón: conservar y circular' };
    bloques.splice(iCalma < 0 ? bloques.length : iCalma + k, 0, extra);
    sobra -= min;
  }

  for (const b of bloques) {
    // Lo que necesitan los jugadores solo cuenta en la parte principal de los días de trabajo físico
    const conNecesidad = b.parte === 'principal' && !['recuperacion', 'activacion'].includes(obj);
    const opciones = { quiere: b.quiere, evita: b.evita ?? [], tema: b.tema || b.ssg ? prop.tema : null, conNecesidad,
      necesarias: conNecesidad && b.tipo !== 'tecnico_tactica' && ctx.hayTest };
    let elegido = elegirEjercicios(ctx, prop, b.tipo, 1, { ...opciones, soloQuiere: true })[0];
    if (!elegido) elegido = elegirEjercicios(ctx, prop, b.tipo, 1, { ...opciones, soloQuiere: false })[0];
    if (!elegido) continue;
    const carga = { ...(b.carga ?? {}) };
    if (b.min) carga.tiempo_min = Math.round(ajustables.includes(b) ? b.min * escala : b.min);
    const t = anadir(prop, b.tipo, elegido, b.parte, b.porque, ctx, carga);
    if (t && b.tipo === 'tecnico_tactica' && b.tema && !t.contenido) t.contenido = TEMAS_TACTICOS[prop.tema]?.nombre ?? null;
  }
  if (masBalon) {
    const juego = prop.tareas.filter((t) => t.tipo === 'tecnico_tactica' && t.parte === 'principal').pop();
    if (juego) juego.tiempo_min = Math.round(juego.tiempo_min * 1.25);
  }

  // --- Resumen: los datos que han decidido la propuesta ---
  const nombreCorto = (dni) => (ctx.jugadores.find((j) => j.dni === dni)?.nombre_apellidos ?? '').split(' ')[0];
  if (md != null) prop.resumen.push({ icono: 'ti-ball-football', texto: md === 0 ? 'Día de partido' : `Partido en ${md} ${md === 1 ? 'día' : 'días'} (MD-${md}${ctx.siguiente?.objetivo ? ', ' + ctx.siguiente.objetivo : ''})` });
  if (['fuerza', 'resistencia', 'tecnico_tactica', 'cambio_direccion', 'velocidad'].includes(obj)) prop.resumen.push({ icono: 'ti-route', texto: `Tema táctico: ${TEMAS_TACTICOS[prop.tema]?.nombre}` });
  if (ctx.acwrMedio != null) prop.resumen.push({ icono: 'ti-trending-up', texto: `A:C medio ${ctx.acwrMedio.toFixed(2).replace('.', ',')}` });
  prop.resumen.push({ icono: 'ti-mood-smile', texto: `Wellness mal: ${ctx.wellnessMal.length} de ${ctx.disponibles.length}` });
  const top = [...ctx.necesidad].filter(([, n]) => n.puntos > 0).sort((a, b) => b[1].jugadores.size - a[1].jugadores.size)[0];
  if (top) prop.resumen.push({ icono: 'ti-target-arrow', texto: `Lo que más falta: ${minusculaInicial([...top[1].motivos.keys()][0])} (${top[1].jugadores.size} jug.)` });
  const vistos = new Set();
  for (const e of ctx.estancados) {
    const k = e.dni + '|' + e.test;
    if (vistos.has(k) || vistos.size >= 2) continue;
    vistos.add(k);
    prop.resumen.push({ icono: 'ti-refresh-alert', texto: `${nombreCorto(e.dni)} no mejoró el ${e.test} con ${e.ejercicios.join(', ')}: se cambia el estímulo` });
  }

  prop.explicacion = explicacionAutomatica(ctx, prop);
  prop.duracionReal = Math.round(prop.tareas.reduce((a, t) => a + minutosEstimados(t), 0));
  return prop;
}

// Frase preparada (cuando no hay IA)
function explicacionAutomatica(ctx, prop) {
  let txt = prop.idea ?? `Sesión de ${prop.nombreObjetivo.toLowerCase()}.`;
  if (prop.objetivo === 'activacion') txt += ' El partido está muy cerca.';
  else if (prop.objetivo === 'recuperacion' && ctx.diasDesdePartido === 1) txt += ' Ayer hubo partido.';
  const jugadores = new Set(prop.tareas.filter((t) => t._para).flatMap((t) => [...t._para[1]]));
  if (jugadores.size) txt += ` Los ejercicios físicos se han elegido por lo que más necesitan ${jugadores.size} jugadores según sus test.`;
  if (prop.factor < 1) txt += ` Volumen al ${Math.round(prop.factor * 100)} % por ${prop.avisos.filter((a) => a.nivel !== 'info').map((a) => a.texto.split(':')[0].toLowerCase()).join(' y ')}.`;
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
    candidatos.push(...nombres.slice(0, tipo === 'tecnico_tactica' ? 25 : 10).map((n) => ({ tipo, nombre: n })));
  }
  return {
    peticion_del_entrenador: peticion || null,
    objetivo: prop.nombreObjetivo,
    idea_del_dia: prop.idea,
    tema_tactico: TEMAS_TACTICOS[prop.tema]?.nombre ?? null,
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
    sesion: prop.tareas.map((t) => ({ parte: t.parte, tipo: t.tipo, nombre: t.nombre_tarea, carga: datoCorto(t), consigna: t.observaciones ?? t.prescripcion_intensidad ?? null, para: t._para ? { motivo: t._para[0], jugadores: [...t._para[1]].map(cod) } : null })),
    candidatos
  };
}

// IA apagada por defecto (27/12/2026): Gemini gratis casi siempre está saturado. Con la IA apagada
// no se llama nunca a Gemini, se esconden sus botones (clase «solo-ia») y todo sale del motor.
// Se enciende con el interruptor de «Crear con el motor» (se recuerda en este navegador).
const CLAVE_IA = 'futtest-ia-activa';
function iaActiva() { try { return localStorage.getItem(CLAVE_IA) === '1'; } catch { return false; } }
function ponerIA(si) {
  try { localStorage.setItem(CLAVE_IA, si ? '1' : '0'); } catch { /* sin almacenamiento */ }
  document.body.classList.toggle('ia-apagada', !si);
  const t = $('interruptor-ia'); if (t) t.checked = si;
}
document.body.classList.toggle('ia-apagada', !iaActiva());
$('interruptor-ia')?.addEventListener('change', (e) => {
  ponerIA(e.target.checked);
  avisoFlotante(e.target.checked ? 'IA encendida: saldrán los botones «Mejorar con IA»' : 'IA apagada: todo lo hace el motor');
});
if ($('interruptor-ia')) $('interruptor-ia').checked = iaActiva();

// Pide a la función «ia» que revise la propuesta. Devuelve { ok, motivo }
// Llamada genérica a la función «ia» de Supabase. Devuelve { ok, datos } o { ok: false, motivo }
async function pedirIA(accion, datos, { sinIA = 'esta es la propuesta del motor' } = {}) {
  if (!iaActiva()) return { ok: false, apagada: true, motivo: '' };
  if (!db.functions?.invoke) return { ok: false, motivo: 'La IA no está disponible.' };
  if (usosIAHoy() >= LIMITE_IA_DIA) return { ok: false, motivo: `Has usado la IA ${LIMITE_IA_DIA} veces hoy (límite diario).` };
  let r;
  try {
    // Como mucho 60 s esperando
    const espera = new Promise((ok) => setTimeout(() => ok({ data: { error: 'lento' } }), 60000));
    r = await Promise.race([db.functions.invoke('ia', { body: { accion, datos } }), espera]);
  } catch { return { ok: false, motivo: 'La IA no responde.' }; }
  const d = r?.data;
  if (r?.error || !d) return { ok: false, motivo: 'La IA no responde.' };
  if (d.error === 'sin_clave') return { ok: false, motivo: 'Falta configurar la IA (la llave de Gemini en Supabase).' };
  if (d.error === 'lento') return { ok: false, motivo: `La IA ha tardado demasiado: ${sinIA}.` };
  if (d.error === 'limite') return { ok: false, motivo: 'Gemini ha llegado a su límite gratuito; prueba más tarde.' };
  if (d.error === 'gemini') return { ok: false, motivo: `Gemini está saturado ahora mismo (le pasa a veces a Google): ${sinIA}. Prueba en un rato.` };
  if (d.error) return { ok: false, motivo: 'La IA no ha podido responder.' };
  contarUsoIA();
  return { ok: true, datos: d };
}

async function revisarConIA(ctx, prop, peticion) {
  const r = await pedirIA('revisar_sesion', datosParaIA(ctx, prop, peticion));
  if (!r.ok) return r;
  const d = r.datos;

  // De J7 a nombre
  const nombrePorCodigo = new Map([...ctx.codigo].map(([dni, c]) => [c, (ctx.jugadores.find((j) => j.dni === dni)?.nombre_apellidos ?? c).split(' ')[0]]));
  const traducir = (txt) => String(txt ?? '').replace(/\bJ\d+\+*/g, (c) => nombrePorCodigo.get(c) ?? c);

  // Cambios: solo ejercicios que existen, sin repetir, como mucho 4 (cambiar, quitar o añadir)
  let hechos = 0;
  for (const c of (d.cambios ?? []).slice(0, 4)) {
    const i = c.quitar ? prop.tareas.findIndex((t) => t.nombre_tarea === c.quitar) : -1;
    if (c.quitar && !c.poner) { if (i >= 0) { prop.tareas.splice(i, 1); hechos++; } continue; }
    const tipo = Object.keys(TIPOS_TAREA).includes(c.tipo) ? c.tipo : tipoDeEjercicio(c.poner);
    if (!tipo || !estado.catalogo[tipo]?.has(c.poner) || prop.tareas.some((t) => t.nombre_tarea === c.poner)) continue;
    if (c.quitar && i < 0) continue;
    const vieja = i >= 0 ? prop.tareas[i] : null;
    const parte = vieja?.parte ?? (PARTES_SESION.some(([k]) => k === c.parte) ? c.parte : 'principal');
    let nueva = { tipo, nombre_tarea: c.poner, parte, ...valoresPorDefecto(tipo, c.poner, parte) };
    nueva = ajustarCarga(nueva, parte === 'principal' ? prop.factor : 1);   // las reglas de seguridad, otra vez
    if (vieja?.tiempo_min && nueva.tiempo_min) nueva.tiempo_min = vieja.tiempo_min;
    nueva._porque = traducir(c.motivo) || 'Cambio pedido a la IA';
    nueva._ia = true;
    if (vieja) prop.tareas[i] = nueva;
    else {
      // Se añade al final de su parte
      const ultima = prop.tareas.map((t) => t.parte).lastIndexOf(parte);
      prop.tareas.splice(ultima < 0 ? prop.tareas.length : ultima + 1, 0, nueva);
    }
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
const pr = { objetivos: new Set(['auto']), duracion: 75, semilla: 0, ctx: null, prop: null };

function abrirPropuesta() {
  pr.modo = 'sesion';
  modoPantallaPropuesta();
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
  if (pr.modo === 'semana') {
    pr.modo = 'sesion';
    $('seccion-sesion').hidden = false;
    cargarSesiones();
  } else $('seccion-editor').hidden = false;
  window.scrollTo({ top: 0 });
}

function pintarOpcionesPropuesta() {
  const caja = $('propuesta-objetivos');
  caja.innerHTML = '';
  for (const [c, n, ic] of OBJETIVOS_PROPUESTA) {
    const activo = pr.objetivos.has(c);
    const b = crear('button', 'chip-boton' + (activo ? ' activo' : ''));
    b.type = 'button';
    b.dataset.objetivo = c;
    b.setAttribute('aria-pressed', String(activo));
    b.append(icono(ic), document.createTextNode(' ' + n));
    // Se pueden marcar varios; «Según los test» y «Recuperación» van solos
    b.addEventListener('click', () => {
      const solos = ['auto', 'recuperacion'];
      if (solos.includes(c)) pr.objetivos = new Set([c]);
      else {
        solos.forEach((x) => pr.objetivos.delete(x));
        if (pr.objetivos.has(c)) pr.objetivos.delete(c); else pr.objetivos.add(c);
        if (!pr.objetivos.size) pr.objetivos.add('auto');
      }
      pintarOpcionesPropuesta();
    });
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
    const prop = proponerSegunOpciones(pr.ctx, { objetivo: [...pr.objetivos], duracion: pr.duracion, semilla: pr.semilla, peticion: $('propuesta-peticion').value });   // sesion-bloques.js
    pr.prop = prop;
    // Primero sale la propuesta del motor (al instante) y luego la revisión de la IA (si está encendida)
    $('propuesta-pensando').hidden = true;
    if (!iaActiva()) { prop.iaPensando = false; pintarPropuesta(); return; }
    prop.iaPensando = true;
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
  cab.append(crear('strong', null, p.nombreObjetivo), crear('span', 'suave', ` · ${p.tareas.length} ejercicios · ≈${p.duracionReal}′`));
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
  if (p.conIA && p.cambiosIA) exp.appendChild(crear('p', 'suave', `La IA ha hecho ${p.cambiosIA} ${p.cambiosIA === 1 ? 'cambio' : 'cambios'} por tu petición.`));
  caja.appendChild(exp);

  // Retocar con una frase («quita la fuerza», «más presión tras pérdida»…)
  const retoque = crear('form', 'propuesta-retoque');
  const entrada = crear('input');
  entrada.id = 'propuesta-retoque'; entrada.maxLength = 200;
  entrada.placeholder = 'Pide un cambio: «quita la fuerza», «más finalización», «añade un rondo»…';
  const aplicar = crear('button', 'boton secundario', ' Aplicar');
  aplicar.type = 'submit'; aplicar.prepend(icono('ti-wand'));
  aplicar.disabled = !!p.iaPensando;
  retoque.append(entrada, aplicar);
  retoque.addEventListener('submit', (e) => { e.preventDefault(); retocarPropuesta(entrada.value); });
  caja.appendChild(retoque);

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
      // Consigna del ejercicio (formato, espacio y reglas) si la tiene
      const consigna = t.observaciones ?? (t.prescripcion_intensidad && !/^(progresivo|60-70 % fcm)/i.test(t.prescripcion_intensidad) ? t.prescripcion_intensidad : null);
      if (consigna) textos.appendChild(crear('p', 'propuesta-consigna', consigna));
      const acciones = crear('div', 'propuesta-mini-acciones');
      const cambiar = crear('button', 'enlace-texto', ' Cambiar');
      cambiar.type = 'button'; cambiar.prepend(icono('ti-refresh'));
      cambiar.title = 'Poner otro ejercicio parecido (la app recuerda que este no te convence)';
      cambiar.addEventListener('click', () => cambiarEjercicio(t, true));
      const quitar = crear('button', 'enlace-texto', ' Quitar');
      quitar.type = 'button'; quitar.prepend(icono('ti-x'));
      quitar.addEventListener('click', () => cambiarEjercicio(t, false));
      acciones.append(cambiar, quitar);
      textos.appendChild(acciones);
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

// Retocar la propuesta con una frase: la IA si está; si no, reglas sencillas
async function retocarPropuesta(frase) {
  frase = String(frase ?? '').trim();
  if (!frase || !pr.prop) return;
  const p = pr.prop;
  p.iaPensando = true; p.motivoSinIA = null;
  pintarPropuesta();
  const ia = await revisarConIA(pr.ctx, p, frase);
  p.iaPensando = false;
  if (!ia.ok) {
    const n = retoqueLocal(p, frase);
    p.motivoSinIA = n ? `Cambio hecho por la app (${n === 1 ? '1 cambio' : n + ' cambios'}). ${ia.motivo}`.trim() : `No he sabido hacer ese cambio. Prueba con «quita la fuerza», «más finalización», «añade un rondo» o «más corta». ${ia.motivo}`.trim();
  }
  p.duracionReal = Math.round(p.tareas.reduce((a, x) => a + minutosEstimados(x), 0));
  if (pr.prop === p) pintarPropuesta();
}

const PALABRAS_RETOQUE = {
  fuerza: ['fuerza', 'gimnasio', 'pesas'], salto: ['salto', 'pliometria'], sprint: ['sprint', 'velocidad', 'aceleracion'],
  cambio_direccion: ['cambio de direccion', 'cambios de direccion', 'giros', 'agilidad'], resistencia: ['resistencia', 'intermitente'],
  tecnico_tactica: ['balon', 'tactica', 'tecnica', 'juego', 'rondo', 'posesion', 'finalizacion', 'presion', 'transicion', 'centro', 'tiro']
};
function retoqueLocal(p, frase) {
  const f = normalizar(frase);
  const quitar = /\b(quita|quitar|sin|elimina|eliminar|menos|fuera)\b/.test(f);
  const quiereAnadir = !quitar || /\b(mas|anade|anadir|pon|poner|mete|meter|incluye)\b/.test(f);
  let n = 0;
  if (/mas corta|mas corto|menos tiempo/.test(f)) { p.tareas.forEach((t) => { if (t.tipo === 'tecnico_tactica' && t.parte === 'principal' && t.tiempo_min) t.tiempo_min = Math.round(t.tiempo_min * 0.8); }); return 1; }
  if (/mas larga|mas largo|mas tiempo/.test(f)) { p.tareas.forEach((t) => { if (t.tipo === 'tecnico_tactica' && t.parte === 'principal' && t.tiempo_min) t.tiempo_min = Math.round(t.tiempo_min * 1.2); }); return 1; }
  const palabras = f.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !['quita', 'quitar', 'elimina', 'anade', 'anadir', 'poner', 'mete', 'meter', 'incluye', 'menos', 'algo', 'otro', 'otra', 'ejercicio', 'sesion'].includes(w));
  for (const [tipo, claves] of Object.entries(PALABRAS_RETOQUE)) {
    const clave = claves.find((c) => f.includes(c));
    if (!clave) continue;
    if (quitar) {
      const antes = p.tareas.length;
      const general = tipo !== 'tecnico_tactica' || ['balon', 'tactica', 'tecnica', 'juego'].includes(clave);
      p.tareas = p.tareas.filter((t) => !(t.parte === 'principal' && (general ? t.tipo === tipo : t.tipo === tipo && textoTarea(tipo, t.nombre_tarea).includes(clave))));
      n += antes - p.tareas.length;
    } else if (quiereAnadir) {
      const nombre = elegirEjercicios(pr.ctx, p, tipo, 1, { quiere: [clave, ...palabras], tema: tipo === 'tecnico_tactica' ? p.tema : null, soloQuiere: true })[0];
      if (nombre) {
        const nuevo = anadir(p, tipo, nombre, 'principal', `Añadido por tu petición («${frase}»)`, pr.ctx);
        if (nuevo) {
          p.tareas.pop();
          const ultima = p.tareas.map((t) => t.parte).lastIndexOf('principal');
          p.tareas.splice(ultima + 1, 0, nuevo);
          n++;
        }
      }
    }
  }
  if (!n && palabras.length) {
    // Un ejercicio concreto por su nombre
    if (quitar) {
      const antes = p.tareas.length;
      p.tareas = p.tareas.filter((t) => !palabras.every((w) => normalizar(t.nombre_tarea).includes(w)));
      n += antes - p.tareas.length;
    } else {
      for (const tipo of Object.keys(TIPOS_TAREA)) {
        const nombre = [...(estado.catalogo[tipo] ?? [])].find((x) => palabras.every((w) => textoTarea(tipo, x).includes(w)));
        if (nombre && !p.tareas.some((t) => t.nombre_tarea === nombre)) { if (anadir(p, tipo, nombre, 'principal', `Añadido por tu petición («${frase}»)`, pr.ctx)) n++; break; }
      }
    }
  }
  return n;
}

// Cambiar o quitar un ejercicio de la propuesta. La app lo apunta para no volver
// a proponértelo tanto (aprende de lo que quitas)
function cambiarEjercicio(t, poner) {
  const p = pr.prop;
  anotarRechazo(t.nombre_tarea);
  pr.ctx.rechazos = rechazos();
  const i = p.tareas.indexOf(t);
  if (i < 0) return;
  if (poner) {
    const palabras = textoTarea(t.tipo, t.nombre_tarea).split(' ').filter((x) => x.length > 4).slice(0, 6);
    const otro = elegirEjercicios(pr.ctx, p, t.tipo, 1, { quiere: palabras, excluir: [t.nombre_tarea], tema: t.tipo === 'tecnico_tactica' ? p.tema : null })[0];
    if (otro) {
      const carga = {};
      for (const k of ['series', 'repeticiones', 'tiempo_min', 'distancia_m', 'descanso_seg', 'prescripcion_intensidad', 'observaciones']) if (t[k] != null) carga[k] = t[k];
      const antes = p.tareas.length;
      const nuevo = anadir(p, t.tipo, otro, t.parte, t._porque, pr.ctx, carga);
      if (p.tareas.length > antes) { p.tareas.pop(); p.tareas[i] = nuevo; }
    }
  } else p.tareas.splice(i, 1);
  p.duracionReal = Math.round(p.tareas.reduce((a, x) => a + minutosEstimados(x), 0));
  const y = window.scrollY;
  pintarPropuesta();
  window.scrollTo({ top: y });
}

// «Sprint 10 m…» → «sprint 10 m…», pero «CMJ…» se queda igual
const minusculaInicial = (txt) => /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(txt) ? txt.charAt(0).toLowerCase() + txt.slice(1) : txt;

function usarPropuesta() {
  const ed = estado.editor;
  const p = pr.prop;
  ed.tareas = tareasLimpias(p);
  const form = $('form-sesion');
  if (!form.elements.objetivo.value.trim()) form.elements.objetivo.value = p.nombreObjetivo;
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


// ---------------------------------------------------------------------
// 5. PROPONER LA SEMANA (22/12/2026)
// ---------------------------------------------------------------------
// Desde Sesiones → Programar. Se eligen los días de entreno y la app propone una
// sesión para cada uno según los días que faltan para el partido (fuerza → resistencia
// → velocidad → activación; recuperación tras el partido), sin repetir ejercicios en la
// semana. Cada día se puede cambiar o abrir en el editor; «Guardar la semana» las crea todas.
const LETRAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const sem = { inicio: null, dias: new Set(), duracion: 75, plan: null, semillas: {}, partidoDia: null, focos: new Map(), enfoque: 'equilibrada', texto: '' };

// Qué puede tocar cada día (27/12/2026). «auto» = el motor lo decide con los mínimos de la semana.
const FOCOS_DIA = [
  ['auto', 'Automático'], ['fuerza', 'Fuerza (tren inferior)'], ['fuerza_superior', 'Fuerza (tren superior y core)'],
  ['fuerza+velocidad', 'Fuerza + velocidad'], ['velocidad', 'Velocidad'], ['cambio_direccion', 'Cambio de dirección'],
  ['salto', 'Saltos'], ['resistencia', 'Resistencia'], ['fuerza+resistencia', 'Fuerza + resistencia'],
  ['tecnico_tactica', 'Técnica y táctica'], ['tecnico_tactica+salto', 'Táctica + saltos'],
  ['recuperacion', 'Recuperación'], ['activacion', 'Activación']
];
const NOMBRE_FOCO = Object.fromEntries(FOCOS_DIA);
// Objetivos sueltos que se pueden juntar en un mismo día (27/12/2026): un día puede tener varios,
// p. ej. saltos + tren superior + táctica. Recuperación y activación van solas. Máximo 3 por día.
const OBJETIVOS_DIA = [
  ['fuerza', 'Fuerza tren inferior', 'ti-barbell'], ['fuerza_superior', 'Tren superior y core', 'ti-stretching'],
  ['velocidad', 'Velocidad', 'ti-bolt'], ['cambio_direccion', 'Cambio de dirección', 'ti-arrows-shuffle'],
  ['salto', 'Saltos', 'ti-jump-rope'], ['resistencia', 'Resistencia', 'ti-heartbeat'],
  ['tecnico_tactica', 'Técnica y táctica', 'ti-ball-football'],
  ['recuperacion', 'Recuperación', 'ti-zzz'], ['activacion', 'Activación', 'ti-flame']
];
const SOLOS_DIA = ['recuperacion', 'activacion'];
const MAX_OBJETIVOS_DIA = 3;
// Une objetivos en el orden de fatiga (velocidad antes que fuerza, resistencia al final)
function unirFocos(lista) {
  const u = [...new Set(lista)].filter((o) => OBJETIVOS_DIA.some(([v]) => v === o));
  const solo = u.find((o) => SOLOS_DIA.includes(o));
  if (solo) return solo;
  return u.sort((a, b) => ORDEN_FATIGA.indexOf(a) - ORDEN_FATIGA.indexOf(b)).join('+');
}
const objetivosDeFoco = (foco) => String(foco ?? '').split('+').filter(Boolean);
function nombreFoco(foco) {
  if (NOMBRE_FOCO[foco] && foco !== 'auto') return NOMBRE_FOCO[foco];
  const n = objetivosDeFoco(foco).map((o) => OBJETIVOS_DIA.find(([v]) => v === o)?.[1] ?? o);
  return n.length ? n.join(' + ') : 'Automático';
}
// Chips para elegir uno o varios objetivos de un día. conAuto: añade «Automático» (sin objetivos = lo decide el motor)
function selectorObjetivosDia(foco, alCambiar, { conAuto = false } = {}) {
  const caja = crear('div', 'propuesta-chips objetivos-dia');
  const marcados = new Set(foco && foco !== 'auto' ? objetivosDeFoco(foco) : []);
  const pintar = () => {
    caja.innerHTML = '';
    if (conAuto) {
      const a = crear('button', 'chip-boton mini' + (marcados.size ? '' : ' activo'), 'Automático');
      a.type = 'button'; a.dataset.objetivo = 'auto'; a.setAttribute('aria-pressed', String(!marcados.size));
      a.addEventListener('click', () => { marcados.clear(); pintar(); alCambiar(null); });
      caja.appendChild(a);
    }
    for (const [v, t, ic] of OBJETIVOS_DIA) {
      const on = marcados.has(v);
      const b = crear('button', 'chip-boton mini' + (on ? ' activo' : ''), ' ' + t);
      b.type = 'button'; b.dataset.objetivo = v; b.setAttribute('aria-pressed', String(on)); b.prepend(icono(ic));
      b.addEventListener('click', () => {
        if (on) { marcados.delete(v); if (!marcados.size && !conAuto) marcados.add(v); }
        else if (SOLOS_DIA.includes(v)) { marcados.clear(); marcados.add(v); }
        else {
          SOLOS_DIA.forEach((x) => marcados.delete(x));
          if (marcados.size >= MAX_OBJETIVOS_DIA) return avisoFlotante(`Como mucho ${MAX_OBJETIVOS_DIA} objetivos en un día: quita uno antes.`);
          marcados.add(v);
        }
        pintar();
        alCambiar(marcados.size ? unirFocos([...marcados]) : null);
      });
      caja.appendChild(b);
    }
  };
  pintar();
  return caja;
}
// Reparto automático según cuántos días de trabajo hay (sin contar el día después ni el día antes del partido).
// Garantiza cada semana al menos 2 estímulos de fuerza (uno puede ser preventivo), velocidad, resistencia y balón.
const REPARTO_SEMANA = {
  1: ['fuerza+velocidad'],
  2: ['fuerza+resistencia', 'velocidad'],
  3: ['fuerza', 'resistencia', 'velocidad'],
  4: ['fuerza', 'resistencia', 'tecnico_tactica+salto', 'velocidad'],
  5: ['fuerza', 'resistencia', 'tecnico_tactica', 'fuerza_superior', 'velocidad'],
  6: ['fuerza', 'resistencia', 'tecnico_tactica', 'cambio_direccion', 'fuerza_superior', 'velocidad']
};
const ENFOQUES_SEMANA = [['equilibrada', 'Equilibrada'], ['fisico', 'Más físico'], ['tactico', 'Más táctico']];

// Entiende frases como «lunes fuerza tren inferior, miércoles velocidad, viernes táctica»
// o «día 1 fuerza, día 2 velocidad». Devuelve Map(índice de día de la semana o 'n1'… -> foco)
const DIAS_TEXTO = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
function focoDeTexto(t) {
  const x = normalizar(t);
  const tiene = (...p) => p.some((w) => x.includes(w));
  if (tiene('recuper', 'regenera')) return 'recuperacion';
  if (tiene('activacion', 'prepartido')) return 'activacion';
  // Puede haber varios objetivos en el mismo día: «saltos, tren superior y táctica»
  const sup = tiene('superior', 'brazos', 'core', 'tronco');
  const inf = tiene('inferior', 'piernas');
  const fuerza = tiene('fuerza', 'gimnasio', 'pesas');
  const atomos = [];
  if (tiene('velocidad', 'sprint')) atomos.push('velocidad');
  if (tiene('cambio de direccion', 'agilidad')) atomos.push('cambio_direccion');
  if (tiene('salto', 'pliometr')) atomos.push('salto');
  if (inf || (fuerza && !sup)) atomos.push('fuerza');
  if (sup) atomos.push('fuerza_superior');
  if (tiene('tactic', 'tecnic', 'balon', 'posicional', 'presion', 'posesion')) atomos.push('tecnico_tactica');
  if (tiene('resistencia', 'aerobic', 'intermitente')) atomos.push('resistencia');
  return atomos.length ? unirFocos(atomos) : null;
}
function focosDeTexto(texto) {
  // Se corta por días (no por comas), para que «martes saltos, tren superior y táctica» sea un solo día
  const out = new Map();
  const n = normalizar(String(texto ?? ''));
  const marca = /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b|\bdia\s*(\d)\b|\b(primer|segundo|tercer|cuarto|quinto|sexto)\s+dia\b/g;
  const marcas = [...n.matchAll(marca)];
  marcas.forEach((m, i) => {
    const trozo = n.slice(m.index + m[0].length, i + 1 < marcas.length ? marcas[i + 1].index : n.length);
    const foco = focoDeTexto(trozo);
    if (!foco) return;
    if (m[1]) out.set(DIAS_TEXTO.indexOf(m[1]), foco);
    else out.set('n' + (m[2] ? Number(m[2]) : ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto'].indexOf(m[3]) + 1), foco);
  });
  return out;
}

// Estructura de bloques de un foco (sesion-bloques.js)
function estructuraDeFoco(foco, duracion) {
  // Activación y recuperación son cortas: como mucho 60′ aunque la sesión sea más larga
  if (['activacion', 'recuperacion'].includes(foco)) duracion = Math.min(duracion, 60);
  return estructuraPara(objetivosDeFoco(foco), duracion);
}
// Mínimos de la semana: si un día de trabajo no lleva fuerza de piernas, lleva fuerza preventiva (nórdico y Copenhague);
// con «Más físico» se añade también un bloque físico; con «Más táctico», más tiempo de balón
function completarEstructura(bloques, foco, enfoque, duracion, md) {
  let b = bloques.map((x) => ({ ...x }));
  const trabajo = !['recuperacion', 'activacion'].includes(foco) && md !== 1;
  const hay = (c) => b.some((x) => x.contenido === c);
  const meter = (contenido, min) => { const i = b.findIndex((x) => x.contenido === 'vuelta_calma'); b.splice(i < 0 ? b.length : i, 0, { contenido, min }); };
  if (trabajo && !hay('fuerza_inferior') && !hay('preventivo')) meter('preventivo', 8);
  if (enfoque === 'fisico' && trabajo) {
    if (!hay('saltos') && !hay('fuerza_inferior')) meter('saltos', 10);
    else if (!hay('core')) meter('core', 8);
  }
  if (enfoque === 'tactico' && trabajo && !hay('tactica')) { const i = b.findIndex((x) => x.contenido === 'partido'); b.splice(i < 0 ? b.length - 1 : i, 0, { contenido: 'tactica', min: 15 }); }
  const total = ['activacion', 'recuperacion'].includes(foco) ? Math.min(duracion, 60) : duracion;
  return ajustarMinutos(b, total);
}

function modoPantallaPropuesta() {
  const semana = pr.modo === 'semana';
  $('propuesta-titulo').lastChild.textContent = semana ? ' Proponer la semana' : ' Proponer sesión';
  for (const id of ['propuesta-opciones', 'propuesta-resultado', 'propuesta-acciones']) if (semana) $(id).hidden = true;
  if (!semana) $('propuesta-acciones').hidden = false;
  $('propuesta-semana').hidden = !semana;
}

const diaSemanaDe = (fecha) => (aFecha(fecha).getDay() + 6) % 7;   // 0 = lunes

async function abrirSemana() {
  pr.modo = 'semana';
  modoPantallaPropuesta();
  sem.plan = null; sem.semillas = {};
  const hoy = new Date();
  sem.inicio = fechaISO(hoy);
  // Días de entreno habituales: los de las últimas 4 semanas (si no hay, martes, miércoles y viernes)
  sem.dias = new Set();
  try {
    const trabajo = await cargarTrabajo();
    const desde = fechaISO(sumarDias(hoy, -28));
    const cuenta = new Map();
    for (const s of trabajo.sesiones ?? []) if (s.fecha >= desde && s.fecha < fechaISO(hoy) && s.tipo === 'entrenamiento') cuenta.set(diaSemanaDe(s.fecha), (cuenta.get(diaSemanaDe(s.fecha)) ?? 0) + 1);
    for (const [d, n] of cuenta) if (n >= 2) sem.dias.add(d);
  } catch { /* sin datos */ }
  if (!sem.dias.size) [1, 2, 4].forEach((d) => sem.dias.add(d));
  // Día de partido habitual (el que más se repite en el calendario); si no hay, domingo
  try {
    const cuenta = new Map();
    for (const s of estado.trabajo?.sesiones ?? []) if (s.tipo === 'partido') cuenta.set(diaSemanaDe(s.fecha), (cuenta.get(diaSemanaDe(s.fecha)) ?? 0) + 1);
    sem.partidoDia = [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 6;
  } catch { sem.partidoDia = 6; }
  $('propuesta-sesion').textContent = 'Los próximos 7 días';
  $('seccion-sesion').hidden = true;
  $('seccion-propuesta').hidden = false;
  pintarSemanaPropuesta();
  window.scrollTo({ top: 0 });
}

function pintarSemanaPropuesta() {
  const caja = $('propuesta-semana');
  caja.innerHTML = '';
  const opciones = crear('div', 'tarjeta propuesta-opciones');
  opciones.appendChild(crear('p', 'suave propuesta-nota', 'Cada día se adapta a los días que faltan para el partido, a los test, la carga y el wellness.'));
  const fila = crear('label');
  fila.append(crear('span', null, 'Empieza el'));
  const inicio = crear('input'); inicio.type = 'date'; inicio.value = sem.inicio; inicio.id = 'semana-inicio';
  inicio.addEventListener('change', () => { sem.inicio = inicio.value || sem.inicio; sem.plan = null; pintarSemanaPropuesta(); });
  fila.appendChild(inicio);
  opciones.appendChild(fila);
  opciones.appendChild(crear('h3', 'subtitulo-editor', 'Días de entreno'));
  const dias = crear('div', 'propuesta-chips'); dias.id = 'semana-dias';
  LETRAS_SEMANA.forEach((d, i) => {
    const b = crear('button', 'chip-boton' + (sem.dias.has(i) ? ' activo' : ''), d);
    b.type = 'button'; b.dataset.dia = i; b.setAttribute('aria-pressed', String(sem.dias.has(i)));
    b.addEventListener('click', () => { if (sem.dias.has(i)) { sem.dias.delete(i); sem.focos.delete(i); } else sem.dias.add(i); sem.plan = null; pintarSemanaPropuesta(); });
    dias.appendChild(b);
  });
  opciones.appendChild(dias);
  opciones.appendChild(crear('h3', 'subtitulo-editor', 'Día de partido'));
  const partido = crear('div', 'propuesta-chips'); partido.id = 'semana-partido';
  [...LETRAS_SEMANA.map((d, i) => [i, d]), [null, 'Sin partido']].forEach(([i, d]) => {
    const b = crear('button', 'chip-boton' + (sem.partidoDia === i ? ' activo' : ''), d);
    b.type = 'button'; b.setAttribute('aria-pressed', String(sem.partidoDia === i));
    b.addEventListener('click', () => { sem.partidoDia = i; sem.dias.delete(i); sem.plan = null; pintarSemanaPropuesta(); });
    partido.appendChild(b);
  });
  opciones.appendChild(partido);
  opciones.appendChild(crear('p', 'suave propuesta-nota', 'Si el partido ya está en el calendario, se usa ese. Si no, se cuenta con este día (no se guarda).'));
  if (typeof selectorCiclo === 'function' && sem.inicio) {
    opciones.appendChild(crear('h3', 'subtitulo-editor', 'Semana del ciclo'));
    opciones.appendChild(crear('p', 'suave propuesta-nota', 'La carga sube 3 semanas (introducción → desarrollo → carga máxima) y baja la 4.ª (descarga). Si el equipo va cargado, el motor descarga antes.'));
    opciones.appendChild(selectorCiclo(sem.inicio, () => { sem.plan = null; }));
  }
  opciones.appendChild(crear('h3', 'subtitulo-editor', 'Enfoque de la semana'));
  const enf = crear('div', 'propuesta-chips'); enf.id = 'semana-enfoque';
  for (const [v, t] of ENFOQUES_SEMANA) {
    const x = crear('button', 'chip-boton' + (sem.enfoque === v ? ' activo' : ''), t);
    x.type = 'button'; x.setAttribute('aria-pressed', String(sem.enfoque === v));
    x.addEventListener('click', () => { sem.enfoque = v; sem.plan = null; pintarSemanaPropuesta(); });
    enf.appendChild(x);
  }
  opciones.appendChild(enf);
  opciones.appendChild(crear('h3', 'subtitulo-editor', 'Qué toca cada día'));
  opciones.appendChild(crear('p', 'suave propuesta-nota', `Puedes marcar hasta ${MAX_OBJETIVOS_DIA} objetivos por día (p. ej. saltos + tren superior + táctica). Sin marcar = lo decide el motor.`));
  const focos = crear('div', 'semana-focos'); focos.id = 'semana-focos';
  for (const i of [...sem.dias].sort((a, b) => a - b)) {
    const l = crear('div', 'semana-foco'); l.dataset.dia = i;
    l.appendChild(crear('span', 'semana-foco-dia', ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][i]));
    l.appendChild(selectorObjetivosDia(sem.focos.get(i), (f) => { if (f) sem.focos.set(i, f); else sem.focos.delete(i); sem.plan = null; }, { conAuto: true }));
    focos.appendChild(l);
  }
  opciones.appendChild(focos);
  const texto = crear('label');
  texto.appendChild(crear('span', null, 'Pequeña descripción (opcional)'));
  const area = crear('textarea'); area.rows = 2; area.maxLength = 500; area.id = 'semana-texto'; area.value = sem.texto;
  area.placeholder = 'Ej.: lunes fuerza de tren inferior, miércoles velocidad, jueves táctica de presión';
  area.addEventListener('change', () => {
    sem.texto = area.value;
    const leidos = focosDeTexto(area.value);
    const ordenados = [...sem.dias].sort((a, b) => a - b);
    for (const [k, f] of leidos) {
      const d = typeof k === 'number' ? k : ordenados[Number(k.slice(1)) - 1];
      if (d != null && sem.dias.has(d)) sem.focos.set(d, f);
    }
    if (leidos.size) { sem.plan = null; pintarSemanaPropuesta(); avisoFlotante(`Entendido: ${leidos.size} ${leidos.size === 1 ? 'día' : 'días'} con su contenido`); }
  });
  texto.appendChild(area);
  opciones.appendChild(texto);
  opciones.appendChild(crear('h3', 'subtitulo-editor', 'Duración de cada sesión'));
  const dur = crear('div', 'propuesta-chips');
  for (const m of [60, 75, 90]) {
    const b = crear('button', 'chip-boton' + (sem.duracion === m ? ' activo' : ''), m + '′');
    b.type = 'button'; b.addEventListener('click', () => { sem.duracion = m; sem.plan = null; pintarSemanaPropuesta(); });
    dur.appendChild(b);
  }
  opciones.appendChild(dur);
  const proponer = crear('button', 'boton', ' Proponer la semana');
  proponer.type = 'button'; proponer.id = 'semana-proponer'; proponer.prepend(icono('ti-sparkles'));
  proponer.addEventListener('click', calcularSemana);
  opciones.appendChild(proponer);
  caja.appendChild(opciones);
  caja.appendChild(crear('p', 'mensaje', '')).id = 'mensaje-semana';
  if (sem.plan) pintarPlanSemana(caja);
}

// Contexto de un día a partir del de la semana (mismos datos, otro calendario)
function contextoDelDia(base, fecha, yaEnLaSemana) {
  const siguiente = base.partidos.find((s) => s.fecha >= fecha);
  const anterior = [...base.partidos].reverse().find((s) => s.fecha < fecha);
  const desde = fechaISO(sumarDias(aFecha(fecha), -3));
  const recientes = new Set([
    ...base.sesiones.filter((s) => s.fecha >= desde && s.fecha < fecha && s.tipo !== 'partido').flatMap((s) => [...s.ejercicios]),
    ...yaEnLaSemana]);
  return { ...base, fecha, siguiente, anterior, recientes,
    diasAlPartido: siguiente ? diasHasta(fecha, siguiente.fecha) : null,
    diasDesdePartido: anterior ? diasHasta(anterior.fecha, fecha) : null };
}

async function calcularSemana() {
  mensaje('mensaje-semana', '');
  if (!sem.dias.size) return mensaje('mensaje-semana', 'Marca al menos un día de entreno.');
  const boton = $('semana-proponer'); boton.disabled = true;
  try {
    const base = await contextoPropuesta(sem.inicio, null);
    // Partido de la semana: el del calendario o, si no hay, el día marcado (solo para calcular)
    const fin = fechaISO(sumarDias(aFecha(sem.inicio), 8));
    if (sem.partidoDia != null && !base.partidos.some((s) => s.fecha >= sem.inicio && s.fecha <= fin)) {
      for (let k = 0; k < 14; k++) {
        const f = fechaISO(sumarDias(aFecha(sem.inicio), k));
        if (diaSemanaDe(f) === sem.partidoDia) {
          base.partidos = [...base.partidos, { fecha: f, tipo: 'partido', objetivo: '', supuesto: true }].sort((a, b) => a.fecha.localeCompare(b.fecha));
          break;
        }
      }
    }
    const dias = [];
    for (let k = 0; k < 7; k++) {
      const fecha = fechaISO(sumarDias(aFecha(sem.inicio), k));
      if (sem.dias.has(diaSemanaDe(fecha))) dias.push(fecha);
    }
    const plan = [];
    const usadosSemana = new Set();
    // Días de trabajo (ni el día después ni el día antes del partido) y su foco automático
    const infos = dias.map((fecha) => ({ fecha, ctx: contextoDelDia(base, fecha, new Set()) }));
    const trabajo = infos.filter((x) => x.ctx.diasAlPartido !== 1 && x.ctx.diasAlPartido !== 0 && x.ctx.diasDesdePartido !== 1);
    // Los días que el entrenador ya ha elegido se quitan del reparto; el resto, en orden, y la velocidad el más cercano al partido
    const elegidos = trabajo.map((x) => sem.focos.get(diaSemanaDe(x.fecha))).filter(Boolean);
    const pool = [...(REPARTO_SEMANA[Math.min(6, Math.max(1, trabajo.length))] ?? [])];
    // Lo que ya cubre un día elegido sale del reparto (un día con varios objetivos puede cubrir varios)
    for (const e of elegidos) {
      const tiene = objetivosDeFoco(e);
      const cubiertos = pool.filter((f) => objetivosDeFoco(f).every((x) => tiene.includes(x)));
      if (cubiertos.length) cubiertos.forEach((f) => pool.splice(pool.indexOf(f), 1));
      else { const k = pool.findIndex((f) => objetivosDeFoco(f).some((x) => tiene.includes(x))); if (k >= 0) pool.splice(k, 1); }
    }
    const libres = trabajo.filter((x) => !sem.focos.has(diaSemanaDe(x.fecha)));
    const focoAuto = new Map();
    const iVel = pool.indexOf('velocidad');
    if (iVel >= 0 && libres.length) { focoAuto.set(libres[libres.length - 1].fecha, 'velocidad'); pool.splice(iVel, 1); }
    for (const x of libres) if (!focoAuto.has(x.fecha)) focoAuto.set(x.fecha, pool.shift() ?? 'tecnico_tactica');
    // Dos días antes del partido, nada de fuerza pesada ni resistencia larga
    for (const x of libres) if (x.ctx.diasAlPartido === 2 && /fuerza|resistencia/.test(focoAuto.get(x.fecha))) focoAuto.set(x.fecha, 'tecnico_tactica');
    for (const fecha of dias) {
      const yaHay = base.sesiones.filter((s) => s.fecha === fecha);
      if (yaHay.some((s) => s.tipo === 'partido')) { plan.push({ fecha, partido: true }); continue; }
      if (yaHay.length) { plan.push({ fecha, yaHay }); continue; }
      const ctx = contextoDelDia(base, fecha, usadosSemana);
      const elegido = sem.focos.get(diaSemanaDe(fecha));
      const md = ctx.diasAlPartido;
      const foco = elegido ?? (ctx.diasDesdePartido === 1 ? 'recuperacion' : md === 1 ? 'activacion' : focoAuto.get(fecha) ?? 'tecnico_tactica');
      const d = { fecha, ctx, foco, elegido: !!elegido };
      d.prop = propuestaDelDia(d, usadosSemana);
      d.prop.tareas.filter((t) => t.tipo === 'tecnico_tactica').forEach((t) => usadosSemana.add(t.nombre_tarea));
      plan.push(d);
    }
    sem.plan = plan;
    sem.base = base;
    pintarSemanaPropuesta();
  } catch (error) {
    mensaje('mensaje-semana', explicarError(error));
  } finally { boton.disabled = false; }
}

function pintarPlanSemana(caja) {
  const lista = crear('div', 'semana-plan');
  for (const d of sem.plan) {
    const f = aFecha(d.fecha);
    const tarjeta = crear('section', 'tarjeta semana-dia');
    tarjeta.dataset.fecha = d.fecha;
    const cab = crear('div', 'semana-dia-cabecera');
    cab.appendChild(crear('strong', null, f.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })));
    if (d.partido) { cab.appendChild(crear('span', 'suave', ' · Partido')); tarjeta.appendChild(cab); lista.appendChild(tarjeta); continue; }
    if (d.yaHay) {
      cab.appendChild(crear('span', 'suave', ' · Ya hay sesión: ' + d.yaHay.map((s) => s.objetivo || s.tipo).join(', ')));
      tarjeta.appendChild(cab); lista.appendChild(tarjeta); continue;
    }
    const p = d.prop;
    const md = d.ctx.diasAlPartido;
    const selFoco = selectorObjetivosDia(d.foco, (f) => {
      if (!f) return;
      d.foco = f; d.elegido = true;
      const usados = new Set(sem.plan.filter((x) => x !== d && x.prop).flatMap((x) => x.prop.tareas.filter((t) => t.tipo === 'tecnico_tactica').map((t) => t.nombre_tarea)));
      d.prop = propuestaDelDia(d, usados);
      const y = window.scrollY; pintarSemanaPropuesta(); window.scrollTo({ top: y });
    });
    selFoco.setAttribute('aria-label', 'Qué toca este día');
    cab.append(crear('span', 'semana-objetivo', nombreFoco(d.foco)), crear('span', 'suave', ` · ${md != null ? 'MD-' + md + ' · ' : ''}${p.duracionReal}′`));
    tarjeta.appendChild(cab);
    tarjeta.appendChild(selFoco);
    if (p.conIA) tarjeta.appendChild(crear('p', 'suave semana-aviso', `Revisada por la IA (${p.cambiosIA ? p.cambiosIA + ' ' + (p.cambiosIA === 1 ? 'cambio' : 'cambios') : 'sin cambios'}): ${p.explicacion}`));
    if (p.avisos.some((a) => a.nivel !== 'info')) tarjeta.appendChild(crear('p', 'suave semana-aviso', p.avisos.filter((a) => a.nivel !== 'info').map((a) => a.texto).join(' ')));
    const ejercicios = crear('div', 'semana-ejercicios');
    for (const t of p.tareas) {
      const e = crear('div', 'semana-ejercicio');
      e.appendChild(dibujoPropuesta(t.tipo, t.nombre_tarea));
      e.append(crear('span', 'semana-ej-nombre', t.nombre_tarea), crear('span', 'suave', datoCorto(t)));
      ejercicios.appendChild(e);
    }
    tarjeta.appendChild(ejercicios);
    const acciones = crear('div', 'propuesta-mini-acciones');
    const otra = crear('button', 'enlace-texto', ' Otra para este día'); otra.type = 'button'; otra.prepend(icono('ti-refresh'));
    otra.addEventListener('click', () => {
      sem.semillas[d.fecha] = (sem.semillas[d.fecha] ?? 0) + 1;
      const usados = new Set(sem.plan.filter((x) => x !== d && x.prop).flatMap((x) => x.prop.tareas.map((t) => t.nombre_tarea)));
      d.ctx = contextoDelDia(sem.base, d.fecha, usados);
      d.prop = propuestaDelDia(d, new Set([...usados].filter((n) => tipoDeEjercicio(n) === 'tecnico_tactica')));
      const y = window.scrollY; pintarSemanaPropuesta(); window.scrollTo({ top: y });
    });
    const ia = crear('button', 'enlace-texto solo-ia', ' Mejorar con IA'); ia.type = 'button'; ia.prepend(icono('ti-sparkles'));
    ia.addEventListener('click', async () => {
      ia.disabled = true; ia.lastChild.textContent = ' La IA lo está mirando…';
      const r = await revisarConIA(d.ctx, d.prop, sem.texto || `Día de ${nombreFoco(d.foco)}`);
      ia.disabled = false;
      if (!r.ok) { ia.lastChild.textContent = ' Mejorar con IA'; return avisoFlotante(r.motivo); }
      const y = window.scrollY; pintarSemanaPropuesta(); window.scrollTo({ top: y });
    });
    const editar = crear('button', 'enlace-texto', ' Abrir en el editor'); editar.type = 'button'; editar.prepend(icono('ti-pencil'));
    editar.addEventListener('click', () => abrirDiaEnEditor(d));
    const quitar = crear('button', 'enlace-texto', ' Quitar este día'); quitar.type = 'button'; quitar.prepend(icono('ti-x'));
    quitar.addEventListener('click', () => { sem.plan = sem.plan.filter((x) => x !== d); const y = window.scrollY; pintarSemanaPropuesta(); window.scrollTo({ top: y }); });
    acciones.append(otra, ia, editar, quitar);
    tarjeta.appendChild(acciones);
    lista.appendChild(tarjeta);
  }
  caja.appendChild(lista);
  const aGuardar = sem.plan.filter((d) => d.prop);
  if (aGuardar.length) {
    const guardar = crear('button', 'boton grande', ` Guardar la semana (${aGuardar.length} ${aGuardar.length === 1 ? 'sesión' : 'sesiones'})`);
    guardar.type = 'button'; guardar.id = 'semana-guardar'; guardar.prepend(icono('ti-device-floppy'));
    guardar.addEventListener('click', guardarSemana);
    const pie = crear('div', 'propuesta-acciones'); pie.appendChild(guardar);
    caja.appendChild(pie);
  }
}

// La sesión de un día de la semana: los bloques de su foco + los mínimos de la semana
function propuestaDelDia(d, usadosSemana) {
  const bloques = completarEstructura(estructuraDeFoco(d.foco, sem.duracion), d.foco, sem.enfoque, sem.duracion, d.ctx.diasAlPartido);
  const excluir = [...usadosSemana];
  const prop = sesionPorBloques(d.ctx, bloques, { objetivo: d.foco.split('+')[0], duracion: sem.duracion, semilla: sem.semillas[d.fecha] ?? 0,
    peticion: sem.texto, excluir });   // fase: la del ciclo de esa semana (faseDelCiclo)
  prop.nombreObjetivo = nombreFoco(d.foco) || prop.nombreObjetivo;
  return prop;
}

// Sin los datos internos del motor (todo lo que empieza por «_»: _para, _porque, _bloque…)
function tareasLimpias(p) { return p.tareas.map((t) => Object.fromEntries(Object.entries(t).filter(([k]) => !k.startsWith('_')))); }

// Abre un día de la semana en el editor normal con sus ejercicios (se guarda con «Guardar»)
function abrirDiaEnEditor(d) {
  $('seccion-propuesta').hidden = true;
  pr.modo = 'sesion';
  $('seccion-sesion').hidden = false;
  abrirEditor(d.fecha, [], null);
  const ed = estado.editor;
  ed.tareas = tareasLimpias(d.prop);
  const form = $('form-sesion');
  form.elements.objetivo.value = d.prop.nombreObjetivo;
  form.elements.duracion_min.value = d.prop.duracion;
  pintarTareasEditor();
}

async function guardarSemana() {
  const dias = sem.plan.filter((d) => d.prop);
  const ok = await confirmar({ titulo: 'Guardar la semana', texto: `Se van a crear ${dias.length} ${dias.length === 1 ? 'sesión' : 'sesiones'} (las ven los jugadores). Luego puedes cambiar cada una en Sesiones.`, boton: 'Guardar', icono: 'ti-calendar-plus', peligro: false });
  if (!ok) return;
  const boton = $('semana-guardar'); boton.disabled = true;
  try {
    for (const d of dias) {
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
    }
    estado.trabajo = null;
    avisoFlotante(`Semana guardada: ${dias.length} ${dias.length === 1 ? 'sesión' : 'sesiones'}`);
    cerrarPropuesta();
  } catch (error) {
    mensaje('mensaje-semana', explicarError(error));
    boton.disabled = false;
  }
}

$('boton-proponer-semana').addEventListener('click', abrirSemana);
// Crear con el motor → Sesión: abre el editor del día elegido en Programar y, encima, «Proponer sesión»
$('boton-crear-sesion-motor')?.addEventListener('click', async () => {
  const dia = diaProgramar();
  if (dia < fechaISO(new Date())) return avisoFlotante('Elige hoy o un día que viene.');
  estado.diaSesion = dia;
  const { data } = await db.from('sesion').select(CONSULTA_SESION).eq('id_equipo', estado.equipoActual).eq('fecha', dia).order('id_sesion');
  await abrirEditor(dia, data ?? [], null);
  abrirPropuesta();
});
