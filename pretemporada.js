// =====================================================================
// pretemporada.js · Fut-Test (Grupo 22)
//
// PRETEMPORADAS DE SERIE: 4 semanas, con 3, 4 o 5 días de entreno a la
// semana. La app copia la que elija el entrenador en la programación del
// equipo a partir de la fecha que diga. Después, cada sesión se cambia como
// cualquier otra (pinchando el día), así que son totalmente modificables.
//
// Las tres siguen las mismas ideas (explicadas en docs/pretemporadas.pdf):
//   · 4 semanas: adaptación → desarrollo → máxima carga → descarga
//     (la última, ≈ 25 % menos de minutos y mucho menos trabajo intenso,
//     para llegar frescos a los test finales y al primer partido).
//   · Subidas de carga moderadas cada semana (relación agudo:crónico estable).
//   · Calentamiento FIFA 11+ en todas las sesiones.
//   · Nórdico de isquios y Copenhague de aductores al menos 1-2 veces/semana.
//   · Resistencia: primero extensiva, luego intervalos 4×4′, 15-15 y juegos
//     reducidos.
//   · Sprint a velocidad máxima todas las semanas.
//   · Los mismos test al principio (semana 1) y al final (semana 4):
//     CMJ, sprint 10 y 30 m, 505 y Yo-Yo IR1.
//
// Para cambiar una plantilla basta con tocar este archivo.
// Cada tarea es [tipo, nombre, { columnas de su tabla incluye_* }].
// Los nombres que no estén en el catálogo se añaden al crear la pretemporada.
// =====================================================================

