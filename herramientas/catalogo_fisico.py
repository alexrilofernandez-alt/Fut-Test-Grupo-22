# -*- coding: utf-8 -*-
"""
catalogo_fisico.py · Fut-Test (Grupo 22)
Ejercicios físicos NUEVOS (21/12/2026), sobre todo para fútbol base, y edades de los que ya había.

F(tipo, nombre, edades, etiquetas, explicación, material, pizarra o alias)
  · tipo: sprint, cambio_direccion, resistencia (con pizarra, mismo mini-lenguaje que catalogo_tt.py)
          fuerza, salto (con el nombre del ejercicio cuya animación usa, o None)
Criterios: modelo de desarrollo físico juvenil (Lloyd y Oliver 2012; NSCA 2016): en la infancia,
coordinación, juego y fuerza con el propio peso; la carga externa llega con la técnica dominada.
"""

FISICO = []

def F(tipo, nombre, edades, etiquetas, explicacion, material, dibujo):
    FISICO.append(dict(tipo=tipo, nombre=nombre, edades=edades, etiquetas=etiquetas,
                       explicacion=explicacion, material=material, dibujo=dibujo))

# ----------------------------- VELOCIDAD -----------------------------
F('sprint', 'Relevos de velocidad', 'P-I', ['juego', 'velocidad', 'relevos', 'competición'],
  'Equipos de 4 en fila: sprint hasta el cono, vuelta y choque de manos con el siguiente. Gana el equipo que termina antes.',
  'Conos', '@libre;k:20,24;k:20,40;k:60,24;k:60,40;a1:17,24;a2:11,24;a3:5,24;b1:17,40;b2:11,40;b3:5,40;ca:18,24>59,24;ca:59,25>21,26;ca:18,40>59,40;T:40,52,Ida y vuelta · relevo;vel=8')
F('sprint', 'El pañuelo', 'P-A', ['juego', 'velocidad', 'reacción', 'competición'],
  'Dos equipos numerados a 15 m del pañuelo. Al oír su número, sale uno de cada equipo: quien coge el pañuelo y vuelve a su casa sin que le toquen, gana.',
  'Pañuelo o peto', '@libre;a1:20,26;a2:20,32;a3:20,38;b1:80,26;b2:80,32;b3:80,38;c:50,20;o:50,32;ca:20,32>48,32;ca:80,32>52,32;T:50,46,¡Número 2!;vel=9')
F('sprint', 'Carrera de colores', 'P-A', ['juego', 'velocidad', 'reacción', 'decisión'],
  'Cuatro conos de colores a 10 m. El entrenador dice un color y todos sprintan a tocarlo y vuelven. Variante: dos colores seguidos.',
  'Conos de colores', '@libre;k:50,14;k:70,32;k:50,50;k:30,32;a1:50,30;a2:45,35;a3:55,35;ca:50,30>67,31;ca:45,35>32,33;ca:55,35>51,47;T:50,58,¡Rojo!;vel=8')
F('sprint', 'Técnica de carrera (skipping A y B)', 'B-R', ['técnica de carrera', 'skipping', 'calentamiento', 'coordinación'],
  'Skipping A (rodilla alta), skipping B (rodilla alta y extensión) y talones, 15 m cada uno con vuelta andando. Brazos a 90° y tronco alto.',
  'Conos', '@libre;k:20,20;k:50,20;k:20,32;k:50,32;k:20,44;k:50,44;a1:18,20;a2:18,32;a3:18,44;ca:18,20>50,20;ca:18,32>50,32;ca:18,44>50,44;T:34,15,Skipping A;T:34,27,Skipping B;T:34,39,Talones;vel=4')
F('sprint', 'Sprint con conducción 20 m', 'B-R', ['velocidad', 'conducción', 'con balón'],
  'Sprint de 20 m conduciendo el balón con toques largos, y frenada parando el balón con la suela en la línea.',
  'Conos y balones', '@libre;k:20,26;k:20,38;k:60,26;k:60,38;a1:18,32;o:20,32;co:20,32>60,32;T:40,44,20 m;vel=8')
