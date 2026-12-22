// =====================================================================
// Función «ia» de Supabase · Fut-Test (Grupo 22)
//
// Hace de intermediaria entre la app y Gemini (Google). La llave de
// Gemini está guardada como secreto (GEMINI_API_KEY) y nunca llega a la
// página. Solo la pueden usar personas con sesión iniciada (JWT).
//
// La app manda la propuesta que ha hecho su propio motor y unos datos
// SIN nombres (J1, J2…). Gemini solo puede:
//   - explicar la propuesta en palabras sencillas, y
//   - cambiar ejercicios eligiendo de la lista de candidatos que manda
//     la app (no puede inventarse ejercicios).
// Las cargas y las reglas de seguridad las vuelve a poner la app.
// No toca la base de datos.
// =====================================================================

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const responder = (cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Modelo: «gemini-flash-latest» apunta siempre al Flash más reciente; si
// Google lo retira, se prueba el de reserva. Se puede fijar con el secreto GEMINI_MODEL.
// Modelos en orden: si uno está saturado (503), tarda demasiado o no existe, se prueba el siguiente.
// «-latest» apunta siempre a la versión más reciente; «lite» es más rápido. GEMINI_MODEL lo fija.
const MODELOS = [Deno.env.get('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'].filter(Boolean) as string[];

// La llave de Gemini: el secreto GEMINI_API_KEY o, si se guardó con otro nombre
// (p. ej. «Api Gemini»), cualquier secreto cuyo valor sea una llave de Google (empieza por «AIza»).
function buscarLlave(): string | undefined {
  const directa = Deno.env.get('GEMINI_API_KEY');
  if (directa) return directa.trim();
  for (const [nombre, valor] of Object.entries(Deno.env.toObject())) {
    if (/gemini/i.test(nombre) && valor) return valor.trim();
  }
  return Object.values(Deno.env.toObject()).find((v) => v?.trim().startsWith('AIza'))?.trim();
}

const INSTRUCCIONES = `Eres preparador físico de fútbol y ayudas a un entrenador a revisar la sesión que propone su app (Fut-Test).
La app ya ha elegido los ejercicios con reglas a partir de los test, la carga (A:C), el wellness, las lesiones y el calendario.
Tu trabajo:
1. Si el entrenador ha escrito una petición ("peticion_del_entrenador"), atiéndela con como mucho 4 cambios. Cada cambio puede ser: cambiar (quitar + poner), solo quitar (quitar, sin poner) o solo añadir (poner + tipo + parte: calentamiento, principal o vuelta_calma). Lo que pongas sale SIEMPRE de "candidatos" (mismo nombre exacto y su tipo). No inventes ejercicios. Si no hay petición, no cambies nada salvo que algo vaya claramente contra los datos.
2. Nunca vayas contra los "avisos" (por ejemplo: día antes del partido, carga alta o wellness malo => no subas la intensidad ni metas fuerza pesada).
3. Escribe "explicacion": 3-5 frases en español de España, claras y sin jerga, que digan por qué esta sesión encaja con los datos. Usa los códigos de jugador (J1, J2…) tal cual; no inventes nombres ni datos.
4. Para cada ejercicio de la sesión final puedes dar "porque": una frase corta.
Responde solo con el JSON pedido.`;

const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    explicacion: { type: 'STRING' },
    cambios: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          quitar: { type: 'STRING' },
          poner: { type: 'STRING' },
          tipo: { type: 'STRING' },
          parte: { type: 'STRING' },
          motivo: { type: 'STRING' }
        }
      }
    },
    porque: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { ejercicio: { type: 'STRING' }, texto: { type: 'STRING' } }, required: ['ejercicio', 'texto'] }
    }
  },
  required: ['explicacion']
};

