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
const MODELOS = [Deno.env.get('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-2.5-flash'].filter(Boolean) as string[];

const INSTRUCCIONES = `Eres preparador físico de fútbol y ayudas a un entrenador a revisar la sesión que propone su app (Fut-Test).
La app ya ha elegido los ejercicios con reglas a partir de los test, la carga (A:C), el wellness, las lesiones y el calendario.
Tu trabajo:
1. Si el entrenador ha escrito una petición, puedes cambiar como mucho 3 ejercicios para atenderla, eligiendo SIEMPRE de "candidatos" (mismo nombre exacto y su tipo). No inventes ejercicios. No cambies nada si no hace falta.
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
          motivo: { type: 'STRING' }
        },
        required: ['quitar', 'poner', 'tipo']
      }
    },
    porque: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { ejercicio: { type: 'STRING' }, texto: { type: 'STRING' } }, required: ['ejercicio', 'texto'] }
    }
  },
  required: ['explicacion']
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responder({ error: 'metodo' }, 405);

  let cuerpo: { accion?: string; datos?: unknown };
  try { cuerpo = await req.json(); } catch { return responder({ error: 'json' }, 400); }

  const llave = Deno.env.get('GEMINI_API_KEY');
  // «estado»: solo dice si la llave está puesta (no gasta usos de Gemini)
  if (cuerpo.accion === 'estado') return responder({ clave: !!llave });
  if (!llave) return responder({ error: 'sin_clave' }, 200);   // la app enseña la propuesta del motor sin IA
  if (cuerpo.accion !== 'revisar_sesion') return responder({ error: 'accion' }, 400);
  const datos = JSON.stringify(cuerpo.datos ?? {});
  if (datos.length > 30000) return responder({ error: 'demasiado_grande' }, 413);

  const peticion = {
    systemInstruction: { parts: [{ text: INSTRUCCIONES }] },
    contents: [{ role: 'user', parts: [{ text: 'Datos de la sesión (JSON):\n' + datos }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: ESQUEMA, temperature: 0.4, maxOutputTokens: 8192 }
  };

  for (const modelo of MODELOS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': llave },
      body: JSON.stringify(peticion)
    });
    if (r.status === 404) continue;   // modelo retirado: se prueba el siguiente
    if (r.status === 429) return responder({ error: 'limite' }, 200);
    if (!r.ok) return responder({ error: 'gemini', estado: r.status }, 200);
    const j = await r.json();
    const texto = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
    try { return responder({ modelo, ...JSON.parse(texto) }); }
    catch { return responder({ error: 'respuesta' }, 200); }
  }
  return responder({ error: 'sin_modelo' }, 200);
});
