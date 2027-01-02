# Fut-Test · Grupo 22

## Qué es la app

Fut-Test sirve para **reunir los datos de los test que hacen los jugadores de fútbol**
y, a partir de ellos, **proponer test y ejercicios de mejora**. El entrenador registra a
los jugadores, apunta los resultados de cada test, planifica sesiones con tareas
(resistencia, fuerza, salto, cambio de dirección y sprint) y anota el RPE de cada
jugador en cada sesión.

## Miembros del grupo

- Xavier
- Alejandro
- Daniel

## Tecnología

- **Página estática** hecha con HTML, CSS y JavaScript normales. **No hay paso de
  compilación**: no se usa npm, ni bundlers, ni frameworks. Lo que está en el
  repositorio es exactamente lo que se publica.
- **Base de datos: Supabase** (PostgreSQL). Desde el navegador se usa
  `supabase-js` cargado desde un CDN, por ejemplo:
  `<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>`
- **Publicación: Vercel**, conectado a este repositorio de GitHub. Cada vez que se
  fusiona un Pull Request en `main`, Vercel publica la nueva versión automáticamente
  en la URL de producción. Cada Pull Request abierto recibe además una URL de
  vista previa para probar los cambios antes de aprobarlos.
- Archivos de la página: `index.html` (estructura), `estilos.css` (diseño) y
  `app.js` (lógica y conexión a Supabase), más los archivos de cada parte que se explican abajo.
  (La pretemporada de serie antigua, `pretemporada.js`, se borró el 27/12/2026: la sustituye
  `pretemporada-motor.js`. `docs/pretemporadas.pdf` queda como documento.)
- Cada cosa tiene UN sitio (simplificación del 06/12/2026): RPE de cada sesión → Sesiones (lo
  ponen los jugadores en su app); wellness y cargas de cada jugador → Plantilla; lesiones y
  ejercicios de readaptación → Lesiones; test → Test. Inicio solo resume y lleva a esos sitios.
- Inicio del entrenador: arriba tres indicadores (wellness → Plantilla, lesionados → Lesiones y
  carga alta → Plantilla/Cargas); la sesión de hoy en grande con un solo botón «Ver sesión» (18/12/2026: sus ejercicios salen como un plan por partes —calentamiento, principal y vuelta a la calma, cada una con su color, ejercicios y minutos— con una tarjeta por ejercicio: dibujo o animación quieta, número de orden, nombre y dato; si la sesión no está dividida, todos juntos; en el móvil cada parte se desliza hacia el lado; `planSesionInicio()` y clases `hoy-*`; al tocar un ejercicio, `irAEjercicio()` abre Sesiones en ese día con ese ejercicio desplegado, centrado y resaltado —cada ejercicio de `listaSesion()` lleva `data-ejercicio` = id de sesión|tipo|nombre—; ya sin las líneas de campo, que solo siguen en la app del jugador); el
  calendario del mes (entreno azul de la app, test azul clarito, partido azul oscuro y descanso
  blanco) y debajo el recuadro «Mañana». El selector de equipo tiene «+ Nuevo equipo» como última
  opción. Ya no hay «Avisos de hoy» ni botón de pretemporada en Inicio.
- Pestaña Sesiones (entre Plantilla y Test, en `app.js`; rehecha el 07/12/2026): ‹ día › y debajo la
  **semana** (7 días con icono —entreno, partido, test o descanso—, barra y minutos; «Hoy» en su
  cabecera) con los minutos planificados y la carga real (RPE × minutos, media por jugador). Cada
  sesión: «Editar», duplicar, un **resumen** («6 ejercicios · 58′ de 90′» y barra de minutos por tipo)
  y los ejercicios **en orden y por partes** (calentamiento, principal, vuelta a la calma), una línea
  cada uno; al tocarlo, el detalle y la pizarra. Un partido enseña casa/fuera, resultado y minutos.
  Día vacío = descanso con «Programar sesión». Debajo, «Añadir otra sesión este día» y la readaptación.
- Editor (una pantalla, simplificado el 11/12/2026): se abre directamente, sin el paso «¿Qué es?»;
  arriba Entrenamiento / Partido y, solo en una sesión nueva, «Empezar desde: Una sesión anterior ·
  Proponer sesión». Edita UNA sesión: otra sesión el mismo día se crea con «Añadir
  otra sesión este día» en Sesiones. Los ejercicios van por partes, plegados en una línea; un solo
  botón «+ Añadir ejercicio» abre el repositorio, donde se elige la parte (Calentamiento / Principal /
  Vuelta a la calma), se busca y se filtra por tipo (si no existe, «Crear»). Las partes vacías solo
  aparecen al arrastrar (SortableJS por CDN; también ↑ ↓). Solo «Guardar» abajo (volver = flecha).
  El menú ⋯ solo tiene «Eliminar sesión»; duplicar está en la tarjeta de la sesión («Duplicar»).
  En un partido: rival (en `objetivo`), casa/fuera, resultado y minutos de cada jugador (`realiza.minutos`).
- `animaciones.js` (07/12/2026): «vídeos» dibujados con código de cómo se hace cada ejercicio del
  repositorio (no son vídeos reales). Físicos: un muñeco de lado que repite el movimiento
  (`ANIMACIONES_EJERCICIOS`: posturas con ángulos, objetos como barra, banco, cajón o conos).
  Técnica-táctica, juegos reducidos y zigzag: la pizarra en movimiento (pases, carreras y
  conducciones en orden; `ESQUEMAS_ANIMADOS` para los que no son de técnica-táctica). Salen al
  abrir un ejercicio en Sesiones, en el editor, con ▶ en el repositorio y en el día del jugador.
  Un ejercicio nuevo sin animación sale sin ella (hay que añadir sus posturas a mano).
  Muñeco con volumen (11/12/2026): cada segmento es un trapecio que se estrecha con círculos en las
  articulaciones (`pintarSegmentos()`), camiseta celeste, pantalón azul, zapatillas y sombra en el
  suelo. Solo cambia cómo se dibuja: las posturas de cada ejercicio son las mismas.
  Futbolista realista (18/12/2026): sustituye al muñeco. Cada parte es una silueta suave con su
  forma de músculo (`PERFILES`: cuánto sobresale por delante y por detrás a lo largo del hueso;
  `silueta()`), con piel, camiseta, pantalón, medias con raya, botas con suela, cabeza de perfil
  con pelo (`CABEZA`), brillos y un contorno oscuro (filtro SVG). Material realista (discos,
  banco acolchado, cajón de madera, conos con raya) y fondo: gimnasio (espalderas, espejo,
  tarima) o, en los de carrera (`ciclo`), campo de noche con focos y césped a franjas. La
  miniatura quieta usa la postura más representativa (`momentoMiniatura()`) y se encuadra
  alrededor del jugador. Colores en `estilos.css` (clases `m-*` y `anim-*`). Zancada búlgara
  corregida: el pie de atrás queda quieto apoyado en el banco.
- Hora de la sesión: columna `sesion.hora` (migración 013, aplicada); si no existiera, el campo
  no sale. (La opción «Usar esta hora todos los lunes» se quitó el 06/12/2026.)
- `pizarra.js`: pizarra de los ejercicios de técnica-táctica (conos, jugadores de dos equipos,
  comodines, porteros, balón, porterías, zonas, pases, carreras y conducciones sobre un campo de
  100 × 64). Se abre con «Pizarra/Dibujar» en el editor de sesiones; las miniaturas salen en
  Sesiones y en la app del jugador (al tocarlas, en grande). Los ejercicios de serie traen su
  pizarra (`ESQUEMAS_DE_SERIE`, se guarda sola si falta).
- Pestaña Plantilla (en `app.js`): una tabla de jugadores con dos vistas (Estado: lesión,
  wellness de hoy en palabras —bien, regular o mal— y RPE de la última sesión; las filas con algo
  que mirar van arriba con borde rojo; al pulsar el wellness se ve el desglose de cada pregunta; Cargas: carga 7 días, A:C y últimas 4 semanas).
  Los lesionados también rellenan el wellness.
- Pestaña Test (06/12/2026) con tres subpestañas: **Equipo** (portada, `riesgo.js`: semáforo de
  riesgo de lesión por jugador, mapa de calor jugadores × test comparando con el equipo o con su
  edad, «Datos raros» y fuentes), **Jugador** (ficha: riesgo explicado con su fuente, perfil,
  fuertes/débiles, test cruzados, recomendados, sus test con evolución y comparación con su edad,
  dos PDF: técnico y para el jugador) y **Test** (tarjetas de todos los test; al pulsar uno: ranking con la franja de referencia de
  su edad, evolución, antes/después con «mejora real o error de medida» y tabla).
  La portada de cada test (07/12/2026) solo tiene «Apuntar», la descripción, la media del equipo y
  cuatro accesos; Ranking, Evolución, Antes y después y Resultados son pantallas aparte
  (`APARTADOS_TEST` y `estado.test.apartado` en `test.js`).