// ---------------------------------------------------------------------
// Otras tareas de la IA (22/12/2026). En todas: datos sin nombres (J + dorsal),
// español de España, frases claras y sin jerga. La app comprueba lo que vuelve.
// ---------------------------------------------------------------------
const S = (type: string, extra: Record<string, unknown> = {}) => ({ type, ...extra });
const TEXTO = S('STRING');
const ACCIONES: Record<string, { instrucciones: string; esquema: unknown; temperatura?: number }> = {
  revisar_sesion: { instrucciones: INSTRUCCIONES, esquema: ESQUEMA },
  explicar_test: {
    instrucciones: `Eres preparador físico de fútbol. La app ha calculado qué test toca hacer y qué día (según cuándo se hicieron por última vez, el calendario de partidos y la carga).
Explica en 2-4 frases claras por qué conviene hacerlos esos días y cómo organizarlos (orden de los test dentro de la sesión, calentamiento, descansos, de menos a más fatiga). En "notas", una frase práctica por grupo. No cambies las fechas. Español de España.`,
    esquema: S('OBJECT', { properties: { explicacion: TEXTO, notas: S('ARRAY', { items: S('OBJECT', { properties: { grupo: TEXTO, texto: TEXTO }, required: ['grupo', 'texto'] }) }) }, required: ['explicacion'] })
  },
  readaptacion: {
    instrucciones: `Eres readaptador de lesiones en fútbol. Con los datos de la lesión (zona, lado, tipo, mecanismo, días desde la lesión, si es recaída) propone una readaptación por fases (de 3 a 5 fases, de lo más suave a la vuelta al equipo), con el objetivo de cada fase, el criterio para pasar a la siguiente y 2-4 ejercicios por fase.
Los ejercicios se eligen SIEMPRE de "catalogo" (nombre exacto). Pon series y repeticiones prudentes. Marca en "fase_actual" la fase que encaja con los días que lleva. Añade en "aviso" que el plan debe revisarlo el fisioterapeuta o el médico. Español de España, sin jerga.`,
    esquema: S('OBJECT', { properties: {
      explicacion: TEXTO, aviso: TEXTO, fase_actual: S('INTEGER'),
      fases: S('ARRAY', { items: S('OBJECT', { properties: { fase: TEXTO, objetivo: TEXTO, criterio_paso: TEXTO,
        ejercicios: S('ARRAY', { items: S('OBJECT', { properties: { nombre: TEXTO, series: S('INTEGER'), repeticiones: S('INTEGER'), nota: TEXTO }, required: ['nombre'] }) }) },
        required: ['fase', 'ejercicios'] }) })
    }, required: ['fases'] })
  },
  resumen_jugador: {
    instrucciones: `Eres preparador físico de fútbol. Con los datos de los test de un jugador (comparados con su equipo y con su edad), su evolución, su plan y su carga, escribe:
- "resumen": 3-4 frases para el cuerpo técnico (puntos fuertes, lo que más le falta, si mejora de verdad y qué hacer).
- "para_el_jugador": 2-3 frases en positivo y motivadoras para el propio jugador, sin hablar de riesgo de lesión ni de otros jugadores.
No inventes datos. Español de España.`,
    esquema: S('OBJECT', { properties: { resumen: TEXTO, para_el_jugador: TEXTO }, required: ['resumen'] })
  },
  crear_ejercicio: {
    instrucciones: `Eres entrenador de fútbol. Convierte la descripción del entrenador en un ejercicio para su repositorio: "tipo" (uno de: tecnico_tactica, fuerza, salto, sprint, cambio_direccion, resistencia), "nombre" corto (máx. 60 caracteres), "orientacion" (tecnica, tactica o mixta; solo técnica-táctica), "explicacion" (2-4 frases: organización, desarrollo y reglas), "material", 3-5 "etiquetas" en minúscula y, si es de técnica-táctica, "pizarra".
La pizarra va en un campo de 100 × 64 (x de 0 a 100, y de 0 a 64). "campo": "libre" (se acerca a lo dibujado), "medio" o "completo". "elementos": cada uno con "t" y sus datos:
- zona: x, y, w, h (rectángulo del espacio de juego)
- jugador: x, y, eq ("a" azul, "b" naranja, "c" comodín, "p" portero), n (número 1-11)
- balon, cono: x, y
- porteria y minip (miniportería): x, y, rot (90 = portería en un lado izquierdo o derecho, con x cerca de 0 o de 100; 0 = arriba o abajo, con y cerca de 0 o de 64)
- pase, carrera, conduccion, tiro: x1, y1, x2, y2 (flechas, en el orden en que pasan)
Coloca a los jugadores separados (al menos 6 unidades) y dentro de la zona; usa entre 6 y 30 elementos. Español de España.`,
    esquema: S('OBJECT', { properties: {
      tipo: TEXTO, nombre: TEXTO, orientacion: TEXTO, explicacion: TEXTO, material: TEXTO, etiquetas: S('ARRAY', { items: TEXTO }),
      pizarra: S('OBJECT', { properties: { campo: TEXTO, elementos: S('ARRAY', { items: S('OBJECT', { properties: {
        t: TEXTO, x: S('NUMBER'), y: S('NUMBER'), w: S('NUMBER'), h: S('NUMBER'), x1: S('NUMBER'), y1: S('NUMBER'), x2: S('NUMBER'), y2: S('NUMBER'),
        eq: TEXTO, n: S('INTEGER'), rot: S('NUMBER') }, required: ['t'] }) }) } })
    }, required: ['tipo', 'nombre', 'explicacion'] }), temperatura: 0.7
  },
  informe: {
    instrucciones: `Eres preparador físico de fútbol y redactas el informe mensual del equipo para el cuerpo técnico, con los datos del mes (test, cargas, wellness, lesiones, sesiones y partidos). Jugadores como J + dorsal.
Devuelve "resumen" (4-6 frases), "puntos_fuertes" y "a_mejorar" (3-5 frases cortas cada uno) y "recomendaciones" (3-5 acciones concretas para el mes que viene). No inventes datos. Español de España.`,
    esquema: S('OBJECT', { properties: { resumen: TEXTO, puntos_fuertes: S('ARRAY', { items: TEXTO }), a_mejorar: S('ARRAY', { items: TEXTO }), recomendaciones: S('ARRAY', { items: TEXTO }) }, required: ['resumen'] })
  },
  pregunta: {
    instrucciones: `Eres el asistente de datos de un equipo de fútbol. Responde a la pregunta del entrenador SOLO con los datos que te pasa la app (test, cargas, wellness, lesiones, sesiones). Jugadores como J + dorsal: úsalos tal cual.
Si los datos no bastan, dilo. "respuesta": 1-4 frases claras. Si ayuda, añade una "tabla" pequeña (columnas y filas, máx. 10 filas). Español de España.`,
    esquema: S('OBJECT', { properties: { respuesta: TEXTO, tabla: S('OBJECT', { properties: { columnas: S('ARRAY', { items: TEXTO }), filas: S('ARRAY', { items: S('ARRAY', { items: TEXTO }) }) } }) }, required: ['respuesta'] })
  }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ error: 'metodo' }, 405);

  let cuerpo: { accion?: string; datos?: unknown };
  try { cuerpo = await req.json(); } catch { return responder({ error: 'json' }, 400); }

  const llave = buscarLlave();
  // «estado»: solo dice si la llave está puesta (no gasta usos de Gemini)
  if (cuerpo.accion === 'estado') return responder({ clave: !!llave });
  if (!llave) return responder({ error: 'sin_clave' }, 200);   // la app enseña la propuesta del motor sin IA
  const accion = ACCIONES[cuerpo.accion ?? ''];
  if (!accion) return responder({ error: 'accion' }, 400);
  const datos = JSON.stringify(cuerpo.datos ?? {});
  if (datos.length > 40000) return responder({ error: 'demasiado_grande' }, 413);

  const base = {
    systemInstruction: { parts: [{ text: accion.instrucciones }] },
    contents: [{ role: 'user', parts: [{ text: 'Datos (JSON):\n' + datos }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: accion.esquema, temperature: accion.temperatura ?? 0.4, maxOutputTokens: 8192 }
  };
  // Pensar poco: así responde en pocos segundos. Si el modelo no admite esta opción, se quita.
  const conPocoPensar = { ...base, generationConfig: { ...base.generationConfig, thinkingConfig: { thinkingLevel: 'low' } } };

  // Como mucho 55 s en total y 25 s por modelo: si uno no contesta a tiempo, se prueba el siguiente
  const limite = Date.now() + 55000;
  const llamar = async (modelo: string, cuerpoPeticion: unknown) => {
    const resta = Math.min(25000, limite - Date.now());
    if (resta < 4000) throw new Error('lento');
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), resta);
    const inicio = Date.now();
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: 'POST', signal: control.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': llave },
        body: JSON.stringify(cuerpoPeticion)
      });
      console.log(`Gemini ${modelo}: ${r.status} en ${Date.now() - inicio} ms`);
      return r;
    } catch (e) {
      console.log(`Gemini ${modelo}: sin respuesta en ${Date.now() - inicio} ms`);
      if (Date.now() >= limite - 4000) throw e;
      return null;   // tardó demasiado: siguiente modelo
    } finally { clearTimeout(reloj); }
  };

  try {
    let ultimoError = 'sin_modelo';
    for (const modelo of MODELOS) {
      let r = await llamar(modelo, conPocoPensar);
      if (r && r.status === 400) {
        console.log('Gemini 400:', (await r.text()).slice(0, 300));
        r = await llamar(modelo, base);
      }
      if (!r) { ultimoError = 'lento'; continue; }
      if (r.status === 404) continue;                                     // modelo retirado
      if (r.status === 503 || r.status === 500) { ultimoError = 'gemini'; continue; }   // saturado: otro modelo
      if (r.status === 429) { ultimoError = 'limite'; continue; }        // límite de ese modelo: otro
      if (!r.ok) {
        console.log('Gemini error:', r.status, (await r.text()).slice(0, 300));
        ultimoError = 'gemini'; continue;
      }
      const j = await r.json();
      const texto = j?.candidates?.[0]?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? '').join('') ?? '';
      try { return responder({ modelo, ...JSON.parse(texto) }); }
      catch { console.log('Respuesta no JSON:', texto.slice(0, 200)); ultimoError = 'respuesta'; continue; }
    }
    return responder({ error: ultimoError });
  } catch (e) {
    console.log('Gemini sin respuesta a tiempo:', String(e));
    return responder({ error: 'lento' });
  }
});
