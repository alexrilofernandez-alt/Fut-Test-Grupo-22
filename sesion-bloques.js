// =====================================================================
// sesion-bloques.js · Fut-Test (Grupo 22) · 27/12/2026
// EL MOTOR POR BLOQUES: el entrenador marca la estructura de la sesión
// (p. ej. 15′ de calentamiento, 30′ de fuerza de tren inferior, 20′ de
// posicional y el resto partido) y el motor la llena con ejercicios del
// repositorio y una carga realista para esos minutos.
//
//  · CONTENIDOS: cada tipo de bloque, con sus «huecos» (qué ejercicios lleva
//    y en qué orden), cuántos minutos ocupa cada ejercicio y su carga.
//    Ej.: 30′ de fuerza de tren inferior = 5 ejercicios (bilateral, unilateral,
//    isquios, aductores y gemelo), 4 × 5-8 con su RIR.
//  · ESTRUCTURA_DEFECTO: la estructura que sale ya puesta para cada objetivo.
//  · sesionPorBloques(): usa las reglas fijas de proponerSesion() (partido
//    cerca, carga, wellness, lesionados) y cambia sus ejercicios por los de
//    los bloques. La semana y la pretemporada usan esta misma función.
// La justificación (FIFA 11+, nórdico, Copenhague, RIR, juegos reducidos,
// VIFT…) está en docs/justificacion-cientifica.pdf, apartado 11.
// =====================================================================

