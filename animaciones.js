// =====================================================================
// animaciones.js · Fut-Test (Grupo 22)
//
// «Vídeos» de cómo se hace cada ejercicio del repositorio, dibujados con
// código (no son vídeos de verdad: no pesan nada y no necesitan internet
// ni base de datos).
//  · Ejercicios físicos: un muñeco visto de lado que repite el movimiento.
//    Cada ejercicio es una lista de posturas (ángulos de cada segmento) y
//    el muñeco pasa de una a otra suavemente.
//  · Técnica-táctica y juegos: la pizarra del ejercicio en movimiento
//    (el balón recorre los pases y los jugadores sus carreras y conducciones).
//
// Uso: animacionEjercicio(tipo, nombre) → elemento listo para poner en la
// página, o null si ese ejercicio no tiene animación.
// Usa funciones de app.js (crear, icono) y de pizarra.js (dibujarEsquema…).
// =====================================================================

// ---------------------------------------------------------------------
// 1. EL MUÑECO
// Ángulos en grados. Piernas y brazos: 0 = hacia abajo, 90 = hacia delante,
// -90 = hacia atrás, 180 = hacia arriba (cada segmento con su ángulo propio,
// no relativo al anterior). Tronco (t): 0 = de pie, + = inclinado hacia delante.
// Cada pareja [cerca, lejos] es la pierna o el brazo más cercano y el más lejano.
// ---------------------------------------------------------------------
const LARGOS = { tronco: 38, muslo: 34, pierna: 32, pie: 9, brazo: 23, antebrazo: 21, cuello: 4, cabeza: 7 };
const ANCHO_ANIM = 240, ALTO_ANIM = 190, SUELO = 180;

const rad = (g) => g * Math.PI / 180;
const hacia = (p, ang, largo) => [p[0] + largo * Math.sin(rad(ang)), p[1] + largo * Math.cos(rad(ang))];

// Puntos del cuerpo a partir de una postura (cadera en 0,0)
function esqueleto(p) {
  const L = LARGOS;
  const cadera = [0, 0];
  const hombro = hacia(cadera, 180 - p.t, L.tronco);
  const cabeza = hacia(hombro, 180 - (p.c ?? p.t), L.cuello + L.cabeza);
  const pts = { cadera, hombro, cabeza };
  for (const [i, lado] of [[0, 'c'], [1, 'l']]) {
    const rodilla = hacia(cadera, p.m[i], L.muslo);
    const tobillo = hacia(rodilla, p.r[i], L.pierna);
    const punta = hacia(tobillo, p.p?.[i] ?? 90, L.pie);
    const codo = hacia(hombro, p.b[i], L.brazo);
    const mano = hacia(codo, p.a[i], L.antebrazo);
    Object.assign(pts, { ['rodilla' + lado]: rodilla, ['tobillo' + lado]: tobillo, ['punta' + lado]: punta, ['codo' + lado]: codo, ['mano' + lado]: mano });
  }
  return pts;
}

// Mezcla dos posturas (f de 0 a 1)
const mezclar = (a, b, f) => {
  const n = (x, y) => x + (y - x) * f;
  const par = (x, y) => (x || y) ? [n((x ?? y)[0], (y ?? x)[0]), n((x ?? y)[1], (y ?? x)[1])] : undefined;
  return { t: n(a.t, b.t), c: a.c != null || b.c != null ? n(a.c ?? a.t, b.c ?? b.t) : undefined,
    m: par(a.m, b.m), r: par(a.r, b.r), b: par(a.b, b.b), a: par(a.a, b.a), p: a.p || b.p ? par(a.p ?? [90, 90], b.p ?? [90, 90]) : undefined };
};
const suave = (f) => f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;   // acelera y frena

// Posturas que se repiten
const P = {
  dePie: { t: 2, m: [0, 0], r: [0, 0], b: [8, -8], a: [14, -4] },
  brazosArriba: { t: 0, m: [0, 0], r: [0, 0], b: [150, 140], a: [160, 150] },
  mediaSentadilla: { t: 32, m: [62, 58], r: [-22, -20], b: [-50, -46], a: [-20, -18] },
  aterrizaje: { t: 28, m: [55, 52], r: [-18, -16], b: [40, 36], a: [70, 66] },
  frenada: { t: -12, m: [38, -20], r: [30, -10], b: [30, -30], a: [70, 20] }
};

// Ciclo de carrera: 4 posturas (la 3ª y la 4ª son la 1ª y la 2ª con las piernas cambiadas)
function cicloCarrera(amp = 1, tronco = 10) {
  const A = { t: tronco, m: [32 * amp, -22 * amp], r: [8, -55 * amp - 15], b: [-42 * amp, 42 * amp], a: [20, 120], p: [95, 40] };
  const B = { t: tronco, m: [-2, 55 * amp], r: [-12, 2 - 20 * amp], b: [-8, 10], a: [60, 80], p: [90, 80] };
  const voltear = (x) => ({ ...x, m: [x.m[1], x.m[0]], r: [x.r[1], x.r[0]], b: [x.b[1], x.b[0]], a: [x.a[1], x.a[0]], p: [x.p[1], x.p[0]] });
  return [A, B, voltear(A), voltear(B)];
}
const CICLOS = { trote: [cicloCarrera(0.6, 6), 0.8], carrera: [cicloCarrera(0.85, 10), 0.6], sprint: [cicloCarrera(1.1, 16), 0.45],
  rodillas: [[{ t: 4, m: [85, -5], r: [-5, -10], b: [-40, 40], a: [30, 120] }, { t: 4, m: [-5, 85], r: [-10, -5], b: [40, -40], a: [120, 30] }], 0.55] };