// Todo va dentro de esta función para que los nombres de aquí (sesion,
// fuerza…) no choquen con los de app.js. Solo sale PRETEMPORADAS.
const PRETEMPORADAS = (() => {

// ---- Atajos para escribir las tareas en una línea ----
const fuerza = (nombre, series, repeticiones, intensidad) =>
  ['fuerza', nombre, { series, repeticiones, prescripcion_intensidad: intensidad }];
const resistencia = (nombre, tiempo_min, intensidad) =>
  ['resistencia', nombre, { tiempo_min, prescripcion_intensidad: intensidad }];
const salto = (nombre, series, repeticiones) =>
  ['salto', nombre, { series, repeticiones }];
const cambioDireccion = (nombre, repeticiones, descanso_seg) =>
  ['cambio_direccion', nombre, { repeticiones, descanso_seg }];
const sprint = (nombre, repeticiones, distancia_m, descanso_seg) =>
  ['sprint', nombre, { repeticiones, distancia_m, carga_kg: 0, descanso_seg }];

// Cada sesión empieza con el calentamiento FIFA 11+
const FIFA11 = resistencia('Calentamiento FIFA 11+', 20, 'Baja-media, progresiva');
const sesion = (objetivo, duracion_min, ...tareas) => ({ objetivo, duracion_min, tareas: [FIFA11, ...tareas] });

const TEST_NEUROMUSCULARES = 'CMJ, sprint 10 y 30 m y 505';

// ---- Ejercicios que se repiten, con su progresión semana a semana ----
// (índice 0 = semana 1 ... índice 3 = semana 4)
const SENTADILLA = [[3, 10, '60 % 1RM (RIR 4)'], [4, 8, '70 % 1RM (RIR 3)'], [4, 6, '80 % 1RM (RIR 2)'], [3, 5, '75 % 1RM (RIR 3)']];
const RUMANO     = [[3, 10, 'RIR 4'], [4, 8, 'RIR 3'], [4, 6, 'RIR 2'], [3, 5, 'RIR 3']];
const HIP_THRUST = [[3, 10, 'RIR 4'], [4, 8, 'RIR 3'], [4, 6, 'RIR 2'], [3, 5, 'RIR 3']];
const BULGARA    = [[3, 8, 'Cada pierna, RIR 4'], [3, 8, 'Cada pierna, RIR 3'], [4, 6, 'Cada pierna, RIR 2'], [2, 6, 'Cada pierna, RIR 3']];
const NORDICO    = [[1, 5], [2, 6], [3, 8], [2, 6]];
const COPENHAGUE = [[2, 6, 'Palanca corta, cada lado'], [2, 8, 'Cada lado'], [3, 10, 'Palanca larga, cada lado'], [2, 8, 'Cada lado']];

const sentadilla = (s) => fuerza('Sentadilla', ...SENTADILLA[s]);
const rumano = (s) => fuerza('Peso muerto rumano', ...RUMANO[s]);
const hipThrust = (s) => fuerza('Hip thrust', ...HIP_THRUST[s]);
const bulgara = (s) => fuerza('Zancada búlgara', ...BULGARA[s]);
const nordico = (s) => fuerza('Nórdico de isquiotibiales', ...NORDICO[s], 'Bajada lenta');
const copenhague = (s) => fuerza('Copenhague de aductores', ...COPENHAGUE[s]);

// =====================================================================
// 3 DÍAS POR SEMANA (p. ej. lunes, miércoles y viernes)
// Para equipos amateur o de base. Con 48 h entre sesiones, cada día mezcla
// fuerza y condición física; la fuerza va 2 días por semana (lo mínimo para
// mejorar) y el nórdico y el Copenhague se reparten entre los 3 días.
// =====================================================================
const PRETEMPORADA_3_DIAS = [
  { semana: 1, nombre: 'Adaptación y test iniciales', dias: [
    sesion(`Test iniciales: ${TEST_NEUROMUSCULARES} + fuerza de adaptación`, 90,
      sentadilla(0), rumano(0), nordico(0)),
    sesion('Test inicial Yo-Yo IR1 + técnica', 75,
      copenhague(0)),
    sesion('Fuerza + velocidad + juego reducido', 85,
      hipThrust(0), sprint('Aceleraciones', 6, 10, 60), cambioDireccion('Cambio de dirección 505', 6, 60),
      resistencia('Juego reducido 4c4', 16, '4×4′, rec. 2′'),
      resistencia('Intermitente 15-15', 10, '2×5′ al 90-100 % VAM, rec. 3′'))
  ]},
  { semana: 2, nombre: 'Desarrollo', dias: [
    sesion('Fuerza + intermitente', 90,
      sentadilla(1), rumano(1), nordico(1), copenhague(1),
      resistencia('Intermitente 15-15', 12, '2×6′ al 100-110 % VAM, rec. 3′')),
    sesion('Velocidad y cambio de dirección + juego reducido', 85,
      sprint('Aceleraciones', 8, 10, 60), sprint('Sprint lanzado', 4, 30, 120),
      cambioDireccion('Cambio de dirección 505', 8, 60), salto('Saltos al cajón', 3, 6),
      resistencia('Juego reducido 4c4', 20, '5×4′, rec. 2′')),
    sesion('Fuerza-potencia + HIIT', 90,
      hipThrust(1), bulgara(1), salto('Saltos con contramovimiento', 3, 5), nordico(1),
      resistencia('HIIT 4×4′', 16, '90-95 % FCmáx, rec. 3′ activa'))
  ]},
  { semana: 3, nombre: 'Máxima carga', dias: [
    sesion('Fuerza + intermitente', 95,
      sentadilla(2), rumano(2), nordico(2), copenhague(2),
      resistencia('Intermitente 15-15', 16, '2×8′ al 100-110 % VAM, rec. 3′')),
    sesion('Velocidad máxima + sprint repetido + juego', 90,
      sprint('Sprint lanzado', 6, 30, 120), sprint('Sprint repetido (RSA)', 6, 30, 20),
      cambioDireccion('Cambio de dirección 505', 10, 60), salto('Drop jump', 3, 5),
      resistencia('Juego reducido 4c4', 24, '6×4′, rec. 2′')),
    sesion('Fuerza-potencia + HIIT', 95,
      hipThrust(2), bulgara(2), salto('Saltos con contramovimiento', 4, 5), nordico(2),
      resistencia('HIIT 4×4′', 16, '90-95 % FCmáx, rec. 3′ activa'))
  ]},
  { semana: 4, nombre: 'Descarga y test finales', dias: [
    sesion('Fuerza de mantenimiento + juego reducido', 75,
      sentadilla(3), rumano(3), nordico(3), copenhague(3),
      resistencia('Juego reducido 4c4', 12, '3×4′, rec. 2′')),
    sesion(`Test finales: ${TEST_NEUROMUSCULARES}`, 70,
      resistencia('Carrera continua extensiva', 15, '65-70 % FCmáx')),
    sesion('Test final Yo-Yo IR1', 60)
  ]}
];

// =====================================================================
// 4 DÍAS POR SEMANA (p. ej. lunes, martes, jueves y viernes)
// La opción equilibrada: 2 días de fuerza, 2 de velocidad/juego, y la
// resistencia repartida.
// =====================================================================
const PRETEMPORADA_4_DIAS = [
  { semana: 1, nombre: 'Adaptación y test iniciales', dias: [
    sesion(`Test iniciales: ${TEST_NEUROMUSCULARES}`, 75,
      resistencia('Carrera continua extensiva', 20, '65-70 % FCmáx')),
    sesion('Test inicial Yo-Yo IR1 + fuerza de adaptación', 80,
      sentadilla(0), rumano(0), nordico(0), copenhague(0)),
    sesion('Velocidad y cambio de dirección + juego reducido', 75,
      sprint('Aceleraciones', 6, 10, 60), cambioDireccion('Cambio de dirección 505', 6, 60),
      salto('Saltos al cajón', 3, 5), resistencia('Juego reducido 4c4', 16, '4×4′, rec. 2′')),
    sesion('Fuerza + aeróbico extensivo', 80,
      hipThrust(0), bulgara(0), fuerza('Nórdico de isquiotibiales', 2, 5, 'Bajada lenta'),
      resistencia('Carrera continua extensiva', 20, '65-75 % FCmáx'),
      resistencia('Intermitente 15-15', 10, '2×5′ al 90-100 % VAM, rec. 3′'))
  ]},
  { semana: 2, nombre: 'Desarrollo', dias: [
    sesion('Fuerza + intermitente', 85,
      sentadilla(1), rumano(1), nordico(1), copenhague(1),
      resistencia('Intermitente 15-15', 12, '2×6′ al 100-110 % VAM, rec. 3′')),
    sesion('Velocidad y cambio de dirección + juego reducido', 85,
      sprint('Aceleraciones', 8, 10, 60), sprint('Sprint lanzado', 4, 30, 120),
      cambioDireccion('Cambio de dirección 505', 8, 60), salto('Saltos al cajón', 3, 6),
      resistencia('Juego reducido 4c4', 20, '5×4′, rec. 2′')),
    sesion('Fuerza-potencia + HIIT', 85,
      hipThrust(1), bulgara(1), salto('Saltos con contramovimiento', 3, 5), nordico(1),
      resistencia('HIIT 4×4′', 16, '90-95 % FCmáx, rec. 3′ activa')),
    sesion('Sprint repetido + juego', 85,
      sprint('Sprint repetido (RSA)', 6, 30, 20), cambioDireccion('Cambios de dirección en zigzag', 6, 45),
      copenhague(1), resistencia('Juego reducido 7c7', 24, '3×8′, rec. 2′'))
  ]},
  { semana: 3, nombre: 'Máxima carga', dias: [
    sesion('Fuerza + intermitente', 90,
      sentadilla(2), rumano(2), nordico(2), copenhague(2),
      resistencia('Intermitente 15-15', 16, '2×8′ al 100-110 % VAM, rec. 3′')),
    sesion('Velocidad máxima y cambio de dirección + juego reducido', 90,
      sprint('Aceleraciones', 8, 10, 60), sprint('Sprint lanzado', 6, 30, 120),
      cambioDireccion('Cambio de dirección 505', 10, 60), salto('Drop jump', 3, 5),
      resistencia('Juego reducido 4c4', 24, '6×4′, rec. 2′')),
    sesion('Fuerza-potencia + HIIT', 90,
      hipThrust(2), bulgara(2), salto('Saltos con contramovimiento', 4, 5), nordico(2),
      resistencia('HIIT 4×4′', 16, '90-95 % FCmáx, rec. 3′ activa')),
    sesion('Sprint repetido + juego', 90,
      sprint('Sprint repetido (RSA)', 8, 30, 20), cambioDireccion('Cambios de dirección en zigzag', 8, 45),
      copenhague(2), resistencia('Juego reducido 7c7', 32, '4×8′, rec. 2′'))
  ]},
  { semana: 4, nombre: 'Descarga y test finales', dias: [
    sesion('Fuerza de mantenimiento', 70,
      sentadilla(3), rumano(3), nordico(3), copenhague(3)),
    sesion('Velocidad + juego reducido (volumen bajo)', 70,
      sprint('Sprint lanzado', 4, 30, 120), cambioDireccion('Cambio de dirección 505', 6, 60),
      resistencia('Juego reducido 4c4', 12, '3×4′, rec. 2′')),
    sesion(`Test finales: ${TEST_NEUROMUSCULARES}`, 70,
      resistencia('Carrera continua extensiva', 15, '65-70 % FCmáx')),
    sesion('Test final Yo-Yo IR1', 60)
  ]}
];

// =====================================================================
// 5 DÍAS POR SEMANA (p. ej. de lunes a viernes)
// Para equipos de nivel alto. Se alternan días duros y suaves: el día 3 es
// de recuperación activa (carga baja) para que entre los dos bloques de
// fuerza haya al menos 48 h y el cuerpo asimile la carga.
// =====================================================================
const PRETEMPORADA_5_DIAS = [
  { semana: 1, nombre: 'Adaptación y test iniciales', dias: [
    sesion(`Test iniciales: ${TEST_NEUROMUSCULARES}`, 75,
      resistencia('Carrera continua extensiva', 20, '65-70 % FCmáx')),
    sesion('Test inicial Yo-Yo IR1 + fuerza de adaptación', 80,
      sentadilla(0), rumano(0), nordico(0), copenhague(0)),
    sesion('Recuperación activa + técnica', 60,
      resistencia('Carrera regenerativa', 20, '60-65 % FCmáx')),
    sesion('Fuerza + aeróbico extensivo', 80,
      hipThrust(0), bulgara(0), fuerza('Nórdico de isquiotibiales', 2, 5, 'Bajada lenta'),
      resistencia('Carrera continua extensiva', 20, '65-75 % FCmáx'),
      resistencia('Intermitente 15-15', 10, '2×5′ al 90-100 % VAM, rec. 3′')),
    sesion('Velocidad y cambio de dirección + juego reducido', 80,
      sprint('Aceleraciones', 6, 10, 60), cambioDireccion('Cambio de dirección 505', 6, 60),
      salto('Saltos al cajón', 3, 5), copenhague(0),
      resistencia('Juego reducido 4c4', 16, '4×4′, rec. 2′'))
  ]},
  { semana: 2, nombre: 'Desarrollo', dias: [
    sesion('Fuerza + intermitente', 85,
      sentadilla(1), rumano(1), nordico(1), copenhague(1),
      resistencia('Intermitente 15-15', 12, '2×6′ al 100-110 % VAM, rec. 3′')),
    sesion('Velocidad y cambio de dirección + juego reducido', 85,
      sprint('Aceleraciones', 8, 10, 60), sprint('Sprint lanzado', 4, 30, 120),
      cambioDireccion('Cambio de dirección 505', 8, 60), salto('Saltos al cajón', 3, 6),
      resistencia('Juego reducido 4c4', 20, '5×4′, rec. 2′')),
    sesion('Recuperación activa + táctica', 60,
      resistencia('Carrera regenerativa', 20, '60-65 % FCmáx')),
    sesion('Fuerza-potencia + HIIT', 85,
      hipThrust(1), bulgara(1), salto('Saltos con contramovimiento', 3, 5), nordico(1),
      resistencia('HIIT 4×4′', 16, '90-95 % FCmáx, rec. 3′ activa')),
    sesion('Sprint repetido + partido de entrenamiento', 90,
      sprint('Sprint repetido (RSA)', 6, 30, 20), cambioDireccion('Cambios de dirección en zigzag', 6, 45),
      copenhague(1), resistencia('Partido 11c11', 45, '2×22′30″'))
  ]},
  { semana: 3, nombre: 'Máxima carga', dias: [
    sesion('Fuerza + intermitente', 90,
      sentadilla(2), rumano(2), nordico(2), copenhague(2),
      resistencia('Intermitente 15-15', 16, '2×8′ al 100-110 % VAM, rec. 3′')),
    sesion('Velocidad máxima y cambio de dirección + juego reducido', 90,
      sprint('Aceleraciones', 8, 10, 60), sprint('Sprint lanzado', 6, 30, 120),
      cambioDireccion('Cambio de dirección 505', 10, 60), salto('Drop jump', 3, 5),
      resistencia('Juego reducido 4c4', 24, '6×4′, rec. 2′')),
    sesion('Recuperación activa + táctica', 60,
      resistencia('Carrera regenerativa', 20, '60-65 % FCmáx')),
    sesion('Fuerza-potencia + HIIT', 90,
      hipThrust(2), bulgara(2), salto('Saltos con contramovimiento', 4, 5), nordico(2),
      resistencia('HIIT 4×4′', 16, '90-95 % FCmáx, rec. 3′ activa')),
    sesion('Sprint repetido + partido de entrenamiento', 100,
      sprint('Sprint repetido (RSA)', 8, 30, 20), cambioDireccion('Cambios de dirección en zigzag', 8, 45),
      copenhague(2), resistencia('Partido 11c11', 60, '2×30′'))
  ]},
  { semana: 4, nombre: 'Descarga y test finales', dias: [
    sesion('Fuerza de mantenimiento', 70,
      sentadilla(3), rumano(3), nordico(3), copenhague(3)),
    sesion('Velocidad + juego reducido (volumen bajo)', 70,
      sprint('Sprint lanzado', 4, 30, 120), cambioDireccion('Cambio de dirección 505', 6, 60),
      resistencia('Juego reducido 4c4', 12, '3×4′, rec. 2′')),
    sesion('Recuperación activa + táctica', 50,
      resistencia('Carrera regenerativa', 15, '60-65 % FCmáx')),
    sesion(`Test finales: ${TEST_NEUROMUSCULARES}`, 70,
      resistencia('Carrera continua extensiva', 15, '65-70 % FCmáx')),
    sesion('Test final Yo-Yo IR1', 60)
  ]}
];

// ---- Las tres plantillas que ofrece la app ----
// "diasPorDefecto": días de la semana marcados al abrir (0 = domingo, 1 = lunes…)
return {
  3: { dias: 3, nombre: '3 días', paraQuien: 'Equipos amateur o de base',
       diasPorDefecto: [1, 3, 5], semanas: PRETEMPORADA_3_DIAS },
  4: { dias: 4, nombre: '4 días', paraQuien: 'Opción equilibrada (la más habitual)',
       diasPorDefecto: [1, 2, 4, 5], semanas: PRETEMPORADA_4_DIAS },
  5: { dias: 5, nombre: '5 días', paraQuien: 'Equipos de nivel alto',
       diasPorDefecto: [1, 2, 3, 4, 5], semanas: PRETEMPORADA_5_DIAS }
};
})();