const H = (tipo, quiere, carga, extra = {}) => ({ tipo, quiere, carga, ...extra });
const CONTENIDOS = {
  calentamiento: { nombre: 'Calentamiento', icono: 'ti-flame', parte: 'calentamiento', minPorEj: 7, huecos: [
    H('resistencia', ['fifa 11', 'calentamiento'], (m) => ({ tiempo_min: m, prescripcion_intensidad: 'Progresivo · FIFA 11+ (carrera, movilidad y activación)' }), { soloUno: true, uso: 'calentamiento' }),
    H('tecnico_tactica', ['rondo'], (m) => ({ tiempo_min: m, series: 2, observaciones: `2 × ${Math.max(2, Math.round(m / 2 - 1))}′ · máximo dos toques` }), { evita: ['presion'], uso: ['rondo', 'calentamiento'] }),
    H('fuerza', ['activacion', 'abduccion', 'gluteo', 'banda'], () => ({ series: 2, repeticiones: 12, prescripcion_intensidad: 'Activación, sin fatiga' }), { evita: ['nordico', 'copenhague'], uso: 'activacion' })
  ] },
  fuerza_inferior: { nombre: 'Fuerza · tren inferior', icono: 'ti-barbell', parte: 'principal', minPorEj: 6, grupo: 'fuerza', huecos: [
    H('fuerza', ['sentadilla', 'peso muerto', 'hip thrust', 'prensa', 'bilateral'], (m, f) => ({ series: f.series, repeticiones: f.reps, prescripcion_intensidad: f.int }), { evita: ['pica', 'tecnica', 'isometric', 'una pierna', 'salto'], uso: 'bilateral' }),
    H('fuerza', ['bulgara', 'zancada', 'step', 'unilateral', 'una pierna'], (m, f) => ({ series: Math.max(3, f.series - 1), repeticiones: f.reps, prescripcion_intensidad: 'Cada pierna · ' + f.rir }), { evita: ['zancada lateral', 'equilibrio', 'pases', 'peso muerto'], uso: 'unilateral' }),
    H('fuerza', ['nordico'], (m, f) => ({ series: 3, repeticiones: f.nordico, prescripcion_intensidad: 'Bajada lenta (3-4 s)' }), { evita: ['asistido'], uso: 'isquios' }),
    H('fuerza', ['copenhague', 'aductor'], () => ({ series: 3, repeticiones: 8, prescripcion_intensidad: 'Cada lado' }), { evita: ['corto'], uso: 'aductores' }),
    H('fuerza', ['gemelo', 'soleo'], () => ({ series: 3, repeticiones: 12, prescripcion_intensidad: 'Controlado, 2″ arriba' }), { evita: ['isquio'], uso: 'gemelo' }),
    H('fuerza', ['pallof', 'plancha', 'dead bug', 'core'], () => ({ series: 3, prescripcion_intensidad: '3 × 30″ o 10 por lado' }), { uso: 'core' })
  ] },
  fuerza_superior: { nombre: 'Fuerza · tren superior y core', icono: 'ti-barbell', parte: 'principal', minPorEj: 5, grupo: 'fuerza', huecos: [
    H('fuerza', ['press', 'flexiones', 'empuje'], (m, f) => ({ series: f.series, repeticiones: f.reps + 2, prescripcion_intensidad: f.rir }), { uso: 'empuje' }),
    H('fuerza', ['remo', 'dominadas', 'traccion', 'tiron'], (m, f) => ({ series: f.series, repeticiones: f.reps + 2, prescripcion_intensidad: f.rir }), { uso: 'traccion' }),
    H('fuerza', ['pallof', 'antirrotacion'], () => ({ series: 3, repeticiones: 10, prescripcion_intensidad: 'Cada lado, 2″ de pausa' }), { uso: 'antirrotacion' }),
    H('fuerza', ['plancha', 'dead bug', 'bird dog', 'rueda abdominal'], () => ({ series: 3, prescripcion_intensidad: '3 × 30-45″' }), { uso: 'core' }),
    H('fuerza', ['paseo del granjero', 'press militar'], (m, f) => ({ series: 3, repeticiones: f.reps, prescripcion_intensidad: f.rir }), { uso: ['core', 'empuje'] })
  ] },
  preventivo: { nombre: 'Fuerza preventiva', icono: 'ti-shield-check', parte: 'principal', minPorEj: 4, grupo: 'fuerza', huecos: [
    H('fuerza', ['nordico'], (m, f) => ({ series: 3, repeticiones: f.nordico, prescripcion_intensidad: 'Bajada lenta (3-4 s)' }), { uso: 'isquios' }),
    H('fuerza', ['copenhague'], () => ({ series: 3, repeticiones: 8, prescripcion_intensidad: 'Cada lado' }), { uso: 'aductores' }),
    H('fuerza', ['gemelo', 'soleo'], () => ({ series: 3, repeticiones: 12, prescripcion_intensidad: 'Bajada lenta' }), { evita: ['isquio'], uso: 'gemelo' }),
    H('fuerza', ['tibial anterior', 'equilibrio'], () => ({ series: 2, repeticiones: 12, prescripcion_intensidad: 'Controlado' }), { evita: ['isquio'], uso: ['tibial', 'activacion'] })
  ] },
  core: { nombre: 'Core', icono: 'ti-body-scan', parte: 'principal', minPorEj: 4, grupo: 'fuerza', huecos: [
    H('fuerza', ['plancha'], () => ({ series: 3, prescripcion_intensidad: '3 × 30-45″' }), { uso: 'core' }),
    H('fuerza', ['pallof'], () => ({ series: 3, repeticiones: 10, prescripcion_intensidad: 'Cada lado' }), { uso: 'antirrotacion' }),
    H('fuerza', ['dead bug', 'bird dog'], () => ({ series: 3, repeticiones: 10, prescripcion_intensidad: 'Controlado' }), { uso: 'core' }),
    H('fuerza', ['rueda abdominal', 'plancha lateral'], () => ({ series: 3, prescripcion_intensidad: '3 × 8-10' }), { uso: 'core' })
  ] },
  saltos: { nombre: 'Saltos (pliometría)', icono: 'ti-jump-rope', parte: 'principal', minPorEj: 5, grupo: 'salto', huecos: [
    H('salto', ['cajon', 'cmj', 'contramovimiento', 'vertical'], (m, f) => ({ series: f.saltoSeries, repeticiones: 5 }), { evita: ['comba', 'pogo'], uso: 'vertical' }),
    H('salto', ['horizontal', 'longitud', 'triple', 'rana', 'zancada'], (m, f) => ({ series: f.saltoSeries, repeticiones: 4 }), { evita: ['comba'], uso: 'horizontal' }),
    H('salto', ['drop', 'reactiv', 'vallas', 'rebote'], (m, f) => ({ series: Math.max(2, f.saltoSeries - 1), repeticiones: 5 }), { evita: ['comba'], uso: 'reactivo' }),
    H('salto', ['una pierna', 'unipodal', 'lateral'], () => ({ series: 3, repeticiones: 4 }), { uso: ['unipodal', 'lateral'] })
  ] },
  aceleracion: { nombre: 'Velocidad · aceleración', icono: 'ti-bolt', parte: 'principal', minPorEj: 6, grupo: 'velocidad', huecos: [
    H('sprint', ['aceleracion', '10 m', '5 m', 'salida'], (m, f) => ({ repeticiones: f.sprints, distancia_m: 15, descanso_seg: 90 }), { evita: ['lanzado', 'repetido', 'rsa'], uso: 'aceleracion' }),
    H('sprint', ['reactiv', 'senal', 'reaccion'], (m, f) => ({ repeticiones: f.sprints, distancia_m: 10, descanso_seg: 75 }), { uso: 'reaccion' }),
    H('sprint', ['trineo', 'resistido', 'goma', 'cuesta'], () => ({ repeticiones: 5, distancia_m: 15, descanso_seg: 120 }), { uso: 'resistido' })
  ] },
  velocidad_maxima: { nombre: 'Velocidad · máxima', icono: 'ti-bolt', parte: 'principal', minPorEj: 7, grupo: 'velocidad', huecos: [
    H('sprint', ['lanzado', 'velocidad maxima', '30 m', '40 m'], () => ({ repeticiones: 4, distancia_m: 30, descanso_seg: 180 }), { evita: ['repetido', 'rsa'], uso: 'vmax' }),
    H('sprint', ['cambio de ritmo', 'curva', 'conduccion'], () => ({ repeticiones: 4, distancia_m: 30, descanso_seg: 150 }), { uso: ['cambio_ritmo', 'con_balon'] })
  ] },
  cambio_direccion: { nombre: 'Cambio de dirección', icono: 'ti-arrows-shuffle', parte: 'principal', minPorEj: 6, grupo: 'cambio_direccion', huecos: [
    H('cambio_direccion', ['505', 'giro', '180'], () => ({ repeticiones: 6, descanso_seg: 60 }), { uso: 'cd_cerrado' }),
    H('cambio_direccion', ['zigzag', '45', 'illinois'], () => ({ repeticiones: 6, descanso_seg: 60 }), { uso: 'cd_abierto' }),
    H('cambio_direccion', ['reactiv', 'senal', 'espejo'], () => ({ repeticiones: 6, descanso_seg: 60 }), { uso: 'cd_reactivo' })
  ] },
  intermitente: { nombre: 'Resistencia · intermitente', icono: 'ti-heartbeat', parte: 'principal', minPorEj: 99, grupo: 'resistencia', huecos: [
    H('resistencia', ['15-15', '30-30', '10-20', 'intermitente'], (m, f) => ({ tiempo_min: m, prescripcion_intensidad: `${Math.max(2, Math.round(m / 7))} × 5′ de 15″-15″ al ${f.vift} % VIFT · 2′ de pausa` }), { evita: ['regenerativ', 'continua'], uso: 'intermitente' })
  ] },
  rsa: { nombre: 'Resistencia · sprint repetido', icono: 'ti-heartbeat', parte: 'principal', minPorEj: 99, grupo: 'resistencia', huecos: [
    H('resistencia', ['rsa', 'sprint repetido'], (m) => ({ tiempo_min: m, prescripcion_intensidad: `${Math.max(2, Math.round(m / 6))} series de 6 × 30 m, 20″ de pausa · 4′ entre series` }), { uso: 'rsa' })
  ] },
  rondo: { nombre: 'Rondo', icono: 'ti-circle-dot', parte: 'principal', tt: 'rondo', huecos: [
    H('tecnico_tactica', ['rondo'], (m) => ({ tiempo_min: m, series: Math.max(2, Math.round(m / 4)), observaciones: `${Math.max(2, Math.round(m / 4))} × 3′, 1′ de pausa · el que pierde, dentro` }), { uso: 'rondo' })
  ] },
  tecnica: { nombre: 'Técnica (pase, control, conducción)', icono: 'ti-ball-football', parte: 'principal', tt: 'tecnica', huecos: [
    H('tecnico_tactica', ['rueda', 'pase', 'control', 'conduccion', 'tecnica'], (m) => ({ tiempo_min: m, series: 1, observaciones: 'Ritmo alto · corregir el detalle técnico' }), { evita: ['rondo', 'partido', 'vs'], orientacion: 'tecnica', uso: 'tecnica' })
  ] },
  posicional: { nombre: 'Posesión / juego de posición', icono: 'ti-chess-knight', parte: 'principal', tt: 'posicional', huecos: [
    H('tecnico_tactica', ['posesion', 'juego de posicion', 'posicional', 'comodin', 'conservar'], (m) => ({ tiempo_min: m, series: Math.max(2, Math.round(m / 6.5)), observaciones: `${Math.max(2, Math.round(m / 6.5))} × 5′, 1′30″ de pausa · espacio medio` }), { evita: ['rondo', '1 vs 1'], uso: 'posicional' })
  ] },
  finalizacion: { nombre: 'Finalización', icono: 'ti-target-arrow', parte: 'principal', tt: 'finalizacion', huecos: [
    H('tecnico_tactica', ['finalizacion', 'tiro', 'remate', 'centro'], (m) => ({ tiempo_min: m, series: null, repeticiones: null, observaciones: 'Muchas repeticiones · rematar en menos de 6″' }), { evita: ['rondo', 'posesion'], uso: 'finalizacion' })
  ] },
  transiciones: { nombre: 'Transiciones', icono: 'ti-arrows-exchange', parte: 'principal', tt: 'transiciones', huecos: [
    H('tecnico_tactica', ['transicion', 'contraataque', 'tras robo', 'tras perdida'], (m) => ({ tiempo_min: m, series: Math.max(2, Math.round(m / 6)), observaciones: `${Math.max(2, Math.round(m / 6))} × 4′, 2′ de pausa · gol en 8″ tras robo vale doble` }), { uso: 'transiciones' })
  ] },
  tactica: { nombre: 'Táctica (ataque contra defensa)', icono: 'ti-chess', parte: 'principal', tt: 'tactica', huecos: [
    H('tecnico_tactica', ['ataque contra defensa', 'salida de balon', 'presion', 'defensa', 'basculacion', 'superioridad'], (m) => ({ tiempo_min: m, series: Math.max(2, Math.round(m / 7)), observaciones: 'Repeticiones de 4-5′ · parar y corregir lo justo' }), { evita: ['rondo', 'partido'], orientacion: 'tactica', uso: 'tactica' })
  ] },
  juego_reducido: { nombre: 'Juego reducido', icono: 'ti-soccer-field', parte: 'principal', tt: 'reducido', huecos: [
    H('tecnico_tactica', ['3 vs 3', '4 vs 4', '5 vs 5', '2 vs 2', 'juego reducido', 'miniporterias'], (m) => ({ tiempo_min: m, series: Math.max(3, Math.round(m / 5)), observaciones: `${Math.max(3, Math.round(m / 5))} × 3′, 2′ de pausa · espacio pequeño (≈ 30 × 20 m)` }), { evita: ['rondo', '1 vs 1', '11 vs', '10 vs', '9 vs', '8 vs'], uso: 'juego_reducido' })
  ] },
  partido: { nombre: 'Partido', icono: 'ti-soccer-field', parte: 'principal', tt: 'partido', huecos: [
    H('tecnico_tactica', ['partido', '7 vs 7', '8 vs 8', '9 vs 9', '11 vs 11', 'condicionado'], (m) => ({ tiempo_min: m, series: 2, observaciones: `2 × ${Math.max(5, Math.round(m / 2 - 1))}′, 2′ de pausa · campo grande` }), { evita: ['rondo', '1 vs 1', '2 vs 2'], uso: 'partido' })
  ] },
  balon_parado: { nombre: 'Balón parado', icono: 'ti-flag', parte: 'principal', tt: 'balon_parado', huecos: [
    H('tecnico_tactica', ['corner', 'falta', 'balon parado', 'saque de banda'], (m) => ({ tiempo_min: m, series: null, repeticiones: null, observaciones: 'Ensayar 2-3 jugadas ofensivas y su defensa · sin oposición y luego con oposición' }), { uso: 'balon_parado' })
  ] },
  compensatorio: { nombre: 'Compensatorio (los que jugaron < 60′)', icono: 'ti-run', parte: 'principal', tt: 'reducido', huecos: [
    H('tecnico_tactica', ['3 vs 3', '4 vs 4', '5 vs 5', 'juego reducido'], (m) => ({ tiempo_min: m, series: 4, observaciones: 'Solo los que jugaron menos de 60′ · 4 × 3′, 1′30″ de pausa · los titulares, regenerativo' }), { evita: ['1 vs 1', 'rondo'], uso: 'juego_reducido' })
  ] },
  vuelta_calma: { nombre: 'Vuelta a la calma', icono: 'ti-leaf', parte: 'vuelta_calma', minPorEj: 99, huecos: [
    H('resistencia', ['regenerativ'], (m) => ({ tiempo_min: m, prescripcion_intensidad: '60-70 % FCmáx + estiramientos suaves' }), { uso: 'regenerativa' })
  ] }
};

