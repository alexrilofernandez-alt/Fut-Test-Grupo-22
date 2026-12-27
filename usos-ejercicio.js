// =====================================================================
// usos-ejercicio.js · Para qué sirve cada ejercicio físico (27/12/2026)
// ---------------------------------------------------------------------
// El motor de sesiones elegía los ejercicios buscando palabras en el
// nombre («sentadilla», «nórdico»…). Eso falla con nombres raros o nuevos.
// Ahora cada ejercicio físico de serie tiene escrito su USO (para qué
// hueco de la sesión vale) y cada hueco de sesion-bloques.js pide un uso.
//  · Ejercicios de serie: la tabla USOS_DE_SERIE (escrita a mano).
//  · Ejercicios creados por el entrenador: etiquetas «uso:<código>»
//    (las pone el motor de «Crear ejercicio», ejercicios.js).
//  · Si un ejercicio no tiene uso conocido, el motor vuelve a las palabras.
// Técnica y táctica no está aquí: se elige por orientación y formato.
// No cambia las tablas: es una lista en el código y etiquetas normales.
// =====================================================================

const USOS = {
  // fuerza
  bilateral: 'Fuerza bilateral (sentadilla, peso muerto, hip thrust, prensa)',
  unilateral: 'Fuerza a una pierna (zancada, búlgara, step-up)',
  isquios: 'Isquiotibiales (nórdico, curl, deslizamientos)',
  aductores: 'Aductores (Copenhague)',
  gemelo: 'Gemelo y sóleo',
  tibial: 'Tibial anterior',
  cuadriceps: 'Cuádriceps aislado o isométrico',
  core: 'Core (planchas, dead bug, bird dog)',
  antirrotacion: 'Antirrotación (Pallof)',
  empuje: 'Empuje de tren superior',
  traccion: 'Tracción de tren superior',
  potencia: 'Potencia (cargada, swing, lanzamientos)',
  activacion: 'Activación (glúteo, equilibrio, bandas)',
  tecnica_fuerza: 'Técnica de fuerza con poco peso',
  // salto
  vertical: 'Salto vertical',
  horizontal: 'Salto horizontal',
  reactivo: 'Salto reactivo (contacto corto)',
  unipodal: 'Salto a una pierna',
  lateral: 'Salto lateral',
  aterrizaje: 'Aterrizaje y estabilización',
  pogo: 'Saltos de tobillo (pogo, comba)',
  // velocidad
  aceleracion: 'Aceleración (0-20 m)',
  reaccion: 'Salida reactiva a una señal',
  resistido: 'Sprint resistido (trineo, cuesta, goma)',
  vmax: 'Velocidad máxima (lanzado, 30-40 m)',
  cambio_ritmo: 'Cambio de ritmo o curva',
  con_balon: 'Con balón',
  tecnica_carrera: 'Técnica de carrera',
  // cambio de dirección
  cd_cerrado: 'Cambio de dirección cerrado (180°)',
  cd_abierto: 'Cambio de dirección abierto (45-90°)',
  cd_reactivo: 'Agilidad reactiva',
  coordinacion: 'Coordinación (escalera, vallas)',
  // resistencia
  calentamiento: 'Calentamiento (FIFA 11+)',
  intermitente: 'Intermitente de alta intensidad',
  rsa: 'Sprint repetido (RSA)',
  hiit: 'HIIT largo (4 × 4′)',
  continua: 'Carrera continua o fartlek',
  regenerativa: 'Regenerativa (vuelta a la calma)',
  // técnica y táctica (solo los creados por el entrenador; los de serie se eligen por orientación y palabras)
  rondo: 'Rondo', tecnica: 'Técnica (pase, control, conducción)', duelo: 'Duelo', finalizacion: 'Finalización',
  posicional: 'Posesión / juego de posición', tactica: 'Táctica (ataque contra defensa)', transiciones: 'Transiciones',
  juego_reducido: 'Juego reducido', partido: 'Partido',
  // para niños o variar
  juego: 'Juego (fútbol base)'
};
const USO_DE_FORMATO = { rondo: 'rondo', rueda: 'tecnica', conduccion: 'tecnica', duelo: 'duelo', finalizacion: 'finalizacion',
  posesion: 'posicional', ataque: 'tactica', transicion: 'transiciones', reducido: 'juego_reducido', partido: 'partido' };

