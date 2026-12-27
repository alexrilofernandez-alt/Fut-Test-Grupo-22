// =====================================================================
// readaptacion-motor.js · Fut-Test (Grupo 22) · 27/12/2026
// READAPTACIÓN DE UN LESIONADO: motor o a mano → «Mejorar con IA» → cambiarlo todo
// (Lesiones → tarjeta del lesionado → «Readaptación por fases»)
//
//  · CON EL MOTOR: casillas con la zona, el lado, el tipo de lesión, la gravedad,
//    los días de baja y los días de readaptación por semana. El motor arma 4 fases
//    (proteger y activar → fuerza progresiva → fuerza alta y carrera → vuelta al
//    equipo) con ejercicios del catálogo de esa zona, su dosis por fase y el
//    criterio para pasar de una a otra. Marca la fase que toca por los días de baja
//    (DIAS_FASE de ia.js × la gravedad). Se pasa de fase por criterios, no por días
//    (Buckthorpe et al., 2019; Taberner et al., 2019).
//  · A MANO: las 4 fases vacías con su criterio; se añaden los ejercicios.
//  · Después: «Mejorar con IA» (acción `readaptacion`, sin el nombre del jugador;
//    solo ejercicios del catálogo) y todo se puede cambiar: objetivo, criterio,
//    ejercicios, series, repeticiones y la fase que toca. «Mandar esta fase» = ia.js.
// Siempre avisa de que lo revise el fisioterapeuta o el médico.
// =====================================================================

const GRAVEDADES = [['leve', 'Leve', 0.7], ['moderada', 'Moderada', 1], ['grave', 'Grave', 1.6]];
// Dosis por fase: de poco volumen y control a más carga y velocidad
const DOSIS_FASE = [{ series: 3, repeticiones: 10, nota: 'Sin dolor (0-2 sobre 10)' }, { series: 3, repeticiones: 10, nota: 'Lento y controlado' },
  { series: 4, repeticiones: 8, nota: 'Más carga o más velocidad' }, { series: 3, repeticiones: 6, nota: 'Rápido, como en el partido' }];
const RM = { paso: 'inicio', c: null };

function zonasReadaptacion() {
  const z = new Set();
  for (const e of CATALOGO_READAPTACION) for (const x of e.zonas ?? []) z.add(x);
  return [...z].sort((a, b) => a.localeCompare(b, 'es'));
}

// Sustituye a la de ia.js: primero se elige cómo hacerla
abrirReadaptacionIA = async function (l) {
  R.l = l; R.plan = null; RM.paso = 'inicio';
  const dias = diasDesde(l.fecha_lesion);
  RM.c = { zona: l.zona_corporal, lado: l.lado ?? 'bilateral', tipo: l.tipo && DIAS_FASE[l.tipo] ? l.tipo : 'otra', gravedad: 'moderada', dias, porSemana: 4, descripcion: '' };
  $('readap-ia-jugador').textContent = `${l.jugador.nombre_apellidos} · ${l.zona_corporal}${l.lado && l.lado !== 'bilateral' ? ' ' + l.lado : ''} · ${dias} días`;
  document.querySelector('#dialogo-readap-ia h2').innerHTML = '<i class="ti ti-stairs-up" aria-hidden="true"></i> Readaptación por fases';
  mensaje('mensaje-readap-ia', '');
  $('readap-ia-contenido').innerHTML = '';
  $('dialogo-readap-ia').showModal();
  await prepararCatalogoReadaptacion();
  const { data: catalogo, error } = await db.from('tarea_readaptacion').select('nombre_tarea, explicacion, material').order('nombre_tarea');
  if (error) return mensaje('mensaje-readap-ia', explicarError(error));
  R.catalogo = catalogo;
  pintarReadaptacionMotor();
};