F('sprint', 'Sprint resistido con goma por parejas', 'C-R', ['aceleración', 'fuerza', 'resistido', 'parejas'],
  'Un compañero sujeta una goma desde atrás y frena un poco al que esprinta 10-15 m; luego se suelta y acaba libre.',
  'Gomas elásticas y conos', '@libre;k:20,28;k:20,36;k:45,28;k:45,36;k:65,28;k:65,36;a1:22,32;b1:16,32;ca:22,32>45,32;ca:45,32>66,32;ca:16,32>36,33;T:33,42,con goma;T:55,42,libre;vel=8')
F('sprint', 'Salida en bajada de cadera (drop step)', 'I-R', ['aceleración', 'giro', 'reacción', 'defensa'],
  'De pie de cara al entrenador, giro de cadera hacia el lado que señala y sprint de 10 m en esa dirección, como al perseguir un balón a la espalda.',
  'Conos', '@libre;c:50,14;a1:50,32;k:30,32;k:70,32;ca:50,32>32,32;T:50,44,Giro y sprint 10 m;vel=9')
F('sprint', 'Persecución con salida de espaldas', 'A-R', ['velocidad', 'reacción', 'competición'],
  'Dos jugadores de espaldas a 2 m. A la señal, el de detrás persigue al de delante, que huye hasta la línea a 20 m.',
  'Conos', '@libre;k:30,24;k:30,40;k:75,24;k:75,40;a1:34,32;b1:28,32;ca:34,32>76,32;ca:28,32>70,33;vel=9')
F('sprint', 'Sprint de 30 m con salida de pie', 'C-R', ['velocidad máxima', 'aceleración', 'sprint'],
  'Salida de pie a 3 apoyos y sprint de 30 m. Medir los tiempos si se puede. 4-5 repeticiones con 2-3 min de pausa.',
  'Conos (o fotocélulas)', '@libre;k:15,26;k:15,38;k:45,26;k:45,38;k:75,26;k:75,38;a1:13,30;a2:8,36;ca:13,30>76,30;T:45,46,30 m;vel=10')

# ------------------------- CAMBIO DE DIRECCIÓN -------------------------
F('cambio_direccion', 'Laberinto de conos', 'P-B', ['juego', 'agilidad', 'coordinación', 'iniciación'],
  'Muchos conos repartidos: correr entre ellos sin tocar ninguno, imitando un animal (rana, cangrejo, gato) que dice el entrenador.',
  'Muchos conos', '@libre;z:35,20,30,24;k:40,25;k:48,28;k:56,24;k:44,35;k:52,38;k:60,33;k:40,40;a1:37,22;ca:37,22>46,31;ca:46,31>54,30;ca:54,30>58,40;vel=6')
F('cambio_direccion', 'Circuito de obstáculos', 'P-A', ['juego', 'coordinación', 'agilidad', 'iniciación'],
  'Aros para saltar, vallas bajas, slalom de picas y un túnel o banco. Tres vueltas cronometradas por equipos.',
  'Aros, vallas bajas, picas y conos', '@libre;r:20,32;r:26,32;r:32,32;v:42,32;v:48,32;i:58,28;i:64,36;i:70,28;i:76,36;k:86,32;a1:14,32;ca:14,32>34,32;ca:34,32>52,32;ca:52,32>58,32;ca:58,32>64,32;ca:64,32>70,32;ca:70,32>86,32;vel=6')
F('cambio_direccion', 'Pilla la cola en la línea', 'B-C', ['juego', 'agilidad', 'reacción', '1 vs 1'],
  'Por parejas a cada lado de una línea de 10 m: uno se mueve a izquierda y derecha y el otro le sigue para no despegarse. A la señal, sprint al cono.',
  'Conos', '@libre;k:35,32;k:65,32;a1:45,28;b1:45,36;ca:45,28>58,28;ca:45,36>57,36;T:50,44,Sigue a tu pareja;vel=7')
F('cambio_direccion', 'Cuadrado a 90°', 'I-R', ['agilidad', 'frenada', 'corte 90'],
  'Sprint de 5 m y corte a 90° con el pie exterior en cada esquina del cuadrado. Cambiar el sentido cada repetición.',
  'Conos', '@libre;k:40,24;k:60,24;k:60,40;k:40,40;a1:38,40;ca:38,40>40,25;ca:40,25>59,24;ca:59,24>60,39;ca:60,39>41,40;vel=8')
