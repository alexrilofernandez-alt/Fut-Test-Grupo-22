// =====================================================================
// pizarra.js · Fut-Test (Grupo 22)
// Pizarra de los ejercicios de técnica y táctica: se dibuja el ejercicio
// (conos, jugadores, balón, porterías, zonas, pases, carreras y conducciones)
// sobre un campo de 100 × 64 y se guarda en tarea_tecnico_tactica.esquema.
// Usa funciones de app.js ($, crear, icono, db, avisoFlotante…).
// =====================================================================

// Pizarras de los ejercicios de serie de técnica y táctica (campo de 100 × 64).
// La app las guarda en tarea_tecnico_tactica.esquema si ese ejercicio aún no tiene pizarra.
const ESQUEMAS_DE_SERIE = {
  "Rondo 4 vs 2": {"v":1,"elementos":[{"t":"zona","x":32,"y":14,"w":36,"h":36},{"t":"jugador","x":50,"y":14,"eq":"a","n":"1"},{"t":"jugador","x":68,"y":32,"eq":"a","n":"2"},{"t":"jugador","x":50,"y":50,"eq":"a","n":"3"},{"t":"jugador","x":32,"y":32,"eq":"a","n":"4"},{"t":"jugador","x":46,"y":30,"eq":"b","n":"1"},{"t":"jugador","x":55,"y":35,"eq":"b","n":"2"},{"t":"balon","x":52,"y":16},{"t":"pase","x1":50,"y1":16,"x2":66,"y2":31},{"t":"pase","x1":66,"y1":33,"x2":51,"y2":48},{"t":"carrera","x1":46,"y1":30,"x2":58,"y2":30}]},
  "Posesión 6 vs 6 + 2 comodines": {"v":1,"elementos":[{"t":"zona","x":18,"y":8,"w":64,"h":48},{"t":"jugador","x":28,"y":16,"eq":"a","n":"1"},{"t":"jugador","x":48,"y":12,"eq":"a","n":"2"},{"t":"jugador","x":70,"y":18,"eq":"a","n":"3"},{"t":"jugador","x":30,"y":44,"eq":"a","n":"4"},{"t":"jugador","x":52,"y":50,"eq":"a","n":"5"},{"t":"jugador","x":72,"y":42,"eq":"a","n":"6"},{"t":"jugador","x":36,"y":24,"eq":"b","n":"1"},{"t":"jugador","x":56,"y":22,"eq":"b","n":"2"},{"t":"jugador","x":64,"y":30,"eq":"b","n":"3"},{"t":"jugador","x":40,"y":38,"eq":"b","n":"4"},{"t":"jugador","x":58,"y":40,"eq":"b","n":"5"},{"t":"jugador","x":46,"y":30,"eq":"b","n":"6"},{"t":"jugador","x":18,"y":32,"eq":"c","n":"C"},{"t":"jugador","x":82,"y":32,"eq":"c","n":"C"},{"t":"balon","x":30,"y":18},{"t":"pase","x1":29,"y1":17,"x2":47,"y2":13},{"t":"pase","x1":49,"y1":13,"x2":69,"y2":18},{"t":"pase","x1":71,"y1":19,"x2":81,"y2":31}]},
  "Juego de posición 7 vs 7 + 3": {"v":1,"elementos":[{"t":"zona","x":8,"y":6,"w":28,"h":52},{"t":"zona","x":36,"y":6,"w":28,"h":52},{"t":"zona","x":64,"y":6,"w":28,"h":52},{"t":"jugador","x":14,"y":16,"eq":"a","n":"1"},{"t":"jugador","x":14,"y":48,"eq":"a","n":"2"},{"t":"jugador","x":30,"y":32,"eq":"a","n":"3"},{"t":"jugador","x":46,"y":14,"eq":"a","n":"4"},{"t":"jugador","x":54,"y":50,"eq":"a","n":"5"},{"t":"jugador","x":76,"y":20,"eq":"a","n":"6"},{"t":"jugador","x":84,"y":44,"eq":"a","n":"7"},{"t":"jugador","x":22,"y":24,"eq":"b","n":"1"},{"t":"jugador","x":22,"y":40,"eq":"b","n":"2"},{"t":"jugador","x":40,"y":30,"eq":"b","n":"3"},{"t":"jugador","x":58,"y":26,"eq":"b","n":"4"},{"t":"jugador","x":60,"y":40,"eq":"b","n":"5"},{"t":"jugador","x":74,"y":32,"eq":"b","n":"6"},{"t":"jugador","x":86,"y":30,"eq":"b","n":"7"},{"t":"jugador","x":50,"y":32,"eq":"c","n":"C"},{"t":"jugador","x":8,"y":32,"eq":"c","n":"C"},{"t":"jugador","x":92,"y":32,"eq":"c","n":"C"},{"t":"balon","x":15,"y":17},{"t":"pase","x1":15,"y1":18,"x2":29,"y2":31},{"t":"pase","x1":31,"y1":31,"x2":49,"y2":32},{"t":"pase","x1":51,"y1":31,"x2":75,"y2":21}]},
  "Salida de balón": {"v":1,"elementos":[{"t":"porteria","x":4,"y":32,"rot":90},{"t":"jugador","x":9,"y":32,"eq":"p","n":"P"},{"t":"jugador","x":22,"y":20,"eq":"a","n":"4"},{"t":"jugador","x":22,"y":44,"eq":"a","n":"5"},{"t":"jugador","x":30,"y":10,"eq":"a","n":"2"},{"t":"jugador","x":30,"y":54,"eq":"a","n":"3"},{"t":"jugador","x":42,"y":32,"eq":"a","n":"6"},{"t":"jugador","x":34,"y":26,"eq":"b","n":"9"},{"t":"jugador","x":34,"y":40,"eq":"b","n":"10"},{"t":"jugador","x":52,"y":32,"eq":"b","n":"8"},{"t":"balon","x":11,"y":32},{"t":"pase","x1":11,"y1":31,"x2":21,"y2":21},{"t":"pase","x1":23,"y1":21,"x2":41,"y2":31},{"t":"carrera","x1":30,"y1":10,"x2":46,"y2":8},{"t":"carrera","x1":34,"y1":26,"x2":24,"y2":22}]},
  "Presión tras pérdida": {"v":1,"elementos":[{"t":"zona","x":25,"y":10,"w":50,"h":44},{"t":"jugador","x":48,"y":30,"eq":"b","n":"1"},{"t":"balon","x":50,"y":31},{"t":"jugador","x":40,"y":24,"eq":"a","n":"1"},{"t":"jugador","x":58,"y":24,"eq":"a","n":"2"},{"t":"jugador","x":44,"y":40,"eq":"a","n":"3"},{"t":"jugador","x":60,"y":38,"eq":"a","n":"4"},{"t":"jugador","x":36,"y":44,"eq":"b","n":"2"},{"t":"jugador","x":66,"y":18,"eq":"b","n":"3"},{"t":"carrera","x1":40,"y1":24,"x2":47,"y2":29},{"t":"carrera","x1":58,"y1":24,"x2":51,"y2":29},{"t":"carrera","x1":44,"y1":40,"x2":48,"y2":33},{"t":"carrera","x1":60,"y1":38,"x2":52,"y2":33}]},
  "Ataque contra defensa 6 vs 5": {"v":1,"elementos":[{"t":"porteria","x":96,"y":32,"rot":90},{"t":"jugador","x":91,"y":32,"eq":"p","n":"P"},{"t":"jugador","x":80,"y":20,"eq":"b","n":"2"},{"t":"jugador","x":80,"y":44,"eq":"b","n":"3"},{"t":"jugador","x":82,"y":28,"eq":"b","n":"4"},{"t":"jugador","x":82,"y":36,"eq":"b","n":"5"},{"t":"jugador","x":70,"y":32,"eq":"b","n":"6"},{"t":"jugador","x":50,"y":32,"eq":"a","n":"8"},{"t":"jugador","x":60,"y":14,"eq":"a","n":"7"},{"t":"jugador","x":60,"y":50,"eq":"a","n":"11"},{"t":"jugador","x":66,"y":24,"eq":"a","n":"10"},{"t":"jugador","x":66,"y":40,"eq":"a","n":"9"},{"t":"jugador","x":56,"y":32,"eq":"a","n":"6"},{"t":"balon","x":52,"y":32},{"t":"pase","x1":52,"y1":31,"x2":59,"y2":16},{"t":"conduccion","x1":60,"y1":14,"x2":74,"y2":10},{"t":"pase","x1":75,"y1":11,"x2":86,"y2":30},{"t":"carrera","x1":66,"y1":24,"x2":84,"y2":30}]},
  "Transiciones 4 vs 4 + porteros": {"v":1,"elementos":[{"t":"zona","x":10,"y":8,"w":80,"h":48},{"t":"porteria","x":10,"y":32,"rot":90},{"t":"porteria","x":90,"y":32,"rot":90},{"t":"jugador","x":14,"y":32,"eq":"p","n":"P"},{"t":"jugador","x":86,"y":32,"eq":"p","n":"P"},{"t":"jugador","x":30,"y":20,"eq":"a","n":"1"},{"t":"jugador","x":30,"y":44,"eq":"a","n":"2"},{"t":"jugador","x":44,"y":32,"eq":"a","n":"3"},{"t":"jugador","x":58,"y":22,"eq":"a","n":"4"},{"t":"jugador","x":40,"y":22,"eq":"b","n":"1"},{"t":"jugador","x":40,"y":42,"eq":"b","n":"2"},{"t":"jugador","x":56,"y":36,"eq":"b","n":"3"},{"t":"jugador","x":66,"y":30,"eq":"b","n":"4"},{"t":"balon","x":45,"y":32},{"t":"carrera","x1":30,"y1":20,"x2":48,"y2":16},{"t":"carrera","x1":40,"y1":42,"x2":52,"y2":46}]},
  "Partido condicionado": {"v":1,"elementos":[{"t":"zona","x":6,"y":6,"w":88,"h":52},{"t":"porteria","x":6,"y":32,"rot":90},{"t":"porteria","x":94,"y":32,"rot":90},{"t":"jugador","x":10,"y":32,"eq":"p","n":"P"},{"t":"jugador","x":90,"y":32,"eq":"p","n":"P"},{"t":"jugador","x":22,"y":18,"eq":"a","n":"2"},{"t":"jugador","x":22,"y":46,"eq":"a","n":"3"},{"t":"jugador","x":36,"y":32,"eq":"a","n":"4"},{"t":"jugador","x":48,"y":14,"eq":"a","n":"5"},{"t":"jugador","x":48,"y":50,"eq":"a","n":"6"},{"t":"jugador","x":60,"y":32,"eq":"a","n":"7"},{"t":"jugador","x":78,"y":18,"eq":"b","n":"2"},{"t":"jugador","x":78,"y":46,"eq":"b","n":"3"},{"t":"jugador","x":64,"y":22,"eq":"b","n":"4"},{"t":"jugador","x":52,"y":24,"eq":"b","n":"5"},{"t":"jugador","x":52,"y":40,"eq":"b","n":"6"},{"t":"jugador","x":40,"y":40,"eq":"b","n":"7"},{"t":"balon","x":37,"y":33},{"t":"pase","x1":37,"y1":32,"x2":47,"y2":15}]},
  "Balón parado ofensivo": {"v":1,"elementos":[{"t":"porteria","x":96,"y":32,"rot":90},{"t":"jugador","x":92,"y":32,"eq":"p","n":"P"},{"t":"balon","x":96,"y":4},{"t":"jugador","x":94,"y":5,"eq":"a","n":"10"},{"t":"jugador","x":70,"y":22,"eq":"a","n":"9"},{"t":"jugador","x":72,"y":32,"eq":"a","n":"5"},{"t":"jugador","x":70,"y":42,"eq":"a","n":"4"},{"t":"jugador","x":80,"y":36,"eq":"a","n":"7"},{"t":"jugador","x":62,"y":32,"eq":"a","n":"6"},{"t":"jugador","x":82,"y":26,"eq":"b","n":"2"},{"t":"jugador","x":84,"y":34,"eq":"b","n":"3"},{"t":"jugador","x":84,"y":42,"eq":"b","n":"4"},{"t":"pase","x1":94,"y1":6,"x2":86,"y2":30},{"t":"carrera","x1":70,"y1":22,"x2":85,"y2":28},{"t":"carrera","x1":72,"y1":32,"x2":87,"y2":33},{"t":"carrera","x1":70,"y1":42,"x2":86,"y2":38}]},
  "Balón parado defensivo": {"v":1,"elementos":[{"t":"porteria","x":96,"y":32,"rot":90},{"t":"jugador","x":92,"y":32,"eq":"p","n":"P"},{"t":"balon","x":96,"y":4},{"t":"jugador","x":94,"y":5,"eq":"b","n":"10"},{"t":"jugador","x":80,"y":26,"eq":"b","n":"9"},{"t":"jugador","x":78,"y":34,"eq":"b","n":"5"},{"t":"jugador","x":78,"y":42,"eq":"b","n":"4"},{"t":"jugador","x":83,"y":25,"eq":"a","n":"2"},{"t":"jugador","x":81,"y":35,"eq":"a","n":"3"},{"t":"jugador","x":81,"y":43,"eq":"a","n":"4"},{"t":"jugador","x":88,"y":24,"eq":"a","n":"5"},{"t":"jugador","x":88,"y":32,"eq":"a","n":"6"},{"t":"jugador","x":88,"y":40,"eq":"a","n":"8"},{"t":"carrera","x1":83,"y1":25,"x2":81,"y2":27},{"t":"carrera","x1":81,"y1":35,"x2":79,"y2":35}]},
  "Pase y control en parejas": {"v":1,"elementos":[{"t":"cono","x":25,"y":14},{"t":"cono","x":75,"y":14},{"t":"cono","x":25,"y":32},{"t":"cono","x":75,"y":32},{"t":"cono","x":25,"y":50},{"t":"cono","x":75,"y":50},{"t":"jugador","x":28,"y":14,"eq":"a","n":"1"},{"t":"jugador","x":72,"y":14,"eq":"a","n":"2"},{"t":"jugador","x":28,"y":32,"eq":"a","n":"3"},{"t":"jugador","x":72,"y":32,"eq":"a","n":"4"},{"t":"jugador","x":28,"y":50,"eq":"a","n":"5"},{"t":"jugador","x":72,"y":50,"eq":"a","n":"6"},{"t":"balon","x":31,"y":14},{"t":"pase","x1":31,"y1":13,"x2":69,"y2":13},{"t":"pase","x1":69,"y1":15,"x2":31,"y2":15},{"t":"pase","x1":31,"y1":31,"x2":69,"y2":31},{"t":"pase","x1":31,"y1":49,"x2":69,"y2":49}]},
  "Rueda de pases": {"v":1,"elementos":[{"t":"cono","x":30,"y":14},{"t":"cono","x":70,"y":14},{"t":"cono","x":70,"y":50},{"t":"cono","x":30,"y":50},{"t":"jugador","x":27,"y":12,"eq":"a","n":"1"},{"t":"jugador","x":31,"y":10,"eq":"a","n":"2"},{"t":"jugador","x":73,"y":12,"eq":"a","n":"3"},{"t":"jugador","x":69,"y":10,"eq":"a","n":"4"},{"t":"jugador","x":73,"y":52,"eq":"a","n":"5"},{"t":"jugador","x":69,"y":54,"eq":"a","n":"6"},{"t":"jugador","x":27,"y":52,"eq":"a","n":"7"},{"t":"jugador","x":31,"y":54,"eq":"a","n":"8"},{"t":"balon","x":33,"y":15},{"t":"pase","x1":33,"y1":15,"x2":67,"y2":15},{"t":"carrera","x1":30,"y1":17,"x2":66,"y2":18},{"t":"pase","x1":70,"y1":17,"x2":70,"y2":47},{"t":"pase","x1":67,"y1":50,"x2":33,"y2":50},{"t":"pase","x1":30,"y1":47,"x2":30,"y2":17}]},
  "Conducción con cambios de dirección": {"v":1,"elementos":[{"t":"cono","x":20,"y":32},{"t":"cono","x":32,"y":22},{"t":"cono","x":44,"y":40},{"t":"cono","x":56,"y":22},{"t":"cono","x":68,"y":40},{"t":"cono","x":80,"y":32},{"t":"jugador","x":10,"y":32,"eq":"a","n":"1"},{"t":"balon","x":13,"y":32},{"t":"conduccion","x1":13,"y1":32,"x2":30,"y2":26},{"t":"conduccion","x1":30,"y1":26,"x2":44,"y2":36},{"t":"conduccion","x1":44,"y1":36,"x2":56,"y2":26},{"t":"conduccion","x1":56,"y1":26,"x2":68,"y2":36},{"t":"conduccion","x1":68,"y1":36,"x2":84,"y2":32}]},
  "Regate 1 vs 1": {"v":1,"elementos":[{"t":"zona","x":30,"y":16,"w":40,"h":32},{"t":"cono","x":30,"y":26},{"t":"cono","x":30,"y":38},{"t":"cono","x":70,"y":26},{"t":"cono","x":70,"y":38},{"t":"jugador","x":36,"y":32,"eq":"a","n":"1"},{"t":"balon","x":39,"y":32},{"t":"jugador","x":54,"y":32,"eq":"b","n":"1"},{"t":"conduccion","x1":39,"y1":32,"x2":52,"y2":24},{"t":"conduccion","x1":52,"y1":24,"x2":68,"y2":30},{"t":"carrera","x1":54,"y1":32,"x2":58,"y2":27}]},
  "Control orientado": {"v":1,"elementos":[{"t":"cono","x":25,"y":44},{"t":"cono","x":50,"y":14},{"t":"cono","x":75,"y":44},{"t":"jugador","x":25,"y":47,"eq":"a","n":"1"},{"t":"jugador","x":50,"y":11,"eq":"a","n":"2"},{"t":"jugador","x":75,"y":47,"eq":"a","n":"3"},{"t":"balon","x":28,"y":45},{"t":"pase","x1":28,"y1":44,"x2":48,"y2":16},{"t":"carrera","x1":50,"y1":14,"x2":56,"y2":20},{"t":"pase","x1":56,"y1":21,"x2":72,"y2":43}]},
  "Finalización tras centro": {"v":1,"elementos":[{"t":"porteria","x":96,"y":32,"rot":90},{"t":"jugador","x":92,"y":32,"eq":"p","n":"P"},{"t":"cono","x":60,"y":8},{"t":"cono","x":84,"y":8},{"t":"jugador","x":56,"y":8,"eq":"a","n":"7"},{"t":"balon","x":59,"y":9},{"t":"conduccion","x1":59,"y1":9,"x2":84,"y2":9},{"t":"pase","x1":85,"y1":10,"x2":86,"y2":30},{"t":"jugador","x":64,"y":34,"eq":"a","n":"9"},{"t":"carrera","x1":64,"y1":34,"x2":86,"y2":31},{"t":"pase","x1":87,"y1":31,"x2":95,"y2":30}]},
  "Tiro a portería": {"v":1,"elementos":[{"t":"porteria","x":96,"y":32,"rot":90},{"t":"jugador","x":92,"y":32,"eq":"p","n":"P"},{"t":"cono","x":68,"y":20},{"t":"cono","x":68,"y":32},{"t":"cono","x":68,"y":44},{"t":"jugador","x":64,"y":20,"eq":"a","n":"1"},{"t":"jugador","x":64,"y":32,"eq":"a","n":"2"},{"t":"jugador","x":64,"y":44,"eq":"a","n":"3"},{"t":"balon","x":67,"y":32},{"t":"conduccion","x1":67,"y1":32,"x2":76,"y2":32},{"t":"pase","x1":77,"y1":32,"x2":95,"y2":28}]},
  "Juego de cabeza": {"v":1,"elementos":[{"t":"jugador","x":30,"y":18,"eq":"a","n":"1"},{"t":"jugador","x":70,"y":18,"eq":"a","n":"2"},{"t":"jugador","x":30,"y":46,"eq":"a","n":"3"},{"t":"jugador","x":70,"y":46,"eq":"a","n":"4"},{"t":"balon","x":33,"y":18},{"t":"pase","x1":33,"y1":17,"x2":67,"y2":17},{"t":"pase","x1":67,"y1":19,"x2":33,"y2":19},{"t":"pase","x1":33,"y1":45,"x2":67,"y2":45},{"t":"pase","x1":67,"y1":47,"x2":33,"y2":47}]},
};