function posturaCiclo(nombre, tiempo) {
  const [lista, periodo] = CICLOS[nombre];
  const x = (tiempo / periodo * lista.length) % lista.length;
  const i = Math.floor(x);
  return mezclar(lista[i], lista[(i + 1) % lista.length], x - i);
}

// ---------------------------------------------------------------------
// 2. LOS EJERCICIOS FÍSICOS
// Cada uno: posturas (cuadros) con su duración «d» hasta la siguiente,
// cómo se coloca el muñeco (ancla: qué punto se queda quieto, o «suelo»
// = el punto más bajo toca el suelo) y los objetos (barra, banco, cajón…).
//  · en: [x, y] dónde va el punto que se ancla (puede cambiar en cada cuadro)
//  · alto: cuánto está por encima del suelo (saltos y cajón)
//  · corte: no se pasa poco a poco al siguiente cuadro (vuelve a empezar)
// Los de carrera usan un ciclo y una «ruta» con la x de cada momento.
// ---------------------------------------------------------------------
const ANIMACIONES_EJERCICIOS = {
  // ---------- Fuerza ----------
  'Sentadilla': {
    x: 'tobilloc', en: [110, 0], objetos: [['barra', 'hombro']],
    cuadros: [
      { d: 0.5, t: 3, m: [0, 0], r: [0, 0], b: [-35, -32], a: [150, 152] },
      { d: 1.1, t: 3, m: [0, 0], r: [0, 0], b: [-35, -32], a: [150, 152] },
      { d: 0.4, t: 36, m: [86, 82], r: [-30, -28], b: [-12, -10], a: [172, 174] },
      { d: 1.0, t: 36, m: [86, 82], r: [-30, -28], b: [-12, -10], a: [172, 174] }
    ]
  },
  'Peso muerto rumano': {
    x: 'tobilloc', en: [120, 0], objetos: [['barra', 'manoc']],
    cuadros: [
      { d: 0.5, t: 0, m: [2, 2], r: [0, 0], b: [0, 0], a: [0, 0] },
      { d: 1.2, t: 0, m: [2, 2], r: [0, 0], b: [0, 0], a: [0, 0] },
      { d: 0.4, t: 76, m: [20, 20], r: [-2, -2], b: [2, 2], a: [2, 2] },
      { d: 1.0, t: 76, m: [20, 20], r: [-2, -2], b: [2, 2], a: [2, 2] }
    ]
  },
  'Hip thrust': {
    x: 'hombro', y: 'hombro', en: [78, 130], objetos: [['banco', 40, 130, 40], ['barra', 'cadera']],
    cuadros: [
      { d: 0.4, t: -48, c: -30, m: [136, 136], r: [10, 10], b: [-95, -95], a: [-95, -95] },
      { d: 0.8, t: -48, c: -30, m: [136, 136], r: [10, 10], b: [-95, -95], a: [-95, -95] },
      { d: 0.6, t: -90, c: -60, m: [92, 92], r: [-4, -4], b: [-95, -95], a: [-95, -95] },
      { d: 0.8, t: -90, c: -60, m: [92, 92], r: [-4, -4], b: [-95, -95], a: [-95, -95] }
    ]
  },
  'Nórdico de isquiotibiales': {
    x: 'rodillac', y: 'rodillac', en: [110, 174], objetos: [['colchoneta', 60, 180], ['tope', 'tobilloc']],
    cuadros: [
      { d: 0.6, t: 0, m: [0, 0], r: [-90, -90], p: [-90, -90], b: [25, 22], a: [125, 122] },
      { d: 2.0, t: 0, m: [0, 0], r: [-90, -90], p: [-90, -90], b: [25, 22], a: [125, 122] },
      { d: 0.5, t: 64, m: [-64, -64], r: [-90, -90], p: [-90, -90], b: [95, 90], a: [110, 105] },
      { d: 0.6, t: 72, m: [-72, -72], r: [-90, -90], p: [-90, -90], b: [40, 36], a: [55, 50] },
      { d: 0.8, t: 72, m: [-72, -72], r: [-90, -90], p: [-90, -90], b: [40, 36], a: [55, 50] }
    ]
  },
  'Zancada búlgara': {
    x: 'tobilloc', en: [130, 0], objetos: [['banco', 30, 138, 44], ['mancuerna', 'manoc']],
    cuadros: [
      { d: 0.5, t: 6, m: [14, -28], r: [-4, -112], p: [90, -160], b: [2, 0], a: [2, 0] },
      { d: 1.0, t: 6, m: [14, -28], r: [-4, -112], p: [90, -160], b: [2, 0], a: [2, 0] },
      { d: 0.4, t: 14, m: [74, -6], r: [-14, -98], p: [90, -150], b: [4, 2], a: [4, 2] },
      { d: 1.0, t: 14, m: [74, -6], r: [-14, -98], p: [90, -150], b: [4, 2], a: [4, 2] }
    ]
  },
  'Copenhague de aductores': {
    x: 'codoc', y: 'codoc', en: [56, 176], objetos: [['banco', 140, 138, 64]],
    cuadros: [
      { d: 0.5, t: -78, c: -82, m: [112, 112], r: [104, 104], p: [180, 180], b: [0, 0], a: [-90, -90] },
      { d: 0.9, t: -78, c: -82, m: [112, 112], r: [104, 104], p: [180, 180], b: [0, 0], a: [-90, -90] },
      { d: 0.5, t: -98, c: -95, m: [96, 96], r: [97, 97], p: [180, 180], b: [0, 0], a: [-90, -90] },
      { d: 1.2, t: -98, c: -95, m: [96, 96], r: [97, 97], p: [180, 180], b: [0, 0], a: [-90, -90] }
    ]
  },

  // ---------- Resistencia ----------
  'Calentamiento FIFA 11+': { ciclo: 'rodillas', ruta: [{ x: 120 }], objetos: [['marcas', 40]] },
  'Carrera continua extensiva': { ciclo: 'trote', ruta: [{ x: 120 }], objetos: [['marcas', 30]] },
  'HIIT 4×4′': { ciclo: 'carrera', ruta: [{ x: 120 }], objetos: [['marcas', 70], ['texto', '4 × 4′']] },
  'Intermitente 15-15': {
    ciclo: 'carrera',
    ruta: [{ x: 20, d: 1.6 }, { x: 220, d: 1.4, modo: 'parado', texto: '15″ pausa' }, { x: 220, d: 0.01, corte: true }],
    objetos: [['conos', [20, 220]], ['texto', '15″ corre · 15″ para']]
  },

  // ---------- Salto ----------
  'Saltos con contramovimiento': {
    x: 'tobilloc', en: [120, 0],
    cuadros: [
      { d: 0.6, ...P.dePie },
      { d: 0.35, ...P.dePie },
      { d: 0.25, ...P.mediaSentadilla },
      { d: 0.3, ...P.brazosArriba, alto: 24 },
      { d: 0.25, ...P.brazosArriba, alto: 24 },
      { d: 0.35, ...P.aterrizaje },
      { d: 0.5, ...P.dePie }
    ]
  },
  'Drop jump': {
    x: 'tobilloc', objetos: [['cajon', 40, 30, 56]],
    cuadros: [
      { d: 0.6, ...P.dePie, en: [72, 0], alto: 30 },
      { d: 0.3, ...P.dePie, m: [30, 0], r: [10, 0], en: [86, 0], alto: 30 },
      { d: 0.18, t: 10, m: [20, 12], r: [-6, -8], b: [60, 55], a: [90, 85], en: [112, 0], alto: 10 },
      { d: 0.14, ...P.aterrizaje, en: [122, 0] },
      { d: 0.3, ...P.brazosArriba, en: [122, 0], alto: 24 },
      { d: 0.3, ...P.brazosArriba, en: [122, 0], alto: 24 },
      { d: 0.35, ...P.aterrizaje, en: [122, 0] },
      { d: 0.6, ...P.dePie, en: [122, 0], corte: true }
    ]
  },
  'Saltos al cajón': {
    x: 'tobilloc', objetos: [['cajon', 128, 32, 64]],
    cuadros: [
      { d: 0.5, ...P.dePie, en: [70, 0] },
      { d: 0.3, ...P.mediaSentadilla, en: [70, 0] },
      { d: 0.35, t: 14, m: [70, 66], r: [10, 8], b: [150, 145], a: [160, 155], en: [118, 0], alto: 44 },
      { d: 0.3, ...P.aterrizaje, en: [150, 0], alto: 32 },
      { d: 0.8, ...P.dePie, en: [150, 0], alto: 32, corte: true }
    ]
  },

  // ---------- Cambio de dirección ----------
  'Cambio de dirección 505': {
    ciclo: 'sprint',
    ruta: [{ x: 18, d: 1.0 }, { x: 196, d: 0.35, modo: 'frenada' }, { x: 200, d: 0.15, modo: 'frenada', dir: -1 }, { x: 190, d: 0.7, dir: -1 }, { x: 80, d: 0.5, dir: -1, modo: 'parado' }, { x: 80, d: 0.01, dir: -1, corte: true }],
    objetos: [['conos', [110, 210]], ['texto', '5 m · giro 180°']]
  },

  // ---------- Sprint ----------
  'Aceleraciones': {
    ciclo: 'sprint',
    ruta: [{ x: 30, d: 0.6, modo: 'salida' }, { x: 30, d: 0.5 }, { x: 70, d: 0.5 }, { x: 140, d: 0.45 }, { x: 250, d: 0.01, corte: true }],
    objetos: [['conos', [30, 210]]]
  },
  'Sprint lanzado': {
    ciclo: 'sprint',
    ruta: [{ x: -20, d: 1.6 }, { x: 260, d: 0.01, corte: true }],
    objetos: [['zona', 90, 170], ['texto', 'Zona lanzada']]
  },
  'Sprint repetido (RSA)': {
    ciclo: 'sprint',
    ruta: [{ x: 20, d: 1.1 }, { x: 210, d: 0.3, modo: 'frenada' }, { x: 214, d: 1.6, dir: -1, ciclo: 'trote' }, { x: 20, d: 0.01, corte: true }],
    objetos: [['conos', [20, 214]], ['texto', '6 × 30 m']]
  }
};