F('cambio_direccion', 'Desplazamiento defensivo y sprint', 'I-R', ['defensa', 'lateral', 'agilidad', 'frenada'],
  'Desplazamiento lateral de 5 m con postura de defensa, frenada, retroceso de 3 m y sprint de 10 m hacia delante.',
  'Conos', '@libre;k:40,30;k:52,30;k:52,38;k:52,54;a1:40,30;ca:40,30>52,30;ca:52,30>52,38;ca:52,38>52,22;T:46,26,lateral;vel=7')
F('cambio_direccion', 'Agilidad reactiva con luces o colores', 'A-R', ['agilidad reactiva', 'reacción', 'decisión'],
  'El entrenador levanta un cono de color y el jugador corre a la puerta de ese color. Mejora leer y reaccionar, como en el juego.',
  'Conos de colores', '@libre;c:50,14;a1:50,34;k:30,44;k:34,44;k:66,44;k:70,44;k:30,24;k:34,24;k:66,24;k:70,24;ca:50,34>66,26;vel=9')
F('cambio_direccion', 'Arrowhead (punta de flecha)', 'C-R', ['agilidad', 'test', 'corte 45'],
  'Sprint de 10 m al cono central, corte a 45° hacia el cono lateral, rodear el de arriba y volver al inicio.',
  'Conos', '@libre;k:30,28;k:30,36;k:50,32;k:60,22;k:70,32;a1:28,32;ca:28,32>50,32;ca:50,32>60,23;ca:60,23>70,31;ca:70,31>31,33;vel=8')
F('cambio_direccion', 'Aros de colores', 'P-B', ['juego', 'coordinación', 'apoyos', 'iniciación'],
  'Aros en el suelo: pisar solo los del color que se diga, a una o dos piernas, y salir corriendo al terminar.',
  'Aros de colores', '@libre;r:35,26;r:41,36;r:47,26;r:53,36;r:59,26;r:65,36;a1:30,32;ca:30,32>35,26;ca:35,26>41,36;ca:41,36>47,26;ca:47,26>53,36;ca:53,36>59,26;ca:59,26>70,32;vel=5')
F('cambio_direccion', '1 vs 1 de agilidad hasta la puerta', 'A-R', ['agilidad', '1 vs 1', 'regate sin balón'],
  'El atacante intenta cruzar una de dos puertas de conos sin que el defensor, enfrente, le toque. Rápido y muy competitivo.',
  'Conos', '@libre;k:35,22;k:35,28;k:35,36;k:35,42;a1:60,32;b1:42,32;ca:60,32>36,25;ca:42,32>38,27;vel=9')

# ----------------------------- RESISTENCIA -----------------------------
F('resistencia', 'Pilla-pilla de cadena', 'P-A', ['juego', 'resistencia', 'aeróbico', 'iniciación'],
  'Uno la queda; a quien pilla se le da la mano y forman una cadena que sigue pillando. Termina cuando todos están en la cadena.',
  'Conos · 25 × 25 m', '@libre;z:37,19,26,26;b1:48,30;b2:50,31;a1:42,24;a2:57,25;a3:44,40;a4:58,40;ca:50,31>56,26;ca:42,24>40,30;ca:57,25>60,31;vel=6')
F('resistencia', 'Relevos con balón', 'P-A', ['juego', 'resistencia', 'conducción', 'relevos'],
  'Equipos en fila: conducir hasta el cono, rodearlo y volver para dejar el balón al siguiente. 4-6 rondas seguidas.',
  'Conos y balones', '@libre;k:60,24;k:60,40;a1:20,24;o:22,24;a2:13,24;b1:20,40;o:22,40;b2:13,40;co:22,24>58,24;co:58,25>23,26;co:22,40>58,40;vel=6')
F('resistencia', 'Circuito aeróbico de habilidades', 'B-I', ['resistencia', 'circuito', 'coordinación', 'con balón'],
  'Estaciones seguidas sin parar: conducción, saltos en aros, pase a la pared y slalom. 3 min de trabajo y 1 min de descanso.',
  'Conos, aros, picas y balones', '@libre;k:20,16;k:40,16;r:60,16;r:66,16;i:80,28;i:80,36;i:80,44;z:44,46,2,10;a1:18,16;o:20,17;co:20,17>40,16;ca:40,16>70,16;ca:70,16>80,40;pa:72,50>46,50;vel=5')
