// =====================================================================
// perfil-fv.js · Fut-Test (Grupo 22)
//
// PERFIL FUERZA-VELOCIDAD DEL SPRINT (método de Samozino et al., 2016)
// Con los tiempos de paso de un sprint de 30 m (5, 10, 20 y 30 m), el
// peso y la altura del jugador se calcula:
//   1. La curva de velocidad: v(t) = Vmax · (1 − e^(−t/τ)). Se ajusta a
//      los parciales con distancia(t) = Vmax · (t + τ·e^(−t/τ) − τ).
//   2. La fuerza horizontal en cada instante: F = masa · aceleración +
//      resistencia del aire (k · v²).
//   3. La recta fuerza-velocidad: F0 (fuerza al arrancar, N/kg), V0
//      (velocidad teórica máxima, m/s) y Pmax = F0 · V0 / 4 (W/kg).
//   4. La eficacia al aplicar la fuerza: RF (proporción de la fuerza que
//      va hacia delante) y DRF (cuánto la pierde al ir más rápido).
// Con F0 y V0 comparados con el equipo se ve si al jugador le falta más
// fuerza o más velocidad (Morin y Samozino, 2016).
// No guarda nada nuevo: usa los resultados del test «Perfil F-v sprint».
// =====================================================================

const TEST_FV = 'Perfil F-v sprint';
const DISTANCIAS_FV = [['t5', 5], ['t10', 10], ['t20', 20], ['t30', 30]];
const G = 9.81;

// parciales: [[metros, segundos], …] · masa en kg · altura en cm (opcional)
// Devuelve el perfil o null si no hay datos suficientes
function calcularPerfilFV(parciales, masa, alturaCm) {
  const p = parciales.filter(([d, t]) => d > 0 && t > 0).sort((a, b) => a[0] - b[0]);
  if (p.length < 3) return null;
  // Los tiempos tienen que crecer con la distancia
  if (p.some(([, t], i) => i && t <= p[i - 1][1])) return null;

  // 1. Ajuste de Vmax y τ (para cada τ, la mejor Vmax sale directa)
  const f = (t, tau) => t + tau * (Math.exp(-t / tau) - 1);
  let mejor = null;
  for (let tau = 0.2; tau <= 3; tau += 0.002) {
    const sf2 = p.reduce((s, [, t]) => s + f(t, tau) ** 2, 0);
    const vmax = p.reduce((s, [d, t]) => s + d * f(t, tau), 0) / sf2;
    const sse = p.reduce((s, [d, t]) => s + (d - vmax * f(t, tau)) ** 2, 0);
    if (!mejor || sse < mejor.sse) mejor = { tau, vmax, sse };
  }
  const { tau, vmax } = mejor;
  const mediaD = p.reduce((s, [d]) => s + d, 0) / p.length;
  const r2 = 1 - mejor.sse / p.reduce((s, [d]) => s + (d - mediaD) ** 2, 0);
  const perfil = { vmax, tau, r2, aceleracion: vmax / tau, parciales: p, ajusteDudoso: r2 < 0.995 };
  if (!masa) return perfil;   // sin peso no hay fuerzas

  // 2. Fuerza horizontal cada 0,01 s hasta el último parcial
  const h = (alturaCm || 178) / 100;   // sin altura: 1,78 m (el aire cambia muy poco el resultado)
  const ro = 1.204;                    // densidad del aire a 20 °C y 760 mmHg
  const area = 0.2025 * h ** 0.725 * masa ** 0.425 * 0.266;
  const k = 0.5 * ro * area * 0.9;     // coeficiente aerodinámico (Cd = 0,9)
  const puntos = [];
  for (let t = 0; t <= p.at(-1)[1] + 1e-9; t += 0.01) {
    const v = vmax * (1 - Math.exp(-t / tau));
    const a = vmax / tau * Math.exp(-t / tau);
    const fh = masa * a + k * v * v;
    puntos.push({ t, v, fh, rf: fh / Math.hypot(fh, masa * G) });
  }

  // 3. Recta fuerza-velocidad
  const recta = regresion(puntos.map((q) => [q.v, q.fh]));
  const f0 = recta.corte, v0 = -recta.corte / recta.pendiente;
  // 4. RF desde 0,3 s (antes no se usa: Samozino et al., 2016)
  const desde03 = puntos.filter((q) => q.t >= 0.3);
  const rfRecta = regresion(desde03.map((q) => [q.v, q.rf]));

  return {
    ...perfil, masa, alturaSupuesta: !alturaCm,
    f0, f0rel: f0 / masa, v0, pmax: f0 * v0 / 4, pmaxRel: f0 * v0 / 4 / masa,
    sfv: recta.pendiente / masa,                 // pendiente F-v relativa (N/kg por m/s)
    rfMax: desde03[0]?.rf ?? null,               // RF a los 0,3 s
    drf: rfRecta.pendiente * 100                 // % de RF que pierde por cada m/s
  };
}