function pintarReadaptacionMotor() {
  const caja = $('readap-ia-contenido');
  caja.innerHTML = '';
  if (RM.paso === 'inicio') {
    const rej = crear('div', 'crear-caminos');
    const camino = (ic, titulo, texto, fn) => {
      const b = crear('button', 'tarjeta camino-sesiones'); b.type = 'button';
      const i = crear('span', 'camino-icono'); i.appendChild(icono(ic));
      b.append(i, crear('strong', null, titulo), crear('span', 'suave', texto));
      b.addEventListener('click', fn); rej.appendChild(b);
    };
    camino('ti-settings-automation', 'Con el motor', 'Rellenas unas casillas y la app arma las 4 fases con ejercicios de esa zona', () => { RM.paso = 'casillas'; pintarReadaptacionMotor(); });
    camino('ti-pencil', 'A mano', 'Las 4 fases vacías con su criterio: añades tú los ejercicios', () => {
      R.plan = { fases: FASES_READAP.map((f) => ({ fase: f.fase, objetivo: f.objetivo, criterio_paso: f.criterio_paso, ejercicios: [] })), fase_actual: 1,
        explicacion: 'Readaptación escrita a mano.', origen: 'mano' };
      RM.paso = 'resultado'; pintarReadaptacionMotor();
    });
    // Lo que ya tiene mandado se cambia aquí mismo (antes era otro botón en la tarjeta)
    const mandados = R.l?.se_prescribe?.length ?? 0;
    if (mandados) camino('ti-list-check', 'Cambiar lo mandado', `Ahora tiene ${mandados} ${mandados === 1 ? 'ejercicio' : 'ejercicios'}: cambiar series, quitar o añadir`, () => {
      $('dialogo-readap-ia').close(); abrirReadaptacion(R.l);
    });
    caja.appendChild(rej);
    return;
  }
  if (RM.paso === 'casillas') return pintarCasillasReadap(caja);
  pintarPlanEditable(caja);
}

function pintarCasillasReadap(caja) {
  const c = RM.c;
  const rej = crear('div', 'crear-rejilla');
  const zonas = zonasReadaptacion();
  if (c.zona && !zonas.includes(c.zona)) zonas.unshift(c.zona);
  filaCampo(rej, 'Zona', selector(zonas.map((z) => [z, z]), c.zona, (v) => { c.zona = v; }));
  filaCampo(rej, 'Lado', selector([['izquierda', 'Izquierda'], ['derecha', 'Derecha'], ['bilateral', 'Las dos / centro']], c.lado, (v) => { c.lado = v; }));
  filaCampo(rej, 'Tipo de lesión', selector(Object.keys(DIAS_FASE).map((k) => [k, k.charAt(0).toUpperCase() + k.slice(1).replace('osea', 'ósea').replace('contusion', 'contusión')]), c.tipo, (v) => { c.tipo = v; }));
  filaCampo(rej, 'Gravedad', selector(GRAVEDADES.map(([k, n]) => [k, n]), c.gravedad, (v) => { c.gravedad = v; }));
  filaCampo(rej, 'Días de baja', numero(c.dias, 0, 365, (v) => { c.dias = v; }));
  filaCampo(rej, 'Días por semana', numero(c.porSemana, 2, 7, (v) => { c.porSemana = v; }));
  caja.appendChild(rej);
  const d = crear('textarea'); d.rows = 2; d.maxLength = 300; d.value = c.descripcion;
  d.placeholder = 'Opcional. Ej.: rotura grado I del bíceps femoral al esprintar; ya camina sin dolor';
  d.addEventListener('input', () => { c.descripcion = d.value; });
  filaCampo(caja, 'Pequeña descripción', d);
  const acc = crear('div', 'propuesta-acciones');
  const atras = crear('button', 'boton secundario', ' Atrás'); atras.type = 'button'; atras.prepend(icono('ti-arrow-left'));
  atras.addEventListener('click', () => { RM.paso = 'inicio'; pintarReadaptacionMotor(); });
  const hacer = crear('button', 'boton', ' Crear la readaptación'); hacer.type = 'button'; hacer.id = 'readap-motor'; hacer.prepend(icono('ti-settings-automation'));
  hacer.addEventListener('click', () => { R.plan = planReadaptacionMotor(); RM.paso = 'resultado'; pintarReadaptacionMotor(); });
  acc.append(atras, hacer);
  caja.appendChild(acc);
}

