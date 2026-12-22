// =====================================================================
// pruebas/supabase-falso.js · Fut-Test (Grupo 22)
// Supabase «de mentira» para las pruebas automáticas: la app cree que hay un
// entrenador con sesión iniciada, un equipo, tres jugadores, una sesión hoy y
// unos pocos ejercicios. No se conecta a ningún sitio y no toca la base de datos real.
// Lo que la app guarda se apunta en window.GUARDADO para comprobarlo.
// =====================================================================
(function () {
  const hoy = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const TABLAS = {
    cuerpo_tecnico: [{ nombre_apellidos: 'Entrenador Prueba' }],
    dirige: [{ rol: 'entrenador', id_usuario: 'u1', cuerpo_tecnico: { nombre_apellidos: 'Entrenador Prueba', email: 'e@prueba.es' },
      equipo: { id_equipo: 1, nombre: 'Juvenil A', categoria: 'Juvenil', temporada: '2026/27', codigo: 'ABC234' } }],
    jugador: [{ dni: '1', nombre_apellidos: 'Pablo Gómez', dorsal: 9 }, { dni: '2', nombre_apellidos: 'Iago Pérez', dorsal: 4 },
      { dni: '3', nombre_apellidos: 'Martín Rey', dorsal: 10 }],
    lesion: [{ id: 1, dni: '3', fecha_lesion: new Date(Date.now() - 9 * 864e5).toISOString().slice(0, 10), fecha_alta: null, zona_corporal: 'Isquiotibiales', lado: 'derecha',
      tipo: 'muscular', mecanismo: 'sin_contacto', recaida: false, se_prescribe: [], jugador: { nombre_apellidos: 'Martín Rey', dorsal: 10, posicion: null, id_equipo: 1 } }],
    tarea_readaptacion: [{ nombre_tarea: 'Isométrico de isquios en camilla' }, { nombre_tarea: 'Puente de isquios a una pierna' }, { nombre_tarea: 'Peso muerto rumano a una pierna' },
      { nombre_tarea: 'Curl nórdico (asistido)' }, { nombre_tarea: 'Bicicleta estática suave' }, { nombre_tarea: 'Carrera progresiva en línea recta' }],
    tarea_fuerza: [{ nombre_tarea: 'Sentadilla', etiquetas: ['cuádriceps', 'pierna'] }, { nombre_tarea: 'Sentadilla goblet', etiquetas: ['cuádriceps'] },
      { nombre_tarea: 'Plancha frontal', etiquetas: ['core'] }],
    tarea_tecnico_tactica: [{ nombre_tarea: 'Rondo 5 vs 2', etiquetas: ['rondo', 'posesión', 'alevín', 'infantil', 'cadete', 'juvenil'] },
      { nombre_tarea: 'Los piratas', etiquetas: ['juego', 'conducción', 'prebenjamín', 'benjamín'] },
      { nombre_tarea: 'Finalización tras pared', etiquetas: ['finalización', 'tiro'] }],
    tarea_sprint: [{ nombre_tarea: 'Sprint 20 m', etiquetas: ['velocidad'] }],
    tarea_resistencia: [{ nombre_tarea: 'Intermitente 15-15', etiquetas: ['resistencia', 'intermitente'] },
      { nombre_tarea: 'Carrera regenerativa', etiquetas: ['recuperación', 'regenerativo'] }],
    test: [{ nombre_test: 'CMJ', categoria: 'salto' }, { nombre_test: 'Sprint 10 m', categoria: 'velocidad' }],
    incluye_test: [],
    sesion: [{ id_sesion: 7, fecha: iso(hoy), tipo: 'entrenamiento', objetivo: 'Finalización + fuerza', duracion_min: 90, visible_jugadores: true,
      incluye_resistencia: [], incluye_salto: [], incluye_cambio_direccion: [],
      incluye_fuerza: [{ nombre_tarea: 'Sentadilla', parte: 'principal', orden: 2, series: 3, repeticiones: 8 }],
      incluye_sprint: [{ nombre_tarea: 'Sprint 20 m', parte: 'calentamiento', orden: 1, repeticiones: 4, distancia_m: 20 }],
      incluye_tecnico_tactica: [{ nombre_tarea: 'Rondo 5 vs 2', parte: 'calentamiento', orden: 0, tiempo_min: 10 }] }]
  };
  // Para probar una cuenta recién creada: sin equipos
  if (localStorage.getItem('falso-sin-equipos')) TABLAS.dirige = [];
  window.GUARDADO = [];
  function consulta(tabla) {
    let accion = 'select';
    const r = () => ({ data: TABLAS[tabla] ?? [], error: null, count: 0 });
    const p = new Proxy({}, {
      get(_, k) {
        if (k === 'then') return (ok, ko) => Promise.resolve(accion === 'select' ? r() : { data: accion === 'insert' ? { id_sesion: 99 } : null, error: null }).then(ok, ko);
        if (k === 'maybeSingle' || k === 'single') return () => Promise.resolve(accion === 'insert' ? { data: { id_sesion: 99 }, error: null } : { data: (TABLAS[tabla] ?? [])[0] ?? null, error: null });
        if (['insert', 'update', 'upsert', 'delete'].includes(k)) return (datos) => { accion = k; window.GUARDADO.push({ tabla, accion: k, datos }); return p; };
        return () => p;
      }
    });
    return p;
  }
  window.supabase = {
    createClient: () => ({
      from: consulta,
      // Función «ia» (Gemini): por defecto, sin llave. Las pruebas ponen window.RESPUESTA_IA
      functions: { invoke: (nombre, opciones) => { window.GUARDADO.push({ funcion: nombre, cuerpo: opciones?.body });
        return Promise.resolve({ data: window.RESPUESTA_IA ?? { error: 'sin_clave' }, error: null }); } },
      rpc: (nombre, args) => { window.GUARDADO.push({ rpc: nombre, args }); return Promise.resolve({ data: null, error: null }); },
      auth: {
        onAuthStateChange: (cb) => setTimeout(() => cb('INITIAL_SESSION', { user: { id: 'u1', email: 'e@prueba.es' } }), 10),
        signOut() {}, signInWithPassword: () => Promise.resolve({ error: null }), signUp: () => Promise.resolve({ data: {}, error: null }),
        getSession: () => Promise.resolve({ data: { session: null } })
      }
    })
  };
})();