const ANCHO_CAMPO = 100, ALTO_CAMPO = 64;
const NS_PIZARRA = 'http://www.w3.org/2000/svg';
const COLORES_EQUIPO = { a: '#38bdf8', b: '#fb923c', c: '#facc15', p: '#4ade80' };

// Catálogo de técnica-táctica con su orientación, explicación y pizarra:
// estado.catalogoTT = Map(nombre -> fila)
async function cargarCatalogoTT(rellenarSerie = true) {
  const { data, error } = await db.from('tarea_tecnico_tactica')
    .select('nombre_tarea, orientacion, explicacion, material, esquema').order('nombre_tarea');
  if (error) return;
  estado.catalogoTT = new Map(data.map((f) => [f.nombre_tarea, f]));
  // Los ejercicios de serie sin pizarra reciben la suya (solo el cuerpo técnico puede guardarla)
  if (rellenarSerie) {
    const sinPizarra = data.filter((f) => !f.esquema && ESQUEMAS_DE_SERIE[f.nombre_tarea]);
    for (const f of sinPizarra) {
      const esquema = ESQUEMAS_DE_SERIE[f.nombre_tarea];
      const { error: e } = await db.from('tarea_tecnico_tactica').update({ esquema }).eq('nombre_tarea', f.nombre_tarea);
      if (!e) f.esquema = esquema;
    }
  }
}
// La guardada en la base de datos o, si no tiene, la de serie (catalogo-serie.js)
const esquemaDe = (nombre) => estado.catalogoTT?.get(nombre)?.esquema
  ?? (estado.catalogoTT?.has(nombre) && typeof ESQUEMAS_GENERADOS !== 'undefined' ? ESQUEMAS_GENERADOS[nombre] : null) ?? null;