const USOS_DE_SERIE = {
  fuerza: {
    'Abducción con banda': ['activacion'], 'Aductor en polea': ['aductores'], 'Animales: oso, cangrejo y rana': ['juego'],
    'Bird dog': ['core'], 'Buenos días': ['bilateral'], 'Cargada de potencia': ['potencia'], 'Carretilla por parejas': ['juego'],
    'Circuito de fuerza con peso corporal': ['juego'], 'Copenhague corto': ['aductores'], 'Copenhague de aductores': ['aductores'],
    'Curl femoral con fitball': ['isquios'], 'Curl femoral tumbado': ['isquios'], 'Dead bug': ['core'], 'Deslizamientos de isquios': ['isquios'],
    'Dominadas': ['traccion'], 'Elevación de gemelos de pie': ['gemelo'], 'Elevación de gemelos sentado': ['gemelo'],
    'Equilibrio a una pierna con pases': ['activacion'], 'Excéntrico de gemelo en escalón': ['gemelo'], 'Extensión de cuádriceps': ['cuadriceps'],
    'Flexiones': ['empuje'], 'Hip thrust': ['bilateral'], 'Hip thrust a una pierna': ['unilateral'],
    'Isquios excéntrico con banda (nórdico asistido)': ['isquios'], 'Lanzamiento de balón medicinal': ['potencia'], 'Lucha de empuje por parejas': ['juego'],
    'Media sentadilla con salto': ['potencia'], 'Nórdico de isquiotibiales': ['isquios'], 'Pallof press': ['antirrotacion', 'core'],
    'Paseo del granjero': ['core'], 'Patada de glúteo en polea': ['activacion'], 'Peso muerto a una pierna': ['unilateral'],
    'Peso muerto convencional': ['bilateral'], 'Peso muerto rumano': ['bilateral'], 'Plancha con toques de balón': ['core'],
    'Plancha frontal': ['core'], 'Plancha lateral': ['core'], 'Prensa de piernas': ['bilateral'], 'Press de banca': ['empuje'],
    'Press militar': ['empuje'], 'Puenta de glúteo': ['activacion'], 'Puente de glúteo': ['activacion'], 'Puente de isquios a una pierna': ['isquios'],
    'Remo con mancuerna': ['traccion'], 'Remo invertido': ['traccion'], 'Rueda abdominal': ['core'], 'Sentadilla': ['bilateral'],
    'Sentadilla a una pierna en banco': ['unilateral'], 'Sentadilla con pica (técnica)': ['tecnica_fuerza'], 'Sentadilla con salto sin carga': ['potencia'],
    'Sentadilla española': ['cuadriceps'], 'Sentadilla frontal': ['bilateral'], 'Sentadilla goblet': ['bilateral'], 'Sentadilla isométrica en pared': ['cuadriceps'],
    'Sentadilla trasera': ['bilateral'], 'Step-up al cajón': ['unilateral'], 'Swing con kettlebell': ['potencia'], 'Tibial anterior en pared': ['tibial'],
    'Tira y afloja': ['juego'], 'Zancada búlgara': ['unilateral'], 'Zancada caminando': ['unilateral'], 'Zancada con pica en la espalda': ['tecnica_fuerza'],
    'Zancada frontal': ['unilateral'], 'Zancada lateral': ['unilateral']
  },
  salto: {
    'Bounding (saltos largos alternos)': ['horizontal'], 'Caída y estabilización': ['aterrizaje'], 'Drop jump': ['reactivo'], 'Drop jump desde 30 cm': ['reactivo'],
    'Multisaltos sobre líneas': ['reactivo'], 'Rayuela': ['juego'], 'Salto horizontal': ['horizontal'], 'Salto lateral a una pierna (skater)': ['unipodal', 'lateral'],
    'Salto vertical con balón medicinal': ['vertical'], 'Saltos a la comba': ['pogo'], 'Saltos al cajón': ['vertical'], 'Saltos al cajón a una pierna': ['unipodal'],
    'Saltos con chaleco lastrado': ['vertical'], 'Saltos con contramovimiento': ['vertical'], 'Saltos con contramovimiento continuos': ['vertical', 'reactivo'],
    'Saltos con giro de 180°': ['juego'], 'Saltos de cabeceo': ['vertical'], 'Saltos de rana': ['horizontal'], 'Saltos de tobillo (pogo)': ['pogo', 'reactivo'],
    'Saltos en aros': ['juego'], 'Saltos en zancada alternos': ['horizontal'], 'Saltos laterales sobre valla': ['lateral'], 'Saltos sobre conos bajos': ['reactivo'],
    'Saltos sobre vallas': ['reactivo'], 'Skipping con salto': ['tecnica_carrera'], 'Squat jump': ['vertical'], 'Triple salto a una pierna': ['horizontal', 'unipodal']
  },
  sprint: {
    'Aceleraciones': ['aceleracion'], 'Carrera de colores': ['juego', 'reaccion'], 'Carrera de skipping y sprint': ['tecnica_carrera', 'aceleracion'],
    'El pañuelo': ['juego', 'reaccion'], 'Persecución con salida de espaldas': ['reaccion'], 'Persecución por parejas': ['reaccion', 'juego'],
    'Relevos de velocidad': ['juego'], 'Salida en bajada de cadera (drop step)': ['aceleracion'], 'Salidas reactivas a la señal': ['reaccion'],
    'Sprint 10 m': ['aceleracion'], 'Sprint 15 m': ['aceleracion'], 'Sprint 20 m': ['aceleracion'], 'Sprint 30 m': ['vmax'], 'Sprint 40 m': ['vmax'],
    'Sprint 5 m': ['aceleracion'], 'Sprint con arrastre de trineo': ['resistido'], 'Sprint con cambio de ritmo': ['cambio_ritmo'],
    'Sprint con conducción 20 m': ['con_balon'], 'Sprint de 30 m con salida de pie': ['vmax'], 'Sprint en cuesta': ['resistido'], 'Sprint en curva': ['cambio_ritmo'],
    'Sprint lanzado': ['vmax'], 'Sprint lanzado 20 + 20 m': ['vmax'], 'Sprint repetido (RSA)': ['rsa'], 'Sprint resistido con goma por parejas': ['resistido'],
    'Sprint tras pase': ['reaccion', 'con_balon'], 'Técnica de carrera (skipping A y B)': ['tecnica_carrera']
  },
  cambio_direccion: {
    '1 vs 1 de agilidad hasta la puerta': ['cd_reactivo'], 'Agilidad reactiva con luces o colores': ['cd_reactivo'], 'Agilidad reactiva en Y': ['cd_reactivo'],
    'Aros de colores': ['juego'], 'Arrowhead (punta de flecha)': ['cd_abierto'], 'Cambio de dirección 505': ['cd_cerrado'], 'Cambios de dirección en zigzag': ['cd_abierto'],
    'Circuito de obstáculos': ['juego'], 'Circuito Illinois': ['cd_abierto'], 'Cuadrado a 90°': ['cd_abierto'], 'Cuadrado de desplazamientos': ['cd_abierto'],
    'Desplazamiento defensivo y sprint': ['cd_abierto'], 'Escalera de coordinación y salida': ['coordinacion'], 'Espejo por parejas': ['cd_reactivo'],
    'Estrella de cinco puntas': ['cd_abierto'], 'Laberinto de conos': ['juego'], 'Pilla la cola en la línea': ['juego', 'cd_reactivo'],
    'Pro agility 5-10-5': ['cd_cerrado'], 'Slalom entre picas': ['cd_abierto'], 'T-test': ['cd_cerrado'], 'Test 505': ['cd_cerrado'],
    'Vallas bajas y sprint': ['coordinacion'], 'Zigzag a 45°': ['cd_abierto'], 'Zigzag con balón y tiro': ['cd_abierto', 'con_balon']
  },
  resistencia: {
    'Box to box': ['intermitente'], 'Calentamiento FIFA 11+': ['calentamiento'], 'Calentamiento FIFA 11+ (carrera)': ['calentamiento'],
    'Carrera continua': ['continua'], 'Carrera continua con cambios de sentido': ['continua'], 'Carrera continua extensiva': ['continua'],
    'Carrera de orientación con balón': ['con_balon'], 'Carrera por la banda y diagonal': ['intermitente'], 'Carrera por tríos con pases': ['con_balon'],
    'Carrera regenerativa': ['regenerativa'], 'Circuito aeróbico con balón': ['con_balon'], 'Circuito aeróbico de habilidades': ['con_balon'],
    'Fartlek': ['continua'], 'Fartlek con balón': ['con_balon'], 'HIIT 4 × 4 min': ['hiit'], 'HIIT 4×4′': ['hiit'],
    'Intermitente 10-10': ['intermitente'], 'Intermitente 10-20': ['intermitente'], 'Intermitente 15-15': ['intermitente'],
    'Intermitente 15-15 con cambio de dirección': ['intermitente'], 'Intermitente 20-20': ['intermitente'], 'Intermitente 30-30': ['intermitente'],
    'Juego reducido 4c4': ['con_balon'], 'Juego reducido 7c7': ['con_balon'], 'Pilla-pilla de cadena': ['juego'], 'Recorrido técnico en bucle': ['con_balon'],
    'Relevos con balón': ['juego'], 'RSA con cambio de dirección': ['rsa'], 'Shuttle run 20 m': ['intermitente'],
    'Sprint repetido (RSA) 6 × 30 m': ['rsa'], 'Yo-Yo intermitente (entreno)': ['intermitente']
  }
};

