// =====================================================================
// referencias.js · Fut-Test (Grupo 22)
//
// Valores de referencia de la literatura científica, umbrales de riesgo
// y rangos "posibles" de cada test. Lo usan test.js (análisis) y
// riesgo.js (perfil de riesgo). Para cambiar una referencia basta con
// tocar este archivo: cada valor lleva la fuente de donde sale.
//
// Categorías (por la edad del jugador el día del test):
//   cadete  = menos de 17 años  (se compara con datos de sub-16)
//   juvenil = 17 a 19 años      (se compara con datos de sub-19)
//   senior  = 20 años o más
// =====================================================================

// ---------------------------------------------------------------------
// FUENTES (se citan con su clave en cada referencia)
// ---------------------------------------------------------------------
const FUENTES = {
  torres2025: 'Torres-Martín L, Sánchez-Sánchez J, Ramirez-Campillo R, Raya-González J (2025). Differences in performance and injury profile in soccer players: a comparison across age categories and positions. Kinesiology, 57(2), 220-230.',
  uzun2026: 'Uzun NE, Kirişci İ, Özağır M, Yaman SS, Kızılet Topateş T (2026). Explosive power, speed, and agility performance in young football players: normative tables. Rev. Política e Gestão Educacional, 30(esp2), e026069.',
  yoyoAdultos: 'Baremo general del Yo-Yo IR1 para hombres adultos (recopilado por la Federación Internacional de Hockey a partir de Bangsbo). El compendio de Schmitz et al. (2018, Sports) da una media de 1.891 m en futbolistas sub-élite.',
  krustrup2003: 'Krustrup P, Mohr M, Amstrup T, et al. (2003). The Yo-Yo intermittent recovery test: physiological response, reliability, and validity. Med Sci Sports Exerc, 35(4), 697-705.',
  timmins2016: 'Timmins RG, Bourne MN, Shield AJ, Williams MD, Lorenzen C, Opar DA (2016). Short biceps femoris fascicles and eccentric knee flexor weakness increase the risk of hamstring injury in elite football (soccer). Br J Sports Med, 50(24), 1524-1535.',
  opar2015: 'Opar DA, Williams MD, Timmins RG, Hickey J, Duhig SJ, Shield AJ (2015). Eccentric hamstring strength and hamstring injury risk in Australian footballers. Med Sci Sports Exerc, 47(4), 857-865.',
  parkinson2021: 'Parkinson AO, Apps CL, Morris JG, Barnett CT, Lewis MGC (2021). The calculation, thresholds and reporting of inter-limb strength asymmetry: a systematic review. J Sports Sci Med, 20, 594-617.',
  keiner2022: 'Keiner M, Kapsecker A, Stefer T, Kadlubowski B, Wirth K (2022). The influence of maximum squatting strength on jump and sprint performance: a cross-sectional analysis of 492 youth soccer players. Int J Environ Res Public Health, 19(10), 5835.',
  wisloff2004: 'Wisløff U, Castagna C, Helgerud J, Jones R, Hoff J (2004). Strong correlation of maximal squat strength with sprint performance and vertical jump height in elite soccer players. Br J Sports Med, 38(3), 285-288.',
  hagglund2006: 'Hägglund M, Waldén M, Ekstrand J (2006). Previous injury as a risk factor for injury in elite football: a prospective study over two consecutive seasons. Br J Sports Med, 40(9), 767-772.',
  gabbett2016: 'Gabbett TJ (2016). The training-injury prevention paradox: should athletes be training smarter and harder? Br J Sports Med, 50(5), 273-280.',
  impellizzeri2020: 'Impellizzeri FM, Woodcock S, Coutts AJ, Fanchini M, McCall A, Vigotsky AD (2021). What role do chronic workloads play in the acute to chronic workload ratio? Time to dismiss ACWR and its underlying theory. Sports Med, 51, 581-592.',
  hopkins: 'Hopkins WG. Cambio mínimo que importa (smallest worthwhile change) = 0,2 × desviación típica entre jugadores. sportsci.org.',
  hooper1995: 'Hooper SL, Mackinnon LT (1995). Monitoring overtraining in athletes. Sports Med, 20(5), 321-327.',
  buchheit2008: 'Buchheit M (2008). The 30-15 Intermittent Fitness Test: accuracy for individualizing interval training of young intermittent sport players. J Strength Cond Res, 22(2), 365-374.',
  buchheitLaursen2013: 'Buchheit M, Laursen PB (2013). High-intensity interval training, solutions to the programming puzzle. Part I: cardiopulmonary emphasis. Sports Med, 43(5), 313-338.',
  samozino2016: 'Samozino P, Rabita G, Dorel S, Slawinski J, Peyrot N, Saez de Villarreal E, Morin JB (2016). A simple method for measuring power, force, velocity properties, and mechanical effectiveness in sprint running. Scand J Med Sci Sports, 26(6), 648-658.',
  morin2016: 'Morin JB, Samozino P (2016). Interpreting power-force-velocity profiles for individualized and specific training. Int J Sports Physiol Perform, 11(2), 267-272.'
};