// El motor: las fases de ia.js con la zona, la gravedad y la dosis de cada fase
function planReadaptacionMotor() {
  const c = RM.c;
  const base = planReadaptacionApp({ ...R.l, zona_corporal: c.zona, tipo: c.tipo, fecha_lesion: R.l.fecha_lesion }, R.catalogo);
  const k = GRAVEDADES.find(([g]) => g === c.gravedad)?.[2] ?? 1;
  const limites = (DIAS_FASE[c.tipo] ?? DIAS_FASE.otra).map((x) => Math.round(x * k));
  let actual = 1;
  limites.forEach((x, i) => { if (c.dias >= x) actual = i + 1; });
  // Cada fase con al menos 3 ejercicios: primero de esa zona, después generales (los que sirven para cualquier lesión)
  const zona = normalizarZona(c.zona);
  const usados = new Set(base.fases.flatMap((f) => f.ejercicios.map((e) => e.nombre)));
  const deZona = R.catalogo.map((x) => x.nombre_tarea).filter((n) => (zonasDeEjercicio(n) ?? []).some((z) => normalizarZona(z) === zona));
  const generales = R.catalogo.map((x) => x.nombre_tarea).filter((n) => !(zonasDeEjercicio(n) ?? []).length);
  // Relleno: primero los de la zona que van en esa fase, después los de la zona de fases vecinas y por último los generales
  const fasesDe = (n) => fasesDeEjercicio(n) ?? [];
  base.fases.forEach((f, i) => {
    const cerca = (n) => fasesDe(n).some((x) => Math.abs(x - (i + 1)) <= 1);
    const reserva = [...deZona.filter((n) => fasesDe(n).includes(i + 1)), ...deZona.filter(cerca),
      ...generales.filter((n) => fasesDe(n).includes(i + 1)), ...generales.filter(cerca)];
    for (const n of reserva) {
      if (f.ejercicios.length >= 3) break;
      if (!usados.has(n)) { f.ejercicios.push({ nombre: n }); usados.add(n); }
    }
  });
  const fases = base.fases.map((f, i) => ({
    ...f,
    dias_orientativos: i < 3 ? `${limites[i]}-${limites[i + 1]} días` : `desde el día ${limites[3]}`,
    ejercicios: f.ejercicios.map((e) => ({ nombre: e.nombre, ...DOSIS_FASE[i] }))
  }));
  const lado = c.lado && c.lado !== 'bilateral' ? ` ${c.lado}` : '';
  return { fases, fase_actual: actual, origen: 'motor',
    explicacion: `Readaptación de ${c.zona.toLowerCase()}${lado} (${c.tipo}, ${c.gravedad}) en 4 fases, ${c.porSemana} días por semana. ` +
      `Con ${c.dias} ${c.dias === 1 ? 'día' : 'días'} de baja lo normal es estar en la fase ${actual}, pero se pasa de fase cuando se cumple el criterio, no por los días.` +
      (c.descripcion.trim() ? ' Notas: ' + c.descripcion.trim() : '') };
}

