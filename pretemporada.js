// =====================================================================
// pretemporada.js · Fut-Test (Grupo 22)
//
// PRETEMPORADA DE SERIE: 4 semanas × 4 días = 16 sesiones.
// La app la copia en la programación del equipo a partir de la fecha que
// elija el entrenador. Una vez creada, cada sesión se cambia como cualquier
// otra (pinchando el día), así que es totalmente modificable.
//
// Cómo está pensada (y en qué se apoya):
//   · Carga progresiva: semana 1 de adaptación, 2 y 3 subiendo volumen e
//     intensidad, y semana 4 de descarga (≈ −30-40 % de volumen) para llegar
//     frescos a los test finales y a la competición. Subidas semanales
//     moderadas para no disparar la relación agudo:crónico (Gabbett, 2016).
//   · Calentamiento FIFA 11+ en todas las sesiones: reduce lesiones en
//     futbolistas (Soligard et al., 2008).
//   · Nórdico de isquiotibiales con progresión tipo Petersen et al. (2011):
//     reduce las lesiones de isquios.
//   · Copenhague de aductores: reduce problemas de ingle (Harøy et al., 2019).
//   · Resistencia: carrera extensiva al principio y después intervalos 4×4′
//     al 90-95 % FCmáx (Helgerud et al., 2001) y juegos reducidos.
//   · Sprint a velocidad máxima todas las semanas: exponerse a esa velocidad
//     protege a los isquios (Malone et al., 2017).
//   · Test al principio (semana 1) y los MISMOS test al final (semana 4)
//     para ver la mejora: CMJ, sprint 10 y 30 m, 505 y Yo-Yo IR1.
//
// Para cambiar la plantilla de serie basta con tocar este archivo.
// Cada tarea es [tipo, nombre, { columnas de su tabla incluye_* }].
// Los nombres que no estén en el catálogo se añaden al crear la pretemporada.
// =====================================================================

const FIFA11 = ['resistencia', 'Calentamiento FIFA 11+', { tiempo_min: 20, prescripcion_intensidad: 'Baja-media, progresiva' }];

const TEST_NEUROMUSCULARES = 'CMJ, sprint 10 y 30 m y 505';