// Recta por mínimos cuadrados: [[x, y], …] → { pendiente, corte }
function regresion(pares) {
  const n = pares.length;
  const mx = pares.reduce((s, [x]) => s + x, 0) / n;
  const my = pares.reduce((s, [, y]) => s + y, 0) / n;
  const sxy = pares.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0);
  const sxx = pares.reduce((s, [x]) => s + (x - mx) ** 2, 0);
  const pendiente = sxx ? sxy / sxx : 0;
  return { pendiente, corte: my - pendiente * mx };
}

// Perfil de la última toma de un jugador (se guarda para no recalcularlo)
const cacheFV = new Map();
function perfilFVJugador(j, toma = ultimaToma(TEST_FV, j.dni)) {
  if (!toma) return null;
  const clave = `${toma.id_sesion}|${j.dni}|${j.peso_kg}|${j.altura_cm}`;
  if (!cacheFV.has(clave)) {
    const parciales = DISTANCIAS_FV.map(([p, d]) => [d, toma.valores[`${p}|bilateral`]]).filter(([, t]) => t != null);
    const perfil = calcularPerfilFV(parciales, Number(j.peso_kg) || null, Number(j.altura_cm) || null);
    // Valores imposibles (parciales mal apuntados): no se usan
    if (perfil?.f0rel != null && (perfil.f0rel < 3 || perfil.f0rel > 15 || perfil.v0 < 5 || perfil.v0 > 14)) perfil.raro = true;
    cacheFV.set(clave, perfil);
  }
  const perfil = cacheFV.get(clave);
  return perfil?.raro ? null : perfil;
}

// Perfiles del equipo (última toma de cada jugador con peso)
function perfilesEquipoFV() {
  return estado.test.jugadores.map((j) => ({ j, p: perfilFVJugador(j) })).filter((x) => x.p?.f0rel != null);
}

// ¿Le falta más fuerza o más velocidad? Se compara F0 y V0 con el equipo
// (puntuación z de cada uno). Diferencia ≥ 0,5: orientado hacia un lado.
function orientacionFV(j, equipo = perfilesEquipoFV()) {
  const yo = equipo.find((x) => x.j.dni === j.dni)?.p;
  if (!yo || equipo.length < 3) return null;
  const z = (clave) => {
    const v = equipo.map((x) => x.p[clave]);
    const m = mediaDe(v), sd = desviacion(v) || 1;
    return (yo[clave] - m) / sd;
  };
  const zf = z('f0rel'), zv = z('v0');
  if (zf - zv <= -0.5) return { tipo: 'velocidad', zf, zv, texto: 'Le falta fuerza al arrancar. Trabajo: trineo pesado y aceleraciones.' };
  if (zv - zf <= -0.5) return { tipo: 'fuerza', zf, zv, texto: 'Le falta velocidad máxima. Trabajo: sprint lanzado y sprint con ayuda.' };
  return { tipo: 'equilibrado', zf, zv, texto: 'Equilibrado: aceleraciones y sprint lanzado.' };
}

const fmtFV = (n, d = 1) => n == null ? '—' : n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------------------------------------------------------------------
// Apartado «Fuerza-velocidad» del test: mapa F0 × V0 del equipo y tabla
// ---------------------------------------------------------------------
function resumenApartadoFV() {
  const eq = perfilesEquipoFV();
  if (!eq.length) return 'Falta el peso de los jugadores';
  const tipos = eq.map((x) => orientacionFV(x.j, eq)?.tipo).filter(Boolean);
  return tipos.length ? `${tipos.filter((t) => t === 'velocidad').length} les falta fuerza · ${tipos.filter((t) => t === 'fuerza').length} velocidad` : `${eq.length} perfiles`;
}