// ---------------------------------------------------------------------
// DIBUJAR: devuelve un <svg> con el campo y los elementos
// ---------------------------------------------------------------------
function svgEl(nombre, attrs = {}) {
  const e = document.createElementNS(NS_PIZARRA, nombre);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

// Pizarra (rehecha el 21/12/2026): césped con franjas, campo con sus áreas, jugadores con
// sombra y número, material (conos, picas, vallas, escalera, maniquíes, aros, miniporterías,
// trineo), textos con distancias y cuatro tipos de flecha: pase (blanca), carrera (amarilla
// discontinua), conducción (verde ondulada) y tiro (roja gruesa).
// esquema.campo: 'completo' (por defecto), 'medio' (área a la derecha) o 'libre' (zona de trabajo).
let contadorPizarras = 0;
function dibujarEsquema(esquema, { clase = '' } = {}) {
  const id = 'pz' + (++contadorPizarras);   // ids únicos: puede haber muchas pizarras en la misma página
  const svg = svgEl('svg', { viewBox: `0 0 ${ANCHO_CAMPO} ${ALTO_CAMPO}`, class: 'pizarra-svg ' + clase, role: 'img' });
  svg.dataset.pz = id;
  const defs = svgEl('defs');
  // Césped: degradado y viñeta
  const grad = svgEl('linearGradient', { id: id + '-cesped', x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.append(svgEl('stop', { offset: '0', 'stop-color': '#1d7a46' }), svgEl('stop', { offset: '1', 'stop-color': '#13603a' }));
  const vin = svgEl('radialGradient', { id: id + '-vineta', cx: '50%', cy: '50%', r: '75%' });
  vin.append(svgEl('stop', { offset: '.6', 'stop-color': '#000', 'stop-opacity': 0 }), svgEl('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': .35 }));
  const sombra = svgEl('filter', { id: id + '-sombra', x: '-50%', y: '-50%', width: '200%', height: '200%' });
  sombra.appendChild(svgEl('feDropShadow', { dx: .35, dy: .5, stdDeviation: .35, 'flood-color': '#021008', 'flood-opacity': .55 }));
  const red = svgEl('pattern', { id: id + '-red', width: 1, height: 1, patternUnits: 'userSpaceOnUse' });
  red.appendChild(svgEl('path', { d: 'M0 0 L1 1 M1 0 L0 1', stroke: 'rgba(255,255,255,.55)', 'stroke-width': .12 }));
  defs.append(grad, vin, sombra, red);
  for (const [tipo, color] of Object.entries(COLORES_FLECHA)) {
    const m = svgEl('marker', { id: `${id}-f-${tipo}`, viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: tipo === 'tiro' ? 3.2 : 4, markerHeight: tipo === 'tiro' ? 3.2 : 4, orient: 'auto-start-reverse' });
    m.appendChild(svgEl('path', { d: 'M0 0 L10 5 L0 10 L2.5 5 z', fill: color }));
    defs.appendChild(m);
  }
  svg.appendChild(defs);

  // Césped con franjas de corte
  svg.appendChild(svgEl('rect', { x: 0, y: 0, width: ANCHO_CAMPO, height: ALTO_CAMPO, rx: 2, fill: `url(#${id}-cesped)`, class: 'pz-cesped-v2' }));
  for (let i = 0; i < 10; i += 2) svg.appendChild(svgEl('rect', { x: i * 10, y: 0, width: 10, height: ALTO_CAMPO, fill: 'rgba(255,255,255,.045)' }));

  const campo = esquema?.campo ?? 'completo';
  const lineas = svgEl('g', { class: 'pz-lineas-v2', fill: 'none', stroke: 'rgba(255,255,255,.72)', 'stroke-width': .32 });
  if (campo === 'libre') {
    lineas.setAttribute('stroke', 'rgba(255,255,255,.22)');
    lineas.appendChild(svgEl('rect', { x: 2, y: 2, width: 96, height: 60, rx: .5 }));
  } else {
    lineas.append(svgEl('rect', { x: 2, y: 2, width: 96, height: 60 }));
    for (const lado of [0, 1]) {
      const x = lado ? 98 : 2, s2 = lado ? -1 : 1;
      if (campo === 'medio' && !lado) continue;
      lineas.append(
        svgEl('rect', { x: lado ? 98 - 16 : 2, y: 12, width: 16, height: 40 }),       // área grande
        svgEl('rect', { x: lado ? 98 - 5.5 : 2, y: 23, width: 5.5, height: 18 }),    // área pequeña
        svgEl('circle', { cx: x + s2 * 11, cy: 32, r: .45, fill: 'rgba(255,255,255,.8)', stroke: 'none' }),   // punto de penalti
        svgEl('path', { d: `M${x + s2 * 16} ${32 - 7.3} A 9.15 9.15 0 0 ${lado ? 0 : 1} ${x + s2 * 16} ${32 + 7.3}` }));   // la media luna
    }
    if (campo === 'completo') {
      lineas.append(svgEl('line', { x1: 50, y1: 2, x2: 50, y2: 62 }), svgEl('circle', { cx: 50, cy: 32, r: 9.15 }),
        svgEl('circle', { cx: 50, cy: 32, r: .45, fill: 'rgba(255,255,255,.8)', stroke: 'none' }));
    } else {
      lineas.append(svgEl('line', { x1: 2, y1: 2, x2: 2, y2: 62, 'stroke-opacity': .4 }));
    }
    for (const [cx, cy, a] of [[2, 2, 0], [98, 2, 90], [98, 62, 180], [2, 62, 270]]) {
      const r = 1.2, a0 = a * Math.PI / 180, a1 = (a + 90) * Math.PI / 180;
      lineas.appendChild(svgEl('path', { d: `M${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}` }));
    }
  }
  svg.appendChild(lineas);
  svg.appendChild(svgEl('rect', { x: 0, y: 0, width: ANCHO_CAMPO, height: ALTO_CAMPO, rx: 2, fill: `url(#${id}-vineta)`, 'pointer-events': 'none' }));

  // Primero zonas y flechas (debajo), luego material, balón y jugadores (encima)
  const capa = svgEl('g', { class: 'pz-elementos' });
  const els = esquema?.elementos ?? [];
  const orden = (e) => (e.t === 'zona' ? 0 : FLECHAS.includes(e.t) ? 1 : e.t === 'texto' ? 4 : e.t === 'jugador' ? 3 : e.t === 'balon' ? 3.5 : 2);
  const indices = els.map((e, i) => i).sort((a, b) => orden(els[a]) - orden(els[b]));
  const nodos = new Array(els.length);
  for (const i of indices) nodos[i] = dibujarElemento(els[i], i, clase, id);
  for (const i of indices) capa.appendChild(nodos[i]);
  svg.appendChild(capa);
  // Zona de trabajo pequeña: se acerca la cámara para que se vea grande (no en el editor)
  if ((campo === 'libre' || campo === 'medio') && !clase.includes('grande') && els.length) encuadrar(svg, els, campo === 'medio' ? 70 : 56);
  return svg;
}

// Ajusta el viewBox a lo que hay dibujado (con margen y la forma del campo)
function encuadrar(svg, els, minimo = 56) {
  const xs = [], ys = [];
  for (const e of els) {
    if ('x1' in e) { xs.push(e.x1, e.x2); ys.push(e.y1, e.y2); }
    else if (e.t === 'zona') { xs.push(e.x, e.x + e.w); ys.push(e.y, e.y + e.h); }
    else if (e.t === 'escalera') { xs.push(e.x, e.x + (e.w ?? 12)); ys.push(e.y - 2, e.y + 2); }
    else if (e.t === 'texto') { const a = (e.txt ?? '').length * .55 + 1.5; xs.push(e.x - a, e.x + a); ys.push(e.y - 2, e.y + 2); }
    else { xs.push(e.x - 3, e.x + 3); ys.push(e.y - 3, e.y + 3); }
  }
  const m = 5;
  let x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m;
  let w = Math.max(minimo, x1 - x0), h = Math.max(minimo * ALTO_CAMPO / ANCHO_CAMPO, y1 - y0);
  if (w / h > ANCHO_CAMPO / ALTO_CAMPO) h = w * ALTO_CAMPO / ANCHO_CAMPO; else w = h * ANCHO_CAMPO / ALTO_CAMPO;
  if (w >= ANCHO_CAMPO - 4) return;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const vx = Math.max(0, Math.min(ANCHO_CAMPO - w, cx - w / 2)), vy = Math.max(0, Math.min(ALTO_CAMPO - h, cy - h / 2));
  svg.setAttribute('viewBox', `${vx.toFixed(1)} ${vy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
}

const FLECHAS = ['pase', 'carrera', 'conduccion', 'tiro'];
const COLORES_FLECHA = { pase: '#f8fafc', carrera: '#fde047', conduccion: '#86efac', tiro: '#fb7185' };

// Camino de una flecha (la conducción, ondulada)
function caminoFlecha(el) {
  if (el.t !== 'conduccion') return `M${el.x1} ${el.y1} L${el.x2} ${el.y2}`;
  const dx = el.x2 - el.x1, dy = el.y2 - el.y1, largo = Math.hypot(dx, dy) || 1;
  const nx = -dy / largo, ny = dx / largo, pasos = Math.max(4, Math.round(largo / 1.6));
  let d = `M${el.x1} ${el.y1}`;
  for (let k = 1; k <= pasos; k++) {
    const f = k / pasos, s = k === pasos ? 0 : Math.sin(k * Math.PI / 2) * 0.75;
    d += ` L${(el.x1 + dx * f + nx * s).toFixed(2)} ${(el.y1 + dy * f + ny * s).toFixed(2)}`;
  }
  return d;
}

function dibujarElemento(el, i, clase = '', id = null) {
  const g = svgEl('g', { class: 'pz-el pz-' + el.t, 'data-i': i });
  const pz = id ?? 'pz0';
  const sombra = `url(#${pz}-sombra)`;
  if (el.t === 'cono') {
    g.append(svgEl('ellipse', { cx: el.x + .25, cy: el.y + .9, rx: 1.3, ry: .45, fill: 'rgba(0,0,0,.35)' }),
      svgEl('path', { d: `M${el.x} ${el.y - 1.6} L${el.x + 1.25} ${el.y + .9} L${el.x - 1.25} ${el.y + .9} z`, fill: '#f97316', stroke: '#7c2d12', 'stroke-width': .2, class: 'pz-cono' }),
      svgEl('path', { d: `M${el.x - .55} ${el.y - .1} L${el.x + .55} ${el.y - .1}`, stroke: '#fff7ed', 'stroke-width': .35 }));
  } else if (el.t === 'jugador') {
    const color = COLORES_EQUIPO[el.eq] ?? COLORES_EQUIPO.a;
    const cuerpo = svgEl('g', { filter: sombra });
    cuerpo.append(svgEl('circle', { cx: el.x, cy: el.y, r: 2.5, fill: color, stroke: '#06142c', 'stroke-width': .38, class: 'pz-jugador' }),
      svgEl('circle', { cx: el.x, cy: el.y, r: 1.95, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': .2 }));
    g.appendChild(cuerpo);
    if (el.n) { const t = svgEl('text', { x: el.x, y: el.y + .85, class: 'pz-num' }); t.textContent = el.n; g.appendChild(t); }
  } else if (el.t === 'balon') {
    const b = svgEl('g', { filter: sombra });
    b.append(svgEl('circle', { cx: el.x, cy: el.y, r: 1.15, fill: '#fff', stroke: '#111', 'stroke-width': .22, class: 'pz-balon' }),
      svgEl('path', { d: `M${el.x} ${el.y - .45} L${el.x + .43} ${el.y - .14} L${el.x + .27} ${el.y + .37} L${el.x - .27} ${el.y + .37} L${el.x - .43} ${el.y - .14} z`, fill: '#111' }));
    g.appendChild(b);
  } else if (el.t === 'porteria' || el.t === 'minip') {
    const mini = el.t === 'minip';
    const largo = mini ? 5 : 7.3, fondo = mini ? 1.4 : 2.4, v = el.rot === 90;
    // La red queda hacia fuera del campo
    const haciaFuera = v ? (el.x < 50 ? -1 : 1) : (el.y < 32 ? -1 : 1);
    const x = v ? (haciaFuera < 0 ? el.x - fondo : el.x) : el.x - largo / 2;
    const y = v ? el.y - largo / 2 : (haciaFuera < 0 ? el.y - fondo : el.y);
    g.append(svgEl('rect', { x, y, width: v ? fondo : largo, height: v ? largo : fondo, fill: `url(#${pz}-red)`, stroke: '#e2e8f0', 'stroke-width': .2 }),
      svgEl('line', { x1: v ? el.x : el.x - largo / 2, y1: v ? el.y - largo / 2 : el.y, x2: v ? el.x : el.x + largo / 2, y2: v ? el.y + largo / 2 : el.y,
        stroke: '#fff', 'stroke-width': mini ? .45 : .6, 'stroke-linecap': 'round', class: 'pz-porteria' }));
  } else if (el.t === 'zona') {
    g.appendChild(svgEl('rect', { x: el.x, y: el.y, width: el.w, height: el.h, rx: .6, class: 'pz-zona' }));
  } else if (el.t === 'pica') {
    g.append(svgEl('ellipse', { cx: el.x + .3, cy: el.y + .4, rx: .9, ry: .4, fill: 'rgba(0,0,0,.35)' }),
      svgEl('circle', { cx: el.x, cy: el.y, r: .75, fill: '#facc15', stroke: '#713f12', 'stroke-width': .2 }),
      svgEl('circle', { cx: el.x, cy: el.y, r: .3, fill: '#1e293b' }));
  } else if (el.t === 'valla') {
    const v = el.rot === 90;
    g.append(svgEl('rect', { x: el.x - (v ? .3 : 2), y: el.y - (v ? 2 : .3), width: v ? .6 : 4, height: v ? 4 : .6, rx: .2, fill: '#ef4444', stroke: '#7f1d1d', 'stroke-width': .15, filter: sombra }));
  } else if (el.t === 'escalera') {
    const w = el.w ?? 12;
    g.appendChild(svgEl('rect', { x: el.x, y: el.y - 1.6, width: w, height: 3.2, fill: 'none', stroke: '#facc15', 'stroke-width': .25 }));
    for (let k = 1; k < w / 1.5; k++) g.appendChild(svgEl('line', { x1: el.x + k * 1.5, y1: el.y - 1.6, x2: el.x + k * 1.5, y2: el.y + 1.6, stroke: '#facc15', 'stroke-width': .2 }));
  } else if (el.t === 'maniqui') {
    const m = svgEl('g', { filter: sombra });
    m.append(svgEl('ellipse', { cx: el.x, cy: el.y, rx: 1.1, ry: 2, fill: '#475569', stroke: '#0f172a', 'stroke-width': .2 }),
      svgEl('circle', { cx: el.x, cy: el.y, r: .7, fill: '#94a3b8' }));
    g.appendChild(m);
  } else if (el.t === 'aro') {
    g.appendChild(svgEl('circle', { cx: el.x, cy: el.y, r: 3.2, fill: 'none', stroke: '#60a5fa', 'stroke-width': .35 }));
  } else if (el.t === 'trineo') {
    g.append(svgEl('rect', { x: el.x - 1.5, y: el.y - 1.5, width: 3, height: 3, rx: .4, fill: '#334155', stroke: '#0f172a', 'stroke-width': .2, filter: sombra }),
      svgEl('line', { x1: el.x + 1.5, y1: el.y, x2: el.x + 4, y2: el.y, stroke: '#cbd5e1', 'stroke-width': .2 }));
  } else if (el.t === 'texto') {
    const t = svgEl('text', { x: el.x, y: el.y + .7, class: 'pz-texto' });
    t.textContent = el.txt ?? '';
    const ancho = Math.max(4, (el.txt ?? '').length * 1.05 + 2.4);
    g.append(svgEl('rect', { x: el.x - ancho / 2, y: el.y - 1.6, width: ancho, height: 3.2, rx: 1.6, class: 'pz-etiqueta' }), t);
  } else if (FLECHAS.includes(el.t)) {
    const d = caminoFlecha(el);
    g.appendChild(svgEl('path', { d, class: 'pz-flecha-toque' }));   // zona gorda para tocarla con el dedo
    g.appendChild(svgEl('path', { d, class: 'pz-flecha ' + el.t, 'marker-end': `url(#${pz}-f-${el.t})` }));
  }
  return g;
}

// Miniatura que al pulsarla abre la pizarra en grande (solo ver)
function miniaturaEsquema(nombre, esquema) {
  const b = crear('button', 'miniatura-pizarra');
  b.type = 'button';
  b.title = 'Ver la pizarra';
  b.appendChild(dibujarEsquema(esquema, { clase: 'mini' }));
  b.addEventListener('click', (e) => { e.stopPropagation(); abrirPizarra(nombre, { soloVer: true }); });
  return b;
}

// ---------------------------------------------------------------------
// EDITOR
// ---------------------------------------------------------------------
const HERRAMIENTAS = [
  ['mover', 'ti-hand-finger', 'Mover'],
  ['jugador-a', 'ti-circle-filled', 'Equipo A'],
  ['jugador-b', 'ti-circle-filled', 'Equipo B'],
  ['jugador-c', 'ti-circle-filled', 'Comodín'],
  ['jugador-p', 'ti-circle-filled', 'Portero'],
  ['cono', 'ti-triangle-filled', 'Cono'],
  ['balon', 'ti-ball-football', 'Balón'],
  ['porteria', 'ti-rectangle-vertical', 'Portería'],
  ['minip', 'ti-rectangle', 'Miniportería'],
  ['pica', 'ti-point-filled', 'Pica'],
  ['maniqui', 'ti-man', 'Maniquí'],
  ['valla', 'ti-minus', 'Valla'],
  ['zona', 'ti-border-outer', 'Zona'],
  ['pase', 'ti-arrow-narrow-right', 'Pase'],
  ['carrera', 'ti-line-dashed', 'Carrera'],
  ['conduccion', 'ti-wave-sine', 'Conducción'],
  ['tiro', 'ti-target-arrow', 'Tiro'],
  ['borrar', 'ti-eraser', 'Borrar']
];
const pz = { nombre: null, esquema: null, herramienta: 'mover', historial: [], soloVer: false };

function abrirPizarra(nombre, { soloVer = false } = {}) {
  pz.nombre = nombre;
  pz.soloVer = soloVer;
  pz.esquema = structuredClone(esquemaDe(nombre) ?? { v: 1, elementos: [] });
  pz.historial = [];
  pz.herramienta = 'mover';
  const fila = estado.catalogoTT?.get(nombre);
  $('pizarra-titulo').textContent = nombre;
  $('pizarra-explicacion').textContent = fila?.explicacion ?? '';
  $('pizarra-explicacion').hidden = !fila?.explicacion;
  $('pizarra-herramientas').hidden = soloVer;
  $('pizarra-acciones').hidden = soloVer;
  $('dialogo-pizarra').classList.toggle('solo-ver', soloVer);
  mensaje('mensaje-pizarra', '');
  pintarHerramientas();
  pintarPizarra();
  $('dialogo-pizarra').showModal();
}

function pintarHerramientas() {
  const caja = $('pizarra-herramientas');
  caja.innerHTML = '';
  for (const [clave, ic, texto] of HERRAMIENTAS) {
    const b = crear('button', 'herramienta' + (pz.herramienta === clave ? ' activa' : '') + ' h-' + clave);
    b.type = 'button';
    b.title = texto;
    b.setAttribute('aria-label', texto);
    b.append(icono(ic), crear('span', null, texto));
    b.addEventListener('click', () => { pz.herramienta = clave; pintarHerramientas(); });
    caja.appendChild(b);
  }
}

function pintarPizarra() {
  const caja = $('pizarra-campo');
  caja.innerHTML = '';
  const svg = dibujarEsquema(pz.esquema, { clase: 'grande' });
  caja.appendChild(svg);
  $('pizarra-vacia').hidden = pz.soloVer ? !!pz.esquema.elementos.length : true;
  if (!pz.soloVer) prepararGestos(svg);
}

// Punto del campo (0-100 × 0-64) donde se ha tocado
function puntoCampo(svg, e) {
  const p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  return { x: Math.round(Math.min(ANCHO_CAMPO, Math.max(0, q.x)) * 2) / 2, y: Math.round(Math.min(ALTO_CAMPO, Math.max(0, q.y)) * 2) / 2 };
}
function guardarHistorial() { pz.historial.push(JSON.stringify(pz.esquema)); if (pz.historial.length > 40) pz.historial.shift(); }
function siguienteNumero(eq) {
  if (eq === 'p') return 'P';
  if (eq === 'c') return 'C';
  const usados = pz.esquema.elementos.filter((e) => e.t === 'jugador' && e.eq === eq).map((e) => Number(e.n) || 0);
  return String((usados.length ? Math.max(...usados) : 0) + 1);
}

function prepararGestos(svg) {
  let arrastre = null;   // { i, inicio, original } al mover; { nuevo } al dibujar flechas o zonas
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = puntoCampo(svg, e);
    const tocado = e.target.closest('.pz-el');
    const i = tocado ? Number(tocado.dataset.i) : -1;
    const h = pz.herramienta;

    if (h === 'borrar') {
      if (i >= 0) { guardarHistorial(); pz.esquema.elementos.splice(i, 1); pintarPizarra(); }
      return;
    }
    if (h === 'mover') {
      if (i < 0) return;
      guardarHistorial();
      arrastre = { i, inicio: p, original: structuredClone(pz.esquema.elementos[i]) };
      svg.setPointerCapture(e.pointerId);
      return;
    }
    if (h.startsWith('jugador-') || ['cono', 'balon', 'porteria', 'minip', 'pica', 'maniqui', 'valla'].includes(h)) {
      guardarHistorial();
      let el;
      if (h.startsWith('jugador-')) { const eq = h.slice(8); el = { t: 'jugador', x: p.x, y: p.y, eq, n: siguienteNumero(eq) }; }
      else if (h === 'porteria' || h === 'minip') el = { t: h, x: p.x, y: p.y, rot: p.x < 20 || p.x > 80 ? 90 : 0 };
      else el = { t: h, x: p.x, y: p.y };
      pz.esquema.elementos.push(el);
      pintarPizarra();
      return;
    }
    // Pase, carrera, conducción o zona: se arrastra desde el inicio hasta el final
    guardarHistorial();
    const nuevo = h === 'zona' ? { t: 'zona', x: p.x, y: p.y, w: 0, h: 0, _x0: p.x, _y0: p.y } : { t: h, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    pz.esquema.elementos.push(nuevo);
    arrastre = { nuevo, i: pz.esquema.elementos.length - 1 };
    svg.setPointerCapture(e.pointerId);
    pintarSoloElemento(svg, arrastre.i);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!arrastre) return;
    const p = puntoCampo(svg, e);
    const el = pz.esquema.elementos[arrastre.i];
    if (arrastre.nuevo) {
      if (el.t === 'zona') {
        el.x = Math.min(el._x0, p.x); el.y = Math.min(el._y0, p.y);
        el.w = Math.abs(p.x - el._x0); el.h = Math.abs(p.y - el._y0);
      } else { el.x2 = p.x; el.y2 = p.y; }
    } else {
      const dx = p.x - arrastre.inicio.x, dy = p.y - arrastre.inicio.y, o = arrastre.original;
      if ('x1' in o) Object.assign(el, { x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy });
      else Object.assign(el, { x: o.x + dx, y: o.y + dy });
    }
    pintarSoloElemento(svg, arrastre.i);
  });
  const terminar = () => {
    if (!arrastre) return;
    const el = pz.esquema.elementos[arrastre.i];
    if (arrastre.nuevo) {
      delete el._x0; delete el._y0;
      const muyCorto = el.t === 'zona' ? el.w < 3 || el.h < 3 : Math.hypot(el.x2 - el.x1, el.y2 - el.y1) < 3;
      if (muyCorto) { pz.esquema.elementos.splice(arrastre.i, 1); pz.historial.pop(); }
    } else if (JSON.stringify(el) === JSON.stringify(arrastre.original)) pz.historial.pop();   // solo un toque
    arrastre = null;
    pintarPizarra();
  };
  svg.addEventListener('pointerup', terminar);
  svg.addEventListener('pointercancel', terminar);
}

// Redibuja un solo elemento mientras se arrastra (más fluido que repintar todo)
function pintarSoloElemento(svg, i) {
  const capa = svg.querySelector('.pz-elementos');
  const viejo = capa.querySelector(`[data-i="${i}"]`);
  const nuevo = dibujarElemento(pz.esquema.elementos[i], i, 'grande', svg.dataset.pz);
  if (viejo) capa.replaceChild(nuevo, viejo); else capa.appendChild(nuevo);
}

$('pizarra-deshacer').addEventListener('click', () => {
  const anterior = pz.historial.pop();
  if (anterior) { pz.esquema = JSON.parse(anterior); pintarPizarra(); }
});
$('pizarra-vaciar').addEventListener('click', async () => {
  if (!pz.esquema.elementos.length || !(await confirmar({ titulo: '¿Borrar todo lo dibujado?', boton: 'Borrar todo', icono: 'ti-eraser' }))) return;
  guardarHistorial();
  pz.esquema.elementos = [];
  pintarPizarra();
});
$('pizarra-guardar').addEventListener('click', async () => {
  const boton = $('pizarra-guardar');
  boton.disabled = true;
  const esquema = pz.esquema.elementos.length ? pz.esquema : null;
  // upsert: si el ejercicio es nuevo, se crea en el catálogo con su pizarra
  const { error } = await db.from('tarea_tecnico_tactica').upsert({ nombre_tarea: pz.nombre, esquema }, { onConflict: 'nombre_tarea' });
  boton.disabled = false;
  if (error) return mensaje('mensaje-pizarra', explicarError(error));
  if (!estado.catalogoTT) estado.catalogoTT = new Map();
  const fila = estado.catalogoTT.get(pz.nombre) ?? { nombre_tarea: pz.nombre, orientacion: 'mixta' };
  fila.esquema = esquema;
  estado.catalogoTT.set(pz.nombre, fila);
  estado.catalogo?.tecnico_tactica?.add(pz.nombre);
  $('dialogo-pizarra').close();
  avisoFlotante('Pizarra guardada');
  if (estado.editor && !$('seccion-editor').hidden) pintarTareasEditor();
});