function pintarPlanEditable(caja) {
  const p = R.plan;
  const origen = { motor: 'Hecha con el motor', ia: 'Mejorada con IA', mano: 'Escrita a mano' }[p.origen ?? (p.conIA ? 'ia' : 'motor')];
  caja.appendChild(crear('p', 'pastilla-estado', origen + ' · puedes cambiar lo que quieras'));
  const exp = crear('textarea', 'readap-explicacion'); exp.rows = 3; exp.value = p.explicacion ?? '';
  exp.addEventListener('input', () => { p.explicacion = exp.value; });
  caja.appendChild(exp);
  const aviso = crear('p', 'propuesta-aviso medio');
  aviso.append(icono('ti-stethoscope'), document.createTextNode(' ' + (p.aviso || 'Es una propuesta: la readaptación la tiene que revisar y decidir el fisioterapeuta o el médico.')));
  caja.appendChild(aviso);
  const nombres = (R.catalogo ?? []).map((x) => x.nombre_tarea);
  const zona = normalizarZona(RM.c?.zona ?? R.l.zona_corporal);
  const deLaZona = (n) => (zonasDeEjercicio(n) ?? []).some((z) => normalizarZona(z) === zona);
  nombres.sort((a, b) => (deLaZona(b) - deLaZona(a)) || a.localeCompare(b, 'es'));
  p.fases.forEach((f, i) => {
    const t = crear('section', 'readap-fase' + (i + 1 === p.fase_actual ? ' actual' : ''));
    const cab = crear('div', 'readap-fase-cabecera');
    cab.appendChild(crear('strong', null, f.fase));
    const toca = crear('label', 'readap-toca');
    const radio = document.createElement('input'); radio.type = 'radio'; radio.name = 'readap-actual'; radio.checked = i + 1 === p.fase_actual;
    radio.addEventListener('change', () => { p.fase_actual = i + 1; pintarReadaptacionMotor(); });
    toca.append(radio, document.createTextNode(' Toca ahora'));
    cab.appendChild(toca);
    if (f.dias_orientativos) cab.appendChild(crear('span', 'suave', ' · ' + f.dias_orientativos));
    t.appendChild(cab);
    const obj = crear('input', 'readap-input'); obj.value = f.objetivo ?? ''; obj.placeholder = 'Objetivo de la fase';
    obj.addEventListener('input', () => { f.objetivo = obj.value; });
    t.appendChild(obj);
    const ul = crear('div', 'readap-ejercicios-edit');
    f.ejercicios.forEach((e, k) => {
      const fila = crear('div', 'readap-ej');
      fila.appendChild(crear('span', 'readap-ej-nombre', e.nombre));
      const s = numero(e.series, 1, 6, (v) => { e.series = v; }); s.setAttribute('aria-label', 'Series');
      const r = numero(e.repeticiones, 1, 40, (v) => { e.repeticiones = v; }); r.setAttribute('aria-label', 'Repeticiones');
      const x = crear('button', 'icono-redondo pequeno'); x.type = 'button'; x.title = 'Quitar'; x.appendChild(icono('ti-x'));
      x.addEventListener('click', () => { f.ejercicios.splice(k, 1); pintarReadaptacionMotor(); });
      fila.append(s, crear('span', 'suave', '×'), r, x);
      ul.appendChild(fila);
    });
    t.appendChild(ul);
    const anadir = document.createElement('select'); anadir.className = 'readap-anadir';
    anadir.appendChild(new Option('+ Añadir ejercicio…', ''));
    for (const n of nombres.filter((n) => !f.ejercicios.some((e) => e.nombre === n))) anadir.appendChild(new Option((deLaZona(n) ? '★ ' : '') + n, n));
    anadir.addEventListener('change', () => { if (anadir.value) { f.ejercicios.push({ nombre: anadir.value, ...DOSIS_FASE[i] }); pintarReadaptacionMotor(); } });
    t.appendChild(anadir);
    const crit = crear('input', 'readap-input'); crit.value = f.criterio_paso ?? ''; crit.placeholder = 'Pasa de fase cuando…';
    crit.addEventListener('input', () => { f.criterio_paso = crit.value; });
    const lc = crear('label', 'readap-criterio'); lc.append(icono('ti-flag'), document.createTextNode(' Pasa de fase cuando: '), crit);
    t.appendChild(lc);
    const mandar = crear('button', i + 1 === p.fase_actual ? 'boton' : 'boton secundario', ' Mandar esta fase');
    mandar.type = 'button'; mandar.prepend(icono('ti-send'));
    mandar.addEventListener('click', () => { if (!f.ejercicios.length) return mensaje('mensaje-readap-ia', 'Esta fase no tiene ejercicios.'); mandarFase(f, mandar); });
    t.appendChild(mandar);
    caja.appendChild(t);
  });
  const acc = crear('div', 'propuesta-acciones');
  const atras = crear('button', 'boton secundario', ' Atrás'); atras.type = 'button'; atras.prepend(icono('ti-arrow-left'));
  atras.addEventListener('click', () => { RM.paso = p.origen === 'mano' ? 'inicio' : 'casillas'; pintarReadaptacionMotor(); });
  const ia = crear('button', 'boton secundario solo-ia', ' Mejorar con IA'); ia.type = 'button'; ia.id = 'readap-ia-mejorar'; ia.prepend(icono('ti-sparkles'));
  ia.addEventListener('click', () => mejorarReadaptacionIA(ia));
  acc.append(atras, ia);
  caja.appendChild(acc);
}