function pintarApartadoFV(caja) {
  const eq = perfilesEquipoFV();
  const sinPeso = estado.test.jugadores.filter((j) => ultimaToma(TEST_FV, j.dni) && !Number(j.peso_kg));
  if (!eq.length) {
    caja.appendChild(vacioTest('Faltan datos para el perfil',
      'Hacen falta al menos 3 parciales del sprint y el peso de cada jugador (lo rellena el jugador en «Mi ficha»).'));
    return;
  }
  const mapa = crear('div', 'tarjeta grafica');
  tituloInfo(mapa, 'Fuerza o velocidad',
    `Cada punto es un jugador. Arriba, más fuerza horizontal al arrancar (F0); a la derecha, más velocidad máxima (V0). Las líneas son la media del equipo. Los de abajo a la derecha necesitan más fuerza; los de arriba a la izquierda, más velocidad (${citaCorta('samozino2016')}; ${citaCorta('morin2016')}).`);
  mapa.appendChild(graficaMapaFV(eq));
  caja.appendChild(mapa);

  const tarjeta = crear('div', 'tarjeta tabla-contenedor');
  const tabla = document.createElement('table');
  tabla.className = 'tabla-test';
  tabla.innerHTML = '<thead><tr><th>Jugador</th><th class="numero">Fuerza al arrancar (N/kg)</th><th class="numero">Velocidad teórica (m/s)</th><th class="numero solo-pc">Potencia (W/kg)</th><th class="numero solo-pc">Velocidad real (m/s)</th><th class="numero solo-pc">Pérdida por m/s (%)</th><th>Le falta</th></tr></thead>';
  const tbody = document.createElement('tbody');
  const NOMBRE_TIPO = { velocidad: ['Fuerza', 'medio'], fuerza: ['Velocidad', 'medio'], equilibrado: ['Equilibrado', 'bien'] };
  for (const { j, p } of eq.sort((a, b) => b.p.pmaxRel - a.p.pmaxRel)) {
    const tr = document.createElement('tr');
    const nombre = crear('td');
    const enlace = crear('button', 'enlace-jugador', j.nombre_apellidos);
    enlace.type = 'button';
    enlace.addEventListener('click', () => abrirFichaJugador(j.dni));
    nombre.appendChild(enlace);
    if (p.ajusteDudoso) nombre.appendChild(crear('span', 'jugador-datos', 'Parciales poco regulares: revísalos'));
    tr.append(nombre, crear('td', 'numero', fmtFV(p.f0rel, 2)), crear('td', 'numero', fmtFV(p.v0, 2)),
      crear('td', 'numero solo-pc', fmtFV(p.pmaxRel)), crear('td', 'numero solo-pc', fmtFV(p.vmax, 2)), crear('td', 'numero solo-pc', fmtFV(p.drf, 1)));
    const o = orientacionFV(j, eq);
    const td = crear('td');
    if (o) td.appendChild(crear('span', 'etiqueta ' + NOMBRE_TIPO[o.tipo][1], NOMBRE_TIPO[o.tipo][0]));
    else td.textContent = '—';
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
  tabla.appendChild(tbody);
  tarjeta.appendChild(tabla);
  if (sinPeso.length) tarjeta.appendChild(crear('p', 'nota-grafica', `Sin peso (no sale su perfil): ${sinPeso.map((j) => j.nombre_apellidos.split(' ')[0]).join(', ')}`));
  caja.appendChild(tarjeta);
}

// Mapa F0 (y) × V0 (x) con la media del equipo en cruz
function graficaMapaFV(eq, resaltar = null) {
  const movil = esMovil();
  const ancho = movil ? 360 : 640, alto = movil ? 280 : 320, izq = 48, der = 16, arriba = 14, abajo = 38;
  const xs = eq.map((x) => x.p.v0), ys = eq.map((x) => x.p.f0rel);
  const margen = (a) => (Math.max(...a) - Math.min(...a) || 1) * 0.18;
  const x0 = Math.min(...xs) - margen(xs), x1 = Math.max(...xs) + margen(xs);
  const y0 = Math.min(...ys) - margen(ys), y1 = Math.max(...ys) + margen(ys);
  const X = (v) => izq + (v - x0) / (x1 - x0) * (ancho - izq - der);
  const Y = (v) => arriba + (1 - (v - y0) / (y1 - y0)) * (alto - arriba - abajo);
  const g = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'svg-grafica mapa-fv', role: 'img', 'aria-label': 'Fuerza horizontal frente a velocidad máxima de cada jugador' });
  const mx = mediaDe(xs), my = mediaDe(ys);
  g.append(
    svg('line', { x1: X(mx), x2: X(mx), y1: arriba, y2: alto - abajo, class: 'linea-media' }),
    svg('line', { x1: izq, x2: ancho - der, y1: Y(my), y2: Y(my), class: 'linea-media' }),
    texto(ancho - der, alto - abajo - 6, 'necesita fuerza ↘', { class: 'eje-texto', 'text-anchor': 'end' }),
    texto(izq + 4, arriba + 12, '↖ necesita velocidad', { class: 'eje-texto' }),
    texto((izq + ancho - der) / 2, alto - 8, 'Velocidad máxima (m/s) →', { class: 'eje-texto', 'text-anchor': 'middle' }),
    texto(12, (arriba + alto - abajo) / 2, 'Fuerza al arrancar (N/kg) →', { class: 'eje-texto', 'text-anchor': 'middle', transform: `rotate(-90 12 ${(arriba + alto - abajo) / 2})` })
  );
  for (const v of [x0 + (x1 - x0) * 0.2, x0 + (x1 - x0) * 0.8]) g.appendChild(texto(X(v), alto - abajo + 14, fmtFV(v), { class: 'eje-texto', 'text-anchor': 'middle' }));
  for (const v of [y0 + (y1 - y0) * 0.2, y0 + (y1 - y0) * 0.8]) g.appendChild(texto(izq - 6, Y(v) + 4, fmtFV(v), { class: 'eje-texto', 'text-anchor': 'end' }));
  for (const { j, p } of eq) {
    const yo = resaltar === j.dni;
    const punto = svg('circle', { cx: X(p.v0), cy: Y(p.f0rel), r: yo ? 8 : 6, fill: yo ? COLOR_SERIE_2 : COLOR_SERIE, class: 'punto-serie' });
    g.appendChild(conTitulo(punto, `${j.nombre_apellidos}: fuerza ${fmtFV(p.f0rel, 2)} N/kg · velocidad ${fmtFV(p.v0, 2)} m/s`));
    if (!resaltar || yo) g.appendChild(texto(X(p.v0) + 9, Y(p.f0rel) + 4, recortar(j.nombre_apellidos.split(' ')[0], 10), { class: 'valor-texto' }));
  }
  return g;
}