- `video-salto.js` (07/12/2026): medir CMJ, SJ y Abalakov con un vídeo (como My Jump). En «Apuntar»
  cada jugador tiene un botón de cámara: se graba o se elige un vídeo, se marca el fotograma en que
  despega y en el que aterriza y altura = 9,81 × vuelo² / 8 (Balsalobre-Fernández 2015). Se pueden
  guardar varios intentos y se usa el mejor. «Grabado a» (fps) se cambia si la cámara lenta viene
  guardada a 30 fps. El vídeo no se sube: no toca la base de datos.
  También Sprint 10 m y 30 m (07/12/2026): se marca «Sale» (primer movimiento) y «Cruza» (el pecho
  pasa la línea); tiempo = fotogramas ÷ fps y se usa el mejor (el menor). Cada modo está en
  `MODOS_VIDEO`. Y el 505 (móvil en la línea de 5 m: «Ida» y «Vuelta»; un botón por cada pie de giro).
- En la pantalla de un test solo hay un «Apuntar» (el de arriba de la pestaña se esconde).
- Test que sirven para programar (11/12/2026). En la `BATERIA` de `test.js` un test puede tener
  `principal` (qué parámetro es el valor principal), `herramienta` (un botón propio, p. ej. los
  pitidos) y `apartadosExtra` (pantallas propias dentro del test; `pintar` y `resumen` son nombres
  de funciones globales). Rangos posibles por parámetro en `RANGOS_POSIBLES` (`rangoPosible()`).
  - `ift3015.js`: **30-15 IFT** (Buchheit 2008). Pitidos con Web Audio (8 km/h + 0,5 por etapa,
    30 s + 15 s, pitido cada 20 m; voz opcional), botón «Fuera» por jugador (VIFT = última etapa
    completa) y «Pasar a Apuntar». Apartado «Entrenar con la VIFT» (metros por jugador y grupos
    según formato 15-15, 30-30… y % de la VIFT) y, en Sesiones, al abrir un intermitente («… 15-15»)
    salen los metros de cada jugador (solo usa un % si pone «% VIFT»; si no, 95 %).
  - `perfil-fv.js`: **Perfil F-v sprint** (parciales 5, 10, 20 y 30 m; método de Samozino 2016):
    ajusta Vmax y τ, calcula F0, V0, Pmax, RF y DRF con el peso y la altura del jugador, y dice si
    le falta fuerza o velocidad comparando F0 y V0 con el equipo (Morin y Samozino 2016). Apartado
    «Fuerza-velocidad» (mapa F0 × V0 y tabla) y bloque en la ficha del jugador.
  - Ninguno cambia las tablas: son resultados normales en `resultado` (parámetros `vift`, `t5`…).
- `plan-test.js` (11/12/2026): **test → plan → retest**. En la ficha del jugador, «Plan individual»
  → «Crear plan»: sus ejercicios recomendados (cada recomendación lleva `tests`, los test que la
  motivan) se convierten en sesiones `individual` (4, 6 u 8 semanas, 1-3 días; progresión de 4
  escalones en `EJERCICIOS_PLAN`) con el jugador en `realiza`, y una sesión «Retest: <test>» 3 días
  después (cuenta como día de test). El bloque enseña sesiones, hechas (con RPE), retest y si cada
  test mejoró de verdad (antes del plan → después, con el SWC). Apartado nuevo en todos los test,
  «¿Ha funcionado?»: mejora de quienes hicieron trabajo específico (`ejerciciosDelTest()`) frente al
  resto (con plan / sin plan, o más / menos sesiones), por ejercicio y por jugador. Orientativo.
  Usa sesiones, `incluye_*` y `realiza` como ya estaban: no cambia las tablas.
- `informes.js` (11/12/2026): dos PDF desde la ficha del jugador (botones «Técnico» y «Para él»).
  Técnico: toda la ficha + «Cómo se ha calculado» + todas las `FUENTES`. Para el jugador: en
  positivo y sin riesgo de lesión ni datos de otros (solo la media del equipo): puntos fuertes,
  qué va a mejorar y con qué ejercicios, su progreso («¡Mejora real!» si supera el SWC), metros
  de sus intervalos (VIFT), su velocidad y su plan. `imprimirHoja()` pinta la hoja e imprime.
- `referencias.js`: valores de referencia por categoría (cadete <17, juvenil 17-19, senior por la
  edad del jugador), umbrales de riesgo (nórdico 279/337 N, asimetría 15 %, A:C 1,3/1,5, Hooper 20,
  lesión en 12 meses) y rangos posibles de cada test, todo con su fuente (`FUENTES`). Un valor fuera
  del rango posible se marca como raro: se avisa al apuntarlo y no se usa en los análisis.
  El riesgo son factores modificables, no una predicción.
- **Fiabilidad con pocos datos (27/12/2026, `test.js`)**: `MIN_EQUIPO = 8` y `MIN_TOMAS = 3`. Si un test lo tienen menos de 8
  jugadores, la media del equipo no sirve y fuertes/débiles y recomendaciones comparan con la referencia de su edad
  (`comparacionJugador()`: `contra` = 'edad' o 'equipo'); el mapa de test sale por defecto en «Su edad» y lo avisa. En la
  ficha, `avisoFiabilidad()` («Pocos datos · orientativo · N de M test con menos de 3 tomas») y, si solo algunos test tienen
  pocas tomas, la etiqueta «pocos datos» en esos (`chipPocosDatos()`). El resumen automático y el PDF «Para él» lo tienen en cuenta.
- `test.js`: batería de serie, apuntar resultados, pantalla de cada test, gráficas y ficha del
  jugador. La batería se añade sola al catálogo `test` si falta algún test.
- `lesiones.js`: pestaña Lesiones del cuerpo técnico (lesionados ahora, registrar lesión
  tocando un muñeco del cuerpo, readaptación con catálogo de ejercicios de serie que se
  añade solo a `tarea_readaptacion`; la tarjeta de cada lesionado tiene un solo botón, «Readaptación por
  fases», y desde ahí «Cambiar lo mandado» abre la lista de siempre, `abrirReadaptacion()`). La ventana de
  wellness del equipo (`abrirWellness()`) se borró el 27/12/2026: el wellness se mira en Plantilla. La readaptación de cada lesionado sale también en la
  pestaña Sesión (debajo de las sesiones del día) y en la sesión del jugador lesionado
  (los mismos ejercicios todos los días; no depende de la sesión).
- `jugador.js`: app del jugador (inicio con «Para rellenar» —wellness y RPE pendientes, lo
  primero en el móvil— y la sesión de hoy; el RPE solo se pide ahí, una vez; calendario, sus test si el entrenador lo permite y su readaptación visible).
  En la pantalla de entrada se elige "Cuerpo técnico" o "Jugador".
- `tema-jugador.css`: la misma app en verde oscuro para los jugadores. Es un archivo
  GENERADO: no se edita a mano; se rehace con
  `python3 herramientas/generar_tema_jugador.py` cada vez que cambia un color de `estilos.css`.
- Ficha del jugador: el entrenador solo pone DNI, nombre y email; el jugador rellena el
  resto desde "Mi ficha" (función `actualizar_mi_ficha()`, migración 012, aplicada).
- La migración 011 (aplicada) activa en la app del jugador: calendario con los días
  ocultos, RPE sin fila previa en `realiza` y el permiso "jugadores ven sus test".
- Diseño: tema oscuro en tonos de azul (sin blanco), letra Manrope, logotipo propio
  (`logo.svg` y dibujado dentro de la cabecera) e iconos Tabler (CDN, licencia MIT): se
  prefiere enseñar con iconos y gráficas pequeñas antes que con texto. Los colores están como
  variables al principio de `estilos.css`.
- Pulido visual (11/12/2026): la ficha del jugador va en tres secciones (Resumen: riesgo, perfil y
  fuertes/débiles · Rendimiento: test cruzados, fuerza-velocidad y sus test · Plan: recomendados y
  plan individual; `estado.test.seccionFicha`; en el PDF sale todo). Solo se destaca en azul la
  cifra con clase `destacada` (antes era siempre la primera). Las gráficas tienen ancho máximo
  (780 px; radar 480) para que el texto no crezca de más. Mapa de test: peor que la media en rojo
  suave (sin marrones). Semáforo de riesgo: los jugadores sin avisos salen como chips pequeños.
  Columnas secundarias con clase `solo-pc` (se esconden en el móvil). `pintarVistaTest()` numera
  cada pintado (`caja.dataset.vez`) para que las vistas que cargan datos no se pinten dos veces.