async function mejorarReadaptacionIA(boton) {
  const l = R.l, c = RM.c ?? {};
  boton.disabled = true; boton.lastChild.textContent = ' La IA la está ajustando…';
  mensaje('mensaje-readap-ia', '');
  const catalogo = R.catalogo ?? [];
  const r = await pedirIA('readaptacion', {
    lesion: { zona: c.zona ?? l.zona_corporal, lado: c.lado ?? l.lado, tipo: c.tipo ?? l.tipo, gravedad: c.gravedad, mecanismo: l.mecanismo, contexto: l.contexto,
      dias_de_baja: c.dias ?? diasDesde(l.fecha_lesion), recaida: !!l.recaida, dias_por_semana: c.porSemana, notas: c.descripcion },
    borrador: R.plan.fases.map((f) => ({ fase: f.fase, objetivo: f.objetivo, criterio_paso: f.criterio_paso, ejercicios: f.ejercicios.map((e) => ({ nombre: e.nombre, series: e.series, repeticiones: e.repeticiones })) })),
    catalogo: catalogo.map((x) => ({ nombre: x.nombre_tarea, zonas: zonasDeEjercicio(x.nombre_tarea) ?? [] }))
  }, { sinIA: 'se queda la readaptación del motor' });
  boton.disabled = false; boton.lastChild.textContent = ' Mejorar con IA';
  if (!r.ok || !Array.isArray(r.datos.fases)) return mensaje('mensaje-readap-ia', r.motivo ?? 'La IA no ha devuelto fases.');
  const validos = new Set(catalogo.map((x) => x.nombre_tarea));
  const fases = r.datos.fases.map((f, i) => ({
    fase: f.fase || R.plan.fases[i]?.fase || `Fase ${i + 1}`, objetivo: f.objetivo ?? R.plan.fases[i]?.objetivo ?? '',
    criterio_paso: f.criterio_paso ?? R.plan.fases[i]?.criterio_paso ?? '', dias_orientativos: R.plan.fases[i]?.dias_orientativos,
    ejercicios: (f.ejercicios ?? []).filter((e) => validos.has(e.nombre)).slice(0, 6)
      .map((e) => ({ nombre: e.nombre, series: Math.min(6, Math.max(1, e.series ?? 3)), repeticiones: Math.min(40, Math.max(1, e.repeticiones ?? 10)), nota: e.nota }))
  })).filter((f) => f.ejercicios.length);
  if (fases.length < 2) return mensaje('mensaje-readap-ia', 'La IA no ha devuelto ejercicios del catálogo: se queda la del motor.');
  R.plan = { fases, fase_actual: Math.min(fases.length, Math.max(1, r.datos.fase_actual ?? R.plan.fase_actual)), explicacion: r.datos.explicacion ?? R.plan.explicacion,
    aviso: r.datos.aviso, origen: 'ia', conIA: true };
  pintarReadaptacionMotor();
}