// Juegos y cambios de dirección vistos desde arriba (pizarra animada)
const ESQUEMAS_ANIMADOS = {
  'Juego reducido 4c4': { v: 1, elementos: [{ t: 'zona', x: 22, y: 10, w: 56, h: 44 }, { t: 'porteria', x: 22, y: 32, rot: 90 }, { t: 'porteria', x: 78, y: 32, rot: 90 },
    { t: 'jugador', x: 32, y: 20, eq: 'a', n: '1' }, { t: 'jugador', x: 32, y: 44, eq: 'a', n: '2' }, { t: 'jugador', x: 46, y: 32, eq: 'a', n: '3' }, { t: 'jugador', x: 58, y: 18, eq: 'a', n: '4' },
    { t: 'jugador', x: 42, y: 24, eq: 'b', n: '1' }, { t: 'jugador', x: 42, y: 42, eq: 'b', n: '2' }, { t: 'jugador', x: 56, y: 34, eq: 'b', n: '3' }, { t: 'jugador', x: 66, y: 28, eq: 'b', n: '4' },
    { t: 'balon', x: 34, y: 21 }, { t: 'pase', x1: 34, y1: 21, x2: 45, y2: 31 }, { t: 'pase', x1: 47, y1: 32, x2: 57, y2: 19 }, { t: 'conduccion', x1: 58, y1: 18, x2: 70, y2: 22 },
    { t: 'carrera', x1: 66, y1: 28, x2: 70, y2: 24 }, { t: 'pase', x1: 71, y1: 23, x2: 77, y2: 31 }] },
  'Juego reducido 7c7': { v: 1, elementos: [{ t: 'zona', x: 10, y: 6, w: 80, h: 52 }, { t: 'porteria', x: 10, y: 32, rot: 90 }, { t: 'porteria', x: 90, y: 32, rot: 90 },
    { t: 'jugador', x: 14, y: 32, eq: 'p', n: 'P' }, { t: 'jugador', x: 86, y: 32, eq: 'p', n: 'P' },
    { t: 'jugador', x: 26, y: 18, eq: 'a', n: '2' }, { t: 'jugador', x: 26, y: 46, eq: 'a', n: '3' }, { t: 'jugador', x: 40, y: 32, eq: 'a', n: '4' }, { t: 'jugador', x: 52, y: 14, eq: 'a', n: '7' }, { t: 'jugador', x: 52, y: 50, eq: 'a', n: '11' }, { t: 'jugador', x: 62, y: 32, eq: 'a', n: '9' },
    { t: 'jugador', x: 74, y: 20, eq: 'b', n: '2' }, { t: 'jugador', x: 74, y: 44, eq: 'b', n: '3' }, { t: 'jugador', x: 66, y: 26, eq: 'b', n: '4' }, { t: 'jugador', x: 54, y: 24, eq: 'b', n: '6' }, { t: 'jugador', x: 54, y: 40, eq: 'b', n: '8' }, { t: 'jugador', x: 44, y: 44, eq: 'b', n: '10' },
    { t: 'balon', x: 28, y: 19 }, { t: 'pase', x1: 28, y1: 19, x2: 39, y2: 31 }, { t: 'pase', x1: 41, y1: 33, x2: 51, y2: 49 }, { t: 'conduccion', x1: 52, y1: 50, x2: 66, y2: 50 },
    { t: 'carrera', x1: 62, y1: 32, x2: 76, y2: 36 }, { t: 'pase', x1: 67, y1: 49, x2: 76, y2: 37 }, { t: 'pase', x1: 77, y1: 36, x2: 89, y2: 33 }] },
  'Cambios de dirección en zigzag': { v: 1, elementos: [{ t: 'cono', x: 18, y: 40 }, { t: 'cono', x: 32, y: 24 }, { t: 'cono', x: 46, y: 40 }, { t: 'cono', x: 60, y: 24 }, { t: 'cono', x: 74, y: 40 }, { t: 'cono', x: 88, y: 24 },
    { t: 'jugador', x: 10, y: 40, eq: 'a', n: '1' },
    { t: 'carrera', x1: 10, y1: 40, x2: 18, y2: 37 }, { t: 'carrera', x1: 18, y1: 37, x2: 32, y2: 27 }, { t: 'carrera', x1: 32, y1: 27, x2: 46, y2: 37 },
    { t: 'carrera', x1: 46, y1: 37, x2: 60, y2: 27 }, { t: 'carrera', x1: 60, y1: 27, x2: 74, y2: 37 }, { t: 'carrera', x1: 74, y1: 37, x2: 88, y2: 27 }] }
};