// Estructura que sale puesta para cada objetivo (el entrenador la cambia)
const ESTRUCTURA_DEFECTO = {
  fuerza: [['calentamiento', 15], ['fuerza_inferior', 30], ['posicional', 20], ['partido', 20], ['vuelta_calma', 5]],
  fuerza_superior: [['calentamiento', 15], ['fuerza_superior', 25], ['posicional', 20], ['partido', 20], ['vuelta_calma', 5]],
  velocidad: [['calentamiento', 15], ['aceleracion', 12], ['velocidad_maxima', 14], ['finalizacion', 15], ['juego_reducido', 15], ['preventivo', 8], ['vuelta_calma', 6]],
  cambio_direccion: [['calentamiento', 15], ['cambio_direccion', 18], ['fuerza_inferior', 18], ['juego_reducido', 20], ['partido', 14], ['vuelta_calma', 5]],
  salto: [['calentamiento', 15], ['saltos', 20], ['fuerza_inferior', 18], ['juego_reducido', 20], ['partido', 12], ['vuelta_calma', 5]],
  resistencia: [['calentamiento', 15], ['posicional', 18], ['intermitente', 14], ['partido', 22], ['preventivo', 8], ['vuelta_calma', 6]],
  tecnico_tactica: [['calentamiento', 12], ['tecnica', 12], ['tactica', 20], ['posicional', 18], ['partido', 20], ['vuelta_calma', 6]],
  recuperacion: [['calentamiento', 12], ['core', 12], ['tecnica', 15], ['vuelta_calma', 15]],
  activacion: [['calentamiento', 12], ['aceleracion', 8], ['finalizacion', 12], ['posicional', 10], ['vuelta_calma', 5]],
  auto: [['calentamiento', 15], ['fuerza_inferior', 25], ['posicional', 20], ['partido', 25], ['vuelta_calma', 5]]
};
// ---------------------------------------------------------------------
// SESIONES MODELO (27/12/2026): cómo se arma de verdad cada día, siguiendo el microciclo
// estructurado del FC Barcelona (Tarragó et al. 2019; Pons et al. 2020; Martín-García et al. 2018).
// Pocas tareas (5-7), largas y con un mismo tema; el físico sale del espacio y del nº de jugadores:
//  · Tensión (MD-4): espacios reducidos, 25-50 m² por jugador, 3v3-5v5, muchas aceleraciones y duelos;
//    fuerza como trabajo complementario (gimnasio) antes del campo.
//  · Duración (MD-3): espacios grandes, 70-100 m² por jugador, 7v7-11v11, series largas.
//  · Velocidad (MD-2): 5v5-8v8, tareas cortas a tope con pausa completa y sprints > 95 %; 60-75′.
//  · Activación (MD-1): 45-60′, ritmo alto, poco volumen, balón parado.
//  · Recuperación (MD+1): regenerativo para los que jugaron; compensatorio para los de < 60′.
// Cada tarea de balón lleva formato, medidas, series × minutos, pausa y la regla del tema del día.
const TIPOS_DIA = {
  tension: { nombre: 'Tensión', m2: 35, series: [4, 3, 1.5], idea: 'Día de tensión: espacios reducidos (25-50 m² por jugador) para que haya muchas aceleraciones, frenadas, saltos y duelos. La fuerza va antes, como trabajo complementario.' },
  duracion: { nombre: 'Duración', m2: 85, series: [3, 5, 1.5], idea: 'Día de duración: espacios grandes (70-100 m² por jugador) y más jugadores por equipo, con series largas para acumular metros a alta velocidad.' },
  velocidad: { nombre: 'Velocidad', m2: 60, series: [5, 2, 2.5], idea: 'Día de velocidad: poco volumen y mucha calidad. Sprints por encima del 95 % de la velocidad máxima y tareas cortas con pausa completa.' },
  activacion: { nombre: 'Activación', m2: 50, series: [3, 2, 1], idea: 'Activación prepartido: corta (45-60′), a ritmo alto y sin fatiga. Se ensaya el balón parado y se llega fresco.' },
  recuperacion: { nombre: 'Recuperación', m2: 50, series: [3, 3, 1.5], idea: 'Recuperación: regenerativo para los que jugaron y compensatorio para los que jugaron poco (menos de 60′).' },
  tactico: { nombre: 'Táctico', m2: 60, series: [3, 4, 1.5], idea: 'Día táctico: el tema del día de lo analítico al juego real (técnica → situación → partido).' }
};
const MODELO_DIA = {
  tension: [['calentamiento', 18], ['fuerza_inferior', 20], ['posicional', 16], ['juego_reducido', 20], ['vuelta_calma', 6]],
  duracion: [['calentamiento', 18], ['posicional', 18], ['tactica', 16], ['partido', 24], ['preventivo', 8], ['vuelta_calma', 6]],
  velocidad: [['calentamiento', 12], ['aceleracion', 10], ['velocidad_maxima', 8], ['finalizacion', 14], ['juego_reducido', 14], ['vuelta_calma', 5]],
  activacion: [['calentamiento', 15], ['aceleracion', 6], ['balon_parado', 14], ['posicional', 10], ['vuelta_calma', 5]],
  recuperacion: [['calentamiento', 15], ['core', 10], ['compensatorio', 15], ['vuelta_calma', 15]],
  tactico: [['calentamiento', 15], ['tecnica', 12], ['tactica', 20], ['partido', 22], ['preventivo', 8], ['vuelta_calma', 5]]
};
// Variantes del día de tensión según lo que se quiera trabajar
const MODELO_OBJETIVO = {
  fuerza: ['tension'], fuerza_superior: ['tension', [['fuerza_inferior', 'fuerza_superior']]],
  salto: ['tension', [['fuerza_inferior', 'saltos']]], cambio_direccion: ['tension', [['fuerza_inferior', 'cambio_direccion']], [['preventivo', 8]]],
  resistencia: ['duracion'], velocidad: ['velocidad'], activacion: ['activacion'], recuperacion: ['recuperacion'], tecnico_tactica: ['tactico']
};
// Qué tipo de día es: por lo que se pide y, si no, por los días al partido
function tipoDeDia(objetivos, md, mdMas) {
  const objs = [].concat(objetivos ?? []);
  if (objs.length === 1 && MODELO_OBJETIVO[objs[0]]) return MODELO_OBJETIVO[objs[0]][0];
  if (mdMas === 1) return 'recuperacion';
  if (md === 1 || md === 0) return 'activacion';
  if (md === 2) return 'velocidad';
  if (md === 3) return 'duracion';
  if (md != null && md >= 4) return 'tension';
  return objs.includes('resistencia') ? 'duracion' : objs.includes('velocidad') ? 'velocidad' : 'tension';
}
function estructuraModelo(objetivo, duracion) {
  const [tipo, cambios = [], extra = []] = MODELO_OBJETIVO[objetivo];
  let b = MODELO_DIA[tipo].map(([c, m]) => [c, m]);
  for (const [de, a] of cambios) b = b.map(([c, m]) => [c === de ? a : c, m]);
  for (const [c, m] of extra) b.splice(b.length - 1, 0, [c, m]);
  const max = tipo === 'activacion' || tipo === 'recuperacion' ? 60 : tipo === 'velocidad' ? 75 : duracion;   // velocidad: 60-75′
  return ajustarMinutos(b.map(([contenido, min]) => ({ contenido, min })), Math.min(duracion, max));
}