- Estilo minimalista (dic 2026): poco texto en todas las pantallas salvo Inicio del entrenador
  (que no se toca). Las explicaciones largas van detrás de un botón ⓘ (`info()` en `app.js`, o
  `data-info="id"` en `index.html`); fuera de Inicio la cabecera se encoge; las ventanas largas
  van por pasos (`irAPaso()`: nueva lesión y pretemporada) y el wellness del jugador se rellena
  pregunta a pregunta (`abrirWellnessJugador()` en `jugador.js`).

- **Base de la app (21/12/2026, antes de meter la IA)**:
  - Pretemporada de serie: estuvo oculta y se **borró** el 27/12/2026 (archivo, ventana y sección 9 de `app.js`).
  - `confirmar()` en `app.js` (`#dialogo-confirmar`): ventana propia de la app en vez de `confirm()` del navegador.
  - Test → Equipo: botón «Abrir mapa de test»; el mapa es una pantalla aparte (`estado.test.mapaAbierto`, `riesgo.js`).
  - Plantilla: el wellness «sin rellenar» también se pulsa: enseña el último rellenado y una barrita por día (14 días).
  - **Sesiones** tiene portada con dos caminos (`estado.modoSesiones`: null, 'programar' o 'registro'; `cargarSesiones()`):
    **Programar** (Hoy / Mañana / Otro día, lo que ya hay ese día, «Programar» abre el editor y las próximas 3 semanas
    con «Editar») y **Registro** (calendario del mes —sesión, test, partido o nada— y, al tocar un día, el detalle de
    siempre con el **RPE del grupo**: medio, más bajo–más alto, carga media y cuántos respondieron). La tira de la
    semana está oculta. `abrirSesionDia()` abre el Registro en ese día.
  - **Apuntar test**: se elige el **día en que se hizo**; si no hay sesión ese día, al guardar se crea («Test: …»;
    individual si solo hay un jugador, con su fila en `realiza`).
  - **Repositorio de ejercicios** (editor → «+ Añadir ejercicio»; pantalla propia `#seccion-repositorio`, no ventana; cada ejercicio es una tarjeta `tarjetaRepo()`: dibujo grande y nombre; un toque en el dibujo = animación, doble toque = añadir a la sesión, ⋯ = favoritos y ocultar): ≈250 ejercicios de serie + los test. Busca en nombre,
    etiquetas, explicación y tipo (todas las palabras: «cuádriceps», «finalización», «rueda de pases», «resistencia»…).
    Chips: Favoritos, Todos, cada tipo y Ocultos (solo ejercicios: los test NO están aquí y añadir un ejercicio nunca toca el objetivo). Estrella = favorito (salen primero); ojo = «Ocultar para mí»
    (`preferencia_tarea`).
  - Al añadir un ejercicio llega con una carga de partida (`valoresPorDefecto()` en `app.js`: series y repeticiones en
    fuerza y salto, repeticiones y distancia en sprint, minutos e intensidad en resistencia, minutos y jugadores en
    técnica-táctica, según el nombre, las etiquetas y la parte); al tocarlo en el editor se cambia.
  - Sesiones: al abrir un ejercicio, «Editar ejercicio» cambia sus datos ahí mismo (`formularioEjercicio()`, guarda solo
    su fila de `incluye_<tipo>`). En el editor de la sesión cada ejercicio enseña todos sus datos (ya no hay «Más datos»).
  - Editor: **¿Para quién?** «Toda la plantilla» (entrenamiento) o «Elegir jugadores» (se guarda como `tipo = 'individual'`
    con esos jugadores en `realiza`; solo la ven ellos; al desmarcar se borra su fila solo si no tiene RPE ni minutos).
    No cambia tablas. En Sesiones la tarjeta dice «Para Pablo, Martín…».
  - **Primera vez guiada** (`guia.js`): 7 pasos que señalan equipo, pestañas y ayuda la primera vez que entra cada
    cuenta del cuerpo técnico (en cuanto tiene equipo). Se recuerda por cuenta (`localStorage`, clave
    `futtest-guia-vista-v1:<id de usuario>`); se vuelve a ver con el botón «?» de la cabecera.
  - **Cuenta nueva sin equipo**: bienvenida (`#sin-equipos`) con dos tarjetas grandes, «Crear mi equipo» y «Unirme con un
    código»; sin indicadores ni pestañas hasta tener equipo.
  - **Imprimir sesión** (botón «Imprimir» en cada sesión de Sesiones, `imprimirSesion()` en `app.js`): hoja A4 con la
    cabecera, los test del día y, por partes, cada ejercicio con su dibujo, carga, explicación y material, y líneas para
    notas. Usa `imprimirHoja()` de `informes.js`; desde la ventana de imprimir se puede guardar en PDF.
  - **Pruebas automáticas** (`pruebas/probar.py` + `pruebas/supabase-falso.js`): abren la app en Chromium con un Supabase
    de mentira y comprueban lo importante (Inicio, Sesiones, repositorio sin test, añadir sin tocar el objetivo, buscador,
    carga de partida, ¿para quién?, editar ejercicio, guía). Se ejecutan solas en cada Pull Request
    (`.github/workflows/pruebas.yml`); en local: `python3 pruebas/probar.py`. **Antes de fusionar un Pull Request, las
    pruebas tienen que pasar**; si se añade una función importante, se añade su prueba. `.vercelignore` deja fuera de la
    web `pruebas/`, `herramientas/`, `supabase/` y `.github/`.
  - Inicio: la sesión de hoy con tarjetas grandes por parte (nombre y dibujo grandes); la pantalla crece en vez de cortar.
  - **Catálogo de serie**: `herramientas/generar_catalogo.py` genera `catalogo-serie.js` (`ESQUEMAS_GENERADOS`: pizarra de
    cada ejercicio de técnica, táctica, velocidad, cambio de dirección y resistencia; `ALIAS_ANIMACION`: fuerza y salto
    que usan la animación de uno parecido) y `supabase/semillas/catalogo_serie.sql` (solo datos, ya cargados el 21/12/2026;
    `creado_por` = null). No se editan a mano: se cambia el generador y se vuelve a ejecutar.
    **Catálogo variado (21/12/2026)**: los ejercicios se escriben uno a uno en `herramientas/catalogo_tt.py` (133 de
    técnica, táctica y juegos: iniciación, conducción y regate, pase, finalización, juego aéreo y porteros, rondos,
    posesión, juegos reducidos, táctica ofensiva y defensiva, transiciones, balón parado y calentamientos) y
    `herramientas/catalogo_fisico.py` (45 físicos nuevos, sobre todo juegos para fútbol base, y la edad de los que ya
    había). Cada uno tiene su pizarra en un mini-lenguaje (explicado al principio de `catalogo_tt.py`) y sus edades
    (prebenjamín … profesional) solo como referencia en esos archivos: la clasificación por edades se quitó de la app el
    21/12/2026 (no hay filtro y no van en `etiquetas`). En la base de datos hay ≈320 ejercicios de serie; de los 71 de
    plantilla de la primera versión se borraron 70 el 21/12/2026 (queda «Ataque 2 vs 1 con portero» porque está en una sesión). Pizarra: en `campo: 'libre'` el generador separa
    a los jugadores en las zonas pequeñas y `campo: 'medio'` también se acerca a lo dibujado.
  - **Crear cuenta**: el registro necesita que en Supabase esté activado «Allow new users to sign up» (Authentication →
    Sign In / Providers) y que la Site URL sea la de Vercel; `signUp()` manda `emailRedirectTo` = la dirección de la app.
    Si el email ya tiene cuenta, la app lo dice (Supabase devuelve el usuario sin `identities` y no manda correo).
    «¿Has olvidado la contraseña?» (`resetPasswordForEmail`) y, al volver del correo (evento `PASSWORD_RECOVERY`),
    `#dialogo-nueva-password` pide la contraseña nueva (`updateUser`).
  - **Repositorio por modalidades (21/12/2026)**: «Todos» va en secciones (`MODALIDADES_REPO`): Fuerza, Salto, Velocidad,
    Cambio de dirección, Resistencia, Técnica, Táctica y Juegos y partidos (técnica-táctica se separa por `orientacion`:
    tecnica, tactica o mixta). Los chips de cada modalidad **no filtran**: bajan hasta su sección (`irASeccionRepo()`) y
    se marca la que se está viendo al bajar. Favoritos y Ocultos sí son filtros. Los dibujos de las tarjetas se pintan al
    acercarse a la pantalla (`verTarjetaRepo`).
  - **Repositorio, menú ⋯**: «Añadir a favoritos», «Ocultar para mí» y **«Descripción»** (la explicación y el material
    del ejercicio encima del dibujo; se cierra tocándola o con ✕).
  - **Dibujos de fuerza (21/12/2026)**: todos los ejercicios de fuerza y salto tienen dibujo. 29 animaciones nuevas en
    `ANIMACIONES_EJERCICIOS` (flexiones, planchas, bird dog, dead bug, puente de glúteo, rueda abdominal, máquinas de
    cuádriceps, femoral y prensa, press de banca y militar, gemelos, tibial, Pallof, remos, polea, banda, dominadas,
    carretilla, tira y afloja, paseo del granjero…). Material nuevo de las animaciones: `balon`, `pared`, `barrafija`,
    `polea` (columna + cable hasta un punto del cuerpo), `rueda`, `banda` y `cuerda`. La miniatura quieta mira los dos
    lados del cuerpo para elegir la postura más representativa.
  - **Pizarra nueva** (`pizarra.js`): césped con franjas y viñeta, campo con áreas y medias lunas (`esquema.campo`:
    'completo', 'medio' o 'libre' —se acerca la cámara a lo dibujado—), jugadores con sombra, material nuevo (pica,
    valla, escalera, maniquí, aro, miniportería `minip`, trineo, texto con distancias) y flecha de **tiro** (roja).
    `animacionPizarra()`: cada paso dura según la distancia y la velocidad (`esquema.vel`); el balón va en orden y las
    carreras que siguen a otra van después. Velocidad, cambio de dirección y resistencia usan la pizarra (ya no el
    muñeco corriendo); fuerza y salto siguen con el futbolista animado.