F('resistencia', 'Intermitente 10-10', 'C-R', ['resistencia', 'intermitente', 'HIIT', 'VIFT'],
  '10 s de carrera al 100-110 % de la VIFT y 10 s de pausa. 2-3 bloques de 5 min. Muy útil en pretemporada.',
  'Conos (metros según la VIFT)', '@libre;k:20,26;k:20,38;k:50,26;k:50,38;a1:18,30;a2:18,34;ca:18,30>50,30;ca:18,34>50,34;T:35,44,10 s · 10 s;vel=6')
F('resistencia', 'Fartlek con balón', 'I-R', ['resistencia', 'fartlek', 'con balón', 'cambio de ritmo'],
  'Por parejas alrededor del campo: pases mientras trotan y, en cada banda, uno conduce rápido y el otro le acompaña.',
  'Balones', '@completo;a1:20,8;a2:24,14;o:22,9;pa:22,9>23,13;co:24,14>80,8;ca:20,8>80,12;T:50,22,Banda rápido · fondo suave;vel=5')
F('resistencia', 'Carrera por tríos con pases', 'C-R', ['resistencia', 'aeróbico', 'pase', 'calentamiento'],
  'Tríos en paralelo recorren el campo pasándose el balón sin pararse, ida y vuelta, 6-8 min continuos.',
  'Balones', '@libre;a1:15,22;a2:15,32;a3:15,42;o:17,32;pa:17,32>29,23;ca:15,22>40,22;ca:15,32>40,32;ca:15,42>40,42;pa:30,23>40,41;vel=5')
F('resistencia', 'Recorrido técnico en bucle', 'A-R', ['resistencia', 'técnica', 'circuito', 'con balón'],
  'Pase, desmarque, recepción, conducción y tiro en un circuito cerrado. 3-4 min seguidos por grupo, 1 min de descanso.',
  'Conos, portería y balones', '@medio;G:98,32;p:95,32;a1:56,20;o:58,21;a2:70,14;pa:58,21>69,15;ca:56,20>70,28;pa:71,15>70,27;co:70,28>82,32;ti:82,32>97,31;T:62,44,Bucle de 3-4 min;vel=5')
F('resistencia', 'Carrera de orientación con balón', 'B-A', ['juego', 'resistencia', 'orientación', 'conducción'],
  'Tarjetas o petos escondidos en conos por el campo: por parejas, conducir hasta cada uno y volver con la pista. Gana quien junta todas.',
  'Conos, tarjetas y balones', '@completo;k:20,12;k:80,14;k:70,50;k:30,52;k:50,32;a1:50,58;o:52,58;co:52,58>31,52;co:31,52>50,33;co:50,33>79,15;vel=5')
F('resistencia', 'Carrera continua con cambios de sentido', 'I-R', ['resistencia', 'aeróbico', 'continua', 'cambio de dirección'],
  'Trote continuo de 12-15 min; al silbato, giro de 180° y aceleración de 10 m antes de volver al ritmo suave.',
  'Ninguno', '@completo;a1:20,8;ca:20,8>80,8;ca:80,8>92,30;ca:92,30>80,56;ca:80,56>20,56;T:50,32,Silbato: giro y aceleración;vel=4')

# ------------------------------- FUERZA -------------------------------
F('fuerza', 'Animales: oso, cangrejo y rana', 'P-A', ['juego', 'fuerza', 'peso corporal', 'coordinación', 'iniciación'],
  'Desplazamientos de 10 m imitando animales: oso (a cuatro patas), cangrejo (boca arriba) y rana (saltos a pies juntos). Fuerza sin darse cuenta.',
  'Conos', 'Copenhague de aductores')
F('fuerza', 'Carretilla por parejas', 'P-A', ['juego', 'fuerza', 'tren superior', 'core', 'iniciación'],
  'Uno camina con las manos mientras el compañero le sujeta por los tobillos (o las rodillas para hacerlo más fácil). 10 m y cambio.',
  'Ninguno', None)
F('fuerza', 'Tira y afloja', 'B-I', ['juego', 'fuerza', 'competición'],
  'Dos equipos tiran de una cuerda o de un peto enrollado hasta pasar al rival de la línea. Postura baja y espalda recta.',
  'Cuerda gruesa o petos', 'Peso muerto rumano')
F('fuerza', 'Lucha de empuje por parejas', 'B-C', ['juego', 'fuerza', 'contacto', 'equilibrio'],
  'Hombro con hombro dentro de un círculo: empujar al compañero fuera sin usar las manos. Prepara para los duelos.',
  'Conos', None)
