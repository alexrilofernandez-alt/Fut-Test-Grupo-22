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
// Técnica y táctica también (27/12/2026), además de su orientación.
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
  // técnica y táctica
  rondo: 'Rondo', balon_parado: 'Balón parado', porteros: 'Porteros', tecnica: 'Técnica (pase, control, conducción)', duelo: 'Duelo', finalizacion: 'Finalización',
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
  },
  // Técnica y táctica (27/12/2026): los 146 de serie
  tecnico_tactica: {
    "Activación con rondo y sprint": ["rondo"],
    "Rondo 3 vs 1 en triángulo": ["rondo"],
    "Rondo 4 vs 1": ["rondo"],
    "Rondo 4 vs 2": ["rondo"],
    "Rondo 5 vs 2": ["rondo"],
    "Rondo 6 vs 3 con comodín interior": ["rondo"],
    "Rondo de presión 5 vs 3": ["rondo"],
    "Rondo de tres equipos 4 vs 4 vs 4": ["rondo", "posicional"],
    "Rondo posicional 4 + 3 vs 3": ["rondo", "posicional"],
    "Rondo en rombo 4 vs 2 con transición": ["rondo", "transiciones"],
    "1 vs 1 a miniporterías": ["duelo"],
    "Protección del balón 1 vs 1": ["duelo"],
    "Regate 1 vs 1": ["duelo"],
    "Regate 1 vs 1 desde la banda": ["duelo"],
    "Regate 1 vs 1 en pasillo": ["duelo"],
    "1 vs 1 con portero desde la frontal": ["duelo", "finalizacion"],
    "2 vs 2 con apoyos laterales": ["juego_reducido"],
    "3 vs 3 con porteros": ["juego_reducido"],
    "4 vs 4 con porteros": ["juego_reducido"],
    "6 vs 6 a porterías y miniporterías": ["juego_reducido"],
    "4 vs 4 + 2 comodines exteriores": ["juego_reducido", "posicional"],
    "Cambio de rol 5 vs 5": ["juego_reducido", "transiciones"],
    "Transiciones 4 vs 4 + porteros": ["juego_reducido", "transiciones"],
    "Fútbol 3 vs 3 a porterías anchas": ["juego_reducido", "juego"],
    "Fútbol 4 vs 4 a cuatro porterías": ["juego_reducido", "juego"],
    "5 vs 5 con zona de finalización": ["juego_reducido", "finalizacion"],
    "Oleadas 3 vs 2 + 2 vs 1": ["transiciones", "tactica"],
    "Presión tras pérdida": ["transiciones", "tactica"],
    "Contraataque 3 vs 2": ["transiciones"],
    "Transición defensa-ataque tras robo": ["transiciones"],
    "Partido de los colores": ["juego"],
    "Atrapa la cola": ["juego"],
    "Bolos con balón": ["juego"],
    "Las cuatro esquinas": ["juego"],
    "Los piratas": ["juego"],
    "Pasar el río": ["juego"],
    "Persecución con balón por parejas": ["juego"],
    "Puertas de colores": ["juego"],
    "Rey de la pista": ["juego"],
    "Robar el tesoro": ["juego"],
    "Semáforo": ["juego"],
    "Tiburones y pececitos": ["juego"],
    "Gol en línea": ["juego", "duelo"],
    "7 vs 7 con carriles exteriores libres": ["partido"],
    "8 vs 8 + 2 comodines con porteros": ["partido"],
    "Partido 11 vs 11 con temas": ["partido"],
    "Partido a dos toques": ["partido"],
    "Partido con zona de no presión": ["partido"],
    "Partido condicionado": ["partido"],
    "Partido en superioridad 8 vs 6": ["partido"],
    "Partido: gol solo de cabeza o volea": ["partido"],
    "Ataque 2 vs 1 con portero": ["tactica", "finalizacion"],
    "Llegada de segunda línea": ["tactica", "finalizacion"],
    "Ataque contra bloque bajo": ["tactica"],
    "Ataque contra defensa 6 vs 5": ["tactica"],
    "Basculación de la línea de cuatro": ["tactica"],
    "Coberturas y permutas 2 vs 2": ["tactica"],
    "Defensa del centro lateral": ["tactica"],
    "Defensa en inferioridad 3 vs 4": ["tactica"],
    "Desmarque de ruptura y pase al espacio": ["tactica"],
    "Línea defensiva y fuera de juego": ["tactica"],
    "Patrones ofensivos sin oposición": ["tactica"],
    "Presión alta tras saque de puerta": ["tactica"],
    "Presión en banda y encierro": ["tactica"],
    "Progresión por fuera: lateral y extremo": ["tactica"],
    "Repliegue y defensa en bloque bajo": ["tactica"],
    "Salida de balón": ["tactica"],
    "Salida de balón con tres atrás": ["tactica"],
    "Salida de balón por banda": ["tactica"],
    "Salida en largo y segunda jugada": ["tactica"],
    "Tercer hombre en ataque": ["tactica"],
    "Balón parado defensivo": ["balon_parado"],
    "Balón parado ofensivo": ["balon_parado"],
    "Córner defensivo en zona": ["balon_parado"],
    "Córner defensivo mixto": ["balon_parado"],
    "Córner en corto": ["balon_parado"],
    "Córner ofensivo al primer palo": ["balon_parado"],
    "Falta directa frontal": ["balon_parado"],
    "Falta lateral ofensiva": ["balon_parado"],
    "Saque de banda largo al área": ["balon_parado"],
    "Saque de banda ofensivo": ["balon_parado"],
    "Juego de posición 4 + 3 vs 4 en rombo": ["posicional"],
    "Juego de posición 7 vs 7 + 3": ["posicional"],
    "Posesión 4 vs 4 + 2 comodines": ["posicional"],
    "Posesión 5 vs 5 + 3 en carriles": ["posicional"],
    "Posesión 8 vs 8 + 2 a campo medio": ["posicional"],
    "Posesión con dirección 6 vs 6": ["posicional"],
    "Posesión en tres zonas": ["posicional"],
    "Posesión para cambiar de orientación": ["posicional"],
    "Calentamiento en Y con balón": ["calentamiento", "tecnica"],
    "Calentamiento por parejas con pase y movilidad": ["calentamiento", "tecnica"],
    "2 vs 1 con pared": ["tecnica"],
    "Cabeceo a miniportería": ["tecnica"],
    "Cabeceo por parejas": ["tecnica"],
    "Cambio de orientación entre carriles": ["tecnica"],
    "Conducción con cambios de dirección": ["tecnica"],
    "Conducción con cambios de ritmo": ["tecnica"],
    "Conducción con giros (Cruyff y ruleta)": ["tecnica"],
    "Conducción en cuadrado con reacción": ["tecnica"],
    "Conducción en slalom": ["tecnica"],
    "Control de balones aéreos": ["tecnica"],
    "Control orientado": ["tecnica"],
    "Control orientado con defensor de espaldas": ["tecnica"],
    "Despejes defensivos de cabeza": ["tecnica"],
    "Fintas en el cono": ["tecnica"],
    "Juego de cabeza": ["tecnica"],
    "Muro de pases (banco sueco)": ["tecnica"],
    "Pared en carrera": ["tecnica"],
    "Pase al hueco y desmarque": ["tecnica"],
    "Pase largo entre cuadrados": ["tecnica"],
    "Pase y control con presión pasiva": ["tecnica"],
    "Pase y control en parejas": ["tecnica"],
    "Pases a un toque en cuadrado": ["tecnica"],
    "Pases en triángulo con movilidad": ["tecnica"],
    "Regate a maniquíes": ["tecnica"],
    "Rueda de pases": ["tecnica"],
    "Rueda de pases en cuadrado": ["tecnica"],
    "Rueda de pases en hexágono": ["tecnica"],
    "Rueda de pases en rombo con tercer hombre": ["tecnica"],
    "Rueda de pases en Y": ["tecnica"],
    "Toques de habilidad": ["tecnica"],
    "Circuito de finalización por estaciones": ["finalizacion"],
    "Finalización 2 vs 1 con portero": ["finalizacion"],
    "Finalización 3 vs 2 con portero": ["finalizacion"],
    "Finalización tras centro": ["finalizacion"],
    "Finalización tras centro desde la derecha": ["finalizacion"],
    "Finalización tras centro desde la izquierda": ["finalizacion"],
    "Finalización tras conducción": ["finalizacion"],
    "Finalización tras giro de espaldas": ["finalizacion"],
    "Finalización tras pared": ["finalizacion"],
    "Pase de la muerte": ["finalizacion"],
    "Rechace y segunda acción": ["finalizacion"],
    "Remate al segundo palo": ["finalizacion"],
    "Remate de primeras": ["finalizacion"],
    "Tiro a portería": ["finalizacion"],
    "Tiro con las dos piernas": ["finalizacion"],
    "Tiro desde fuera del área": ["finalizacion"],
    "Vaselina ante la salida del portero": ["finalizacion"],
    "Volea y media volea": ["finalizacion"],
    "Tiro al blanco": ["finalizacion", "juego"],
    "Penaltis": ["finalizacion", "balon_parado"],
    "Portero: 1 vs 1 y achique": ["porteros"],
    "Portero: blocajes y caídas": ["porteros"],
    "Portero: juego con los pies": ["porteros"],
    "Portero: reposición en largo y en corto": ["porteros"],
    "Portero: salida a centros": ["porteros"]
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
  tecnico_tactica: ['rondo', 'calentamiento', 'tecnica', 'duelo', 'finalizacion', 'posicional', 'tactica', 'transiciones', 'juego_reducido', 'partido', 'balon_parado', 'porteros', 'juego']
};
// Etiquetas que no se enseñan (las usa la app): «dibujo:…» y «uso:…»
const etiquetaInterna = (x) => /^(dibujo|uso):/.test(String(x));