- **Proponer sesión (22/12/2026, `propuesta.js`)**: pantalla propia `#seccion-propuesta` (como el repositorio; cada ejercicio con su dibujo y, al tocarlo, la animación). Se abre con el botón «Proponer sesión» en el editor de una sesión nueva (junto a
  «Una sesión anterior»). Se elige objetivo (Según los test, Fuerza, Velocidad, Cambio de dirección, Resistencia, Técnica y
  táctica, Recuperación), duración (60/75/90) y, opcional, una petición en texto. Dos capas:
  - **Motor propio** (siempre funciona): suma puntos a los ejercicios de `recomendaciones(j)` de cada jugador disponible,
    resta a los que ya entrenó sin mejorar en el retest (SWC, `exposicion()` de `plan-test.js`), no repite lo de los 3 días
    anteriores y arma calentamiento, principal y vuelta a la calma con ejercicios del repositorio (`elegirEjercicios()`) y su
    carga (`valoresPorDefecto()` o la semana 2 de `EJERCICIOS_PLAN`). **Reglas fijas** (`ajustarCarga()`): partido mañana →
    activación corta (60 %), partido en 2 días (85 %), partido ayer → recuperación (70 %), A:C medio > 1,3 / > 1,5, wellness
    mal en ≥ 30 %; los lesionados no entran. Cada ejercicio dice «Para Pablo, Iago: …».
  - **Gemini (opcional)**: función de Supabase `ia` (`supabase/functions/ia/index.ts`, desplegada el 22/12/2026, exige
    sesión iniciada). Lee el secreto `GEMINI_API_KEY` (Edge Functions → Secrets; también vale otro nombre con «gemini», como el actual «Api Gemini», o cualquier valor que empiece por «AIza»; opcional `GEMINI_MODEL`, por defecto
    `gemini-flash-latest`). Recibe la propuesta y datos **sin nombres** (J + dorsal), explica y puede cambiar hasta 3
    ejercicios **solo por candidatos del repositorio**; la app vuelve a poner la carga y las reglas. Sin llave o si falla:
    «Explicación automática». La propuesta del motor sale al instante y la revisión de la IA llega después (Gemini piensa poco, `thinkingLevel: low`; como mucho 25 s por modelo y 55 s en total en la función, 60 s en la app; si un modelo está saturado (503) o tarda, prueba el siguiente: gemini-flash-latest → gemini-flash-lite-latest → 2.5-flash → 2.5-flash-lite; si ninguno, «La IA ha tardado demasiado» o «Gemini está saturado»). Límite de usos al día por navegador (`LIMITE_IA_DIA`, `localStorage`). `accion: 'estado'` dice si hay llave.
  - No guarda nada: «Usar esta sesión» pasa los ejercicios al editor y se guarda con «Guardar». No cambia las tablas.
  - **Sesiones de calidad (22/12/2026)**: `PLANTILLAS` en `propuesta.js`, una por día de la semana (periodización
    táctica): fuerza/tensión (MD-4: activación, fuerza bilateral, unilateral, preventivo nórdico/Copenhague, salto y
    juego reducido 4 × 3′ en espacio pequeño), resistencia (MD-3: FIFA 11+, posesión 3 × 5′ en espacio medio,
    intermitente al 95 % VIFT y partido 2 × 9′ en espacio grande), velocidad (MD-2: aceleración, velocidad máxima con
    descanso completo, cambio de dirección, finalización rápida y duelos cortos), cambio de dirección, técnico-táctica
    (un tema de analítico → situación → partido), activación (MD-1, máx. 60′) y recuperación (MD+1, máx. 60′). Cada
    bloque tiene `quiere`/`evita` (palabras del nombre o etiquetas; ¡cuidado con trozos de palabra, «lateral» está en
    «unilateral»!), minutos y carga con consigna (`observaciones` en técnica-táctica). Tema táctico del día
    (`TEMAS_TACTICOS`) o el que se pida. «Según los test» elige el día por el calendario (`objetivoDelDia()`). Lo que
    necesitan los jugadores solo cuenta en la parte principal. Cada ejercicio tiene «Cambiar» y «Quitar»; lo quitado se
    recuerda (`localStorage` `futtest-rechazos:<usuario>`) y se propone menos; también suman los favoritos y lo que el
    equipo usa a menudo. Petición sin IA: «sin fuerza», «más balón»…
  - **Varios objetivos (22/12/2026)**: los chips de objetivo se pueden marcar a la vez (p. ej. Fuerza + Velocidad, Técnica y
    táctica + Saltos; «Según los test» y «Recuperación» van solos). `combinarPlantillas()` junta los bloques clave
    (`nucleo: 1, 2…` = prioridad) de cada plantilla en orden de fatiga (`ORDEN_FATIGA`: velocidad → cambio de dirección →
    saltos → fuerza → táctica → resistencia), 2 por objetivo (1 si son 3 o más), y cierra con el juego (`juego: true`).
    Plantilla nueva «Saltos» (vertical, horizontal, reactivos, a una pierna). Si sobra tiempo se añaden tareas con balón
    (no se estiran los juegos más de un 30 %).
  - **Retocar con una frase**: cuadro «Pide un cambio» bajo la explicación (`retocarPropuesta()`). Con IA, Gemini puede
    cambiar, quitar o añadir hasta 4 ejercicios (siempre del repositorio); sin IA, `retoqueLocal()` entiende «quita la
    fuerza», «más finalización», «añade un rondo», «más corta»…
  - **Proponer la semana** (sección 5 de `propuesta.js`; botón en Sesiones → Programar): días de entreno (por defecto los
    habituales de las últimas 4 semanas), día de partido (el del calendario o el marcado, solo para calcular) y duración.
    Cada día usa `objetivoDelDia()` con su MD (`contextoDelDia()`), no repite ejercicios en la semana ni el mismo objetivo
    dos días seguidos sin partido; los días con sesión o partido se respetan. «Otra para este día», «Abrir en el editor»
    (`abrirDiaEnEditor()`) y «Guardar la semana» (crea las sesiones y sus `incluye_*`). Ojo: los nombres globales de
    `propuesta.js` no pueden repetir los de `app.js` (p. ej. `pintarSemana` ya existe: aquí es `pintarSemanaPropuesta`).

- **IA apagada por defecto (27/12/2026)**: Gemini gratis casi siempre salía saturado. `iaActiva()` / `ponerIA()` en
  `propuesta.js` (`localStorage` `futtest-ia-activa`, por navegador; interruptor `#interruptor-ia` en la tarjeta «Crear con el
  motor»). Apagada: `pedirIA()` no llama a Gemini (devuelve `{ ok: false, apagada: true }`), Proponer sesión no espera
  revisión, y todo lo que tiene clase `solo-ia` se esconde (`body.ia-apagada`): «Mejorar con IA» de ejercicio, semana,
  pretemporada y readaptación, «Redactar con IA» y «Pregunta a tus datos». Lo demás sigue con el texto automático. Las
  pruebas la encienden en `abrir()` (salvo `abrir(pg, ia=False)`).