// Medidas de una tarea con balón: m² por jugador del día (juegos) o la tabla del Barça (juego de posición)
const ESPACIOS_POSICION = [[8, 14, 12], [10, 18, 20], [11, 16, 18], [13, 20, 24], [15, 22, 26], [17, 29, 25], [19, 30, 26]];
const redondear5 = (x) => Math.max(5, Math.round(x / 5) * 5);
function espacioTarea(contenido, jugadores, tipoDia) {
  const n = jugadores || 10;
  if (contenido === 'rondo') { const l = Math.max(6, Math.round(Math.sqrt(n * 14))); return `${l} × ${l} m`; }
  if (contenido === 'posicional') {
    const [, l, a] = ESPACIOS_POSICION.reduce((m, x) => (Math.abs(x[0] - n) < Math.abs(m[0] - n) ? x : m));
    return `${l} × ${a} m`;
  }
  const m2 = TIPOS_DIA[tipoDia]?.m2 ?? 60;
  const area = n * (contenido === 'partido' ? Math.max(m2, 70) : m2);
  const largo = redondear5(Math.sqrt(area * 1.45)), ancho = redondear5(area / largo);
  return `${largo} × ${ancho} m (≈${Math.round(area / n)} m² por jugador)`;
}
const minSeg = (min) => { const s = Math.round(min * 60); const m = Math.floor(s / 60), r = s % 60; return r ? `${m}′${String(r).padStart(2, '0')}″` : `${m}′`; };
// Series, minutos por serie y pausa según el día; el total cabe en los minutos del bloque
function seriesTarea(contenido, min, tipoDia) {
  if (contenido === 'rondo') { const n = min >= 9 ? 3 : 2; return { n, t: Math.max(1.5, (min - (n - 1) * 0.75) / n), p: 0.75 }; }
  if (contenido === 'partido') { const p = 2; const n = min >= 18 ? 2 : 1; return { n, t: Math.max(5, (min - (n - 1) * p) / n), p }; }
  const [n0, t0, p] = TIPOS_DIA[tipoDia]?.series ?? [3, 4, 1.5];
  let n = Math.max(2, Math.round((min + p) / (t0 + p)));
  if (contenido === 'posicional' && tipoDia === 'tension') n = Math.min(n, 5);
  return { n, t: Math.max(1.5, (min - (n - 1) * p) / n), p };
}
// Cuántos jugadores debe tener cada tarea con balón según el día (Barça: tensión 3v3-5v5, velocidad 5v5-8v8, duración 7v7-11v11)
const JUGADORES_DIA = { tension: [6, 13], velocidad: [10, 18], duracion: [14, 24], activacion: [8, 16], recuperacion: [6, 13], tactico: [10, 24] };
// Temas que encajan con cada tipo de día
const TEMAS_DIA_TIPO = { tension: ['presion', 'transicion', 'finalizacion'], duracion: ['posesion', 'salida', 'transicion'], velocidad: ['transicion', 'finalizacion'],
  activacion: ['finalizacion', 'posesion'], recuperacion: ['posesion'], tactico: ['posesion', 'salida', 'defensa', 'presion'] };
const temaPedidoDe = (peticion) => Object.entries(TEMAS_TACTICOS).find(([, t]) => t.palabras.some((p) => normalizar(peticion ?? '').includes(p)))?.[0] ?? null;
// La regla que mete el tema del día en cada tarea
const REGLA_TEMA = {
  presion: 'Regla: tras perder, 6″ para recuperar; si se roba en ese tiempo, el gol vale doble',
  transicion: 'Regla: tras robar, gol en menos de 10″ vale doble',
  posesion: 'Regla: 8 pases seguidos = 1 punto; buscar al tercer hombre',
  finalizacion: 'Regla: dentro del área, rematar a 1-2 toques',
  salida: 'Regla: se empieza siempre desde el portero; superar la 1.ª línea de presión = 1 punto',
  defensa: 'Regla: el que defiende suma 1 punto si roba y sale conduciendo por una línea'
};
function dosisTarea(contenido, tarea, min, tipoDia, tema, jugadoresEquipo) {
  if (contenido === 'calentamiento') contenido = 'rondo';
  if (!['rondo', 'posicional', 'juego_reducido', 'partido', 'tactica', 'transiciones', 'compensatorio'].includes(contenido)) return {};
  const c = contenido === 'compensatorio' ? 'juego_reducido' : contenido;
  const porDefecto = { tension: 11, duracion: 19, velocidad: 13, activacion: 12, recuperacion: 10, tactico: 16 }[tipoDia] ?? 12;
  const jugadores = jugadoresDelEjercicio(tarea) ?? (c === 'partido' ? Math.min(22, jugadoresEquipo || 18) : c === 'juego_reducido' ? (tipoDia === 'duracion' ? 14 : 10) : porDefecto);
  const { n, t, p } = seriesTarea(c, min, tipoDia);
  const esp = c === 'tactica' ? 'Medio campo' : espacioTarea(c, jugadores, tipoDia);
  const partes = [`${n} × ${minSeg(t)}, ${minSeg(p)} de pausa`, esp];
  if (c === 'rondo') partes.push('1-2 toques · el que pierde, al centro');
  if (tipoDia === 'velocidad' && c !== 'rondo') partes.push('a tope: pausa completa entre series');
  const temaRegla = c === 'posicional' && tema === 'finalizacion' ? 'posesion' : tema;   // en un juego de posición no hay área
  if (temaRegla && REGLA_TEMA[temaRegla] && c !== 'rondo') partes.push(REGLA_TEMA[temaRegla]);
  if (contenido === 'compensatorio') partes.unshift('Solo los que jugaron < 60′');
  return { series: n, tiempo_min: Math.round(min), espacio: esp.split(' (')[0], jugadores, observaciones: partes.join(' · ') };
}