// =====================================================================
// MATERIAL DEL CLUB (27/12/2026)
// El entrenador marca qué material tiene (Sesiones → Programar → «Crear con el motor» → «Material del club»)
// y el motor solo propone ejercicios que se puedan hacer con eso. Se guarda en este navegador, por equipo
// (localStorage «futtest-material:<equipo>»). Sin marcar nada = se supone que hay de todo.
// El material de cada ejercicio sale de su texto («Barra, discos y rack», «Polea o banda»…):
// «y» / «,» = hace falta todo; «o» = vale cualquiera; lo que va entre paréntesis es opcional.
// Lo básico (conos, balones, porterías, petos, pared, banco, esterilla…) se da por hecho.
// =====================================================================
const MATERIALES = [
  ['barra', 'Barra y discos', ['barra', 'discos', 'rack'], 'Gimnasio'],
  ['mancuernas', 'Mancuernas', ['mancuerna'], 'Gimnasio'],
  ['kettlebell', 'Kettlebell', ['kettlebell'], 'Gimnasio'],
  ['maquinas', 'Máquinas (prensa, extensión, femoral)', ['maquina', 'prensa'], 'Gimnasio'],
  ['polea', 'Polea', ['polea'], 'Gimnasio'],
  ['dominadas', 'Barra de dominadas o espaldera', ['dominadas', 'espaldera', 'barra baja'], 'Gimnasio'],
  ['trx', 'TRX', ['trx'], 'Gimnasio'],
  ['bandas', 'Gomas y bandas elásticas', ['banda', 'goma', 'mini banda'], 'Pequeño material'],
  ['fitball', 'Fitball', ['fitball'], 'Pequeño material'],
  ['medicinal', 'Balón medicinal', ['medicinal'], 'Pequeño material'],
  ['rueda', 'Rueda abdominal', ['rueda abdominal'], 'Pequeño material'],
  ['deslizadores', 'Deslizadores', ['deslizador'], 'Pequeño material'],
  ['comba', 'Combas', ['comba'], 'Pequeño material'],
  ['chaleco', 'Chaleco lastrado', ['chaleco'], 'Pequeño material'],
  ['cajon', 'Cajón pliométrico', ['cajon'], 'Campo'],
  ['vallas', 'Vallas', ['valla'], 'Campo'],
  ['picas', 'Picas', ['pica'], 'Campo'],
  ['aros', 'Aros', ['aro'], 'Campo'],
  ['escalera', 'Escalera de coordinación', ['escalera'], 'Campo'],
  ['trineo', 'Trineo', ['trineo'], 'Campo'],
  ['cuesta', 'Cuesta', ['cuesta'], 'Campo'],
  ['miniporterias', 'Miniporterías', ['miniporteria', 'porterias pequenas'], 'Campo'],
  ['maniquies', 'Maniquíes', ['maniqui'], 'Campo']
];
const claveMaterial = () => 'futtest-material:' + (estado.equipoActual ?? '');
function materialDelClub() {
  try { const v = JSON.parse(localStorage.getItem(claveMaterial()) ?? 'null'); return Array.isArray(v) ? new Set(v) : null; } catch { return null; }
}
function guardarMaterialDelClub(lista) {
  try { if (lista) localStorage.setItem(claveMaterial(), JSON.stringify([...lista])); else localStorage.removeItem(claveMaterial()); } catch { /* sin almacenamiento */ }
}
// Qué piezas pide un texto de material: lista de grupos; en cada grupo vale cualquiera
function materialNecesario(texto) {
  const t = normalizar(String(texto ?? '')).replace(/\([^)]*\)/g, ' ');
  return t.split(/,|\by\b|·|\+/).map((parte) => parte.split(/\bo\b/).map((alt) => {
    const a = alt.trim();
    if (!a) return null;
    // Gana la palabra más larga que coincida («barra baja» es de dominadas, no barra de pesas)
    let mejor = null, largo = 0;
    for (const [id, , palabras] of MATERIALES) for (const p of palabras) if (p.length > largo && contienePalabra(a, p)) { mejor = id; largo = p.length; }
    return mejor ?? 'basico';
  }).filter(Boolean)).filter((g) => g.length);
}
// ¿Se puede hacer este ejercicio con el material del club?
function materialDisponible(tipo, nombre) {
  const club = materialDelClub();
  if (!club) return true;
  const texto = estado.infoTarea?.get(tipo + '|' + nombre)?.material;
  if (!texto) return true;
  return materialNecesario(texto).every((g) => g.some((x) => x === 'basico' || club.has(x)));
}