- **`ia.js` (22/12/2026)**: funciones nuevas con IA (llaman a `pedirIA(accion, datos)` de `propuesta.js`; la función `ia`
  de Supabase tiene `ACCIONES`: revisar_sesion, explicar_test, readaptacion, resumen_jugador, crear_ejercicio, informe y
  pregunta). Todas funcionan sin IA (la app calcula; la IA explica o redacta) y sin nombres.
  - **Cuándo hacer los test** (Test → Equipo, arriba): `GRUPOS_TEST` (saltos/velocidad/nórdico cada 28 días en MD-4/5;
    resistencia cada 42 en MD-3/4; 1RM cada 56). `planDeTests()`: última vez de cada test, cuándo vence, si ya está
    programado (`incluye_test` futuro) y el día recomendado (día de entreno o habitual, nunca MD-1 ni MD+1, cada grupo otro
    día). «Programar» / «Otro día» (`programarTests()`: los añade a la sesión de ese día o crea «Test: …»). «¿Por qué esos
    días?» = explicación de la IA (o automática).
  - **Por posición** (Test → Equipo): media del último resultado por posición y del equipo; la mejor, en azul.
  - **Readaptación por fases** (ahora la abre `readaptacion-motor.js`; Lesiones → «Readaptación por fases», `#dialogo-readap-ia`): la app arma 4 fases
    (`FASES_READAP`: proteger/activar → fuerza progresiva → fuerza alta y carrera → vuelta al equipo) con ejercicios del
    catálogo de readaptación de esa zona (`zonasDeEjercicio()`), con criterio para pasar de fase, y marca la que toca por
    los días de baja y el tipo (`DIAS_FASE`). La IA la ajusta a la lesión (solo ejercicios del catálogo; zona, tipo,
    mecanismo y días, sin nombre). Siempre avisa de que la revise el fisio o el médico. «Mandar esta fase» sustituye lo
    mandado en `se_prescribe` (lo ve el jugador).
  - **Resumen del jugador** (ficha → Resumen, arriba; `bloqueResumenJugador()`): párrafo automático (fuertes, débiles,
    mejoras reales y riesgo alto) o «Redactar con IA» (datos sin nombre); lo de la IA se guarda en el navegador
    (`futtest-resumen:<dni>:<última toma>`) y caduca con test nuevos. El PDF «Para él» añade la frase de ánimo para el jugador.
  - **Crear ejercicio**: ahora en `ejercicios.js` (motor, a mano y «Mejorar con IA»). De aquí queda `limpiarPizarra()`
    (solo tipos conocidos, coordenadas dentro del campo, máx. 40 elementos).
  - **Informe del mes** (Test → Equipo, abajo; `tarjetaInforme()`): de fecha a fecha, PDF con sesiones, partidos, RPE,
    carga por jugador y semana, % de wellness, lesiones nuevas, test hechos y mejoras reales (más que el SWC), con resumen,
    puntos fuertes, a mejorar y recomendaciones de la IA (acción `informe`, datos con J + dorsal) o texto automático.
  - **Pregunta a tus datos** (Test → Equipo, arriba; `tarjetaPregunta()`): pregunta libre; a la IA van los últimos test de
    cada jugador (J + dorsal), A:C, wellness de 7 días, lesiones y sesiones de 30 días (acción `pregunta`); responde con texto
    y, si hace falta, una tabla. Los códigos J se cambian por nombres solo en la pantalla. Sin IA no funciona.

- **`ejercicios.js` (27/12/2026): Repositorio en Sesiones y crear ejercicios.** Sesiones tiene una tercera tarjeta,
  «Repositorio de ejercicios» (`abrirRepositorioCatalogo()`: el mismo `#seccion-repositorio` en `modo-catalogo`, sin
  partes ni «añadir»). «Crear ejercicio» (`#dialogo-crear-ejercicio`, por pasos `CE.paso`): **con el motor** (casillas:
  tipo, formato, atacantes, defensores, comodines, porterías, largo × ancho, reglas, series, minutos, objetivo y una
  pequeña descripción; `motorTT()` escribe nombre, explicación, material y etiquetas y `pizarraMotor()` dibuja; los
  físicos con `motorFisico()` y el dibujo de uno parecido en sus etiquetas como `dibujo:<nombre>`) o **a mano**;
  después «Mejorar con IA» (acción `crear_ejercicio` con el borrador; la app limpia la pizarra) y siempre se puede
  cambiar todo antes de «Guardar». **Ejercicios privados del equipo** (opción A, sin tocar tablas): la app solo enseña
  los de serie (`creado_por` null), los tuyos y los del cuerpo técnico de tu equipo (`aplicarVisibilidad()` filtra
  `estado.catalogo`; `VIS.completo` guarda el catálogo entero para no repetir nombres, que son únicos en la base de datos).
  Técnicamente otro entrenador podría leerlos; hacerlo privado de verdad (columna de equipo + RLS) necesita migración.
  `ejercicios.js` sustituye algunas funciones de app.js y animaciones.js (`cargarCatalogo`, `abrirRepositorio`,
  `cerrarRepositorio`, `anadirDesdeRepo`, `munecoDe`, `esquemaDeEjercicio`) guardando la original y llamándola.

- **`sesion-bloques.js` (27/12/2026): sesiones por bloques.** En Proponer sesión, «Estructura»: Automática (como antes) o
  «La marco yo»: una lista de bloques (contenido + minutos, ↑ ↓ ✕, «Añadir bloque», «Cuadrar con la duración», suma
  N′ de D′), que sale ya puesta según el objetivo (`ESTRUCTURA_DEFECTO`, `estructuraPara()`). También duración a medida y
  nº de jugadores. `CONTENIDOS` = cada tipo de bloque con sus huecos en orden (p. ej. fuerza de tren inferior: bilateral,
  unilateral, nórdico, Copenhague, gemelo, core), minutos por ejercicio (30′ de fuerza ≈ 5 ejercicios) y carga según la
  fase (`FASES_CARGA`: adaptación, desarrollo, máxima, descarga; la pretemporada la cambiará). `sesionPorBloques()` usa las
  reglas fijas de `proponerSesion()` (avisos, factor, tema) y cambia los ejercicios por los de los bloques; en los juegos
  añade cuántos campos salen con los jugadores (`consignaGrupos()`). La llama `proponerSegunOpciones()` desde
  `calcularPropuesta()`. ¡Ojo con los trozos de palabra en `quiere`!: «tibial» está en «isquiotibiales».
  **Motor más fiable (27/12/2026)**: `contienePalabra()` (propuesta.js) busca palabras que EMPIEZAN palabra (ya no
  trozos sueltos), en `quiere`, `evita` y el tema; los huecos con `orientacion` solo cogen técnica-táctica de esa
  orientación (o mixta). Varios objetivos usan `BLOQUE_CLAVE` (el bloque que define cada uno: resistencia →
  intermitente, táctica → táctica + posicional…; con 3 o más, uno cada uno). Un bloque de balón de 20′ o más lleva dos
  tareas (la segunda solo si encaja). Juego reducido sin 1 vs 1; el bloque de táctica no coge partidos. Recuperación y
  activación, máx. 60′ (`SESION_CORTA`). La fecha entra en la semilla: dos días con el mismo objetivo no repiten
  ejercicios. Para revisar muchas sesiones de golpe: `estructuraPara()` + `sesionPorBloques()` en la consola.
  **Motor por usos (27/12/2026, `usos-ejercicio.js`)**: cada ejercicio físico de serie (173) tiene escrito para qué sirve
  (`USOS_DE_SERIE`: bilateral, unilateral, isquios, aductores, gemelo, core, empuje, tracción, vertical, reactivo,
  aceleración, vmax, cd_cerrado, intermitente…) y cada hueco de `CONTENIDOS` pide un `uso`. `elegirEjercicios(…, { uso })`
  elige por uso cuando el ejercicio lo tiene (`usosDe()`); si no (ejercicio nuevo sin uso), por las palabras como antes.
  Los ejercicios creados llevan su uso en las etiquetas (`uso:<código>`, oculta como `dibujo:`): lo pone el motor de
  «Crear ejercicio» (`usoDeCasillas()`, `USO_DE_FORMATO`) y se cambia con la casilla «Sirve para». Si se añade un
  ejercicio de serie nuevo, hay que añadirlo también a `USOS_DE_SERIE`. Técnica y táctica también (los 146 de serie: rondo, técnica, duelo,
  finalización, posicional, táctica, transiciones, juego reducido, partido, balón parado, porteros, calentamiento y juego).
  **Estructura automática por bloques (27/12/2026)**: `proponerSegunOpciones()` → `sesionAutomatica()`: las reglas de
  `proponerSesion()` deciden el objetivo (partido cerca, ayer partido, «Según los test») y la sesión se arma con
  `estructuraPara()` + `completarEstructura()` + `sesionPorBloques()` (usos, material y ciclo). Las `PLANTILLAS` antiguas solo
  quedan para las reglas y la idea. `tareasLimpias()` quita todos los datos internos («_…») antes de pasar al editor o guardar.
  **Material del club** (`usos-ejercicio.js`): `MATERIALES`, `materialNecesario()` (lee el texto de material: «y»/«,» = todo,
  «o» = cualquiera, paréntesis = opcional; gana la palabra más larga), `materialDisponible()` (lo usa `elegirEjercicios()`) y
  la ventana «Material del club» (botón en «Crear con el motor»; `localStorage` `futtest-material:<equipo>`; sin marcar = de todo).
  **Ciclo de 4 semanas en temporada** (`sesion-bloques.js`): `semanaDelCiclo()`, `faseDelCiclo()` (adaptación → desarrollo →
  carga máxima → descarga; descarga antes si A:C > 1,3 o wellness mal ≥ 30 %), `selectorCiclo()` en Ajustes de Proponer sesión
  y en Proponer la semana (`localStorage` `futtest-ciclo:<equipo>`). Si no se pasa `fase`, `sesionPorBloques()` usa la del
  ciclo y lo dice en un aviso. La pretemporada sigue con sus fases.
  **Sesiones modelo del microciclo estructurado (27/12/2026, `sesion-bloques.js`)**: como el FC Barcelona (Tarragó 2019,
  Pons 2020, Martín-García 2018). `TIPOS_DIA` (tensión, duración, velocidad, activación, recuperación, táctico) y
  `MODELO_DIA` (5-6 tareas largas por día; el rondo va dentro del calentamiento); `MODELO_OBJETIVO` (fuerza / tren superior /
  saltos / cambio de dirección = día de tensión con su bloque; resistencia = duración; etc.); `estructuraPara()` con un
  objetivo usa `estructuraModelo()` (velocidad máx. 75′, activación y recuperación 60′). `tipoDeDia()` (por lo pedido o por
  los días al partido) manda en las tareas con balón: `dosisTarea()` pone series × minutos y pausa (`seriesTarea()`), las
  medidas (`espacioTarea()`: m² por jugador del día —tensión 35, velocidad 60, duración 85— o la tabla del Barça para el juego
  de posición, `ESPACIOS_POSICION`; táctica = medio campo) y la regla del tema (`REGLA_TEMA`). Las tareas con balón se
  eligen primero del tema del día (`soloTema`) y con el nº de jugadores del día (`JUGADORES_DIA`, `jugadoresEntre`). Bloques
  nuevos: `balon_parado` (MD-1) y `compensatorio` (MD+1, los de < 60′). Sin preventivo en velocidad, activación y
  recuperación. Las pausas de la fuerza están en `FASES_CARGA.int`.
  Límite de IA subido a 200 usos al día por navegador (el de verdad lo pone Google). Justificación científica de todo:
  `docs/justificacion-cientifica.pdf`.