// ---------------------------------------------------------------------
// Ficha del jugador: su perfil F-v (o null si no tiene)
// ---------------------------------------------------------------------
function bloqueFVJugador(j, paraImprimir = false) {
  const toma = ultimaToma(TEST_FV, j.dni);
  if (!toma) return null;
  const p = perfilFVJugador(j, toma);
  const t = crear('div', 'tarjeta perfil-fv');
  tituloInfo(t, 'Perfil fuerza-velocidad',
    `Calculado con los parciales del sprint del ${fechaCorta(toma.fecha)}, su peso${j.altura_cm ? ' y su altura' : ''} (${citaCorta('samozino2016')}). Fuerza al arrancar = F0; velocidad teórica = V0; potencia máxima = Pmax; velocidad real = Vmax; fuerza hacia delante = RF, el % de la fuerza que empuja hacia delante; pérdida de fuerza = DRF, cuánto baja ese % por cada m/s.${p?.alturaSupuesta ? ' Sin su altura se ha usado 1,78 m (apenas cambia el resultado).' : ''}`, paraImprimir);
  if (!p) {
    t.appendChild(crear('p', 'ayuda', 'Faltan parciales (al menos 3) o los apuntados no son coherentes.'));
    return t;
  }
  if (p.f0rel == null) {
    t.appendChild(crear('p', 'ayuda', `Velocidad máxima: ${fmtFV(p.vmax, 2)} m/s. Para la fuerza y la potencia falta su peso (lo pone en «Mi ficha»).`));
    return t;
  }
  const cifras = crear('div', 'cifras');
  const cifra = (titulo, valor, nota) => {
    const c = crear('div', 'cifra');
    c.append(crear('span', 'cifra-titulo', titulo), crear('span', 'cifra-valor', valor));
    if (nota) c.appendChild(crear('span', 'cifra-nota', nota));
    return c;
  };
  cifras.append(cifra('Fuerza al arrancar', `${fmtFV(p.f0rel, 2)} N/kg`), cifra('Velocidad teórica', `${fmtFV(p.v0, 2)} m/s`),
    cifra('Potencia máxima', `${fmtFV(p.pmaxRel)} W/kg`), cifra('Velocidad real', `${fmtFV(p.vmax, 2)} m/s`, `${fmtFV(p.vmax * 3.6)} km/h`),
    cifra('Fuerza hacia delante', `${fmtFV(p.rfMax * 100)} %`), cifra('Pérdida de fuerza', `${fmtFV(p.drf)} %`, 'por cada m/s'));
  t.appendChild(cifras);
  const eq = perfilesEquipoFV();
  const o = orientacionFV(j, eq);
  if (o) {
    const nota = crear('p', 'orientacion-fv ' + o.tipo);
    nota.append(icono(o.tipo === 'equilibrado' ? 'ti-scale' : o.tipo === 'velocidad' ? 'ti-barbell' : 'ti-bolt'), document.createTextNode(' ' + o.texto));
    t.appendChild(nota);
  }
  if (eq.length >= 2) t.appendChild(graficaMapaFV(eq, j.dni));
  if (p.ajusteDudoso) t.appendChild(crear('p', 'aviso-raros', 'Los parciales no encajan bien con una carrera normal: revisa que estén bien apuntados.'));
  return t;
}