// ---------------------------------------------------------------------
// 3. POSTURA Y POSICIÓN EN CADA MOMENTO
// ---------------------------------------------------------------------
function duracionAnim(def) {
  return (def.cuadros ?? def.ruta).reduce((a, c) => a + (c.d ?? 0), 0) || 2;
}

// Devuelve { postura, x, y (de anclaje), alto, dir, texto } en el segundo «s»
function momentoAnim(def, s) {
  if (def.ciclo) {
    const ruta = def.ruta;
    if (ruta.length === 1) return { postura: posturaCiclo(def.ciclo, s), x: ruta[0].x, alto: 0, dir: 1 };
    const total = duracionAnim(def);
    let t = s % total;
    let k = 0;
    while (k < ruta.length - 1 && t >= ruta[k].d) { t -= ruta[k].d; k++; }
    const a = ruta[k], b = ruta[(k + 1) % ruta.length];
    const f = a.d ? Math.min(1, t / a.d) : 0;
    const x = a.corte ? a.x : a.x + (b.x - a.x) * f;
    const modo = a.modo ?? 'corre';
    const postura = modo === 'parado' ? P.dePie : modo === 'frenada' ? P.frenada
      : modo === 'salida' ? { t: 48, m: [70, -30], r: [-20, -60], b: [-40, 60], a: [10, 120], p: [90, 60] }
      : posturaCiclo(a.ciclo ?? def.ciclo, s);
    return { postura, x, alto: 0, dir: a.dir ?? 1, texto: a.texto };
  }
  const cuadros = def.cuadros;
  const total = duracionAnim(def);
  let t = s % total;
  let k = 0;
  while (k < cuadros.length - 1 && t >= cuadros[k].d) { t -= cuadros[k].d; k++; }
  const a = cuadros[k], b = cuadros[(k + 1) % cuadros.length];
  const f = a.corte ? 0 : suave(Math.min(1, t / (a.d || 1)));
  const en = (c) => c.en ?? def.en ?? [120, 0];
  const ea = en(a), eb = en(b);
  return {
    postura: mezclar(a, b, f),
    x: ea[0] + (eb[0] - ea[0]) * f, y: ea[1] + (eb[1] - ea[1]) * f,
    alto: (a.alto ?? 0) + ((b.alto ?? 0) - (a.alto ?? 0)) * f,
    dir: 1
  };
}