- **Proponer la semana con focos (27/12/2026, `propuesta.js` sección 5)**: además de días y partido, «Enfoque de la semana»
  (Equilibrada / Más físico / Más táctico), «Qué toca cada día» (`FOCOS_DIA`: un selector por día; Automático o fuerza,
  fuerza tren superior, fuerza + velocidad, velocidad, cambio de dirección, saltos, resistencia, táctica, táctica + saltos,
  recuperación, activación) y una pequeña descripción que el motor entiende (`focosDeTexto()`: «lunes fuerza tren inferior,
  miércoles velocidad», «día 1 fuerza…»). Cada día se hace con `sesionPorBloques()` (`propuestaDelDia()`): los días
  automáticos se reparten con `REPARTO_SEMANA` según cuántos días de trabajo hay (2-6), quitando lo que ya eligió el
  entrenador, con la velocidad el día más cercano al partido y nunca fuerza ni resistencia dos días antes; el día después del
  partido es recuperación y el día antes activación (arreglado: el martes tras el domingo ya no es recuperación).
  `completarEstructura()` = mínimos: todo día de trabajo sin fuerza de piernas lleva fuerza preventiva (nórdico y
  Copenhague). En cada día: cambiar el foco, «Otra para este día», «Mejorar con IA» (`revisarConIA()`), «Abrir en el editor»
  y «Quitar».
  **Varios objetivos por día (27/12/2026)**: en «Qué toca cada día» y en la tarjeta de cada día (también en la pretemporada)
  son chips (`selectorObjetivosDia()`, `OBJETIVOS_DIA`): hasta 3 a la vez (`MAX_OBJETIVOS_DIA`), p. ej. saltos + tren
  superior + táctica; recuperación y activación van solas. Se guardan unidos con «+» en orden de fatiga (`unirFocos()`;
  `nombreFoco()` da el nombre). El texto se corta por días, no por comas («martes saltos, tren superior y táctica» = un día).
  Un día elegido con varios objetivos quita del reparto automático todo lo que ya cubre.

- **`pretemporada-motor.js` (27/12/2026): Crear pretemporada con el motor** (Sesiones → Programar → «Crear pretemporada»;
  misma pantalla `#seccion-propuesta`, `pr.modo = 'pretemporada'`, contenedor `#propuesta-pretemporada`). Se ponen inicio y
  fin (máx. 12 semanas), días de entreno, partidos (fecha + rival: ese día no hay entreno pero cuenta en el calendario),
  duración, test (por defecto CMJ, sprint 10 y 30 m, 505, nórdico y 30-15 IFT), enfoque y qué se quiere trabajar.
  `fasesPretemporada(n)`: adaptación → desarrollo/carga máxima → descarga (la última); la carga de cada fase sale de
  `FASES_CARGA` y los minutos de `FACTOR_FASE`. `testsDeLaSemana()`: semana 1 y última = batería completa (neuromusculares un
  día y resistencia otro, siempre en días de trabajo, nunca MD-1/MD+1); a mitad (semana n/2 si hay 4 o más) retest corto CMJ +
  sprint 10 m dentro de una sesión normal. Los días de batería completa no cuentan para el reparto (`REPARTO_SEMANA`), así la
  semana sigue teniendo fuerza. Día de test = calentamiento + test + técnica corta + calma. Todo se ve semana a semana y cada
  día se cambia (foco, «Otra», «Mejorar con IA», «Abrir en el editor», «Quitar»); «Guardar la pretemporada» crea partidos,
  sesiones, sus `incluye_*` y sus `incluye_test`.

- **`readaptacion-motor.js` (27/12/2026): readaptación motor → IA → editar** (Lesiones → tarjeta del lesionado →
  «Readaptación por fases»; sustituye a `abrirReadaptacionIA()` de ia.js, misma ventana `#dialogo-readap-ia`). Dos caminos:
  **con el motor** (casillas: zona, lado, tipo, gravedad —leve ×0,7, moderada ×1, grave ×1,6 sobre `DIAS_FASE`—, días de
  baja, días por semana y una pequeña descripción; `planReadaptacionMotor()` usa `planReadaptacionApp()`, completa cada
  fase hasta 3 ejercicios de la zona o generales y pone la dosis de cada fase `DOSIS_FASE`) o **a mano** (4 fases vacías con
  su criterio). Después todo se cambia: explicación, objetivo y criterio de cada fase, series y repeticiones, quitar y
  «+ Añadir ejercicio» (los de la zona con ★) y qué fase toca; «Mejorar con IA» manda el borrador (acción `readaptacion`,
  sin nombre; solo ejercicios del catálogo, series ≤ 6) y se puede volver a cambiar. «Mandar esta fase» = `mandarFase()`.
  **Fases escritas (27/12/2026)**: cada ejercicio de `CATALOGO_READAPTACION` lleva `fases` (1-4, `fasesDeEjercicio()`); el
  motor ya no adivina la fase por el nombre (solo con ejercicios creados a mano) y rellena con los de la zona de esa fase o
  de la vecina. 23 ejercicios nuevos (53 en total), sobre todo de las fases 3 y 4: trote, progresión de sprint,
  aceleraciones y frenadas, cambios de dirección a 45° y a 90-180°, saltos a dos piernas y a una, conducción, pases y
  golpeo progresivos, flexor de cadera, aducción, slider de isquios, sentadilla española, tibial, plancha lateral,
  flexiones contra la pared, remo con goma, muñeca, cervical y «Entrenar con el grupo sin contacto». Cargados en la base
  de datos el 27/12/2026 como de serie (`creado_por` null).