// ---------------------------------------------------------------------
// VALORES DE REFERENCIA POR CATEGORÍA
// media ± sd de futbolistas de esa edad. Con sd se clasifica:
//   por debajo  = peor que media − 0,5·sd
//   en la media = entre media ± 0,5·sd
//   por encima  = mejor que media + 0,5·sd
// Sin sd solo se dibuja la media como línea (no se clasifica).
// Los test sin referencia fiable se comparan solo con el propio equipo.
// ---------------------------------------------------------------------
const REFERENCIAS = {
  'CMJ': {
    fuente: 'torres2025', nota: 'Academia y primer equipo semiprofesional español.',
    cadete: { media: 33.7, sd: 3.9 }, juvenil: { media: 37.4, sd: 4.2 }, senior: { media: 37.9, sd: 4.6 }
  },
  'Sprint 10 m': {
    fuente: 'torres2025', nota: 'Los tiempos cambian según cómo se sale (distancia a la primera fotocélula).',
    cadete: { media: 2.09, sd: 0.13 }, juvenil: { media: 1.96, sd: 0.13 }, senior: { media: 1.97, sd: 0.08 }
  },
  'Sprint 30 m': {
    fuente: 'torres2025', nota: 'Los tiempos cambian según cómo se sale (distancia a la primera fotocélula).',
    cadete: { media: 4.70, sd: 0.18 }, juvenil: { media: 4.46, sd: 0.16 }, senior: { media: 4.59, sd: 0.18 }
  },
  'Salto horizontal': {
    fuente: 'uzun2026', nota: 'Solo la media (las desviaciones publicadas no son fiables). 1.842 futbolistas de 15 a 18 años.',
    cadete: { media: 190 }, juvenil: { media: 210 }
  },
  'Yo-Yo IR1': {
    fuente: 'yoyoAdultos', nota: 'Baremo de adultos: en juveniles es orientativo y en cadetes no se usa.',
    // Bandas (de peor a mejor). Se usan para juvenil y senior
    bandas: [[0, 'Muy bajo'], [520, 'Por debajo'], [1040, 'Media'], [1520, 'Bien'], [2000, 'Excelente'], [2400, 'Élite']],
    juvenil: { media: 1500 }, senior: { media: 1500 }
  }
};

// ---------------------------------------------------------------------
// UMBRALES DE RIESGO Y DE RENDIMIENTO (con su fuente)
// ---------------------------------------------------------------------
const UMBRALES_TEST = {
  nordicoBajo: 337,     // N por pierna: por debajo, ~4 veces más riesgo de lesión de isquios (fútbol de élite, timmins2016)
  nordicoMuyBajo: 279,  // N: por debajo al final de la pretemporada, ~4 veces más riesgo (opar2015)
  asimetriaVigilar: 15, // %: se usa mucho, pero con poca base científica (ver parkinson2021)
  acwrAlto: 1.5,        // carga aguda : crónica desde la que se habla de pico de carga
  acwrVigilar: 1.3,     // por encima de la "zona segura" 0,8-1,3
  hooperMal: 20,        // índice de Hooper de hoy (4-28) desde el que el wellness es "mal"
  mesesLesionPrevia: 12 // una lesión en los últimos 12 meses cuenta como lesión previa
};

// Fuerza relativa en sentadilla (1RM / peso): niveles de Keiner et al. (2022)
const NIVELES_FUERZA_RELATIVA = [[0, 'Baja'], [1.0, 'Media-baja'], [1.5, 'Buena'], [2.0, 'Alta']];

// ---------------------------------------------------------------------
// RANGOS POSIBLES: un valor fuera de aquí casi seguro está mal apuntado
// (o es de otro test o de otra unidad). Se avisa al apuntarlo y no se usa
// en medias, rankings ni perfiles hasta que se corrija.
// ---------------------------------------------------------------------
const RANGOS_POSIBLES = {
  'CMJ': [10, 75], 'SJ': [8, 70], 'Abalakov': [12, 85], 'Salto horizontal': [100, 340],
  'Sprint 10 m': [1.40, 2.80], 'Sprint 30 m': [3.60, 6.00], '505': [1.90, 3.50],
  'Yo-Yo IR1': [80, 3800], 'RSA 6×30 m': [3.60, 6.50], '1RM sentadilla': [20, 300], 'Nórdico': [80, 800],
  '30-15 IFT': [8, 25],
  // Con varios parámetros, un rango para cada uno
  'Perfil F-v sprint': { t5: [0.85, 1.80], t10: [1.40, 2.80], t20: [2.50, 4.40], t30: [3.60, 6.00] }
};
// Rango de un test (y de un parámetro, si el test tiene uno para cada uno)
function rangoPosible(nombreTest, parametro) {
  const r = RANGOS_POSIBLES[nombreTest];
  if (!r || Array.isArray(r)) return r ?? null;
  return r[parametro] ?? null;
}