// Puntos del muñeco ya colocados en el dibujo
function colocarMuneco(def, m) {
  const pts = esqueleto(m.postura);
  if (m.dir === -1) for (const k in pts) pts[k] = [-pts[k][0], pts[k][1]];
  const anclaX = def.ciclo ? 'cadera' : def.x ?? 'tobilloc';
  let dx = m.x - pts[anclaX][0], dy;
  if (def.y) dy = m.y - pts[def.y][1];
  else {   // el punto más bajo toca el suelo (más «alto» si está saltando o en el cajón)
    const masBajo = Math.max(...Object.entries(pts).filter(([k]) => k !== 'cabeza').map(([, p]) => p[1]));
    dy = SUELO - m.alto - masBajo - 2;
  }
  for (const k in pts) pts[k] = [pts[k][0] + dx, pts[k][1] + dy];
  return pts;
}

// ---------------------------------------------------------------------
// 4. DIBUJO Y MOVIMIENTO
// Un solo reloj (requestAnimationFrame) mueve todas las animaciones que se
// ven en pantalla; las que no se ven se paran solas.
// ---------------------------------------------------------------------
const animacionesVivas = new Set();
let relojAnim = null;
const verAnim = 'IntersectionObserver' in window ? new IntersectionObserver((entradas) => {
  for (const e of entradas) { const a = e.target._anim; if (a) a.visible = e.isIntersecting; }
}) : null;

function ponerEnMarcha(anim) {
  animacionesVivas.add(anim);
  anim.visible = !verAnim;
  verAnim?.observe(anim.svg);
  anim.svg._anim = anim;
  if (!relojAnim) relojAnim = requestAnimationFrame(latido);
}
function latido(ms) {
  for (const a of animacionesVivas) {
    if (!a.svg.isConnected) { animacionesVivas.delete(a); verAnim?.unobserve(a.svg); continue; }
    if (a.visible && !a.pausada) a.pintar(ms / 1000);
  }
  relojAnim = animacionesVivas.size ? requestAnimationFrame(latido) : null;
}