- **App simplificada (27/12/2026)**: lo de cada día a la vista y lo demás plegado (nada se ha quitado):
  - Sesiones → Programar: una sola tarjeta **«Crear con el motor»** (`#crear-motor`) con Sesión (abre el editor del día
    elegido y encima «Proponer sesión»), Semana y Pretemporada.
  - Proponer sesión: a la vista solo objetivo y duración; otra duración, jugadores, estructura y descripción en
    **«Ajustes»** (`#propuesta-ajustes`, se abre solo si ya se usa alguno).
  - Test → Equipo: a la vista «Cuándo hacer los test», el semáforo y los datos raros (si hay); mapa, por posición,
    pregunta a tus datos, informe del mes y fuentes en **«Más análisis»** (`#mas-analisis`, `estado.test.masAnalisis`).
  - Ficha del jugador → Rendimiento: «Sus test» a la vista; test cruzados y fuerza-velocidad en «Más análisis»
    (`estado.test.masFicha`). En el PDF técnico sale todo.
  - Lesiones: un solo botón «Readaptación por fases» (ver `lesiones.js`).
  - Borrado el código que no se usaba: pretemporada de serie (que además repetía el id `boton-crear-pretemporada`) y
    la ventana de wellness del equipo.

- **Pantallas más simples (02/01/2027)** (manda sobre lo anterior; todas las funciones siguen, pero plegadas). Inicio y la app del jugador no se tocaron.
  - Piezas comunes en app.js: `plegable(titulo, icono, ...contenido)` y `menuMas(contenido, etiqueta, ...botones)`. Regla: a la vista, lo de cada día; lo demás, ahí dentro.
  - Plantilla: papeleras solo con «Quitar un jugador» (`verPapeleras()`); la leyenda de iconos va en la ⓘ; en móvil, el ✓ de disponible no sale.
  - Editor: hora, duración, objetivo y ejercicios primero; «Jugadores y test» (`#mas-sesion`) plegado, con resumen, y se abre solo si hay jugadores elegidos o test.
  - Programar: al elegir cómo, se esconden las próximas semanas. Registro: sin flechas de día (está el calendario); Duplicar e Imprimir en «⋯».
  - Test: el interruptor «Los jugadores ven sus test» está en la portada; cada grupo de «Cuándo hacer los test» se pliega si está al día; «Por test» enseña solo
    los que tienen resultados (los demás en «Otros test»); dentro de un test o del mapa hay una sola cabecera (`.dentro`); los PDF, en un solo botón;
    «Fuertes y débiles» plegado bajo el perfil (en el PDF sale todo).

- **Más fácil de manejar (30/12/2026)** (manda sobre lo que digan los apartados anteriores; no se ha quitado ninguna función):
  - Repositorio: cada tarjeta tiene su botón **«+ Añadir»** (pasa a «✓ Añadido»); ya no hay doble toque. Un toque en el dibujo =
    animación. En el catálogo (sin sesión abierta) el botón no sale.
  - Sesiones → Programar: **un solo botón «Programar»** y después «¿Cómo la preparas?» en la misma pantalla (`#crear-motor`,
    `verComoProgramar()`): La hago yo / Propónmela / Copiar otra, y debajo Semana entera y Pretemporada; material e IA en
    «Ajustes». Desde Inicio y el Registro se llega al mismo sitio con el día puesto (`programarDia()`; un día pasado abre el
    editor). El editor no vuelve a preguntar «Empezar desde» (`yaElegido`).
  - Test: portada con **«Apuntar»** y **«Ver resultados»** (`estado.verResultados`, `#test-portada` / `#test-resultados`) y
    «Cuándo hacer los test» debajo (ya no está en Equipo). Dentro de un test, a la vista solo `ACCESOS_BASICOS`; el resto en «Más análisis».
  - **Palabras normales** en pantalla: `nivelCarga()` (baja, normal, alta, muy alta) en vez del número A:C, `faltaPartido()` en vez de
    «MD-2», «fuerza al arrancar» en vez de F0… El término técnico va en la ⓘ. En la intensidad de un ejercicio se sigue escribiendo «% VIFT».

- **Instalable y sin internet (22/12/2026)**: `manifest.webmanifest` + iconos en `iconos/` (hechos desde `logo.svg`) y
  `sw.js` (service worker, solo en https: copia de la app —red primero—, librerías de CDN y lecturas de Supabase para
  ver lo último sin red; esto último se borra al cerrar sesión). Si se añade un archivo .js a la página, añadirlo
  también a `APP` en `sw.js` y subir `VERSION`. Botón «Instalar» en la cabecera (Android lo instala; en iPhone explica
  Safari → Compartir → Añadir a pantalla de inicio). `sin-internet.js`: sin conexión, el wellness, el RPE y los
  resultados de test se guardan en una cola (`localStorage` `futtest-cola`, `guardarOEncolar()` / `encolar()`) y se
  mandan solos al volver internet o al entrar con la cuenta; abajo sale «Sin internet · N cambios por enviar».

### Conexión a Supabase

Proyecto de Supabase: **fut-test** (región París, `eu-west-3`, plan gratuito).
Estos dos valores son públicos por diseño y pueden ir en el código de la página:

- **Project URL:** `https://zvgqkhwbwewmsgueramu.supabase.co`
- **Publishable key:** `sb_publishable_gveFQF3Uw3biwSR5XVy-oA_lyjIsjJd`

```js
// El cliente se llama "db" porque el nombre "supabase" ya lo usa la librería
const db = window.supabase.createClient(
  'https://zvgqkhwbwewmsgueramu.supabase.co',
  'sb_publishable_gveFQF3Uw3biwSR5XVy-oA_lyjIsjJd'
);
```

La **secret key** NO se apunta aquí ni en ningún otro sitio del repositorio.

- **Supabase despierto** (17/12/2026): el plan gratuito pausa el proyecto tras 7 días sin
  actividad (al entrar sale un error 526 hasta que arranca). La tarea de GitHub
  `.github/workflows/mantener-supabase-despierto.yml` hace cada 3 días una consulta de solo
  lectura a `test` con la publishable key. No cambia tablas. Se lanza a mano en Actions → «Run workflow».
- Las migraciones SQL están en `supabase/migraciones/` y se numeran en orden
  (`000_...`, `001_...`, `002_...`). Una migración ya aplicada no se edita: los
  cambios van en una migración nueva.
  Estado (todas aplicadas en Supabase):
  - 000 a 004: aplicadas el 16/11/2026 con aprobación del grupo.
  - 008 (fecha de nacimiento): aplicada el 17/11/2026 sin aprobación previa; el archivo se añadió después.
  - 005 y 006 (lesion, bienestar): aplicadas el 18/11/2026 sin aprobación previa; aprobadas por el grupo el 02/12/2026.
  - 007 (permisos de lesion y bienestar) y 009 (equipos, cuerpo técnico y readaptación):
    aprobadas por el grupo y aplicadas el 02/12/2026.
  - 010 (seguridad por equipos): aprobada por el grupo y aplicada el 02/12/2026.
  - 011 (acceso de jugadores: `equipo.jugadores_ven_test`, función `calendario_jugador()`
    y política "jugador apunta su rpe" en `realiza`): aprobada por el grupo y aplicada el 03/12/2026.
  - 012 (ficha del jugador: función `actualizar_mi_ficha()`, solo cambia fecha de nacimiento,
    dorsal, posición, pierna, altura y peso de su propia ficha): aprobada por el grupo y
    aplicada el 04/12/2026.
  - 013 (`sesion.hora`, opcional) y 014 (tablas de táctica y de técnica por separado): aprobadas
    por Alejandro y aplicadas el 05/12/2026.
  - 015 (una sola tabla de técnica y táctica con pizarra: `tarea_tecnico_tactica` e
    `incluye_tecnico_tactica`; borra las tablas de la 014): aprobada por Alejandro y aplicada el
    05/12/2026.
  - 016 (`orden` y `parte` en las seis `incluye_*`; `en_casa`, `goles_favor` y `goles_contra` en
    `sesion`): aprobada por Alejandro y aplicada el 07/12/2026.
  - 017 (`equipo.codigo` + `unirse_equipo()` y `nuevo_codigo_equipo()`; `etiquetas` y `creado_por`
    en `tarea_*` y `test` —solo el dueño borra; los de serie no tienen dueño—; tabla
    `preferencia_tarea` con favoritos y ocultos de cada persona): aprobada por Alejandro y
    aplicada el 21/12/2026.
  - 018 (`incluye_test`: los test programados en cada sesión, N:M sesión–test, con `orden`; mismos permisos
    que las demás `incluye_*`; se rellenó con los test escritos tras «Test:» en los objetivos y con los que ya
    tenían resultados): aprobada por Alejandro y aplicada el 21/12/2026.

## Modelo de datos (resumen)