// El bloque que define cada objetivo cuando se juntan varios (27/12/2026). Antes se cogía el primero de su
// estructura y «Fuerza + resistencia» se quedaba sin resistencia (cogía la posesión).
const BLOQUE_CLAVE = {
  fuerza: [['fuerza_inferior', 22]], fuerza_superior: [['fuerza_superior', 18]],
  velocidad: [['aceleracion', 12], ['velocidad_maxima', 12]], cambio_direccion: [['cambio_direccion', 15]],
  salto: [['saltos', 15]], resistencia: [['intermitente', 14]],
  tecnico_tactica: [['tactica', 18], ['posicional', 15]]
};
const SESION_CORTA = ['recuperacion', 'activacion'];   // como mucho 60′
function estructuraPara(objetivos, duracion) {
  const lista = [...objetivos];
  if (lista.length === 1 && SESION_CORTA.includes(lista[0])) duracion = Math.min(duracion, 60);
  let base;
  if (lista.length > 1) {
    // Varios objetivos: calentamiento, el bloque clave de cada uno en orden de fatiga, juego y calma.
    // Con 3 o más, un bloque por objetivo para que ninguno se quede en 5′.
    const ord = lista.filter((o) => BLOQUE_CLAVE[o]).sort((a, b) => ORDEN_FATIGA.indexOf(a) - ORDEN_FATIGA.indexOf(b));
    base = [['calentamiento', 15]];
    for (const o of ord) base.push(...BLOQUE_CLAVE[o].slice(0, ord.length >= 3 ? 1 : 2));
    if (!base.some(([c]) => ['partido', 'juego_reducido'].includes(c))) base.push([ord.includes('tecnico_tactica') ? 'partido' : 'juego_reducido', 15]);
    base.push(['vuelta_calma', 5]);
  } else if (MODELO_OBJETIVO[lista[0]]) return estructuraModelo(lista[0], duracion);
  else base = ESTRUCTURA_DEFECTO[lista[0]] ?? ESTRUCTURA_DEFECTO.auto;
  return ajustarMinutos(base.map(([contenido, min]) => ({ contenido, min })), duracion);
}
// Escala los minutos para que sumen la duración (el calentamiento y la calma casi no cambian)
function ajustarMinutos(bloques, duracion) {
  const fijos = (b) => ['calentamiento', 'vuelta_calma'].includes(b.contenido);
  const suma = bloques.reduce((a, b) => a + b.min, 0);
  const sumaVar = bloques.filter((b) => !fijos(b)).reduce((a, b) => a + b.min, 0);
  if (!sumaVar || suma === duracion) return bloques;
  const k = Math.max(0.4, (duracion - (suma - sumaVar)) / sumaVar);
  const out = bloques.map((b) => (fijos(b) ? { ...b } : { ...b, min: Math.max(5, Math.round(b.min * k)) }));
  const dif = duracion - out.reduce((a, b) => a + b.min, 0);
  const ultimo = [...out].reverse().find((b) => !fijos(b));
  if (ultimo) ultimo.min = Math.max(5, ultimo.min + dif);
  return out;
}

// Progresión de la carga (la pretemporada cambia la fase; una sesión suelta, «desarrollo»)
const FASES_CARGA = {
  adaptacion: { series: 3, reps: 10, int: '60-65 % 1RM · RIR 4 · 90″ de pausa', rir: 'RIR 4', nordico: 5, saltoSeries: 2, sprints: 5, vift: 90 },
  desarrollo: { series: 4, reps: 8, int: '70 % 1RM · RIR 3 · 2′ de pausa', rir: 'RIR 3', nordico: 6, saltoSeries: 3, sprints: 6, vift: 95 },
  maxima: { series: 4, reps: 5, int: '80 % 1RM · RIR 2 · 2-3′ de pausa', rir: 'RIR 2', nordico: 8, saltoSeries: 4, sprints: 6, vift: 100 },
  descarga: { series: 3, reps: 5, int: '75 % 1RM · RIR 3 · 2′ de pausa', rir: 'RIR 3', nordico: 5, saltoSeries: 2, sprints: 4, vift: 90 }
};

// ---------------------------------------------------------------------
// PROGRESIÓN EN TEMPORADA (27/12/2026): mesociclos de 4 semanas (3 de carga que sube + 1 de descarga).
//  semana 1 · adaptación → 2 · desarrollo → 3 · carga máxima → 4 · descarga.
// La semana del ciclo se cuenta desde el lunes de inicio (por equipo, en este navegador:
// «futtest-ciclo:<equipo>»; por defecto, el primer lunes de este mes). El entrenador la cambia en
// Proponer sesión / Proponer la semana («Semana del ciclo»). Si la carga del equipo está alta
// (A:C > 1,3) o el wellness está mal en ≥ 30 %, se pasa a descarga aunque no toque.
// La pretemporada sigue con sus propias fases (pretemporada-motor.js).
const FASES_CICLO = ['adaptacion', 'desarrollo', 'maxima', 'descarga'];
const TEXTO_FASE_CICLO = {
  adaptacion: 'Fuerza al 60-65 % y menos series: base técnica.',
  desarrollo: 'Fuerza al 70 %, 4 series: se sube la carga.',
  maxima: 'Fuerza al 80 %, más nórdicos y saltos: la semana más dura.',
  descarga: 'Menos series y volumen para asimilar lo trabajado.'
};
const NOMBRE_FASE_CICLO = { adaptacion: 'introducción', desarrollo: 'desarrollo', maxima: 'carga máxima', descarga: 'descarga' };
const claveCiclo = () => 'futtest-ciclo:' + (estado.equipoActual ?? '');
function inicioDelCiclo() {
  try { const v = localStorage.getItem(claveCiclo()); if (v) return v; } catch { /* nada */ }
  const hoy = new Date(); let d = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  while (d.getDay() !== 1) d = sumarDias(d, 1);
  return fechaISO(d);
}
function semanaDelCiclo(fecha) {
  const lunes = (f) => { const d = aFecha(f); return sumarDias(d, -((d.getDay() + 6) % 7)); };
  const semanas = Math.round((lunes(fecha) - lunes(inicioDelCiclo())) / (7 * 86400000));
  return ((semanas % 4) + 4) % 4;   // 0..3
}
// Pone la semana del ciclo que es la de esta fecha (0..3): mueve el lunes de inicio
function ponerSemanaDelCiclo(fecha, n) {
  const d = aFecha(fecha); const lunes = sumarDias(d, -((d.getDay() + 6) % 7));
  try { localStorage.setItem(claveCiclo(), fechaISO(sumarDias(lunes, -7 * n))); } catch { /* nada */ }
}
// Chips «Semana del ciclo: 1 2 3 4» para una fecha
function selectorCiclo(fecha, alCambiar) {
  const caja = crear('div', 'propuesta-chips selector-ciclo');
  const pintar = () => {
    caja.innerHTML = '';
    const n = semanaDelCiclo(fecha);
    FASES_CICLO.forEach((f, i) => {
      const b = crear('button', 'chip-boton mini' + (i === n ? ' activo' : ''), `${i + 1} · ${NOMBRE_FASE_CICLO[f]}`);
      b.type = 'button'; b.dataset.semanaCiclo = i; b.setAttribute('aria-pressed', String(i === n));
      b.addEventListener('click', () => { ponerSemanaDelCiclo(fecha, i); pintar(); alCambiar?.(i); });
      caja.appendChild(b);
    });
  };
  pintar();
  return caja;
}