const NS_ANIM = 'http://www.w3.org/2000/svg';
const nodo = (nombre, attrs = {}) => { const e = document.createElementNS(NS_ANIM, nombre); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const linea = (pts) => pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
// Vector de longitud 1 de a hacia b
const unitario = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
// Segmentos con volumen: una cadena de puntos con su grosor en cada uno.
// Se dibuja un trapecio entre cada par de puntos y un círculo en cada punto
// (articulaciones redondas). Los elementos se crean la primera vez.
function pintarSegmentos(g, puntos, radios) {
  if (!g.childNodes.length) {
    for (let i = 0; i < puntos.length - 1; i++) g.appendChild(nodo('path'));
    for (let i = 0; i < puntos.length; i++) g.appendChild(nodo('circle'));
  }
  const f = (v) => v.toFixed(1);
  for (let i = 0; i < puntos.length - 1; i++) {
    const [a, b2, r1, r2] = [puntos[i], puntos[i + 1], radios[i], radios[i + 1]];
    const [ux, uy] = unitario(a, b2);
    const nx = -uy, ny = ux;
    g.childNodes[i].setAttribute('d', `M${f(a[0] + nx * r1)} ${f(a[1] + ny * r1)}L${f(b2[0] + nx * r2)} ${f(b2[1] + ny * r2)}L${f(b2[0] - nx * r2)} ${f(b2[1] - ny * r2)}L${f(a[0] - nx * r1)} ${f(a[1] - ny * r1)}Z`);
  }
  puntos.forEach((pt, i) => {
    const c = g.childNodes[puntos.length - 1 + i];
    c.setAttribute('cx', f(pt[0])); c.setAttribute('cy', f(pt[1])); c.setAttribute('r', radios[i]);
  });
}

function animacionMuneco(nombre) {
  const def = ANIMACIONES_EJERCICIOS[nombre];
  const svg = nodo('svg', { viewBox: `0 0 ${ANCHO_ANIM} ${ALTO_ANIM}`, class: 'anim-svg', role: 'img', 'aria-label': `Cómo se hace: ${nombre}` });
  const fondo = nodo('g', { class: 'anim-fondo' });
  fondo.appendChild(nodo('line', { x1: 0, y1: SUELO, x2: ANCHO_ANIM, y2: SUELO, class: 'anim-suelo' }));
  svg.appendChild(fondo);

  // Objetos que no se mueven (bancos, cajones, conos…) y los que siguen al muñeco
  const sigue = [];
  let marcas = null, textoEl = null;
  for (const [tipo, ...arg] of def.objetos ?? []) {
    if (tipo === 'banco') {
      const [x, y, w] = arg;
      fondo.append(nodo('rect', { x, y, width: w, height: 6, rx: 2, class: 'anim-objeto' }),
        nodo('rect', { x: x + 4, y: y + 6, width: 4, height: SUELO - y - 6, class: 'anim-objeto' }), nodo('rect', { x: x + w - 8, y: y + 6, width: 4, height: SUELO - y - 6, class: 'anim-objeto' }));
    } else if (tipo === 'cajon') {
      const [x, h, w] = arg;
      fondo.appendChild(nodo('rect', { x, y: SUELO - h, width: w, height: h, rx: 3, class: 'anim-objeto' }));
    } else if (tipo === 'colchoneta') {
      const [x, y] = arg;
      fondo.appendChild(nodo('rect', { x, y: y - 3, width: 110, height: 3, rx: 1.5, class: 'anim-objeto' }));
    } else if (tipo === 'conos') {
      for (const x of arg[0]) fondo.appendChild(nodo('path', { d: `M${x - 6} ${SUELO} L${x} ${SUELO - 14} L${x + 6} ${SUELO} z`, class: 'anim-cono' }));
    } else if (tipo === 'zona') {
      const [x1, x2] = arg;
      fondo.append(nodo('rect', { x: x1, y: 30, width: x2 - x1, height: SUELO - 30, class: 'anim-zona' }),
        nodo('path', { d: `M${x1 - 6} ${SUELO} L${x1} ${SUELO - 14} L${x1 + 6} ${SUELO} z`, class: 'anim-cono' }),
        nodo('path', { d: `M${x2 - 6} ${SUELO} L${x2} ${SUELO - 14} L${x2 + 6} ${SUELO} z`, class: 'anim-cono' }));
    } else if (tipo === 'marcas') {
      marcas = { velocidad: arg[0], g: nodo('g', { class: 'anim-marcas' }) };
      for (let x = 0; x <= ANCHO_ANIM + 60; x += 60) marcas.g.appendChild(nodo('path', { d: `M${x - 5} ${SUELO} L${x} ${SUELO - 11} L${x + 5} ${SUELO} z`, class: 'anim-cono' }));
      fondo.appendChild(marcas.g);
    } else if (tipo === 'texto') {
      textoEl = nodo('text', { x: 10, y: 20, class: 'anim-texto' });
      textoEl.textContent = arg[0];
      textoEl.dataset.base = arg[0];
      svg.appendChild(textoEl);
    } else sigue.push([tipo, ...arg]);
  }

  // El muñeco: silueta con volumen (cada segmento es una cápsula que se
  // estrecha, como un músculo). Lo lejano más oscuro y detrás.
  const sombra = nodo('ellipse', { class: 'anim-sombra', rx: 24, ry: 3.2, cy: SUELO + 1 });
  svg.appendChild(sombra);
  const cuerpo = nodo('g', { class: 'anim-muneco' });
  const parte = (clase) => nodo('g', { class: clase });
  const el = {
    brazoL: parte('anim-lejos'), piernaL: parte('anim-lejos'), pieL: parte('anim-pie lejos'),
    cuello: parte('anim-piel'), tronco: parte('anim-tronco'), pantalon: parte('anim-pantalon'),
    cabeza: nodo('circle', { r: 8.4, class: 'anim-cabeza' }),
    piernaC: parte('anim-cerca'), pieC: parte('anim-pie'), brazoC: parte('anim-cerca')
  };
  cuerpo.append(el.brazoL, el.piernaL, el.pieL, el.cuello, el.tronco, el.pantalon, el.cabeza, el.piernaC, el.pieC, el.brazoC);
  svg.appendChild(cuerpo);
  const objetos = sigue.map(([tipo, punto]) => {
    const g = nodo('g', { class: 'anim-objeto-movil' });
    if (tipo === 'barra') g.append(nodo('circle', { r: 10, class: 'anim-disco' }), nodo('circle', { r: 2.5, class: 'anim-eje' }));
    else if (tipo === 'mancuerna') g.append(nodo('rect', { x: -7, y: -4, width: 14, height: 8, rx: 3, class: 'anim-disco' }));
    else if (tipo === 'tope') g.append(nodo('rect', { x: -9, y: -12, width: 18, height: 9, rx: 3, class: 'anim-tope' }));
    svg.appendChild(g);
    return { g, punto };
  });

  const anim = {
    svg,
    pintar(s) {
      const m = momentoAnim(def, s);
      const p = colocarMuneco(def, m);
      // Piernas (muslo, rodilla, gemelo) y zapatilla
      for (const [lado, pierna, pie] of [['c', el.piernaC, el.pieC], ['l', el.piernaL, el.pieL]]) {
        pintarSegmentos(pierna, [p.cadera, p['rodilla' + lado], p['tobillo' + lado]], [6.8, 5, 3.4]);
        pintarSegmentos(pie, [p['tobillo' + lado], p['punta' + lado]], [3.6, 2.6]);
      }
      // Brazos (hombro, codo, mano)
      for (const [lado, brazo] of [['c', el.brazoC], ['l', el.brazoL]]) {
        pintarSegmentos(brazo, [p.hombro, p['codo' + lado], p['mano' + lado]], [4.6, 3.5, 3]);
      }
      // Tronco más ancho en el pecho, pantalón en la cadera, cuello y cabeza
      const dir = unitario(p.cadera, p.hombro);
      const en = (o, d) => [o[0] + dir[0] * d, o[1] + dir[1] * d];
      pintarSegmentos(el.tronco, [en(p.cadera, 4), en(p.hombro, -4)], [7.4, 9.4]);
      pintarSegmentos(el.pantalon, [p.cadera, en(p.cadera, 8)], [8, 7.6]);
      const dCabeza = unitario(p.hombro, p.cabeza);
      const centro = [p.hombro[0] + dCabeza[0] * 13.5, p.hombro[1] + dCabeza[1] * 13.5];
      pintarSegmentos(el.cuello, [p.hombro, centro], [3.6, 3.6]);
      el.cabeza.setAttribute('cx', centro[0].toFixed(1)); el.cabeza.setAttribute('cy', centro[1].toFixed(1));
      // Sombra en el suelo: más pequeña y clara cuanto más alto está
      const bajo = Math.max(p.tobilloc[1], p.tobillol[1], p.puntac[1], p.puntal[1]);
      const altura = Math.max(0, SUELO - bajo);
      sombra.setAttribute('cx', ((p.tobilloc[0] + p.tobillol[0]) / 2).toFixed(1));
      sombra.setAttribute('rx', (24 - Math.min(10, altura / 4)).toFixed(1));
      sombra.setAttribute('opacity', (0.55 - Math.min(0.35, altura / 120)).toFixed(2));
      for (const o of objetos) o.g.setAttribute('transform', `translate(${p[o.punto][0].toFixed(1)} ${p[o.punto][1].toFixed(1)})`);
      if (marcas) marcas.g.setAttribute('transform', `translate(${-((s * marcas.velocidad) % 60).toFixed(1)} 0)`);
      if (textoEl) textoEl.textContent = m.texto ?? textoEl.dataset.base;
    }
  };
  anim.pintar(0.6);
  return anim;
}

// ---------------------------------------------------------------------
// 5. PIZARRA ANIMADA (técnica-táctica y juegos)
// Las flechas se hacen en orden: el balón recorre los pases, el jugador
// más cercano al inicio de una carrera o conducción la recorre (con el
// balón si es conducción). Las carreras seguidas van a la vez.
// ---------------------------------------------------------------------
function animacionPizarra(esquema, nombre) {
  const svg = dibujarEsquema(esquema, { clase: 'anim' });
  svg.classList.add('anim-svg', 'anim-pizarra');
  svg.setAttribute('aria-label', `Cómo se hace: ${nombre}`);
  const els = esquema.elementos ?? [];
  const nodos = [...svg.querySelectorAll('.pz-el')];
  const jugadores = els.map((e, i) => ({ e, i })).filter((x) => x.e.t === 'jugador');
  const iBalon = els.findIndex((e) => e.t === 'balon');

  // Pasos: grupos de flechas que se mueven a la vez
  const pasos = [];
  for (const e of els.filter((x) => ['pase', 'carrera', 'conduccion'].includes(x.t))) {
    const ultimo = pasos.at(-1);
    const encadena = ultimo?.some((x) => Math.hypot(x.x2 - e.x1, x.y2 - e.y1) < 3);
    if (e.t === 'carrera' && ultimo?.every((x) => x.t === 'carrera') && !encadena) ultimo.push(e);
    else pasos.push([e]);
  }
  if (!pasos.length) return null;
  const DUR = 0.9, PAUSA = 0.9;
  const total = pasos.length * DUR + PAUSA;

  // Posición de cada jugador y del balón al empezar cada paso (se calcula una vez)
  const inicio = { jug: new Map(jugadores.map((j) => [j.i, [j.e.x, j.e.y]])), balon: iBalon >= 0 ? [els[iBalon].x, els[iBalon].y] : null };
  const planes = [];
  let pos = { jug: new Map(inicio.jug), balon: inicio.balon };
  const cercano = (x, y, mapa) => {
    let mejor = null, d = 7;
    for (const [i, p] of mapa) { const dd = Math.hypot(p[0] - x, p[1] - y); if (dd < d) { d = dd; mejor = i; } }
    return mejor;
  };
  for (const paso of pasos) {
    const movs = [];
    let balon = null;
    for (const f of paso) {
      if (f.t === 'pase') balon = [[f.x1, f.y1], [f.x2, f.y2]];
      else {
        const j = cercano(f.x1, f.y1, pos.jug);
        if (j != null) movs.push([j, pos.jug.get(j), [f.x2 - (f.t === 'conduccion' ? 2 : 0), f.y2]]);
        if (f.t === 'conduccion') balon = [[f.x1, f.y1], [f.x2, f.y2]];
      }
    }
    planes.push({ movs, balon, antes: { jug: new Map(pos.jug), balon: pos.balon } });
    const sig = new Map(pos.jug);
    for (const [j, , fin] of movs) sig.set(j, fin);
    pos = { jug: sig, balon: balon ? balon[1] : pos.balon };
  }

  const mover = (i, x0, y0, x, y) => nodos[i]?.setAttribute('transform', `translate(${(x - x0).toFixed(2)} ${(y - y0).toFixed(2)})`);
  const anim = {
    svg,
    pintar(s) {
      const t = s % total;
      const k = Math.min(pasos.length - 1, Math.floor(t / DUR));
      const enPausa = t >= pasos.length * DUR;
      const f = enPausa ? 1 : suave((t - k * DUR) / DUR);
      const plan = planes[k];
      // Jugadores: los que ya se movieron, en su sitio; los de este paso, a medio camino
      for (const j of jugadores) {
        let p = plan.antes.jug.get(j.i);
        const mov = plan.movs.find((x) => x[0] === j.i);
        if (mov) p = [mov[1][0] + (mov[2][0] - mov[1][0]) * f, mov[1][1] + (mov[2][1] - mov[1][1]) * f];
        if (enPausa) p = planes.at(-1).movs.find((x) => x[0] === j.i)?.[2] ?? p;
        mover(j.i, j.e.x, j.e.y, p[0], p[1]);
      }
      if (iBalon >= 0) {
        let b = plan.antes.balon;
        if (plan.balon) b = [plan.balon[0][0] + (plan.balon[1][0] - plan.balon[0][0]) * f, plan.balon[0][1] + (plan.balon[1][1] - plan.balon[0][1]) * f];
        if (b) mover(iBalon, els[iBalon].x, els[iBalon].y, b[0], b[1]);
      }
      // La flecha que se está haciendo, resaltada
      svg.querySelectorAll('.pz-el.activa').forEach((n) => n.classList.remove('activa'));
      if (!enPausa) for (const flecha of pasos[k]) nodos[els.indexOf(flecha)]?.classList.add('activa');
    }
  };
  anim.pintar(0);
  return anim;
}

// ---------------------------------------------------------------------
// 6. LO QUE USA EL RESTO DE LA APP
// ---------------------------------------------------------------------
function tieneAnimacion(tipo, nombre) {
  if (ANIMACIONES_EJERCICIOS[nombre] || ESQUEMAS_ANIMADOS[nombre]) return true;
  if (tipo === 'tecnico_tactica') return !!(esquemaDe(nombre) ?? ESQUEMAS_DE_SERIE[nombre]);
  return false;
}

// Caja con la animación y un botón de pausa. null si no hay animación
function animacionEjercicio(tipo, nombre) {
  let anim = null;
  if (ANIMACIONES_EJERCICIOS[nombre]) anim = animacionMuneco(nombre);
  else {
    const esquema = ESQUEMAS_ANIMADOS[nombre] ?? (tipo === 'tecnico_tactica' ? (esquemaDe(nombre) ?? ESQUEMAS_DE_SERIE[nombre]) : null);
    if (esquema) anim = animacionPizarra(esquema, nombre);
  }
  if (!anim) return null;
  const caja = crear('div', 'anim-caja');
  caja.appendChild(anim.svg);
  const pausa = crear('button', 'anim-pausa');
  pausa.type = 'button';
  pausa.setAttribute('aria-label', 'Pausar la animación');
  pausa.appendChild(icono('ti-player-pause'));
  pausa.addEventListener('click', (e) => {
    e.stopPropagation();
    anim.pausada = !anim.pausada;
    pausa.innerHTML = '';
    pausa.appendChild(icono(anim.pausada ? 'ti-player-play' : 'ti-player-pause'));
    pausa.setAttribute('aria-label', anim.pausada ? 'Ver la animación' : 'Pausar la animación');
  });
  caja.appendChild(pausa);
  ponerEnMarcha(anim);
  return caja;
}

// Miniatura quieta del dibujo de un ejercicio (para la línea del editor de sesiones).
// Muñeco: una postura fija; pizarra: el esquema sin moverse. null si no tiene dibujo.
function miniaturaEjercicio(tipo, nombre) {
  let svg = null;
  if (ANIMACIONES_EJERCICIOS[nombre]) svg = animacionMuneco(nombre).svg;
  else {
    const esquema = ESQUEMAS_ANIMADOS[nombre] ?? (tipo === 'tecnico_tactica' ? (esquemaDe(nombre) ?? ESQUEMAS_DE_SERIE[nombre]) : null);
    if (esquema) svg = dibujarEsquema(esquema, { clase: 'mini' });
  }
  if (!svg) return null;
  const caja = crear('span', 'mini-ejercicio');
  caja.setAttribute('aria-hidden', 'true');
  caja.appendChild(svg);
  return caja;
}