F('fuerza', 'Equilibrio a una pierna con pases', 'P-C', ['equilibrio', 'tobillo', 'prevención', 'con balón'],
  'Apoyado en una pierna, recibir y devolver pases con la otra sin apoyarla. 30 s por pierna. Variante: sobre un cojín.',
  'Balones (y cojín de equilibrio)', None)
F('fuerza', 'Sentadilla con pica (técnica)', 'A-C', ['técnica', 'sentadilla', 'cuádriceps', 'movilidad'],
  'Sentadilla con una pica sobre los hombros o por encima de la cabeza para aprender la postura antes de poner carga.',
  'Pica', 'Sentadilla')
F('fuerza', 'Zancada con pica en la espalda', 'A-C', ['técnica', 'zancada', 'unilateral', 'equilibrio'],
  'Zancadas al frente con una pica en la espalda que toca cabeza, espalda y cadera: tronco recto.',
  'Pica', 'Zancada búlgara')
F('fuerza', 'Puente de glúteo', 'A-R', ['glúteo', 'cadera', 'prevención', 'peso corporal'],
  'Tumbado boca arriba con rodillas flexionadas, elevar la cadera y aguantar 2 s arriba. 3 × 12.',
  'Esterilla', 'Hip thrust')
F('fuerza', 'Plancha con toques de balón', 'B-I', ['core', 'estabilidad', 'con balón'],
  'En plancha frontal, tocar con una mano un balón que hay delante sin mover la cadera. 3 × 10 toques.',
  'Esterilla y balón', None)
F('fuerza', 'Remo invertido', 'I-R', ['espalda', 'tren superior', 'tirón', 'peso corporal'],
  'Colgado de unas cintas o una barra baja con el cuerpo recto, llevar el pecho a la barra. 3 × 8-12.',
  'TRX o barra baja', None)
F('fuerza', 'Paseo del granjero', 'C-R', ['agarre', 'core', 'postura', 'fuerza'],
  'Caminar 20-30 m con una mancuerna o kettlebell pesada en cada mano, tronco alto y pasos cortos.',
  'Mancuernas o kettlebells', None)
F('fuerza', 'Sentadilla con salto sin carga', 'A-I', ['potencia', 'cuádriceps', 'peso corporal'],
  'Sentadilla con el propio peso y salto suave, cayendo de puntillas y con las rodillas hacia fuera. 3 × 6.',
  'Ninguno', 'Saltos con contramovimiento')

# -------------------------------- SALTO --------------------------------
F('salto', 'Rayuela', 'P-B', ['juego', 'salto', 'coordinación', 'iniciación'],
  'Rayuela dibujada con conos o tiza: saltar a una y dos piernas sin pisar las líneas. Por equipos.',
  'Tiza o conos', 'Saltos con contramovimiento')
F('salto', 'Saltos a la comba', 'P-R', ['salto', 'coordinación', 'tobillo', 'calentamiento'],
  'Comba individual: pies juntos, alternos y a una pierna. 3 × 30-45 s. Mejora el ritmo y la rigidez del tobillo.',
  'Combas', 'Saltos con contramovimiento')
F('salto', 'Saltos en aros', 'P-A', ['salto', 'coordinación', 'iniciación'],
  'Fila de aros: saltar dentro de cada uno a pies juntos, a la pata coja o abriendo y cerrando, según el color.',
  'Aros', 'Saltos con contramovimiento')
F('salto', 'Saltos de rana', 'P-B', ['juego', 'salto horizontal', 'iniciación'],
  'Saltos largos a pies juntos desde cuclillas. ¿Quién llega a la línea en menos saltos?',
  'Conos', 'Saltos con contramovimiento')
F('salto', 'Multisaltos sobre líneas', 'B-C', ['salto', 'pliometría baja', 'tobillo', 'coordinación'],
  'Saltos rápidos adelante-atrás y a los lados sobre una línea del campo: 10 s de trabajo y 20 s de pausa.',
  'Líneas del campo', 'Saltos con contramovimiento')
F('salto', 'Saltos sobre conos bajos', 'B-I', ['salto', 'pliometría baja', 'coordinación'],
  'Saltar a pies juntos una fila de 6 conos bajos con contactos cortos; vuelta andando.',
  'Conos', 'Saltos con contramovimiento')