// Fase de carga de una sesión en temporada, con el motivo
function faseDelCiclo(ctx, fecha) {
  const n = semanaDelCiclo(fecha ?? ctx?.fecha ?? fechaISO(new Date()));
  let fase = FASES_CICLO[n], motivo = `Semana ${n + 1} de 4 del ciclo: ${NOMBRE_FASE_CICLO[fase]}`;
  const malos = ctx?.disponibles?.length ? ctx.wellnessMal.length / ctx.disponibles.length : 0;
  if (fase !== 'descarga' && ctx?.acwrMedio != null && ctx.acwrMedio > UMBRALES_TEST.acwrVigilar) { fase = 'descarga'; motivo += ' → descarga por la carga alta del equipo'; }
  else if (fase !== 'descarga' && malos >= 0.3) { fase = 'descarga'; motivo += ' → descarga por el wellness'; }
  return { fase, n, motivo };
}

// Cuántos jugadores juegan en un ejercicio («4 vs 4 + 2 comodines con porteros» = 12)
function jugadoresDelEjercicio(nombre) {
  const m = normalizar(nombre).match(/(\d+)\s*(?:vs|contra|c)\s*(\d+)(?:\s*\+\s*(\d+))?/);
  if (!m) return null;
  let n = Number(m[1]) + Number(m[2]) + Number(m[3] ?? 0);
  if (/portero/.test(normalizar(nombre))) n += 2;
  return n;
}
function consignaGrupos(nombre, jugadores) {
  const n = jugadoresDelEjercicio(nombre);
  if (!n || !jugadores || jugadores < n) return null;
  const campos = Math.floor(jugadores / n), sobran = jugadores - campos * n;
  if (campos < 2 && !sobran) return null;
  return `${jugadores} jugadores: ${campos === 1 ? 'un campo' : campos + ' campos a la vez'}${sobran ? `, ${sobran} ${sobran === 1 ? 'entra' : 'entran'} como comodín o rota${sobran === 1 ? '' : 'n'}` : ''}`;
}

// Llena un bloque con ejercicios del repositorio
function llenarBloque(ctx, prop, bloque, opciones) {
  const C = CONTENIDOS[bloque.contenido];
  if (!C) return;
  const fase = FASES_CARGA[opciones.fase ?? 'desarrollo'];
  const min = bloque.min;
  const fisico = !C.tt && C.minPorEj < 99;
  // Nº de ejercicios: los minutos entre lo que ocupa cada uno (mínimo 1, como mucho los huecos que hay)
  let n = C.tt || C.minPorEj >= 99 ? 1 : Math.max(1, Math.min(C.huecos.length, Math.round(min / C.minPorEj)));
  if (bloque.contenido === 'calentamiento') n = min >= 12 ? 2 : 1;
  // Un bloque de balón de 20′ o más se reparte en dos tareas (nadie hace 30′ la misma rueda de pases)
  // (en las sesiones modelo cada bloque es una tarea larga con sus series: no se parte)
  const dosConBalon = !prop.tipoDia && C.tt && min >= 20 && !['partido', 'rondo'].includes(bloque.contenido);
  const huecos = dosConBalon ? [C.huecos[0], C.huecos[0]] : C.huecos.slice(0, n);
  const minPorEj = Math.max(3, Math.floor(min / huecos.length));
  let iHueco = 0;
  const conNecesidad = C.parte === 'principal' && fisico;
  let k = 0;
  const puestas = [];
  for (const h of huecos) {
    const segundaConBalon = dosConBalon && k++ === 1;
    const rango = prop.tipoDia && C.tt && ['posicional', 'juego_reducido', 'partido', 'tactica', 'transiciones', 'compensatorio'].includes(bloque.contenido) ? JUGADORES_DIA[prop.tipoDia] : null;
    const op = { quiere: h.quiere, evita: h.evita ?? [], conNecesidad, necesarias: false, excluir: [...(opciones.excluir ?? [])],
      tema: C.tt ? prop.tema : null, orientacion: h.orientacion ?? null, uso: h.uso ?? null, jugadoresEntre: rango };
    // Con balón, primero una tarea del tema del día (así toda la sesión tiene un hilo)
    const conTema = C.tt && prop.tema && !['rondo', 'finalizacion', 'balon_parado', 'tecnica'].includes(bloque.contenido);
    let elegido = conTema ? elegirEjercicios(ctx, prop, h.tipo, 1, { ...op, soloQuiere: true, soloTema: true })[0] : null;
    if (!elegido) elegido = elegirEjercicios(ctx, prop, h.tipo, 1, { ...op, soloQuiere: true })[0];
    if (!elegido && rango) elegido = elegirEjercicios(ctx, prop, h.tipo, 1, { ...op, soloQuiere: true, jugadoresEntre: null })[0];
    if (!elegido && (h.soloUno || segundaConBalon)) continue;   // la segunda tarea de balón solo si encaja de verdad
    if (!elegido) elegido = elegirEjercicios(ctx, prop, h.tipo, 1, { ...op, soloQuiere: false })[0];
    if (!elegido) continue;
    // El primero se lleva los minutos que sobran del reparto (15′ en dos = 8′ + 7′)
    const minEj = bloque.contenido === 'calentamiento' && h.tipo === 'fuerza' ? 4 : minPorEj + (iHueco++ === 0 ? min - minPorEj * huecos.length : 0);
    const carga = { ...h.carga(minEj, fase) };
    // Sesión modelo: formato, medidas, series × minutos, pausa y regla del tema
    if (prop.tipoDia && h.tipo === 'tecnico_tactica') Object.assign(carga, dosisTarea(bloque.contenido, elegido, minEj, prop.tipoDia, prop.tema, opciones.jugadores));
    if (h.tipo === 'tecnico_tactica') {
      const grupos = consignaGrupos(elegido, opciones.jugadores);
      if (grupos) carga.observaciones = [carga.observaciones, grupos].filter(Boolean).join(' · ');
    }
    const t = anadir(prop, h.tipo, elegido, C.parte, C.nombre, ctx, carga);
    if (t) puestas.push(t);
    if (t) {
      t._bloque = bloque.contenido;
      if (C.tt && t.tipo === 'tecnico_tactica' && !t.contenido && ['posicional', 'tactica', 'transiciones', 'partido', 'juego_reducido'].includes(bloque.contenido)) {
        t.contenido = TEMAS_TACTICOS[prop.tema]?.nombre ?? null;
      }
    }
  }
  // Si la segunda tarea de balón no salió, la primera se queda con todos los minutos del bloque
  if (dosConBalon && puestas.length === 1 && puestas[0].tiempo_min) {
    const t0 = puestas[0];
    Object.assign(t0, ajustarCarga({ ...t0, ...C.huecos[0].carga(min, fase) }, prop.factor));
    const grupos = consignaGrupos(t0.nombre_tarea, opciones.jugadores);
    if (grupos) t0.observaciones = [t0.observaciones, grupos].filter(Boolean).join(' · ');
  }
}

