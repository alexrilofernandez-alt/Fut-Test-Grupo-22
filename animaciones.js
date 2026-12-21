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
    x: 'tobilloc', en: [110, 0], objetos: [['barra', 'hombro', -5, 1]],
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
    // Pie de atrás apoyado (empeine) en el banco y quieto; la cadera baja hasta casi tocar con la rodilla
    x: 'tobilloc', en: [130, 0], objetos: [['banco', 34, 138, 50], ['mancuerna', 'manoc']],
    cuadros: [
      { d: 0.5, t: 6, m: [14, -34], r: [-4, -103], p: [90, -95], b: [2, 0], a: [2, 0] },
      { d: 1.0, t: 6, m: [14, -34], r: [-4, -103], p: [90, -95], b: [2, 0], a: [2, 0] },
      { d: 0.4, t: 14, m: [74, -38], r: [-14, -162], p: [90, -95], b: [4, 2], a: [4, 2] },
      { d: 1.0, t: 14, m: [74, -38], r: [-14, -162], p: [90, -95], b: [4, 2], a: [4, 2] }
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

  // ---------- Fuerza (21/12/2026): los que no tenían dibujo ----------
  'Plancha frontal': {
    x: 'codoc', en: [130, 0], objetos: [['colchoneta', 62, 180]],
    cuadros: [
      { d: 1.2, t: 78, m: [-78, -78], r: [-78, -78], p: [-78, -78], b: [0, 0], a: [90, 90] },
      { d: 1.2, t: 77, m: [-77, -77], r: [-77, -77], p: [-78, -78], b: [0, 0], a: [90, 90] }
    ]
  },
  'Flexiones': {
    x: 'puntac', en: [60, 0], objetos: [['colchoneta', 50, 180]],
    cuadros: [
      { d: 0.5, t: 62, m: [-70, -70], r: [-70, -70], p: [-70, -70], b: [0, 0], a: [0, 0] },
      { d: 0.6, t: 62, m: [-70, -70], r: [-70, -70], p: [-70, -70], b: [0, 0], a: [0, 0] },
      { d: 0.5, t: 77, m: [-77, -77], r: [-77, -77], p: [-77, -77], b: [-75, -75], a: [30, 30] },
      { d: 0.3, t: 77, m: [-77, -77], r: [-77, -77], p: [-77, -77], b: [-75, -75], a: [30, 30] }
    ]
  },
  'Plancha con toques de balón': {
    x: 'puntac', en: [60, 0], objetos: [['colchoneta', 50, 180], ['balon', 182]],
    cuadros: [
      { d: 0.6, t: 62, m: [-70, -70], r: [-70, -70], p: [-70, -70], b: [0, 0], a: [0, 0] },
      { d: 0.4, t: 62, m: [-70, -70], r: [-70, -70], p: [-70, -70], b: [0, 0], a: [0, 0] },
      { d: 0.5, t: 62, m: [-70, -70], r: [-70, -70], p: [-70, -70], b: [95, 0], a: [60, 0] },
      { d: 0.4, t: 62, m: [-70, -70], r: [-70, -70], p: [-70, -70], b: [95, 0], a: [60, 0] }
    ]
  },
  'Bird dog': {
    x: 'rodillac', en: [100, 0], objetos: [['colchoneta', 50, 180]],
    cuadros: [
      { d: 0.6, t: 75, m: [0, 0], r: [-90, -90], p: [-90, -90], b: [0, 0], a: [0, 0] },
      { d: 0.6, t: 75, m: [0, -92], r: [-90, -92], p: [-90, -92], b: [0, 92], a: [0, 92] },
      { d: 0.9, t: 75, m: [0, -92], r: [-90, -92], p: [-90, -92], b: [0, 92], a: [0, 92] }
    ]
  },
  'Animales: oso, cangrejo y rana': {
    x: 'cadera', objetos: [['texto', 'Oso · cangrejo · rana']],
    cuadros: [
      { d: 0.45, en: [60, 0], t: 88, m: [40, 10], r: [-60, -70], p: [90, 90], b: [10, -10], a: [0, 0] },
      { d: 0.45, en: [90, 0], t: 88, m: [10, 40], r: [-70, -60], p: [90, 90], b: [-10, 10], a: [0, 0] },
      { d: 0.45, en: [120, 0], t: 88, m: [40, 10], r: [-60, -70], p: [90, 90], b: [10, -10], a: [0, 0] },
      { d: 0.45, en: [150, 0], t: 88, m: [10, 40], r: [-70, -60], p: [90, 90], b: [-10, 10], a: [0, 0] },
      { d: 0.01, en: [150, 0], corte: true, t: 88, m: [40, 10], r: [-60, -70], p: [90, 90], b: [10, -10], a: [0, 0] }
    ]
  },
  'Dead bug': {
    x: 'cadera', en: [130, 0], objetos: [['colchoneta', 62, 180]],
    cuadros: [
      { d: 0.5, t: -90, c: -90, m: [180, 180], r: [90, 90], b: [180, 180], a: [180, 180] },
      { d: 0.8, t: -90, c: -90, m: [180, 95], r: [90, 95], b: [-92, 180], a: [-92, 180] },
      { d: 0.5, t: -90, c: -90, m: [180, 95], r: [90, 95], b: [-92, 180], a: [-92, 180] }
    ]
  },
  'Puente de glúteo': {
    x: 'tobilloc', en: [160, 0], objetos: [['colchoneta', 62, 180]],
    cuadros: [
      { d: 0.5, t: -90, c: -90, m: [140, 140], r: [30, 30], p: [90, 90], b: [88, 88], a: [90, 90] },
      { d: 0.6, t: -90, c: -90, m: [140, 140], r: [30, 30], p: [90, 90], b: [88, 88], a: [90, 90] },
      { d: 0.5, t: -112, c: -100, m: [118, 118], r: [10, 10], p: [90, 90], b: [66, 66], a: [90, 90] },
      { d: 0.8, t: -112, c: -100, m: [118, 118], r: [10, 10], p: [90, 90], b: [66, 66], a: [90, 90] }
    ]
  },
  'Rueda abdominal': {
    x: 'rodillac', en: [70, 0], objetos: [['colchoneta', 40, 180], ['rueda', 'manoc']],
    cuadros: [
      { d: 0.5, t: 62, m: [8, 8], r: [-90, -90], p: [-90, -90], b: [18, 18], a: [18, 18] },
      { d: 0.9, t: 88, m: [-75, -75], r: [-90, -90], p: [-90, -90], b: [88, 88], a: [88, 88] },
      { d: 0.5, t: 88, m: [-75, -75], r: [-90, -90], p: [-90, -90], b: [88, 88], a: [88, 88] },
      { d: 0.9, t: 62, m: [8, 8], r: [-90, -90], p: [-90, -90], b: [18, 18], a: [18, 18] }
    ]
  },
  'Extensión de cuádriceps': {
    x: 'cadera', y: 'cadera', en: [100, 128], objetos: [['banco', 78, 132, 50], ['tope', 'tobilloc', 0, 6]],
    cuadros: [
      { d: 0.5, t: -6, m: [90, 90], r: [2, 2], p: [90, 90], b: [4, 4], a: [30, 30] },
      { d: 0.6, t: -6, m: [90, 90], r: [84, 84], p: [150, 150], b: [4, 4], a: [30, 30] },
      { d: 0.6, t: -6, m: [90, 90], r: [84, 84], p: [150, 150], b: [4, 4], a: [30, 30] },
      { d: 0.9, t: -6, m: [90, 90], r: [2, 2], p: [90, 90], b: [4, 4], a: [30, 30] }
    ]
  },
  'Prensa de piernas': {
    x: 'cadera', y: 'cadera', en: [92, 140], objetos: [['banco', 60, 144, 52], ['barra', 'puntac', 3, -3]],
    cuadros: [
      { d: 0.5, t: -58, c: -40, m: [164, 164], r: [104, 104], p: [195, 195], b: [-10, -10], a: [0, 0] },
      { d: 0.8, t: -58, c: -40, m: [134, 134], r: [134, 134], p: [225, 225], b: [-10, -10], a: [0, 0] },
      { d: 0.4, t: -58, c: -40, m: [134, 134], r: [134, 134], p: [225, 225], b: [-10, -10], a: [0, 0] },
      { d: 1.0, t: -58, c: -40, m: [164, 164], r: [104, 104], p: [195, 195], b: [-10, -10], a: [0, 0] }
    ]
  },
  'Curl femoral tumbado': {
    x: 'cadera', y: 'cadera', en: [110, 126], objetos: [['banco', 58, 132, 96], ['tope', 'tobilloc', 0, -6]],
    cuadros: [
      { d: 0.5, t: 90, c: 95, m: [-90, -90], r: [-90, -90], p: [-180, -180], b: [60, 60], a: [0, 0] },
      { d: 0.6, t: 90, c: 95, m: [-90, -90], r: [-178, -178], p: [-270, -270], b: [60, 60], a: [0, 0] },
      { d: 0.5, t: 90, c: 95, m: [-90, -90], r: [-178, -178], p: [-270, -270], b: [60, 60], a: [0, 0] },
      { d: 1.0, t: 90, c: 95, m: [-90, -90], r: [-90, -90], p: [-180, -180], b: [60, 60], a: [0, 0] }
    ]
  },
  'Press de banca': {
    x: 'cadera', y: 'cadera', en: [140, 132], objetos: [['banco', 60, 138, 100], ['barra', 'manoc']],
    cuadros: [
      { d: 0.5, t: -90, c: -90, m: [70, 70], r: [0, 0], p: [90, 90], b: [176, 176], a: [178, 178] },
      { d: 0.9, t: -90, c: -90, m: [70, 70], r: [0, 0], p: [90, 90], b: [80, 80], a: [178, 178] },
      { d: 0.3, t: -90, c: -90, m: [70, 70], r: [0, 0], p: [90, 90], b: [80, 80], a: [178, 178] },
      { d: 0.7, t: -90, c: -90, m: [70, 70], r: [0, 0], p: [90, 90], b: [176, 176], a: [178, 178] }
    ]
  },
  'Elevación de gemelos sentado': {
    x: 'cadera', y: 'cadera', en: [100, 134], objetos: [['banco', 76, 138, 44], ['mancuerna', 'rodillac', 0, -5]],
    cuadros: [
      { d: 0.5, t: -4, m: [88, 88], r: [0, 0], p: [90, 90], b: [5, 5], a: [60, 60] },
      { d: 0.6, t: -4, m: [88, 88], r: [0, 0], p: [52, 52], b: [5, 5], a: [60, 60] },
      { d: 0.5, t: -4, m: [88, 88], r: [0, 0], p: [52, 52], b: [5, 5], a: [60, 60] },
      { d: 0.8, t: -4, m: [88, 88], r: [0, 0], p: [90, 90], b: [5, 5], a: [60, 60] }
    ]
  },
  'Elevación de gemelos de pie': {
    x: 'puntac', y: 'puntac', en: [126, 166], objetos: [['cajon', 100, 12, 40], ['mancuerna', 'manoc']],
    cuadros: [
      { d: 0.5, t: 1, m: [0, 0], r: [0, 0], p: [100, 100], b: [2, -2], a: [2, -2] },
      { d: 0.6, t: 1, m: [0, 0], r: [0, 0], p: [40, 40], b: [2, -2], a: [2, -2] },
      { d: 0.5, t: 1, m: [0, 0], r: [0, 0], p: [40, 40], b: [2, -2], a: [2, -2] },
      { d: 0.9, t: 1, m: [0, 0], r: [0, 0], p: [100, 100], b: [2, -2], a: [2, -2] }
    ]
  },
  'Excéntrico de gemelo en escalón': {
    x: 'puntac', y: 'puntac', en: [126, 166], objetos: [['cajon', 100, 12, 40]],
    cuadros: [
      { d: 0.5, t: 1, m: [0, 0], r: [0, 0], p: [100, 100], b: [10, -10], a: [40, 20] },
      { d: 0.5, t: 1, m: [0, 0], r: [0, 0], p: [40, 40], b: [10, -10], a: [40, 20] },
      { d: 0.3, t: 1, m: [0, 30], r: [0, -40], p: [40, 90], b: [10, -10], a: [40, 20] },
      { d: 2.2, t: 1, m: [0, 30], r: [0, -40], p: [110, 90], b: [10, -10], a: [40, 20] },
      { d: 0.6, t: 1, m: [0, 30], r: [0, -40], p: [110, 90], b: [10, -10], a: [40, 20] }
    ]
  },
  'Tibial anterior en pared': {
    x: 'tobilloc', y: 'tobilloc', en: [124, 175], objetos: [['pared', 66]],
    cuadros: [
      { d: 0.5, t: -10, c: -6, m: [22, 22], r: [22, 22], p: [96, 96], b: [-12, -12], a: [-6, -6] },
      { d: 0.5, t: -10, c: -6, m: [22, 22], r: [22, 22], p: [140, 140], b: [-12, -12], a: [-6, -6] },
      { d: 0.4, t: -10, c: -6, m: [22, 22], r: [22, 22], p: [140, 140], b: [-12, -12], a: [-6, -6] },
      { d: 0.6, t: -10, c: -6, m: [22, 22], r: [22, 22], p: [96, 96], b: [-12, -12], a: [-6, -6] }
    ]
  },
  'Press militar': {
    x: 'tobilloc', en: [120, 0], objetos: [['barra', 'manoc']],
    cuadros: [
      { d: 0.5, t: 2, m: [2, -2], r: [0, 0], p: [90, 90], b: [30, 30], a: [172, 172] },
      { d: 0.7, t: -3, m: [2, -2], r: [0, 0], p: [90, 90], b: [176, 176], a: [178, 178] },
      { d: 0.4, t: -3, m: [2, -2], r: [0, 0], p: [90, 90], b: [176, 176], a: [178, 178] },
      { d: 0.9, t: 2, m: [2, -2], r: [0, 0], p: [90, 90], b: [30, 30], a: [172, 172] }
    ]
  },
  'Pallof press': {
    x: 'tobilloc', en: [120, 0], objetos: [['polea', 30, 'manoc']],
    cuadros: [
      { d: 0.5, t: 6, m: [22, -14], r: [-8, -20], p: [90, 90], b: [-20, -20], a: [100, 100] },
      { d: 0.7, t: 6, m: [22, -14], r: [-8, -20], p: [90, 90], b: [88, 88], a: [90, 90] },
      { d: 1.0, t: 6, m: [22, -14], r: [-8, -20], p: [90, 90], b: [88, 88], a: [90, 90] },
      { d: 0.7, t: 6, m: [22, -14], r: [-8, -20], p: [90, 90], b: [-20, -20], a: [100, 100] }
    ]
  },
  'Remo con mancuerna': {
    x: 'tobilloc', en: [130, 0], objetos: [['mancuerna', 'manoc']],
    cuadros: [
      { d: 0.5, t: 78, c: 70, m: [24, -14], r: [-6, -14], p: [90, 90], b: [0, 30], a: [0, 30] },
      { d: 0.6, t: 78, c: 70, m: [24, -14], r: [-6, -14], p: [90, 90], b: [-150, 30], a: [0, 30] },
      { d: 0.4, t: 78, c: 70, m: [24, -14], r: [-6, -14], p: [90, 90], b: [-150, 30], a: [0, 30] },
      { d: 0.8, t: 78, c: 70, m: [24, -14], r: [-6, -14], p: [90, 90], b: [0, 30], a: [0, 30] }
    ]
  },
  'Patada de glúteo en polea': {
    x: 'tobilloc', en: [110, 0], objetos: [['polea', 30, 'tobillol']],
    cuadros: [
      { d: 0.5, t: 32, m: [8, 8], r: [0, 0], p: [90, 90], b: [70, 70], a: [80, 80] },
      { d: 0.7, t: 32, m: [8, -56], r: [0, -80], p: [90, -20], b: [70, 70], a: [80, 80] },
      { d: 0.4, t: 32, m: [8, -56], r: [0, -80], p: [90, -20], b: [70, 70], a: [80, 80] },
      { d: 0.8, t: 32, m: [8, 8], r: [0, 0], p: [90, 90], b: [70, 70], a: [80, 80] }
    ]
  },
  'Aductor en polea': {
    x: 'tobillol', en: [120, 0], objetos: [['polea', 30, 'tobilloc']],
    cuadros: [
      { d: 0.5, t: 2, m: [-30, 0], r: [-30, 0], p: [60, 90], b: [30, -10], a: [60, 10] },
      { d: 0.7, t: 2, m: [22, 0], r: [22, 0], p: [100, 90], b: [30, -10], a: [60, 10] },
      { d: 0.4, t: 2, m: [22, 0], r: [22, 0], p: [100, 90], b: [30, -10], a: [60, 10] },
      { d: 0.8, t: 2, m: [-30, 0], r: [-30, 0], p: [60, 90], b: [30, -10], a: [60, 10] }
    ]
  },
  'Abducción con banda': {
    x: 'cadera', objetos: [['banda', 'rodillac', 'rodillal']],
    cuadros: [
      { d: 0.5, en: [90, 0], t: 26, m: [62, 40], r: [-16, -22], p: [90, 90], b: [-30, -26], a: [30, 34] },
      { d: 0.5, en: [104, 0], t: 26, m: [40, 62], r: [-22, -16], p: [90, 90], b: [-26, -30], a: [34, 30] },
      { d: 0.5, en: [118, 0], t: 26, m: [62, 40], r: [-16, -22], p: [90, 90], b: [-30, -26], a: [30, 34] },
      { d: 0.5, en: [132, 0], t: 26, m: [40, 62], r: [-22, -16], p: [90, 90], b: [-26, -30], a: [34, 30] },
      { d: 0.01, en: [132, 0], corte: true, t: 26, m: [62, 40], r: [-16, -22], p: [90, 90], b: [-30, -26], a: [30, 34] }
    ]
  },
  'Equilibrio a una pierna con pases': {
    x: 'tobilloc', en: [110, 0], objetos: [['balon', 150]],
    cuadros: [
      { d: 0.6, t: 4, m: [0, -30], r: [0, -60], p: [90, 40], b: [30, -30], a: [60, -10] },
      { d: 0.25, t: 4, m: [0, 40], r: [0, 30], p: [90, 100], b: [30, -30], a: [60, -10] },
      { d: 0.6, t: 4, m: [0, 40], r: [0, 30], p: [90, 100], b: [30, -30], a: [60, -10] },
      { d: 0.5, t: 4, m: [0, -30], r: [0, -60], p: [90, 40], b: [30, -30], a: [60, -10] }
    ]
  },
  'Lucha de empuje por parejas': {
    x: 'tobilloc', en: [110, 0], objetos: [['texto', 'Hombro con hombro']],
    cuadros: [
      { d: 0.6, t: 40, c: 20, m: [40, -30], r: [-30, -40], p: [90, 70], b: [70, 40], a: [110, 90] },
      { d: 0.6, t: 44, c: 22, m: [30, -46], r: [-36, -50], p: [90, 60], b: [70, 40], a: [110, 90] },
      { d: 0.6, t: 40, c: 20, m: [40, -30], r: [-30, -40], p: [90, 70], b: [70, 40], a: [110, 90] }
    ]
  },
  'Dominadas': {
    x: 'manoc', y: 'manoc', en: [118, 24], objetos: [['barrafija', 24]],
    cuadros: [
      { d: 0.5, t: -2, m: [8, 8], r: [-30, -30], p: [60, 60], b: [176, 176], a: [178, 178] },
      { d: 0.8, t: 6, m: [30, 30], r: [-30, -30], p: [60, 60], b: [-30, -30], a: [176, 176] },
      { d: 0.4, t: 6, m: [30, 30], r: [-30, -30], p: [60, 60], b: [-30, -30], a: [176, 176] },
      { d: 0.9, t: -2, m: [8, 8], r: [-30, -30], p: [60, 60], b: [176, 176], a: [178, 178] }
    ]
  },
  'Remo invertido': {
    x: 'manoc', y: 'manoc', en: [70, 90], objetos: [['barrafija', 90]],
    cuadros: [
      { d: 0.5, t: -64, c: -56, m: [64, 64], r: [64, 64], p: [150, 150], b: [176, 176], a: [176, 176] },
      { d: 0.7, t: -55, c: -50, m: [55, 55], r: [55, 55], p: [145, 145], b: [-110, -110], a: [160, 160] },
      { d: 0.4, t: -55, c: -50, m: [55, 55], r: [55, 55], p: [145, 145], b: [-110, -110], a: [160, 160] },
      { d: 0.8, t: -64, c: -56, m: [64, 64], r: [64, 64], p: [150, 150], b: [176, 176], a: [176, 176] }
    ]
  },
  'Carretilla por parejas': {
    x: 'cadera', objetos: [['texto', 'Un compañero sujeta los tobillos']],
    cuadros: [
      { d: 0.4, en: [100, 0], t: 82, m: [-98, -98], r: [-98, -98], p: [-98, -98], b: [10, -10], a: [10, -10] },
      { d: 0.4, en: [115, 0], t: 82, m: [-98, -98], r: [-98, -98], p: [-98, -98], b: [-10, 10], a: [-10, 10] },
      { d: 0.4, en: [130, 0], t: 82, m: [-98, -98], r: [-98, -98], p: [-98, -98], b: [10, -10], a: [10, -10] },
      { d: 0.4, en: [145, 0], t: 82, m: [-98, -98], r: [-98, -98], p: [-98, -98], b: [-10, 10], a: [-10, 10] },
      { d: 0.01, en: [145, 0], corte: true, t: 82, m: [-98, -98], r: [-98, -98], p: [-98, -98], b: [10, -10], a: [10, -10] }
    ]
  },
  'Tira y afloja': {
    x: 'tobilloc', objetos: [['cuerda', 'manoc']],
    cuadros: [
      { d: 0.7, en: [120, 0], t: -28, c: -12, m: [40, 8], r: [10, -40], p: [90, 90], b: [88, 88], a: [90, 90] },
      { d: 0.7, en: [110, 0], t: -34, c: -16, m: [44, 14], r: [6, -34], p: [90, 90], b: [84, 84], a: [86, 86] },
      { d: 0.7, en: [100, 0], t: -28, c: -12, m: [40, 8], r: [10, -40], p: [90, 90], b: [88, 88], a: [90, 90] },
      { d: 0.01, en: [100, 0], corte: true, t: -28, c: -12, m: [40, 8], r: [10, -40], p: [90, 90], b: [88, 88], a: [90, 90] }
    ]
  },

  'Paseo del granjero': {
    x: 'cadera', objetos: [['mancuerna', 'manoc'], ['mancuerna', 'manol'], ['texto', '20-30 m']],
    cuadros: [
      { d: 0.45, en: [70, 0], t: 2, m: [22, -18], r: [0, -30], p: [90, 90], b: [2, 2], a: [0, 0] },
      { d: 0.45, en: [92, 0], t: 2, m: [-18, 22], r: [-30, 0], p: [90, 90], b: [2, 2], a: [0, 0] },
      { d: 0.45, en: [114, 0], t: 2, m: [22, -18], r: [0, -30], p: [90, 90], b: [2, 2], a: [0, 0] },
      { d: 0.45, en: [136, 0], t: 2, m: [-18, 22], r: [-30, 0], p: [90, 90], b: [2, 2], a: [0, 0] },
      { d: 0.01, en: [136, 0], corte: true, t: 2, m: [22, -18], r: [0, -30], p: [90, 90], b: [2, 2], a: [0, 0] }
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
// ---------------------------------------------------------------------
// 4b. EL FUTBOLISTA (dibujo realista, 18/12/2026)
// Cada parte del cuerpo es una silueta suave con su forma de músculo:
// un «perfil» dice, a lo largo del hueso (s de 0 a 1), cuánto sobresale
// por delante (ant) y por detrás (post). Así el gemelo abulta por detrás,
// el cuádriceps por delante, el glúteo atrás y el pecho delante.
// Encima va la equipación (camiseta, pantalón, medias y botas), una luz
// en la cara de delante de cada músculo y un contorno oscuro.
// Las posturas de cada ejercicio no cambian: solo cómo se dibujan.
// ---------------------------------------------------------------------
const PERFILES = {
  muslo:     [[0, 6.6, 7.6], [0.3, 7.4, 6.8], [0.65, 6.0, 5.4], [1, 4.5, 4.4]],
  pierna:    [[0, 4.4, 4.5], [0.18, 3.8, 5.9], [0.42, 3.4, 5.2], [0.78, 2.7, 2.9], [1, 2.5, 2.6]],
  brazo:     [[0, 4.9, 5.2], [0.28, 4.7, 4.4], [0.62, 3.8, 3.7], [1, 3.0, 3.0]],
  antebrazo: [[0, 3.1, 3.1], [0.26, 3.7, 3.4], [0.78, 2.4, 2.4], [1, 2.1, 2.1]],
  // Tronco de la cadera (0) al hombro (1): glúteo y espalda detrás, tripa y pecho delante
  tronco:    [[-0.06, 6.2, 9.0], [0.1, 6.9, 9.6], [0.32, 7.0, 6.6], [0.58, 8.4, 7.6], [0.8, 9.5, 8.6], [0.95, 8.0, 8.0], [1.06, 5.0, 6.6]],
  cuello:    [[0, 3.4, 3.8], [1, 3.1, 3.3]]
};

// Recorta un perfil entre s0 y s1 (para la manga, el pantalón o la media)
// y lo engorda «mas» (la tela va por encima de la piel)
function trozoPerfil(perfil, s0, s1, mas = 0) {
  const valor = (s) => {
    let k = 0;
    while (k < perfil.length - 2 && s > perfil[k + 1][0]) k++;
    const [sa, a1, p1] = perfil[k], [sb, a2, p2] = perfil[k + 1];
    const f = Math.max(0, Math.min(1, (s - sa) / ((sb - sa) || 1)));
    return [s, a1 + (a2 - a1) * f + mas, p1 + (p2 - p1) * f + mas];
  };
  const dentro = perfil.filter(([s]) => s > s0 && s < s1).map(([s, a, p]) => [s, a + mas, p + mas]);
  return [valor(s0), ...dentro, valor(s1)];
}

// Curva cerrada y suave que pasa por todos los puntos (Catmull-Rom → Bézier)
function curvaCerrada(pts) {
  const n = pts.length, f = (v) => v.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

// Silueta de un músculo entre a y b. «delante» es el lado de delante del
// cuerpo (+1 normal; -1 en el tronco, que va hacia arriba). cap: extremos redondos.
function silueta(a, b, perfil, delante, cap = true) {
  const [ux, uy] = unitario(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [delante * uy, -delante * ux];   // normal hacia delante
  const en = (s, d) => [a[0] + ux * l * s + nx * d, a[1] + uy * l * s + ny * d];
  const frente = perfil.map(([s, ant]) => en(s, ant));
  const detras = perfil.map(([s, , post]) => en(s, -post)).reverse();
  const pts = [...frente];
  if (cap) { const [s1, a1, p1] = perfil.at(-1); pts.push(en(s1 + Math.min(a1, p1) * 0.75 / l, (a1 - p1) / 2)); }
  pts.push(...detras);
  if (cap) { const [s0, a0, p0] = perfil[0]; pts.push(en(s0 - Math.min(a0, p0) * 0.75 / l, (a0 - p0) / 2)); }
  return curvaCerrada(pts);
}
// Brillo: una franja estrecha en la cara de delante del músculo
function brillo(a, b, perfil, delante) {
  return silueta(a, b, perfil.map(([s, ant]) => [s, ant * 0.82, -ant * 0.28]), delante, false);
}

// La bota (vista de lado): talón, empeine, puntera y suela con tacos
function bota(tobillo, punta, mira) {
  const [ux, uy] = unitario(tobillo, punta);
  const [dx, dy] = [-mira * uy * 1, mira * ux];   // hacia la suela
  const p = (base, u, d) => [base[0] + ux * u + dx * d, base[1] + uy * u + dy * d];
  const cuerpo = curvaCerrada([p(tobillo, -2.6, -3.4), p(tobillo, 2.8, -3.0), p(punta, -1.5, -1.6), p(punta, 1.6, 0.2),
    p(punta, 1.2, 2.6), p(tobillo, -1, 3.4), p(tobillo, -4.4, 2.9), p(tobillo, -4.6, -0.4)]);
  const suela = curvaCerrada([p(tobillo, -4.6, 2.6), p(punta, 1.8, 1.6), p(punta, 1.4, 3.3), p(tobillo, -4.4, 3.8)]);
  return { cuerpo, suela };
}

// La cabeza de perfil, en su sitio: dibujada mirando a la derecha con el
// centro en 0,0 y luego girada y, si corre hacia la izquierda, volteada
const CABEZA = {
  cara: 'M-7.6-2.2C-8.6-7.6-4.6-10.4 0-10.3C4.6-10.2 7.4-7.6 7.6-3.4L7.7-2.2L9.9 1.1C10.3 1.7 9.9 2.1 9.2 2.2L7.9 2.4' +
        'L8.3 3.4L7.7 4.1L8 5C8.1 6.6 7.1 7.6 5.4 7.9C3.6 8.1 2 8.6 0.6 9.6L-3.6 9.4C-6.4 7.4-7.4 2.4-7.6-2.2Z',
  pelo: 'M-7.9-1.2C-9.2-7.2-5.6-11.4 0.2-11.3C4.4-11.2 7.8-9.2 8.2-5.2C6.6-6.6 4.2-6.8 2.2-6.3C0.6-4.6-1.2-3.4-2.4-1.4' +
        'C-3.4 0.6-4.4 2.6-5.6 4.2C-7.2 2.8-7.8 1-7.9-1.2Z',
  oreja: 'M-1.6-1.6C0-2.4 1.4-1.2 1-0.2C0.6 1 1.2 2.2 0 2.6C-1.4 3-2.4 1.4-2.2 0.4C-2.1-0.6-2.2-1.2-1.6-1.6Z',
  ceja: 'M4.4-4.3L7.1-4.1'
};

let numAnim = 0;
function animacionMuneco(nombre) {
  const def = ANIMACIONES_EJERCICIOS[nombre];
  const id = 'fut' + (++numAnim);
  const svg = nodo('svg', { viewBox: `0 0 ${ANCHO_ANIM} ${ALTO_ANIM}`, class: 'anim-svg anim-futbolista', role: 'img', 'aria-label': `Cómo se hace: ${nombre}` });
  const campo = !!def.ciclo;   // los de carrera, en el césped; el resto, en el gimnasio

  // Contorno oscuro alrededor de todo el cuerpo y degradados del fondo
  const defs = nodo('defs');
  defs.innerHTML =
    `<filter id="${id}-borde" x="-10%" y="-10%" width="120%" height="120%">` +
      `<feMorphology in="SourceAlpha" operator="dilate" radius="0.75" result="g"/>` +
      `<feFlood class="anim-borde-color"/><feComposite in2="g" operator="in"/>` +
      `<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<linearGradient id="${id}-fondo" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" class="${campo ? 'anim-cielo-1' : 'anim-pared-1'}"/><stop offset="1" class="${campo ? 'anim-cielo-2' : 'anim-pared-2'}"/></linearGradient>` +
    `<linearGradient id="${id}-suelo" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" class="${campo ? 'anim-cesped-1' : 'anim-tarima-1'}"/><stop offset="1" class="${campo ? 'anim-cesped-2' : 'anim-tarima-2'}"/></linearGradient>`;
  svg.appendChild(defs);

  // El suelo empieza en el «horizonte» (más arriba que donde pisa): da profundidad
  const HORIZONTE = campo ? 122 : 146;
  const fondo = nodo('g', { class: 'anim-fondo' });
  fondo.append(nodo('rect', { x: 0, y: 0, width: ANCHO_ANIM, height: HORIZONTE, fill: `url(#${id}-fondo)` }),
    nodo('rect', { x: 0, y: HORIZONTE, width: ANCHO_ANIM, height: ALTO_ANIM - HORIZONTE, fill: `url(#${id}-suelo)` }));
  if (campo) {
    // Valla publicitaria y focos al fondo; franjas del césped en perspectiva
    fondo.append(nodo('rect', { x: 0, y: HORIZONTE - 9, width: ANCHO_ANIM, height: 9, class: 'anim-valla' }),
      nodo('line', { x1: 0, y1: HORIZONTE + 14, x2: ANCHO_ANIM, y2: HORIZONTE + 14, class: 'anim-linea-cal' }));
    for (const x of [150, 222]) fondo.append(nodo('rect', { x: x - 1, y: 14, width: 2, height: HORIZONTE - 23, class: 'anim-poste' }),
      nodo('rect', { x: x - 9, y: 8, width: 18, height: 7, rx: 1.5, class: 'anim-foco' }));
  } else {
    // Gimnasio: zócalo, espalderas, espejo y juntas de la tarima
    fondo.append(nodo('rect', { x: 0, y: HORIZONTE - 10, width: ANCHO_ANIM, height: 10, class: 'anim-zocalo' }),
      nodo('rect', { x: 168, y: 22, width: 58, height: 106, rx: 3, class: 'anim-espejo' }),
      nodo('path', { d: 'M178 30 L196 30 L180 60 Z', class: 'anim-reflejo' }));
    for (let x = 14; x <= 44; x += 10) fondo.appendChild(nodo('rect', { x, y: 24, width: 2.2, height: HORIZONTE - 34, class: 'anim-espaldera' }));
    for (let y = 34; y <= HORIZONTE - 14; y += 11) fondo.appendChild(nodo('rect', { x: 12, y, width: 36, height: 1.8, rx: 0.9, class: 'anim-espaldera' }));
    for (let i = -4; i <= 8; i++) fondo.appendChild(nodo('line', { x1: 120 + i * 26, y1: HORIZONTE, x2: 120 + i * 48, y2: ALTO_ANIM, class: 'anim-junta' }));
  }
  svg.appendChild(fondo);

  // Objetos que no se mueven (bancos, cajones, conos…) y los que siguen al muñeco
  const cono = (x, h = 15) => {
    const g = nodo('g', { class: 'anim-cono-g' });
    g.append(nodo('path', { d: `M${x - 7} ${SUELO} L${x - 2.2} ${SUELO - h} L${x + 2.2} ${SUELO - h} L${x + 7} ${SUELO} z`, class: 'anim-cono' }),
      nodo('path', { d: `M${x - 4.6} ${SUELO - h * 0.45} L${x + 4.6} ${SUELO - h * 0.45} L${x + 3.6} ${SUELO - h * 0.65} L${x - 3.6} ${SUELO - h * 0.65} z`, class: 'anim-cono-raya' }),
      nodo('rect', { x: x - 9, y: SUELO - 1.5, width: 18, height: 2, rx: 1, class: 'anim-cono' }));
    return g;
  };
  const sigue = [], lineas = [];
  let marcas = null, textoEl = null;
  for (const [tipo, ...arg] of def.objetos ?? []) {
    if (tipo === 'banco') {
      const [x, y, w] = arg;
      fondo.append(
        nodo('rect', { x: x + 5, y: y + 7, width: 3.5, height: SUELO - y - 7, class: 'anim-metal' }),
        nodo('rect', { x: x + w - 8.5, y: y + 7, width: 3.5, height: SUELO - y - 7, class: 'anim-metal' }),
        nodo('rect', { x: x + 2, y: SUELO - 3, width: 10, height: 3, rx: 1, class: 'anim-metal' }),
        nodo('rect', { x: x + w - 12, y: SUELO - 3, width: 10, height: 3, rx: 1, class: 'anim-metal' }),
        nodo('rect', { x: x + 2, y: y + 5, width: w - 4, height: 3, class: 'anim-metal' }),
        nodo('rect', { x, y: y - 2, width: w, height: 8, rx: 3.5, class: 'anim-acolchado' }),
        nodo('rect', { x: x + 2, y: y - 1.4, width: w - 4, height: 1.8, rx: 0.9, class: 'anim-acolchado-luz' }));
    } else if (tipo === 'cajon') {
      const [x, h, w] = arg;
      fondo.append(nodo('rect', { x, y: SUELO - h, width: w, height: h, rx: 2.5, class: 'anim-madera' }),
        nodo('rect', { x: x + 3, y: SUELO - h + 3, width: w - 6, height: h - 6, rx: 2, class: 'anim-madera-panel' }),
        nodo('rect', { x: x + w / 2 - 7, y: SUELO - h + 6, width: 14, height: 4, rx: 2, class: 'anim-madera-asa' }),
        nodo('rect', { x, y: SUELO - h, width: w, height: 2, rx: 1, class: 'anim-madera-luz' }));
    } else if (tipo === 'colchoneta') {
      const [x, y] = arg;
      fondo.append(nodo('rect', { x, y: y - 5, width: 116, height: 5, rx: 2.5, class: 'anim-colchoneta' }),
        nodo('rect', { x: x + 2, y: y - 5, width: 112, height: 1.4, rx: 0.7, class: 'anim-acolchado-luz' }));
    } else if (tipo === 'conos') {
      for (const x of arg[0]) fondo.appendChild(cono(x));
    } else if (tipo === 'zona') {
      const [x1, x2] = arg;
      fondo.append(nodo('rect', { x: x1, y: 30, width: x2 - x1, height: SUELO - 30, class: 'anim-zona' }), cono(x1), cono(x2));
    } else if (tipo === 'marcas') {
      marcas = { velocidad: arg[0], g: nodo('g', { class: 'anim-marcas' }) };
      for (let x = 0; x <= ANCHO_ANIM + 60; x += 30) marcas.g.appendChild(nodo('path', { d: `M${x} ${HORIZONTE} h15 l12 ${ALTO_ANIM - HORIZONTE} h-15 z`, class: 'anim-franja' }));
      for (let x = 0; x <= ANCHO_ANIM + 60; x += 60) marcas.g.appendChild(cono(x, 12));
      fondo.appendChild(marcas.g);
    } else if (tipo === 'balon') {
      fondo.append(nodo('circle', { cx: arg[0], cy: SUELO - 5, r: 5, class: 'anim-balon' }),
        nodo('path', { d: `M${arg[0] - 2} ${SUELO - 7} l2 -1.4 l2 1.4 l-0.8 2.2 h-2.4 z`, class: 'anim-balon-mancha' }));
    } else if (tipo === 'pared') {
      fondo.append(nodo('rect', { x: arg[0] - 14, y: 0, width: 14, height: SUELO, class: 'anim-pared' }));
    } else if (tipo === 'barrafija') {
      const y = arg[0];
      fondo.append(nodo('rect', { x: 34, y: y - 2, width: 4, height: SUELO - y + 2, class: 'anim-metal' }),
        nodo('rect', { x: 202, y: y - 2, width: 4, height: SUELO - y + 2, class: 'anim-metal' }),
        nodo('rect', { x: 34, y: y - 2, width: 172, height: 3.4, rx: 1.7, class: 'anim-eje' }));
    } else if (tipo === 'polea') {
      // Columna de la polea al fondo y un cable que va hasta un punto del cuerpo
      const x = arg[0];
      fondo.append(nodo('rect', { x: x - 6, y: 20, width: 12, height: SUELO - 20, rx: 2, class: 'anim-metal' }),
        nodo('rect', { x: x - 9, y: SUELO - 40, width: 18, height: 26, rx: 2, class: 'anim-disco' }));
      const cable = nodo('line', { class: 'anim-cable' });
      svg.appendChild(cable);
      lineas.push({ el: cable, desde: [x + 6, SUELO - 14], hasta: arg[1] });
    } else if (tipo === 'banda') {
      const banda = nodo('line', { class: 'anim-banda' });
      lineas.push({ el: banda, desde: arg[0], hasta: arg[1], encima: true });
    } else if (tipo === 'cuerda') {
      const cuerda = nodo('line', { class: 'anim-cuerda' });
      lineas.push({ el: cuerda, desde: arg[0], hasta: [ANCHO_ANIM + 4, null], encima: true });
    } else if (tipo === 'texto') {
      textoEl = nodo('text', { x: 10, y: 18, class: 'anim-texto' });
      textoEl.textContent = arg[0];
      textoEl.dataset.base = arg[0];
      svg.appendChild(textoEl);
    } else sigue.push([tipo, ...arg]);
  }
  if (campo && !marcas) {   // césped con franjas aunque no haya marcas que se muevan
    for (let x = 0; x <= ANCHO_ANIM; x += 30) fondo.appendChild(nodo('path', { d: `M${x} ${HORIZONTE} h15 l12 ${ALTO_ANIM - HORIZONTE} h-15 z`, class: 'anim-franja' }));
  }

  // Sombra en el suelo y el cuerpo, de atrás hacia delante
  const sombra = nodo('ellipse', { class: 'anim-sombra', rx: 24, ry: 3.4, cy: SUELO + 1.5 });
  svg.appendChild(sombra);
  const cuerpo = nodo('g', { class: 'anim-muneco', filter: `url(#${id}-borde)` });
  const capa = (clase) => { const e = nodo('path', { class: clase }); return e; };
  const lado = (l) => ({
    brazo: capa('m-piel' + l), antebrazo: capa('m-piel' + l), mano: capa('m-piel' + l), manga: capa('m-camiseta' + l),
    luzBrazo: capa('m-luz'), muslo: capa('m-piel' + l), pierna: capa('m-piel' + l), luzMuslo: capa('m-luz'),
    media: capa('m-media' + l), rayaMedia: capa('m-media-raya'), pantalon: capa('m-pantalon' + l),
    bota: capa('m-bota'), suela: capa('m-suela')
  });
  const L = lado('-l'), C = lado('');
  const tronco = capa('m-camiseta'), luzTronco = capa('m-camiseta-luz'), dorsal = nodo('text', { class: 'm-dorsal' });
  const caderaShort = capa('m-pantalon'), cuello = capa('m-piel');
  const cabezaG = nodo('g'), cara = capa('m-piel'), pelo = capa('m-pelo'), oreja = capa('m-piel-l'), ojo = nodo('circle', { r: 0.95, class: 'm-ojo' }), ceja = capa('m-ceja');
  cara.setAttribute('d', CABEZA.cara); pelo.setAttribute('d', CABEZA.pelo); oreja.setAttribute('d', CABEZA.oreja); ceja.setAttribute('d', CABEZA.ceja);
  ojo.setAttribute('cx', 5.6); ojo.setAttribute('cy', -2.1);
  cabezaG.append(cara, oreja, pelo, ojo, ceja);
  cuerpo.append(
    L.brazo, L.antebrazo, L.mano, L.manga,
    L.muslo, L.pierna, L.media, L.rayaMedia, L.bota, L.suela, L.pantalon,
    cuello, tronco, luzTronco, caderaShort,
    C.muslo, C.luzMuslo, C.pierna, C.media, C.rayaMedia, C.bota, C.suela, C.pantalon,
    cabezaG,
    C.brazo, C.antebrazo, C.luzBrazo, C.mano, C.manga
  );
  svg.appendChild(cuerpo);

  // Material que va con el muñeco: barra con discos, mancuerna, tope de los nórdicos
  const objetos = sigue.map(([tipo, punto, ox = 0, oy = 0]) => {
    const g = nodo('g', { class: 'anim-objeto-movil' });
    if (tipo === 'barra') g.append(nodo('circle', { r: 12.5, class: 'anim-disco' }), nodo('circle', { r: 9.2, class: 'anim-disco-dentro' }),
      nodo('circle', { r: 3.6, class: 'anim-disco-buje' }), nodo('circle', { r: 1.5, class: 'anim-eje' }));
    else if (tipo === 'mancuerna') g.append(nodo('rect', { x: -9, y: -2, width: 18, height: 4, rx: 2, class: 'anim-eje' }),
      nodo('rect', { x: -9, y: -5.5, width: 5, height: 11, rx: 1.6, class: 'anim-disco' }), nodo('rect', { x: 4, y: -5.5, width: 5, height: 11, rx: 1.6, class: 'anim-disco' }));
    else if (tipo === 'tope') g.append(nodo('rect', { x: -10, y: -12, width: 20, height: 9, rx: 4, class: 'anim-tope' }));
    else if (tipo === 'rueda') g.append(nodo('circle', { r: 7.5, class: 'anim-disco' }), nodo('circle', { r: 2.2, class: 'anim-disco-buje' }),
      nodo('rect', { x: -9, y: -1.2, width: 18, height: 2.4, rx: 1.2, class: 'anim-eje' }));
    svg.appendChild(g);
    return { g, punto, ox, oy };
  });
  for (const l of lineas) if (l.encima) svg.appendChild(l.el);   // banda y cuerda, por delante del cuerpo

  const anim = {
    svg,
    pintar(s) {
      const m = momentoAnim(def, s);
      const p = colocarMuneco(def, m);
      this.puntos = p;
      const mira = m.dir === -1 ? -1 : 1;
      const pon = (el, d) => el.setAttribute('d', d);
      // Piernas: muslo, pierna (gemelo detrás), media, bota y pantalón
      for (const [k, X] of [['l', L], ['c', C]]) {
        const cad = p.cadera, rod = p['rodilla' + k], tob = p['tobillo' + k];
        pon(X.muslo, silueta(cad, rod, PERFILES.muslo, mira));
        pon(X.pierna, silueta(rod, tob, PERFILES.pierna, mira));
        pon(X.media, silueta(rod, tob, trozoPerfil(PERFILES.pierna, 0.3, 1, 0.35), mira));
        pon(X.rayaMedia, silueta(rod, tob, trozoPerfil(PERFILES.pierna, 0.34, 0.42, 0.45), mira, false));
        pon(X.pantalon, silueta(cad, rod, trozoPerfil(PERFILES.muslo, -0.08, 0.42, 1.1), mira));
        const b = bota(tob, p['punta' + k], mira);
        pon(X.bota, b.cuerpo); pon(X.suela, b.suela);
        if (X.luzMuslo) pon(X.luzMuslo, brillo(cad, rod, trozoPerfil(PERFILES.muslo, 0.45, 0.9), mira));
      }
      // Tronco con camiseta, pantalón en la cadera y dorsal en la espalda
      pon(tronco, silueta(p.cadera, p.hombro, trozoPerfil(PERFILES.tronco, 0.12, 1.06, 0.4), -mira));
      pon(luzTronco, brillo(p.cadera, p.hombro, trozoPerfil(PERFILES.tronco, 0.45, 0.92), -mira));
      pon(caderaShort, silueta(p.cadera, p.hombro, trozoPerfil(PERFILES.tronco, -0.08, 0.2, 0.9), -mira));
      // Cuello y cabeza (girada según la postura)
      const dCab = unitario(p.hombro, p.cabeza);
      const centro = [p.hombro[0] + dCab[0] * 13.2, p.hombro[1] + dCab[1] * 13.2];
      pon(cuello, silueta(p.hombro, centro, PERFILES.cuello, -mira));
      const giro = Math.atan2(dCab[0] * mira, -dCab[1]) * 180 / Math.PI;
      cabezaG.setAttribute('transform', `translate(${centro[0].toFixed(1)} ${centro[1].toFixed(1)}) scale(${mira} 1) rotate(${giro.toFixed(1)})`);
      // Brazos: brazo (bíceps delante), antebrazo, puño y manga
      for (const [k, X] of [['l', L], ['c', C]]) {
        const hom = p.hombro, codo = p['codo' + k], mano = p['mano' + k];
        pon(X.brazo, silueta(hom, codo, PERFILES.brazo, mira));
        pon(X.antebrazo, silueta(codo, mano, PERFILES.antebrazo, mira));
        const [ux, uy] = unitario(codo, mano);
        const puno = [mano[0] + ux * 2.2, mano[1] + uy * 2.2];
        pon(X.mano, silueta(mano, puno, [[0, 2.5, 2.4], [1, 2.9, 2.6]], mira));
        pon(X.manga, silueta(hom, codo, trozoPerfil(PERFILES.brazo, -0.1, 0.46, 0.7), mira));
        if (X.luzBrazo) pon(X.luzBrazo, brillo(hom, codo, trozoPerfil(PERFILES.brazo, 0.48, 0.92), mira));
      }
      // Sombra en el suelo: más pequeña y clara cuanto más alto está
      const bajo = Math.max(p.tobilloc[1], p.tobillol[1], p.puntac[1], p.puntal[1]);
      const altura = Math.max(0, SUELO - bajo);
      sombra.setAttribute('cx', ((p.tobilloc[0] + p.tobillol[0]) / 2).toFixed(1));
      sombra.setAttribute('rx', (26 - Math.min(10, altura / 4)).toFixed(1));
      sombra.setAttribute('opacity', (0.6 - Math.min(0.35, altura / 120)).toFixed(2));
      const punto = (q) => (typeof q === 'string' ? p[q] : q);
      for (const l of lineas) {
        const [x1, y1] = punto(l.desde), h = punto(l.hasta), x2 = h[0], y2 = h[1] ?? y1;
        l.el.setAttribute('x1', x1.toFixed(1)); l.el.setAttribute('y1', y1.toFixed(1));
        l.el.setAttribute('x2', x2.toFixed(1)); l.el.setAttribute('y2', y2.toFixed(1));
      }
      for (const o of objetos) o.g.setAttribute('transform', `translate(${(p[o.punto][0] + o.ox * mira).toFixed(1)} ${(p[o.punto][1] + o.oy).toFixed(1)})`);
      if (marcas) marcas.g.setAttribute('transform', `translate(${-((s * marcas.velocidad) % 60).toFixed(1)} 0)`);
      if (textoEl) textoEl.textContent = m.texto ?? textoEl.dataset.base;
    }
  };
  anim.pintar(0.6);
  return anim;
}

// Momento más representativo de un ejercicio (para la miniatura quieta):
// el cuadro que más se aleja de la postura del principio; en carrera, media zancada
function momentoMiniatura(def) {
  if (def.ciclo) return def.ruta.length > 1 ? (def.ruta[0].modo === 'salida' ? def.ruta[0].d + 0.25 : 0.3) : 0.15;
  const c = def.cuadros, base = c[0];
  const lados = (k, x, f = 1) => [0, 1].reduce((acc, i) => acc + Math.abs((x[k]?.[i] ?? 90) - (base[k]?.[i] ?? 90)) * f, 0);
  const dif = (x) => Math.abs(x.t - base.t) + lados('m', x) + lados('r', x) + lados('b', x, 0.5) + lados('p', x, 0.5) + Math.abs((x.alto ?? 0) - (base.alto ?? 0)) * 2
    + Math.abs((x.en?.[1] ?? 0) - (base.en?.[1] ?? 0));
  let mejor = 0;
  c.forEach((x, i) => { if (dif(x) > dif(c[mejor])) mejor = i; });
  return c.slice(0, mejor).reduce((a, x) => a + x.d, 0) + Math.min(0.05, c[mejor].d / 2);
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
  const nodos = [];   // nodo de cada elemento (en la pizarra se dibujan en otro orden: flechas debajo)
  for (const n of svg.querySelectorAll('.pz-el')) nodos[Number(n.dataset.i)] = n;
  const jugadores = els.map((e, i) => ({ e, i })).filter((x) => x.e.t === 'jugador');
  const iBalon = els.findIndex((e) => e.t === 'balon');

  // Pasos: grupos de flechas que se mueven a la vez (21/12/2026).
  //  · Lo que mueve el balón (pase, conducción, tiro) va en orden, un paso detrás de otro.
  //  · Una carrera que empieza donde acaba otra flecha va en el paso siguiente a esa flecha.
  //  · Una carrera suelta va a la vez que la última acción con balón (desmarque mientras se pasa).
  const flechas = els.filter((x) => ['pase', 'carrera', 'conduccion', 'tiro'].includes(x.t));
  if (!flechas.length) return null;
  const pasoDe = new Map();
  let ultimoBalon = -1;
  for (const f of flechas) {
    const previa = [...pasoDe.keys()].reverse().find((x) => Math.hypot(x.x2 - f.x1, x.y2 - f.y1) < 4.5);
    const conBalon = f.t !== 'carrera';
    let k;
    if (conBalon) k = Math.max(ultimoBalon + 1, previa && previa.t === 'carrera' ? pasoDe.get(previa) + 1 : 0);
    else k = previa ? pasoDe.get(previa) + 1 : Math.max(0, ultimoBalon);
    if (conBalon) ultimoBalon = k;
    pasoDe.set(f, k);
  }
  const pasos = [];
  for (const [f, k] of pasoDe) (pasos[k] ??= []).push(f);
  for (let k = 0; k < pasos.length; k++) pasos[k] ??= [];
  // Duración de cada paso según la distancia y la velocidad (campo de 100 × 64 ≈ metros)
  const velJug = (esquema.vel ?? 7) * 2.2;   // un poco más rápido que la realidad para que se vea ágil
  const VEL = { carrera: velJug, conduccion: velJug * 0.8, pase: 38, tiro: 55 };
  const largo = (f) => Math.hypot(f.x2 - f.x1, f.y2 - f.y1);
  const durPaso = pasos.map((p) => Math.max(0.35, ...p.map((f) => largo(f) / VEL[f.t])));
  const inicioPaso = durPaso.reduce((acc, d, k) => { acc.push(k ? acc[k - 1] + durPaso[k - 1] : 0); return acc; }, []);
  const PAUSA = 1.1;
  const total = durPaso.reduce((a, b) => a + b, 0) + PAUSA;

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
      if (f.t === 'pase' || f.t === 'tiro') balon = [[f.x1, f.y1], [f.x2, f.y2]];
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
      const enPausa = t >= total - PAUSA;
      let k = pasos.length - 1;
      while (k > 0 && t < inicioPaso[k]) k--;
      const fRaw = enPausa ? 1 : Math.min(1, (t - inicioPaso[k]) / durPaso[k]);
      const plan = planes[k];
      // Jugadores: los que ya se movieron, en su sitio; los de este paso, a medio camino
      for (const j of jugadores) {
        let p = plan.antes.jug.get(j.i);
        const mov = plan.movs.find((x) => x[0] === j.i);
        const f = suave(fRaw);
        if (mov) p = [mov[1][0] + (mov[2][0] - mov[1][0]) * f, mov[1][1] + (mov[2][1] - mov[1][1]) * f];
        mover(j.i, j.e.x, j.e.y, p[0], p[1]);
      }
      if (iBalon >= 0) {
        let b = plan.antes.balon;
        // El balón viaja más recto (sin frenar tanto al final)
        if (plan.balon) b = [plan.balon[0][0] + (plan.balon[1][0] - plan.balon[0][0]) * fRaw, plan.balon[0][1] + (plan.balon[1][1] - plan.balon[0][1]) * fRaw];
        if (b) mover(iBalon, els[iBalon].x, els[iBalon].y, b[0], b[1]);
      }
      // Flechas: la que se está haciendo, resaltada; las ya hechas, a medias
      for (let q = 0; q < pasos.length; q++) {
        for (const flecha of pasos[q]) {
          const n = nodos[els.indexOf(flecha)];
          if (!n) continue;
          n.classList.toggle('activa', !enPausa && q === k);
          n.classList.toggle('hecha', enPausa || q < k);
        }
      }
    }
  };
  anim.pintar(0);
  return anim;
}

// ---------------------------------------------------------------------
// 6. LO QUE USA EL RESTO DE LA APP
// ---------------------------------------------------------------------
// Qué dibujo tiene cada ejercicio (21/12/2026):
//  · Velocidad, cambio de dirección, resistencia y técnica-táctica: la pizarra vista desde
//    arriba (ESQUEMAS_GENERADOS de catalogo-serie.js, ESQUEMAS_ANIMADOS o la guardada).
//  · Fuerza y salto: el futbolista animado (o el de un ejercicio parecido: ALIAS_ANIMACION).
const TIPOS_CON_PIZARRA = ['tecnico_tactica', 'sprint', 'cambio_direccion', 'resistencia'];
const generados = () => (typeof ESQUEMAS_GENERADOS !== 'undefined' ? ESQUEMAS_GENERADOS : {});
function esquemaDeEjercicio(tipo, nombre) {
  if (tipo === 'tecnico_tactica') return esquemaDe(nombre) ?? generados()[nombre] ?? ESQUEMAS_DE_SERIE[nombre] ?? null;
  return generados()[nombre] ?? ESQUEMAS_ANIMADOS[nombre] ?? null;
}
function munecoDe(tipo, nombre) {
  if (TIPOS_CON_PIZARRA.includes(tipo) && esquemaDeEjercicio(tipo, nombre)) return null;
  if (ANIMACIONES_EJERCICIOS[nombre]) return nombre;
  const alias = typeof ALIAS_ANIMACION !== 'undefined' ? ALIAS_ANIMACION[nombre] : null;
  return alias && ANIMACIONES_EJERCICIOS[alias] ? alias : null;
}
function tieneAnimacion(tipo, nombre) {
  return !!(munecoDe(tipo, nombre) || esquemaDeEjercicio(tipo, nombre));
}

// Caja con la animación y un botón de pausa. null si no hay animación
function animacionEjercicio(tipo, nombre) {
  let anim = null;
  const muneco = munecoDe(tipo, nombre);
  if (muneco) anim = animacionMuneco(muneco);
  else {
    const esquema = esquemaDeEjercicio(tipo, nombre);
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
  const muneco = munecoDe(tipo, nombre);
  if (muneco) {
    // Postura más representativa y encuadre alrededor del jugador (16:10)
    const def = ANIMACIONES_EJERCICIOS[muneco];
    const anim = animacionMuneco(muneco);
    anim.pintar(momentoMiniatura(def));
    const pts = Object.values(anim.puntos);
    let x0 = Math.min(...pts.map((q) => q[0])) - 16, x1 = Math.max(...pts.map((q) => q[0])) + 16;
    let y0 = Math.min(...pts.map((q) => q[1])) - 26, y1 = SUELO + 8;
    const ancho = Math.max(x1 - x0, (y1 - y0) * 1.6), alto = ancho / 1.6;
    const cx = (x0 + x1) / 2;
    x0 = Math.max(0, Math.min(ANCHO_ANIM - ancho, cx - ancho / 2));
    y0 = Math.max(0, y1 - alto);
    anim.svg.setAttribute('viewBox', `${x0.toFixed(1)} ${y0.toFixed(1)} ${ancho.toFixed(1)} ${alto.toFixed(1)}`);
    svg = anim.svg;
  }
  else {
    const esquema = esquemaDeEjercicio(tipo, nombre);
    if (esquema) svg = dibujarEsquema(esquema, { clase: 'mini' });
  }
  if (!svg) return null;
  const caja = crear('span', 'mini-ejercicio');
  caja.setAttribute('aria-hidden', 'true');
  caja.appendChild(svg);
  return caja;
}