// Usos de un ejercicio: los de sus etiquetas «uso:…» y, si es de serie, los de la tabla.
// null = no se sabe (el motor usa las palabras del nombre, como antes).
function usosDe(tipo, nombre) {
  const info = estado.infoTarea?.get(tipo + '|' + nombre);
  const propios = (info?.etiquetas ?? []).filter((e) => typeof e === 'string' && e.startsWith('uso:')).map((e) => e.slice(4));
  const serie = USOS_DE_SERIE[tipo]?.[nombre] ?? [];
  const todos = [...new Set([...propios, ...serie])];
  return todos.length ? todos : null;
}

// Para «Crear ejercicio» (ejercicios.js): el uso que corresponde a lo elegido en las casillas
const USO_DE_PATRON = {
  sentadilla: 'bilateral', bisagra: 'bilateral', zancada: 'unilateral', puente: 'bilateral', isquios: 'isquios', aductores: 'aductores',
  gemelo: 'gemelo', empuje: 'empuje', tiron: 'traccion', antirrotacion: 'antirrotacion', antiextension: 'core'
};
const USO_DE_CLASE = {
  salto: { vertical: 'vertical', cajon: 'vertical', reactivo: 'reactivo', horizontal: 'horizontal', lateral: 'lateral', unipodal: 'unipodal' },
  sprint: { aceleracion: 'aceleracion', lanzado: 'vmax', reactivo: 'reaccion', resistido: 'resistido', balon: 'con_balon', curva: 'cambio_ritmo' },
  cambio_direccion: { '180': 'cd_cerrado', '90': 'cd_abierto', '45': 'cd_abierto', reactivo: 'cd_reactivo' },
  resistencia: { '15-15': 'intermitente', '30-30': 'intermitente', '10-20': 'intermitente', '4x4': 'hiit', continua: 'continua', rsa: 'rsa', balon: 'con_balon' }
};
function usoDeCasillas(tipo, c) {
  if (tipo === 'fuerza') {
    const u = USO_DE_PATRON[c.patron];
    if (c.unilateral && ['bilateral'].includes(u)) return 'unilateral';
    return u ?? null;
  }
  return USO_DE_CLASE[tipo]?.[c.clase] ?? null;
}