const PRETEMPORADA_DE_SERIE = [
  // ------------------------------------------------------------- SEMANA 1
  {
    semana: 1,
    nombre: 'Adaptación y test iniciales',
    dias: [
      {
        objetivo: `Test iniciales: ${TEST_NEUROMUSCULARES}`,
        duracion_min: 75,
        tareas: [
          FIFA11,
          ['resistencia', 'Carrera continua extensiva', { tiempo_min: 20, prescripcion_intensidad: '65-70 % FCmáx' }]
        ]
      },
      {
        objetivo: 'Test inicial Yo-Yo IR1 + fuerza de adaptación',
        duracion_min: 80,
        tareas: [
          FIFA11,
          ['fuerza', 'Sentadilla', { series: 3, repeticiones: 10, prescripcion_intensidad: '60 % 1RM (RIR 4)' }],
          ['fuerza', 'Peso muerto rumano', { series: 3, repeticiones: 10, prescripcion_intensidad: 'RIR 4' }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 1, repeticiones: 5, prescripcion_intensidad: 'Bajada lenta' }],
          ['fuerza', 'Copenhague de aductores', { series: 2, repeticiones: 6, prescripcion_intensidad: 'Palanca corta, cada lado' }]
        ]
      },
      {
        objetivo: 'Velocidad y cambio de dirección + juego reducido',
        duracion_min: 75,
        tareas: [
          FIFA11,
          ['sprint', 'Aceleraciones', { repeticiones: 6, distancia_m: 10, carga_kg: 0, descanso_seg: 60 }],
          ['cambio_direccion', 'Cambio de dirección 505', { repeticiones: 6, descanso_seg: 60 }],
          ['salto', 'Saltos al cajón', { series: 3, repeticiones: 5 }],
          ['resistencia', 'Juego reducido 4c4', { tiempo_min: 16, prescripcion_intensidad: '4×4′, rec. 2′' }]
        ]
      },
      {
        objetivo: 'Fuerza + aeróbico extensivo',
        duracion_min: 80,
        tareas: [
          FIFA11,
          ['fuerza', 'Hip thrust', { series: 3, repeticiones: 10, prescripcion_intensidad: 'RIR 4' }],
          ['fuerza', 'Zancada búlgara', { series: 3, repeticiones: 8, prescripcion_intensidad: 'Cada pierna, RIR 4' }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 2, repeticiones: 5, prescripcion_intensidad: 'Bajada lenta' }],
          ['resistencia', 'Carrera continua extensiva', { tiempo_min: 30, prescripcion_intensidad: '65-75 % FCmáx' }]
        ]
      }
    ]
  },

  // ------------------------------------------------------------- SEMANA 2
  {
    semana: 2,
    nombre: 'Desarrollo',
    dias: [
      {
        objetivo: 'Fuerza + intermitente',
        duracion_min: 85,
        tareas: [
          FIFA11,
          ['fuerza', 'Sentadilla', { series: 4, repeticiones: 8, prescripcion_intensidad: '70 % 1RM (RIR 3)' }],
          ['fuerza', 'Peso muerto rumano', { series: 4, repeticiones: 8, prescripcion_intensidad: 'RIR 3' }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 2, repeticiones: 6, prescripcion_intensidad: 'Bajada lenta' }],
          ['fuerza', 'Copenhague de aductores', { series: 2, repeticiones: 8, prescripcion_intensidad: 'Cada lado' }],
          ['resistencia', 'Intermitente 15-15', { tiempo_min: 12, prescripcion_intensidad: '2×6′ al 100-110 % VAM, rec. 3′' }]
        ]
      },
      {
        objetivo: 'Velocidad y cambio de dirección + juego reducido',
        duracion_min: 85,
        tareas: [
          FIFA11,
          ['sprint', 'Aceleraciones', { repeticiones: 8, distancia_m: 10, carga_kg: 0, descanso_seg: 60 }],
          ['sprint', 'Sprint lanzado', { repeticiones: 4, distancia_m: 30, carga_kg: 0, descanso_seg: 120 }],
          ['cambio_direccion', 'Cambio de dirección 505', { repeticiones: 8, descanso_seg: 60 }],
          ['salto', 'Saltos al cajón', { series: 3, repeticiones: 6 }],
          ['resistencia', 'Juego reducido 4c4', { tiempo_min: 20, prescripcion_intensidad: '5×4′, rec. 2′' }]
        ]
      },
      {
        objetivo: 'Fuerza-potencia + HIIT',
        duracion_min: 85,
        tareas: [
          FIFA11,
          ['fuerza', 'Hip thrust', { series: 4, repeticiones: 8, prescripcion_intensidad: 'RIR 3' }],
          ['fuerza', 'Zancada búlgara', { series: 3, repeticiones: 8, prescripcion_intensidad: 'Cada pierna, RIR 3' }],
          ['salto', 'Saltos con contramovimiento', { series: 3, repeticiones: 5 }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 2, repeticiones: 6, prescripcion_intensidad: 'Bajada lenta' }],
          ['resistencia', 'HIIT 4×4′', { tiempo_min: 16, prescripcion_intensidad: '90-95 % FCmáx, rec. 3′ activa' }]
        ]
      },
      {
        objetivo: 'Sprint repetido + juego',
        duracion_min: 85,
        tareas: [
          FIFA11,
          ['sprint', 'Sprint repetido (RSA)', { repeticiones: 6, distancia_m: 30, carga_kg: 0, descanso_seg: 20 }],
          ['cambio_direccion', 'Cambios de dirección en zigzag', { repeticiones: 6, descanso_seg: 45 }],
          ['fuerza', 'Copenhague de aductores', { series: 2, repeticiones: 8, prescripcion_intensidad: 'Cada lado' }],
          ['resistencia', 'Juego reducido 7c7', { tiempo_min: 24, prescripcion_intensidad: '3×8′, rec. 2′' }]
        ]
      }
    ]
  },

  // ------------------------------------------------------------- SEMANA 3
  {
    semana: 3,
    nombre: 'Máxima carga',
    dias: [
      {
        objetivo: 'Fuerza + intermitente',
        duracion_min: 90,
        tareas: [
          FIFA11,
          ['fuerza', 'Sentadilla', { series: 4, repeticiones: 6, prescripcion_intensidad: '80 % 1RM (RIR 2)' }],
          ['fuerza', 'Peso muerto rumano', { series: 4, repeticiones: 6, prescripcion_intensidad: 'RIR 2' }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 3, repeticiones: 8, prescripcion_intensidad: 'Bajada lenta' }],
          ['fuerza', 'Copenhague de aductores', { series: 3, repeticiones: 10, prescripcion_intensidad: 'Palanca larga, cada lado' }],
          ['resistencia', 'Intermitente 15-15', { tiempo_min: 16, prescripcion_intensidad: '2×8′ al 100-110 % VAM, rec. 3′' }]
        ]
      },
      {
        objetivo: 'Velocidad máxima y cambio de dirección + juego reducido',
        duracion_min: 90,
        tareas: [
          FIFA11,
          ['sprint', 'Aceleraciones', { repeticiones: 8, distancia_m: 10, carga_kg: 0, descanso_seg: 60 }],
          ['sprint', 'Sprint lanzado', { repeticiones: 6, distancia_m: 30, carga_kg: 0, descanso_seg: 120 }],
          ['cambio_direccion', 'Cambio de dirección 505', { repeticiones: 10, descanso_seg: 60 }],
          ['salto', 'Drop jump', { series: 3, repeticiones: 5 }],
          ['resistencia', 'Juego reducido 4c4', { tiempo_min: 24, prescripcion_intensidad: '6×4′, rec. 2′' }]
        ]
      },
      {
        objetivo: 'Fuerza-potencia + HIIT',
        duracion_min: 90,
        tareas: [
          FIFA11,
          ['fuerza', 'Hip thrust', { series: 4, repeticiones: 6, prescripcion_intensidad: 'RIR 2' }],
          ['fuerza', 'Zancada búlgara', { series: 4, repeticiones: 6, prescripcion_intensidad: 'Cada pierna, RIR 2' }],
          ['salto', 'Saltos con contramovimiento', { series: 4, repeticiones: 5 }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 3, repeticiones: 8, prescripcion_intensidad: 'Bajada lenta' }],
          ['resistencia', 'HIIT 4×4′', { tiempo_min: 16, prescripcion_intensidad: '90-95 % FCmáx, rec. 3′ activa' }]
        ]
      },
      {
        objetivo: 'Sprint repetido + juego',
        duracion_min: 90,
        tareas: [
          FIFA11,
          ['sprint', 'Sprint repetido (RSA)', { repeticiones: 8, distancia_m: 30, carga_kg: 0, descanso_seg: 20 }],
          ['cambio_direccion', 'Cambios de dirección en zigzag', { repeticiones: 8, descanso_seg: 45 }],
          ['fuerza', 'Copenhague de aductores', { series: 3, repeticiones: 10, prescripcion_intensidad: 'Cada lado' }],
          ['resistencia', 'Juego reducido 7c7', { tiempo_min: 32, prescripcion_intensidad: '4×8′, rec. 2′' }]
        ]
      }
    ]
  },

  // ------------------------------------------------------------- SEMANA 4
  {
    semana: 4,
    nombre: 'Descarga y test finales',
    dias: [
      {
        objetivo: 'Fuerza de mantenimiento',
        duracion_min: 70,
        tareas: [
          FIFA11,
          ['fuerza', 'Sentadilla', { series: 3, repeticiones: 5, prescripcion_intensidad: '75 % 1RM (RIR 3)' }],
          ['fuerza', 'Peso muerto rumano', { series: 3, repeticiones: 5, prescripcion_intensidad: 'RIR 3' }],
          ['fuerza', 'Nórdico de isquiotibiales', { series: 2, repeticiones: 6, prescripcion_intensidad: 'Bajada lenta' }],
          ['fuerza', 'Copenhague de aductores', { series: 2, repeticiones: 8, prescripcion_intensidad: 'Cada lado' }]
        ]
      },
      {
        objetivo: 'Velocidad + juego reducido (volumen bajo)',
        duracion_min: 70,
        tareas: [
          FIFA11,
          ['sprint', 'Sprint lanzado', { repeticiones: 4, distancia_m: 30, carga_kg: 0, descanso_seg: 120 }],
          ['cambio_direccion', 'Cambio de dirección 505', { repeticiones: 6, descanso_seg: 60 }],
          ['resistencia', 'Juego reducido 4c4', { tiempo_min: 12, prescripcion_intensidad: '3×4′, rec. 2′' }]
        ]
      },
      {
        objetivo: `Test finales: ${TEST_NEUROMUSCULARES}`,
        duracion_min: 70,
        tareas: [
          FIFA11,
          ['resistencia', 'Carrera continua extensiva', { tiempo_min: 15, prescripcion_intensidad: '65-70 % FCmáx' }]
        ]
      },
      {
        objetivo: 'Test final Yo-Yo IR1',
        duracion_min: 60,
        tareas: [
          FIFA11
        ]
      }
    ]
  }
];