// La sesión entera a partir de los bloques
function sesionPorBloques(ctx, bloques, { objetivo = 'auto', duracion, semilla = 0, peticion = '', jugadores = null, fase = null, excluir = [], idea = null } = {}) {
  const ciclo = fase ? null : faseDelCiclo(ctx);
  fase = fase ?? ciclo.fase;
  const sumaBloques = bloques.reduce((a, b) => a + b.min, 0);
  const D = SESION_CORTA.includes(objetivo) ? Math.min(duracion ?? sumaBloques, sumaBloques) : (duracion ?? sumaBloques);
  // Las reglas fijas (avisos, factor de carga, tema táctico, resumen) salen de proponerSesion
  // La fecha entra en la semilla: dos días con el mismo objetivo no salen con los mismos ejercicios
  const dia = ctx.fecha ? Math.floor(aFecha(ctx.fecha).getTime() / 86400000) : 0;
  const semillaDia = semilla + (objetivo === 'auto' ? 0 : dia);
  const prop = proponerSesion(ctx, { objetivo, duracion: D, semilla: semillaDia, peticion });
  prop.tareas = [];
  prop.duracion = D;
  prop.porBloques = bloques.map((b) => ({ ...b }));
  // Tipo de día del microciclo (tensión, duración, velocidad…): manda el espacio y las series de las tareas con balón
  prop.tipoDia = tipoDeDia(objetivo, ctx.diasAlPartido, ctx.diasDesdePartido);
  if (['activacion', 'recuperacion'].includes(prop.objetivo)) prop.tipoDia = prop.objetivo;
  if (!temaPedidoDe(peticion) && TEMAS_DIA_TIPO[prop.tipoDia]) { const tt = TEMAS_DIA_TIPO[prop.tipoDia]; prop.tema = tt[(semillaDia % tt.length + tt.length) % tt.length]; }
  const pet = normalizar(peticion ?? '');
  const temaPedido = Object.entries(TEMAS_TACTICOS).find(([, t]) => t.palabras.some((p) => pet.includes(p)))?.[0];
  if (temaPedido) prop.tema = temaPedido;
  for (const b of bloques) llenarBloque(ctx, prop, b, { jugadores: jugadores ?? ctx.disponibles?.length, fase, excluir });
  // Nombre y explicación según lo que hay de verdad en la sesión
  const nombres = [...new Set(bloques.filter((b) => CONTENIDOS[b.contenido]?.parte === 'principal').map((b) => CONTENIDOS[b.contenido].nombre.split(' · ')[0]))];
  if (!idea) prop.nombreObjetivo = nombres.slice(0, 3).join(' + ') || prop.nombreObjetivo;   // automática: el nombre del objetivo
  const fisicoMin = bloques.filter((b) => CONTENIDOS[b.contenido] && !CONTENIDOS[b.contenido].tt && !['calentamiento', 'vuelta_calma'].includes(b.contenido)).reduce((a, b) => a + b.min, 0);
  if (idea && TIPOS_DIA[prop.tipoDia]) idea = `${TIPOS_DIA[prop.tipoDia].idea} Tema del día: ${TEMAS_TACTICOS[prop.tema]?.nombre ?? prop.tema}.`;
  prop.idea = (idea ? idea + ' ' : `Sesión de ${D}′ con la estructura marcada: ${bloques.map((b) => `${CONTENIDOS[b.contenido]?.nombre.toLowerCase()} (${b.min}′)`).join(', ')}. `) +
    (fisicoMin ? `${fisicoMin}′ de trabajo físico.` : '') +
    (idea ? '' : ' Los bloques van en el orden elegido; si hay velocidad, mejor antes que la fuerza y la resistencia.');
  prop.fase = fase;
  if (ciclo) {
    prop.ciclo = ciclo;
    prop.avisos.push({ nivel: 'info', texto: `${ciclo.motivo}. ${TEXTO_FASE_CICLO[fase]}` });
  }
  prop.explicacion = explicacionAutomatica(ctx, prop);
  prop.duracionReal = D;
  return prop;
}

// ---------------------------------------------------------------------
// PANTALLA: «Estructura» dentro de Proponer sesión
// ---------------------------------------------------------------------
// pr (de propuesta.js) guarda: pr.conEstructura (true/false), pr.estructura ([{contenido, min}]), pr.jugadores
function pintarEstructura() {
  const caja = $('propuesta-estructura');
  if (!caja) return;
  caja.innerHTML = '';
  const seg = crear('div', 'propuesta-chips');
  for (const [v, t, ic] of [[false, 'Automática', 'ti-wand'], [true, 'La marco yo', 'ti-list-details']]) {
    const b = crear('button', 'chip-boton' + (!!pr.conEstructura === v ? ' activo' : ''), ' ' + t);
    b.type = 'button'; b.prepend(icono(ic)); b.setAttribute('aria-pressed', String(!!pr.conEstructura === v));
    b.dataset.estructura = v ? 'si' : 'no';
    b.addEventListener('click', () => {
      pr.conEstructura = v;
      if (v && !pr.estructura?.length) pr.estructura = estructuraPara(pr.objetivos, pr.duracion);
      pintarEstructura();
    });
    seg.appendChild(b);
  }
  caja.appendChild(seg);
  if (!pr.conEstructura) {
    caja.appendChild(crear('p', 'suave propuesta-nota', 'El motor reparte el tiempo según el objetivo y el día.'));
    return;
  }
  const lista = crear('div', 'estructura-lista');
  pr.estructura.forEach((b, i) => {
    const fila = crear('div', 'estructura-fila');
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Contenido del bloque ' + (i + 1));
    for (const [k, c] of Object.entries(CONTENIDOS)) sel.appendChild(new Option(c.nombre, k, false, k === b.contenido));
    sel.addEventListener('change', () => { b.contenido = sel.value; pintarEstructura(); });
    const min = document.createElement('input');
    min.type = 'number'; min.min = 3; min.max = 90; min.value = b.min; min.inputMode = 'numeric';
    min.setAttribute('aria-label', 'Minutos del bloque ' + (i + 1));
    min.addEventListener('input', () => { if (min.value) { b.min = Math.max(3, Math.min(90, Number(min.value))); pintarSumaEstructura(); } });
    const boton = (ic, titulo, fn) => { const x = crear('button', 'icono-redondo pequeno'); x.type = 'button'; x.title = titulo; x.setAttribute('aria-label', titulo); x.appendChild(icono(ic)); x.addEventListener('click', fn); return x; };
    fila.append(icono(CONTENIDOS[b.contenido]?.icono ?? 'ti-point'), sel, min, crear('span', 'suave', '′'),
      boton('ti-arrow-up', 'Subir', () => { if (i) { [pr.estructura[i - 1], pr.estructura[i]] = [pr.estructura[i], pr.estructura[i - 1]]; pintarEstructura(); } }),
      boton('ti-arrow-down', 'Bajar', () => { if (i < pr.estructura.length - 1) { [pr.estructura[i + 1], pr.estructura[i]] = [pr.estructura[i], pr.estructura[i + 1]]; pintarEstructura(); } }),
      boton('ti-x', 'Quitar', () => { pr.estructura.splice(i, 1); pintarEstructura(); }));
    lista.appendChild(fila);
  });
  caja.appendChild(lista);
  const pie = crear('div', 'estructura-pie');
  const mas = crear('button', 'enlace-texto', '+ Añadir bloque'); mas.type = 'button';
  mas.addEventListener('click', () => { pr.estructura.splice(Math.max(0, pr.estructura.length - 1), 0, { contenido: 'juego_reducido', min: 15 }); pintarEstructura(); });
  const repartir = crear('button', 'enlace-texto', 'Cuadrar con la duración'); repartir.type = 'button';
  repartir.addEventListener('click', () => { pr.estructura = ajustarMinutos(pr.estructura, pr.duracion); pintarEstructura(); });
  const deNuevo = crear('button', 'enlace-texto', 'Volver a la del objetivo'); deNuevo.type = 'button';
  deNuevo.addEventListener('click', () => { pr.estructura = estructuraPara(pr.objetivos, pr.duracion); pintarEstructura(); });
  const suma = crear('span', 'estructura-suma'); suma.id = 'estructura-suma';
  pie.append(mas, repartir, deNuevo, suma);
  caja.appendChild(pie);
  pintarSumaEstructura();
}
function pintarSumaEstructura() {
  const s = $('estructura-suma');
  if (!s || !pr.estructura) return;
  const total = pr.estructura.reduce((a, b) => a + b.min, 0);
  s.textContent = `Suma: ${total}′ de ${pr.duracion}′`;
  s.classList.toggle('mal', total !== pr.duracion);
}