// Usos que se pueden elegir para cada tipo (casilla «Sirve para» de «Crear ejercicio»)
const USOS_POR_TIPO = {
  fuerza: ['bilateral', 'unilateral', 'isquios', 'aductores', 'gemelo', 'tibial', 'cuadriceps', 'core', 'antirrotacion', 'empuje', 'traccion', 'potencia', 'activacion', 'tecnica_fuerza', 'juego'],
  salto: ['vertical', 'horizontal', 'reactivo', 'unipodal', 'lateral', 'aterrizaje', 'pogo', 'juego'],
  sprint: ['aceleracion', 'reaccion', 'resistido', 'vmax', 'cambio_ritmo', 'con_balon', 'tecnica_carrera', 'rsa', 'juego'],
  cambio_direccion: ['cd_cerrado', 'cd_abierto', 'cd_reactivo', 'coordinacion', 'con_balon', 'juego'],
  resistencia: ['calentamiento', 'intermitente', 'rsa', 'hiit', 'continua', 'regenerativa', 'con_balon', 'juego'],
  tecnico_tactica: ['rondo', 'tecnica', 'duelo', 'finalizacion', 'posicional', 'tactica', 'transiciones', 'juego_reducido', 'partido']
};
// Etiquetas que no se enseñan (las usa la app): «dibujo:…» y «uso:…»
const etiquetaInterna = (x) => /^(dibujo|uso):/.test(String(x));
