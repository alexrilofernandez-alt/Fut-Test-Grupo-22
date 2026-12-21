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
const esquemaDe = (nombre) => estado.catalogoTT?.get(nombre)?.esquema ?? null;

// ---------------------------------------------------------------------
// DIBUJAR: devuelve un <svg> con el campo y los elementos
// ---------------------------------------------------------------------
function svgEl(nombre, attrs = {}) {
  const e = document.createElementNS(NS_PIZARRA, nombre);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function dibujarEsquema(esquema, { clase = '' } = {}) {
  const svg = svgEl('svg', { viewBox: `0 0 ${ANCHO_CAMPO} ${ALTO_CAMPO}`, class: 'pizarra-svg ' + clase, role: 'img' });
  const defs = svgEl('defs');
  for (const [id, color] of [['flecha-pase', '#e0f2fe'], ['flecha-carrera', '#fde68a'], ['flecha-conduccion', '#bbf7d0']]) {
    const m = svgEl('marker', { id: id + clase.replace(/\W/g, ''), viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 4, markerHeight: 4, orient: 'auto-start-reverse' });
    m.appendChild(svgEl('path', { d: 'M0 0 L10 5 L0 10 z', fill: color }));
    defs.appendChild(m);
  }
  svg.appendChild(defs);
  // Campo con sus líneas
  svg.appendChild(svgEl('rect', { x: 0, y: 0, width: ANCHO_CAMPO, height: ALTO_CAMPO, rx: 2, class: 'pz-cesped' }));
  for (let i = 0; i < 10; i += 2) svg.appendChild(svgEl('rect', { x: i * 10, y: 0, width: 10, height: ALTO_CAMPO, class: 'pz-franja' }));
  const lineas = svgEl('g', { class: 'pz-lineas' });
  lineas.append(svgEl('rect', { x: 2, y: 2, width: 96, height: 60 }), svgEl('line', { x1: 50, y1: 2, x2: 50, y2: 62 }),
    svgEl('circle', { cx: 50, cy: 32, r: 8 }), svgEl('rect', { x: 2, y: 18, width: 14, height: 28 }), svgEl('rect', { x: 84, y: 18, width: 14, height: 28 }));
  svg.appendChild(lineas);

  const capa = svgEl('g', { class: 'pz-elementos' });
  (esquema?.elementos ?? []).forEach((el, i) => capa.appendChild(dibujarElemento(el, i, clase)));
  svg.appendChild(capa);
  return svg;
}

function dibujarElemento(el, i, clase = '') {
  const g = svgEl('g', { class: 'pz-el pz-' + el.t, 'data-i': i });
  const sufijo = clase.replace(/\W/g, '');
  if (el.t === 'cono') {
    g.appendChild(svgEl('path', { d: `M${el.x} ${el.y - 1.8} L${el.x + 1.5} ${el.y + 1.2} L${el.x - 1.5} ${el.y + 1.2} z`, class: 'pz-cono' }));
  } else if (el.t === 'jugador') {
    g.appendChild(svgEl('circle', { cx: el.x, cy: el.y, r: 2.4, fill: COLORES_EQUIPO[el.eq] ?? COLORES_EQUIPO.a, class: 'pz-jugador' }));
    if (el.n) { const t = svgEl('text', { x: el.x, y: el.y + 0.9, class: 'pz-num' }); t.textContent = el.n; g.appendChild(t); }
  } else if (el.t === 'balon') {
    g.appendChild(svgEl('circle', { cx: el.x, cy: el.y, r: 1.1, class: 'pz-balon' }));
  } else if (el.t === 'porteria') {
    const v = el.rot === 90;
    g.appendChild(svgEl('rect', { x: el.x - (v ? 1 : 4), y: el.y - (v ? 4 : 1), width: v ? 2 : 8, height: v ? 8 : 2, class: 'pz-porteria' }));
  } else if (el.t === 'zona') {
    g.appendChild(svgEl('rect', { x: el.x, y: el.y, width: el.w, height: el.h, class: 'pz-zona' }));
  } else if (['pase', 'carrera', 'conduccion'].includes(el.t)) {
    let d = `M${el.x1} ${el.y1} L${el.x2} ${el.y2}`;
    if (el.t === 'conduccion') {   // línea ondulada
      const dx = el.x2 - el.x1, dy = el.y2 - el.y1, largo = Math.hypot(dx, dy) || 1;
      const nx = -dy / largo, ny = dx / largo, pasos = Math.max(2, Math.round(largo / 3));
      d = `M${el.x1} ${el.y1}`;
      for (let k = 1; k <= pasos; k++) {
        const f = k / pasos, s = k === pasos ? 0 : (k % 2 ? 1 : -1) * 0.9;
        d += ` L${(el.x1 + dx * f + nx * s).toFixed(2)} ${(el.y1 + dy * f + ny * s).toFixed(2)}`;
      }
    }
    g.appendChild(svgEl('path', { d, class: 'pz-flecha-toque' }));   // zona gorda para tocarla con el dedo
    g.appendChild(svgEl('path', { d, class: 'pz-flecha ' + el.t, 'marker-end': `url(#flecha-${el.t}${sufijo})` }));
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
  ['zona', 'ti-border-outer', 'Zona'],
  ['pase', 'ti-arrow-narrow-right', 'Pase'],
  ['carrera', 'ti-line-dashed', 'Carrera'],
  ['conduccion', 'ti-wave-sine', 'Conducción'],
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
    if (h.startsWith('jugador-') || h === 'cono' || h === 'balon' || h === 'porteria') {
      guardarHistorial();
      let el;
      if (h.startsWith('jugador-')) { const eq = h.slice(8); el = { t: 'jugador', x: p.x, y: p.y, eq, n: siguienteNumero(eq) }; }
      else if (h === 'porteria') el = { t: 'porteria', x: p.x, y: p.y, rot: p.x < 20 || p.x > 80 ? 90 : 0 };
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
  const nuevo = dibujarElemento(pz.esquema.elementos[i], i, 'grande');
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