// Lo llama calcularPropuesta() de propuesta.js
function proponerSegunOpciones(ctx, opciones) {
  if (pr.conEstructura && pr.estructura?.length) {
    return sesionPorBloques(ctx, pr.estructura, { ...opciones, duracion: pr.estructura.reduce((a, b) => a + b.min, 0), jugadores: pr.jugadores || null });
  }
  return sesionAutomatica(ctx, opciones);
}

// Estructura automática (27/12/2026): antes usaba las plantillas antiguas, que elegían por palabras.
// Ahora: las reglas de proponerSesion() deciden el objetivo (partido cerca → activación, ayer partido →
// recuperación, «Según los test» → el del día) y la sesión se arma con los bloques, los usos, el material
// del club y la fase del ciclo. Con la petición sin IA: «sin fuerza», «sin saltos», «sin sprint», «más balón».
function sesionAutomatica(ctx, opciones = {}) {
  // Las reglas antiguas solo conocen los objetivos de PLANTILLAS: «tren superior» se le pasa como fuerza
  const pedidos = [].concat(opciones.objetivo ?? 'auto');
  const paraReglas = (o) => (o === 'auto' || PLANTILLAS[o] ? o : o === 'fuerza_superior' ? 'fuerza' : 'tecnico_tactica');
  const reglas = [...new Set(pedidos.map(paraReglas))];
  const base = proponerSesion(ctx, { ...opciones, objetivo: reglas.length > 1 ? reglas : reglas[0] });
  // Si las reglas no cambiaron el objetivo (partido cerca, ayer partido…), se usa lo pedido tal cual
  const cambiado = !base.objetivos?.every((o) => reglas.includes(o)) || pedidos.includes('auto');
  const objs = cambiado ? (base.objetivos?.length ? base.objetivos : [base.objetivo ?? 'auto'])
    : [...pedidos].sort((a, b) => ORDEN_FATIGA.indexOf(a) - ORDEN_FATIGA.indexOf(b));   // en orden de fatiga
  if (ctx.diasAlPartido === 2) base.duracion = Math.min(base.duracion, 75);   // MD-2: 60-75′
  let est = estructuraPara(objs, base.duracion);
  const pet = normalizar(opciones.peticion ?? '');
  const quita = (grupos) => { est = est.filter((b) => !grupos.includes(CONTENIDOS[b.contenido]?.grupo)); };
  if (/sin (fuerza|gimnasio|pesas)|quita(r)? (la )?fuerza/.test(pet)) quita(['fuerza']);
  if (/sin (saltos|salto)/.test(pet)) quita(['salto']);
  if (/sin (sprint|carrera|velocidad)/.test(pet)) quita(['velocidad']);
  if (/mas balon|con balon/.test(pet)) est = est.map((b) => (['intermitente', 'rsa'].includes(b.contenido) ? { ...b, contenido: 'juego_reducido' } : b));
  // Los mínimos de la semana también en una sesión suelta: si no hay fuerza de piernas, preventivo (nórdico y Copenhague)
  const tipo = tipoDeDia(objs, ctx.diasAlPartido, ctx.diasDesdePartido);
  if (typeof completarEstructura === 'function' && !['velocidad', 'activacion', 'recuperacion'].includes(tipo)) est = completarEstructura(est, objs.join('+'), 'equilibrada', base.duracion, ctx.diasAlPartido);
  est = ajustarMinutos(est, base.duracion);
  const reglasFinal = [...new Set(objs.map(paraReglas))];
  const objetivo = reglasFinal.length > 1 ? reglasFinal : reglasFinal[0];
  const prop = sesionPorBloques(ctx, est, { ...opciones, objetivo, duracion: base.duracion, jugadores: pr?.jugadores || null, idea: base.idea });
  if (!cambiado) prop.nombreObjetivo = objs.map((o) => NOMBRE_OBJETIVO[o] ?? (o === 'fuerza_superior' ? 'Tren superior' : o)).join(' + ');
  return prop;
}

// Las opciones de la pantalla se repintan con la estructura; al cambiar objetivo o duración se ajusta
const pintarOpcionesPropuestaOriginal = pintarOpcionesPropuesta;
pintarOpcionesPropuesta = function () {
  pintarOpcionesPropuestaOriginal();
  const clave = [...pr.objetivos].sort().join('+') + '|' + pr.duracion;
  if (pr.conEstructura && pr._claveEstructura && pr._claveEstructura !== clave) {
    const mismoObjetivo = pr._claveEstructura.split('|')[0] === clave.split('|')[0];
    pr.estructura = mismoObjetivo ? ajustarMinutos(pr.estructura, pr.duracion) : estructuraPara(pr.objetivos, pr.duracion);
  }
  pr._claveEstructura = clave;
  // Duración a medida
  // Semana del ciclo (progresión en temporada)
  const cicloCaja = $('propuesta-ciclo');
  if (cicloCaja && estado.editor?.fecha) { cicloCaja.innerHTML = ''; cicloCaja.appendChild(selectorCiclo(estado.editor.fecha)); }
  const otra = $('propuesta-duracion-otra');
  if (otra && document.activeElement !== otra) otra.value = [60, 75, 90].includes(pr.duracion) ? '' : pr.duracion;
  const jug = $('propuesta-jugadores');
  if (jug && document.activeElement !== jug) jug.value = pr.jugadores ?? '';
  pintarEstructura();
  // Los ajustes van plegados; se abren solos si ya se usa alguno
  const aj = $('propuesta-ajustes');
  if (aj && (pr.conEstructura || pr.jugadores || ![60, 75, 90].includes(pr.duracion) || $('propuesta-peticion')?.value)) aj.open = true;
};
$('propuesta-duracion-otra')?.addEventListener('change', (e) => {
  const v = Number(e.target.value);
  if (v >= 30 && v <= 150) { pr.duracion = v; pintarOpcionesPropuesta(); }
});
$('propuesta-jugadores')?.addEventListener('input', (e) => { pr.jugadores = e.target.value ? Math.max(2, Math.min(40, Number(e.target.value))) : null; });