# Edades de los ejercicios físicos que ya había (por nombre). Lo que no está aquí: 'I-R'.
EDADES_FISICOS = {
    # carga con barra, máquinas o pliometría intensa
    'Sentadilla': 'C-R', 'Sentadilla frontal': 'J-R', 'Sentadilla trasera': 'J-R', 'Media sentadilla con salto': 'J-R',
    'Prensa de piernas': 'J-R', 'Extensión de cuádriceps': 'J-R', 'Peso muerto rumano': 'C-R', 'Peso muerto convencional': 'J-R',
    'Buenos días': 'J-R', 'Curl femoral tumbado': 'J-R', 'Patada de glúteo en polea': 'J-R', 'Aductor en polea': 'J-R',
    'Elevación de gemelos sentado': 'J-R', 'Press de banca': 'J-R', 'Press militar': 'J-R', 'Cargada de potencia': 'J-R',
    'Hip thrust': 'C-R', 'Zancada búlgara': 'C-R', 'Sprint con arrastre de trineo': 'C-R', 'Drop jump': 'J-R',
    'Drop jump desde 30 cm': 'J-R', 'Saltos con chaleco lastrado': 'J-R', 'Sentadilla española': 'C-R', 'Swing con kettlebell': 'C-R',
    'Dominadas': 'C-R', 'Nórdico de isquiotibiales': 'C-R', 'Copenhague de aductores': 'C-R', 'HIIT 4 × 4 min': 'C-R', 'HIIT 4×4′': 'C-R',
    'Box to box': 'J-R', 'Sprint repetido (RSA) 6 × 30 m': 'C-R', 'RSA con cambio de dirección': 'C-R', 'Sprint repetido (RSA)': 'C-R',
    'Intermitente 15-15': 'C-R', 'Intermitente 30-30': 'C-R', 'Intermitente 10-20': 'C-R', 'Intermitente 20-20': 'C-R',
    'Intermitente 15-15 con cambio de dirección': 'C-R', 'Sprint en cuesta': 'C-R', 'Saltos sobre vallas': 'C-R', 'Bounding (saltos largos alternos)': 'C-R',
    'Triple salto a una pierna': 'C-R', 'Saltos al cajón a una pierna': 'C-R', 'Excéntrico de gemelo en escalón': 'C-R',
    # peso corporal, coordinación y juego: desde alevín o antes
    'Calentamiento FIFA 11+': 'A-R', 'Calentamiento FIFA 11+ (carrera)': 'A-R', 'Escalera de coordinación y salida': 'B-R',
    'Slalom entre picas': 'B-R', 'Estrella de cinco puntas': 'B-R', 'Espejo por parejas': 'B-R', 'Cuadrado de desplazamientos': 'A-R',
    'Zigzag a 45°': 'A-R', 'Cambios de dirección en zigzag': 'A-R', 'Zigzag con balón y tiro': 'B-R', 'Vallas bajas y sprint': 'A-R',
    'Salidas reactivas a la señal': 'B-R', 'Persecución por parejas': 'B-R', 'Sprint tras pase': 'A-R', 'Carrera de skipping y sprint': 'A-R',
    'Sprint 5 m': 'B-R', 'Sprint 10 m': 'B-R', 'Sprint 15 m': 'A-R', 'Sprint 20 m': 'A-R', 'Aceleraciones': 'A-R',
    'Circuito aeróbico con balón': 'A-R', 'Carrera regenerativa': 'C-R', 'Carrera continua': 'I-R', 'Carrera continua extensiva': 'I-R',
    'Fartlek': 'I-R', 'Plancha frontal': 'A-R', 'Plancha lateral': 'A-R', 'Dead bug': 'A-R', 'Bird dog': 'A-R', 'Flexiones': 'A-R',
    'Sentadilla isométrica en pared': 'A-R', 'Abducción con banda': 'I-R', 'Saltos de tobillo (pogo)': 'A-R', 'Caída y estabilización': 'A-R',
    'Saltos con contramovimiento': 'I-R', 'Saltos con contramovimiento continuos': 'I-R', 'Salto horizontal': 'A-R',
    'Saltos laterales sobre valla': 'A-R', 'Skipping con salto': 'A-R', 'Saltos de cabeceo': 'A-R', 'Saltos con giro de 180°': 'A-R',
    'Circuito de fuerza con peso corporal': 'A-R', 'Lanzamiento de balón medicinal': 'I-R', 'Tibial anterior en pared': 'I-R',
}