// Ventana «Material del club»
function abrirMaterialDelClub() {
  let d = $('dialogo-material');
  if (!d) {
    d = crear('dialog', 'dialogo');
    d.id = 'dialogo-material';
    document.body.appendChild(d);
  }
  const club = materialDelClub() ?? new Set(MATERIALES.map(([id]) => id));
  d.innerHTML = '';
  const h = crear('h2'); h.append(icono('ti-box'), document.createTextNode(' Material del club'));
  d.append(h, crear('p', 'suave', 'Marca lo que tenéis. El motor solo propondrá ejercicios que se puedan hacer con esto (conos, balones, porterías y petos se dan por hechos).'));
  for (const grupo of ['Gimnasio', 'Pequeño material', 'Campo']) {
    d.appendChild(crear('h3', 'subtitulo-editor', grupo));
    const caja = crear('div', 'propuesta-chips material-chips');
    for (const [id, nombre, , g] of MATERIALES) {
      if (g !== grupo) continue;
      const b = crear('button', 'chip-boton' + (club.has(id) ? ' activo' : ''), nombre);
      b.type = 'button'; b.dataset.material = id; b.setAttribute('aria-pressed', String(club.has(id)));
      b.addEventListener('click', () => {
        if (club.has(id)) club.delete(id); else club.add(id);
        b.classList.toggle('activo', club.has(id)); b.setAttribute('aria-pressed', String(club.has(id)));
      });
      caja.appendChild(b);
    }
    d.appendChild(caja);
  }
  const acc = crear('div', 'acciones-dialogo');
  const todo = crear('button', 'boton secundario', 'Tenemos de todo'); todo.type = 'button';
  todo.addEventListener('click', () => { guardarMaterialDelClub(null); d.close(); pintarResumenMaterial(); avisoFlotante('El motor usará cualquier material'); });
  const ok = crear('button', 'boton', 'Guardar'); ok.type = 'button'; ok.id = 'material-guardar';
  ok.addEventListener('click', () => {
    guardarMaterialDelClub(club.size === MATERIALES.length ? null : club);
    d.close(); pintarResumenMaterial();
    avisoFlotante('Material guardado: el motor lo tendrá en cuenta');
  });
  acc.append(todo, ok);
  d.appendChild(acc);
  d.showModal();
}
function pintarResumenMaterial() {
  const r = $('resumen-material');
  if (!r) return;
  const club = materialDelClub();
  r.textContent = club ? `${club.size} de ${MATERIALES.length} tipos de material` : 'de todo';
}
$('boton-material')?.addEventListener('click', abrirMaterialDelClub);
$('ir-programar')?.addEventListener('click', () => setTimeout(pintarResumenMaterial, 0));