// ---------------------------------------------------------------------
// FUNCIONES
// ---------------------------------------------------------------------

// Categoría de un jugador: por su edad o, si no se sabe, por la del equipo
function categoriaJugador(j, fecha = fechaISO(new Date())) {
  if (j?.fecha_nacimiento) {
    const n = aFecha(j.fecha_nacimiento), f = aFecha(fecha);
    let edad = f.getFullYear() - n.getFullYear();
    if (f.getMonth() < n.getMonth() || (f.getMonth() === n.getMonth() && f.getDate() < n.getDate())) edad--;
    return edad < 17 ? 'cadete' : edad < 20 ? 'juvenil' : 'senior';
  }
  const cat = (estado.equipos?.find((e) => e.id_equipo === estado.equipoActual)?.categoria ?? '').toLowerCase();
  if (/cadete|sub.?16|infantil/.test(cat)) return 'cadete';
  if (/juvenil|sub.?19|sub.?18/.test(cat)) return 'juvenil';
  return cat ? 'senior' : null;
}
const NOMBRES_CATEGORIA = { cadete: 'cadetes (sub-16)', juvenil: 'juveniles (sub-19)', senior: 'senior' };

// Referencia de un test para una categoría: { media, sd?, fuente, nota } o null
function referenciaTest(nombreTest, categoria) {
  const r = REFERENCIAS[nombreTest];
  if (!r || !categoria || !r[categoria]) return null;
  return { ...r[categoria], fuente: r.fuente, nota: r.nota, bandas: r.bandas };
}

// Cómo está un valor frente a su referencia: { nivel, texto } o null.
// nivel: 'debajo' | 'media' | 'encima'
function compararConReferencia(valor, nombreTest, categoria) {
  const ref = referenciaTest(nombreTest, categoria);
  if (!ref || valor == null) return null;
  if (ref.bandas) {
    let banda = ref.bandas[0][1];
    for (const [desde, nombre] of ref.bandas) if (valor >= desde) banda = nombre;
    const nivel = /bajo|debajo/i.test(banda) ? 'debajo' : banda === 'Media' ? 'media' : 'encima';
    return { nivel, texto: banda };
  }
  if (ref.sd == null) return null;
  const def = definicionTest(nombreTest);
  const z = (valor - ref.media) / ref.sd * (def.mas_es_mejor ? 1 : -1);   // + = mejor
  return z <= -0.5 ? { nivel: 'debajo', texto: 'Por debajo', z } : z >= 0.5 ? { nivel: 'encima', texto: 'Por encima', z } : { nivel: 'media', texto: 'En la media', z };
}

// ¿Es posible este valor? (false = casi seguro mal apuntado)
function valorPosible(nombreTest, valor, parametro) {
  const r = rangoPosible(nombreTest, parametro);
  if (!r || valor == null || Number.isNaN(valor)) return true;
  return valor >= r[0] && valor <= r[1];
}

// Texto corto de una fuente: «Timmins et al., 2016»
const CITAS_CORTAS = {
  torres2025: 'Torres-Martín et al., 2025', uzun2026: 'Uzun et al., 2026', yoyoAdultos: 'Baremo Yo-Yo IR1 adultos',
  krustrup2003: 'Krustrup et al., 2003', timmins2016: 'Timmins et al., 2016', opar2015: 'Opar et al., 2015',
  parkinson2021: 'Parkinson et al., 2021', keiner2022: 'Keiner et al., 2022', wisloff2004: 'Wisløff et al., 2004',
  hagglund2006: 'Hägglund et al., 2006', gabbett2016: 'Gabbett, 2016', impellizzeri2020: 'Impellizzeri et al., 2021',
  hopkins: 'Hopkins', hooper1995: 'Hooper y Mackinnon, 1995',
  buchheit2008: 'Buchheit, 2008', buchheitLaursen2013: 'Buchheit y Laursen, 2013',
  samozino2016: 'Samozino et al., 2016', morin2016: 'Morin y Samozino, 2016'
};
const citaCorta = (clave) => CITAS_CORTAS[clave] ?? '';