El modelo E-R está en `docs/modelo-er.json` (se abre con el Editor E-R del grupo).
`modelo-er-v2.json` (en la raíz) es una copia exacta de ese archivo (actualizada el 10/12/2026;
antes tenía una propuesta del 02/12 que no se aplicó). Si cambia el modelo, se cambian los dos.
`docs/modelo-er.png` es el diagrama antiguo. Este resumen describe la base de datos
tal y como está en Supabase (hasta la migración 018). Todos los nombres van en español, en
minúsculas y sin tildes.

| Tabla | Clave primaria | Qué guarda |
|---|---|---|
| `equipo` | `id_equipo` | Equipos: nombre, categoría, temporada ("2026/27"), si los jugadores ven sus test y código para unirse (6 caracteres) |
| `cuerpo_tecnico` | `id_usuario` | Personas del cuerpo técnico con cuenta (mismo id que en Supabase Auth): nombre y email |
| `dirige` | `id_usuario` + `id_equipo` | Qué personas llevan cada equipo y con qué rol (entrenador, preparador_fisico, fisioterapeuta, otro) (N:M) |
| `jugador` | `dni` | Datos del jugador: equipo, nombre, email, fecha de nacimiento, dorsal, altura, peso, posición, pierna dominante |
| `test` | `nombre_test` | Catálogo de test: categoría, objetivo, explicación, material y si más es mejor |
| `sesion` | `id_sesion` | Sesiones de un equipo: fecha, hora (opcional), duración, objetivo (en un partido, el rival), tipo (entrenamiento, partido o individual), si la ven los jugadores y, en partidos, casa/fuera y goles |
| `resultado` | `dni` + `nombre_test` + `id_sesion` + `parametro` + `lado` | Resultado de un jugador en un test, dentro de una sesión (valor, unidad de medida y lado) |
| `realiza` | `id_sesion` + `dni` | Qué jugadores hacen cada sesión, su RPE y sus minutos (carga = RPE × minutos) (N:M jugador–sesión) |
| `tarea_resistencia`, `tarea_fuerza`, `tarea_salto`, `tarea_cambio_direccion`, `tarea_sprint` | `nombre_tarea` | Catálogos de tareas físicas por tipo |
| `tarea_tecnico_tactica` | `nombre_tarea` | Catálogo de técnica y táctica: orientación (técnica, táctica o mixta), explicación, material, vídeo y esquema (pizarra en JSON) |
| `incluye_resistencia`, `incluye_fuerza`, `incluye_salto`, `incluye_cambio_direccion`, `incluye_sprint`, `incluye_tecnico_tactica` | `id_sesion` + `nombre_tarea` | Qué tareas tiene cada sesión, con qué carga, en qué orden y en qué parte (calentamiento, principal o vuelta a la calma) (N:M sesión–tarea). Técnica-táctica: minutos, series, repeticiones, jugadores, espacio, contenido y observaciones |
| `incluye_test` | `id_sesion` + `nombre_test` | Qué test se hacen en cada sesión y en qué orden (N:M sesión–test, migración 018) |
| `lesion` | `id` | Lesiones de cada jugador: fechas de lesión y alta, zona, lado, tipo, mecanismo, contexto y si es recaída |
| `bienestar` | `dni` + `fecha` | Wellness que el jugador rellena cada mañana (sueño, fatiga, dolor muscular y estrés de 1 a 7, y horas de sueño) |
| `tarea_readaptacion` | `nombre_tarea` | Catálogo de ejercicios de readaptación |
| `preferencia_tarea` | `id_usuario` + `tipo` + `nombre_tarea` | Favoritos y ocultos («Ocultar para mí») de cada persona del cuerpo técnico, en cualquier catálogo (tipo = resistencia, fuerza, salto, cambio_direccion, sprint, tecnico_tactica, readaptacion o test) |
| `se_prescribe` | `id_lesion` + `nombre_tarea` | Ejercicios de readaptación mandados para una lesión: series, repeticiones y si el jugador los ve (N:M lesión–tarea) |

Relaciones:
- Un equipo tiene muchos jugadores; cada jugador está en un solo equipo ("juega en").
- Cuerpo técnico y equipo: N:M a través de `dirige`.
- Cada sesión es de un equipo ("entrena"); puede haber varias sesiones el mismo día.
- Un jugador tiene muchos resultados; un test tiene muchos resultados; una sesión tiene muchos resultados.
- Jugador y sesión: N:M a través de `realiza`.
- Sesión y cada tipo de tarea: N:M a través de su tabla `incluye_*`.
- Sesión y test: N:M a través de `incluye_test` (los test programados ese día).
- Un jugador puede tener muchas lesiones ("sufre"); cada lesión es de un jugador.
- Un jugador rellena muchos cuestionarios de bienestar ("rellena"), uno por día.
- Lesión y tarea de readaptación: N:M a través de `se_prescribe` (la readaptación es solo para lesionados).

Reglas de la app que no están en las tablas:
- **Sesión individual** (tareas distintas para un jugador no lesionado): una sesión con
  `tipo = 'individual'`, sus tareas en los `incluye_*` y en `realiza` solo ese jugador.
  Las sesiones individuales solo las ve quien aparece en `realiza`.
- **Pretemporada de serie**: sesiones de ejemplo que la app carga y el entrenador copia y modifica.
- **Aviso de wellness**: la app compara qué jugadores del equipo no tienen fila en `bienestar` hoy.
- **Cuentas** (registro libre desde el 21/12/2026): cualquiera se crea la cuenta en la pantalla
  de entrada (cuerpo técnico o jugador). La primera vez que alguien del cuerpo técnico entra, la
  app le pide su nombre y crea su fila en `cuerpo_tecnico`; después «Crear equipo» (función
  `crear_equipo()`, migración 010) o «Unirme con código» (`unirse_equipo()`, migración 017: entra
  en `dirige` con los mismos permisos que quien creó el equipo). El código se ve, copia y cambia
  con el botón «Código» junto al selector de equipo (ahí sale también quién lleva el equipo).
- **Catálogos y registro abierto**: todo el cuerpo técnico ve, crea y cambia ejercicios y test,
  pero solo borra los que creó él (`creado_por`). Para quitarse uno de la vista: «Ocultar para mí»
  (`preferencia_tarea.oculta`). Los test de una sesión están en `incluye_test` (migración 018): en el editor,
  bloque «Test de esta sesión»; al apuntar resultados de un test en una sesión se añade solo; el retest del plan y
  «Duplicar» también los guardan. `estado.testsProgramados` (id_sesion → test) se carga al elegir equipo
  (`cargarTestsProgramados()` en `test.js`). El objetivo ya no se usa para esto: solo si la tabla no se pudiera
  leer, se miran los test escritos tras «Test:» (lo antiguo).
- **Jugadores con cuenta**: un jugador entra con una cuenta cuyo email coincide con
  `jugador.email`. Así es como Supabase sabe qué jugador es.
- **Quién ve qué (migración 010)**: el cuerpo técnico ve y gestiona solo los equipos que
  lleva; el jugador ve sus propios datos, las sesiones visibles de su equipo (las
  individuales solo si son suyas) y la readaptación marcada como visible, y puede
  rellenar su wellness y su RPE. Los catálogos (test y tareas) los ve cualquiera con
  sesión, pero solo los cambia el cuerpo técnico. Las funciones de ayuda de las reglas
  están en el esquema `privado`.

Notación del diagrama (Canva): participación obligatoria = punto dentro de la entidad;
opcional = punto fuera. Clave primaria subrayada, clave ajena en rojo.

## Reglas para Claude

1. **Explica cada cambio pensando en principiantes**: qué has cambiado, por qué y cómo
   comprobarlo. Evita la jerga, y si usas un término técnico, explícalo en una frase.
2. **No cambies tablas sin aprobación del grupo.** Esto incluye crear, borrar o
   modificar tablas, columnas, claves, políticas RLS y aplicar migraciones en
   Supabase. Primero se propone el SQL, el grupo lo revisa y, cuando lo aprueba, se aplica.
3. **No uses nunca la secret key de Supabase** (ni la antigua `service_role`): ni en el
   código, ni en el repositorio, ni en comandos. En la página solo se usa la
   **publishable key** (o la antigua `anon`), que es pública por diseño; la seguridad
   de los datos depende de las políticas RLS.
4. Trabaja siempre en una rama nueva y propone los cambios con un Pull Request; no
   hagas commits directamente en `main`.
5. **Cambios de la página (HTML, CSS, JavaScript, documentos): todo el proceso lo hace
   Claude** (decidido por Alejandro el 02/12/2026). Crea la rama, sube los cambios, abre
   el Pull Request, espera a que la vista previa de Vercel termine bien y lo fusiona en
   `main` sin esperar aprobación. Después comprueba que Vercel ha publicado la versión
   nueva. Esto **no** cambia la regla 2: cualquier cambio en las tablas de Supabase sigue
   necesitando la aprobación del grupo antes de aplicarse.
