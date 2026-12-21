# -*- coding: utf-8 -*-
"""
catalogo_tt.py · Fut-Test (Grupo 22)
Catálogo de serie de TÉCNICA, TÁCTICA y JUEGOS (21/12/2026), ejercicio a ejercicio.

Cada ejercicio: T(nombre, orientación, edades, etiquetas, explicación, material, pizarra)
  · edades: 'P' prebenjamín, 'B' benjamín, 'A' alevín, 'I' infantil, 'C' cadete,
            'J' juvenil, 'S' senior, 'R' profesional. Rango: 'P-A', 'A-R'…
  · pizarra: mini-lenguaje separado por «;» (campo de 100 × 64; 1 unidad ≈ 1 m):
      a9:30,20  jugador del equipo a con dorsal 9 (b rival, c comodín, p portero; sin número: «a:30,20»)
      k:x,y cono · o:x,y balón · G:x,y portería (vertical) · Gh:x,y (horizontal) · m:x,y miniportería (mh horizontal)
      z:x,y,w,h zona · i:x,y pica · v:x,y valla · e:x,y,w escalera · M:x,y maniquí · r:x,y aro
      pa:x,y>x,y pase · ca: carrera · co: conducción · ti: tiro · T:x,y,texto
      @libre / @medio / @completo (campo) · vel=7 (velocidad de la animación)
Ideas y criterios: metodología por etapas (Lago-Peñas 2007; Madrid y Giménez, UM), juegos
reducidos (Hill-Haas 2011; Clemente et al. 2025) y prácticas habituales de federaciones y
revistas de entrenadores. Las explicaciones son propias.
"""

TT = []

def T(nombre, orientacion, edades, etiquetas, explicacion, material, pizarra):
    TT.append(dict(nombre=nombre, orientacion=orientacion, edades=edades, etiquetas=etiquetas,
                   explicacion=explicacion, material=material, pizarra=pizarra))

# =====================================================================
# 1. JUEGOS DE INICIACIÓN (prebenjamín, benjamín, alevín)
# =====================================================================
T('Los piratas', 'tecnica', 'P-B', ['juego', 'conducción', 'protección', 'iniciación'],
  'Todos conducen su balón dentro de la isla; dos piratas sin balón intentan robarlo. Quien pierde el balón pasa a ser pirata. Enseña a levantar la cabeza y a proteger.',
  'Conos y un balón por niño · 20 × 20 m',
  '@libre;z:40,22,20,20;a1:44,26;o:45.5,27;a2:55,25;o:56.5,26;a3:46,37;o:47.5,38;a4:56,36;o:57.5,37;b1:50,31;b2:42,32;co:45.5,27>52,29;co:56.5,37>53,40;ca:50,31>54,36;ca:42,32>45,27')
T('Semáforo', 'tecnica', 'P-B', ['juego', 'conducción', 'parada', 'reacción', 'iniciación'],
  'Conducción libre: verde, rápido; amarillo, despacio y toques cortos; rojo, parar el balón con la suela. El que tarda en reaccionar hace un toque de habilidad.',
  'Balones y tres conos de colores · 20 × 20 m',
  '@libre;z:40,22,20,20;a1:43,25;o:44.5,26;a2:56,27;o:57.5,28;a3:45,38;o:46.5,39;a4:55,37;o:56.5,38;co:44.5,26>52,25;co:57.5,28>57,35;co:46.5,39>52,38;co:56.5,38>48,33;T:50,18,Verde · Amarillo · Rojo')
T('Atrapa la cola', 'tecnica', 'P-A', ['juego', 'conducción', 'regate', 'iniciación'],
  'Cada niño lleva un peto en la cintura como cola y conduce su balón. Hay que quitar colas a los demás sin perder el propio balón. Se cuentan las colas al final.',
  'Petos y un balón por niño · 25 × 25 m',
  '@libre;z:37,19,26,26;a1:42,24;o:43.5,25;b1:52,26;o:53.5,27;a2:44,38;o:45.5,39;b2:57,39;o:58.5,40;co:43.5,25>50,27;co:53.5,27>58,31;co:45.5,39>52,36')
T('Tiburones y pececitos', 'tecnica', 'P-B', ['juego', 'conducción', 'regate', 'iniciación'],
  'Los pececitos cruzan el río conduciendo de una orilla a la otra; los tiburones, en el centro, intentan robar. Quien pierde el balón se convierte en tiburón.',
  'Conos y balones · 30 × 20 m (río central de 10 m)',
  '@libre;z:35,22,30,20;z:45,22,10,20;a1:37,25;o:38.5,26;a2:37,32;o:38.5,33;a3:37,39;o:38.5,40;b1:49,28;b2:51,37;co:38.5,26>62,24;co:38.5,33>62,33;co:38.5,40>62,41;ca:49,28>50,32;T:50,18,Río')
T('Bolos con balón', 'tecnica', 'P-B', ['juego', 'pase', 'precisión', 'iniciación'],
  'Por parejas, cada uno detrás de su línea, golpean con el interior para derribar los conos de la pareja contraria. Se suman bolos derribados.',
  'Conos o bolos y balones · 15 m entre líneas',
  '@libre;k:62,28;k:62,32;k:62,36;k:38,28;k:38,32;k:38,36;a1:30,32;o:32,32;b1:70,32;pa:32,32>61,31;T:50,44,15 m')
T('Puertas de colores', 'tecnica', 'P-A', ['juego', 'conducción', 'cambio de dirección', 'iniciación'],
  'Puertas de conos repartidas por el campo. Conducir y atravesar el mayor número de puertas en 1 minuto, sin repetir la misma dos veces seguidas.',
  'Conos de colores y balones · 25 × 25 m',
  '@libre;z:37,19,26,26;k:42,24;k:42,28;k:56,22;k:60,22;k:46,38;k:50,38;k:58,35;k:58,39;a1:39,33;o:40.5,33;co:40.5,33>42,26;co:42,26>58,22.5;co:58,22.5>58,37;co:58,37>48,38')
T('Rey de la pista', 'tecnica', 'B-A', ['juego', 'protección', '1 vs 1', 'conducción'],
  'Todos con balón dentro del cuadrado: proteger el propio balón y sacar fuera los de los demás. Quien se queda sin balón hace 10 toques fuera y vuelve.',
  'Conos y balones · 20 × 20 m',
  '@libre;z:40,22,20,20;a1:46,28;o:47.5,29;b1:50,30;o:51,31.5;a2:54,36;o:55.5,37;b2:44,37;o:45.5,38;ca:50,30>48,29;co:55.5,37>57,32')
T('Robar el tesoro', 'tecnica', 'P-B', ['juego', 'conducción', 'velocidad', 'iniciación'],
  'Balones en el centro (tesoro). Cuatro equipos en las esquinas: de uno en uno salen a por un balón y lo llevan conduciendo a su casa. Se puede robar de otras casas.',
  'Conos y muchos balones · 25 × 25 m',
  '@libre;z:37,19,26,26;r:50,32;o:49,31;o:51,33;o:50,30;z:37,19,6,6;z:57,19,6,6;z:37,39,6,6;z:57,39,6,6;a1:40,22;b1:60,22;c1:40,42;p1:60,42;ca:40,22>48,30;co:51,33>59,40')
T('Las cuatro esquinas', 'tecnica', 'P-B', ['juego', 'conducción', 'orientación', 'iniciación'],
  'Cinco niños con balón y cuatro esquinas. A la señal, todos cambian de esquina conduciendo; el que se queda sin esquina hace una habilidad. Se trabaja levantar la cabeza.',
  'Conos y balones · 15 × 15 m',
  '@libre;k:42,24;k:58,24;k:42,40;k:58,40;a1:42,24;o:43.5,25;a2:58,24;o:59.5,25;a3:42,40;o:43.5,41;a4:58,40;o:59.5,41;a5:50,32;o:51.5,33;co:43.5,25>57,26;co:59.5,41>44,39;co:51.5,33>43,26')
T('Gol en línea', 'tecnica', 'P-A', ['juego', '1 vs 1', 'conducción', 'regate'],
  '1 contra 1 o 2 contra 2: se marca gol parando el balón con la suela encima de la línea rival. Obliga a conducir y a desbordar sin miedo.',
  'Conos y balones · 20 × 15 m',
  '@libre;z:40,25,20,14;a1:43,32;o:44.5,32;b1:52,31;co:44.5,32>50,36;co:50,36>59,35;ca:52,31>54,34;T:60,22,Línea de gol')
T('Tiro al blanco', 'tecnica', 'P-B', ['juego', 'tiro', 'precisión', 'golpeo'],
  'Aros o conos colgados dentro de la portería valen puntos distintos. Golpear desde una distancia fija con interior y empeine. Sube la distancia si aciertan.',
  'Portería, aros y balones',
  '@medio;G:98,32;r:96,28;r:96,36;a1:78,32;o:80,32;a2:76,26;a3:76,38;ti:80,32>96,28;T:84,44,8-12 m')
T('Pasar el río', 'tecnica', 'P-B', ['juego', 'pase', 'control', 'iniciación'],
  'Por parejas a ambos lados de una zona prohibida: pasar el balón raso a través del río y controlarlo con la planta. Un defensor en el río intenta interceptar.',
  'Conos y balones · 20 × 15 m',
  '@libre;z:46,24,8,16;a1:40,28;o:41.5,28;a2:60,30;a3:40,36;a4:60,38;b1:50,33;pa:41.5,28>58,30;ca:50,33>50,30')
T('Fútbol 3 vs 3 a porterías anchas', 'mixta', 'P-B', ['partido', 'juego reducido', 'iniciación', '3 vs 3'],
  'Partido sin porteros a porterías anchas de conos: muchos tiros, muchos contactos con el balón y poca espera. Formato recomendado para los más pequeños.',
  'Conos, petos y balones · 25 × 18 m',
  '@libre;z:37,23,26,18;k:37,28;k:37,36;k:63,28;k:63,36;a1:44,28;a2:46,37;a3:52,32;b1:48,31;b2:55,27;b3:57,37;o:45.5,29;pa:45.5,29>51,32;co:52,32>58,32;ti:58,32>63,33')
T('Fútbol 4 vs 4 a cuatro porterías', 'mixta', 'B-A', ['partido', 'juego reducido', 'cambio de orientación', '4 vs 4'],
  'Cada equipo ataca dos miniporterías y defiende las otras dos. Si una está tapada, hay que cambiar de lado: aprenden a mirar y a cambiar la orientación del juego.',
  'Cuatro miniporterías, petos y balones · 30 × 25 m',
  '@libre;z:35,20,30,24;m:35,25;m:35,39;m:65,25;m:65,39;a1:42,26;a2:42,38;a3:50,32;a4:56,26;b1:48,27;b2:47,37;b3:56,33;b4:60,30;o:43.5,27;pa:43.5,27>49,31;pa:51,32>43,37;co:43.5,38>58,40;ti:58,40>64.5,39')
T('Persecución con balón por parejas', 'tecnica', 'P-B', ['juego', 'conducción', 'velocidad', 'reacción'],
  'Dos niños con balón: el de delante conduce libre por la zona y el de detrás le sigue copiando sus giros. Al silbato cambian los papeles.',
  'Balones · 20 × 20 m',
  '@libre;z:40,22,20,20;a1:46,30;o:47.5,31;b1:43,27;o:44.5,28;co:47.5,31>55,28;co:55,28>54,37;co:44.5,28>52,27;T:50,18,Sígueme')
T('Muro de pases (banco sueco)', 'tecnica', 'P-A', ['pase', 'control', 'pared', 'iniciación'],
  'Pasar contra un banco tumbado (o una pared) y controlar el rebote con interior, exterior y planta. Cuenta los pases buenos en 30 segundos.',
  'Banco sueco o pared y balones',
  '@libre;z:46,22,2,20;a1:38,26;o:40,26;a2:38,38;o:40,38;pa:40,26>46,26;pa:46,27>40.5,27.5;pa:40,38>46,38;T:42,44,3-5 m')
T('Partido de los colores', 'mixta', 'P-B', ['partido', 'juego reducido', 'reacción', 'iniciación'],
  'El entrenador nombra un color y solo los que llevan ese peto pueden marcar o entran al campo. Partido muy dinámico, con todos atentos.',
  'Petos de colores, miniporterías y balones · 30 × 20 m',
  '@libre;z:35,22,30,20;m:35,32;m:65,32;a1:44,28;b1:52,35;c1:46,36;p1:56,27;o:45.5,29;co:45.5,29>58,30;ti:58,30>64.5,32')

# =====================================================================
# 2. CONDUCCIÓN Y REGATE
# =====================================================================
T('Conducción en slalom', 'tecnica', 'P-J', ['conducción', 'coordinación', 'calentamiento'],
  'Conducir entre picas separadas 2 m alternando interior y exterior del mismo pie, luego del otro. Volver por fuera a máxima velocidad.',
  'Picas y balones',
  '@libre;i:28,32;i:36,32;i:44,32;i:52,32;i:60,32;i:68,32;a1:18,32;o:20,32;co:20,32>28,28;co:28,28>36,36;co:36,36>44,28;co:44,28>52,36;co:52,36>60,28;co:60,28>68,36;co:68,36>76,32')
T('Conducción con giros (Cruyff y ruleta)', 'tecnica', 'B-C', ['conducción', 'giro', 'regate', 'técnica'],
  'Conducir hasta el cono y girar con el gesto indicado: Cruyff, ruleta, interior o exterior. Salir con cambio de ritmo hasta el siguiente cono.',
  'Conos y balones',
  '@libre;k:35,24;k:65,24;k:35,40;k:65,40;a1:30,24;o:32,24;co:32,24>63,24;co:63,24>63,38;co:63,38>37,40;T:50,32,Giro en cada cono')
T('Conducción con cambios de ritmo', 'tecnica', 'A-R', ['conducción', 'cambio de ritmo', 'velocidad'],
  'Conducción de 30 m: tramos lentos con toques cortos y tramos explosivos con toques largos, marcados por conos. Mirar al frente, no al balón.',
  'Conos y balones · 30 m',
  '@libre;k:20,28;k:20,36;k:35,28;k:35,36;k:50,28;k:50,36;k:65,28;k:65,36;k:80,28;k:80,36;a1:16,32;o:18,32;co:18,32>34,32;co:34,32>49,32;co:49,32>64,32;co:64,32>80,32;T:27,42,lento;T:42,42,rápido;T:57,42,lento;T:72,42,rápido;vel=7')
T('Conducción en cuadrado con reacción', 'tecnica', 'B-J', ['conducción', 'reacción', 'orientación'],
  'Varios jugadores conducen dentro de un cuadrado; a la señal del color, salen conduciendo hacia la puerta de ese color y vuelven. Mejora mirar y decidir.',
  'Conos de colores y balones · 15 × 15 m',
  '@libre;z:42,24,16,16;k:40,30;k:40,34;k:60,30;k:60,34;k:48,22;k:52,22;k:48,42;k:52,42;a1:47,29;o:48.5,30;a2:53,35;o:54.5,36;co:48.5,30>40.5,32;co:54.5,36>50,42')
T('Fintas en el cono', 'tecnica', 'B-C', ['regate', 'finta', 'técnica', '1 vs 1'],
  'Conducir hacia un cono que hace de defensor y superarlo con la finta indicada (bicicleta, tijera, amago de pase, elástica). Acelerar tras la finta.',
  'Conos, maniquíes y balones',
  '@libre;M:40,26;M:40,38;M:60,26;M:60,38;a1:28,26;o:30,26;co:30,26>37,26;co:37,26>43,22;co:43,22>56,26;a2:28,38;o:30,38;co:30,38>37,38;co:37,38>43,42')
T('Regate a maniquíes', 'tecnica', 'B-J', ['regate', 'conducción', '1 vs 1'],
  'Conducción y regate a dos maniquíes con cambio de ritmo; tras el segundo, pase a un compañero o tiro a miniportería.',
  'Maniquíes, conos y balones',
  '@libre;a1:10,32;o:13,32;M:35,32;M:60,28;m:90,32;co:13,32>30,32;co:30,32>40,26;co:40,26>56,30;co:56,30>64,36;ti:66,36>89.5,32')
T('Regate 1 vs 1 en pasillo', 'tecnica', 'A-R', ['regate', '1 vs 1', 'desborde'],
  'Pasillo de 8 m de ancho: el atacante recibe y tiene que cruzar la línea conduciendo; el defensor sale desde enfrente. Si roba, contraataca a la línea contraria.',
  'Conos, petos y balones · 25 × 8 m',
  '@libre;z:38,28,25,8;a1:34,32;o:36,32;b1:60,32;pa:30,32>34,32;co:36,32>46,30;co:46,30>58,34;co:58,34>64,33;ca:60,32>54,31')
T('Regate 1 vs 1 desde la banda', 'tecnica', 'I-R', ['regate', '1 vs 1', 'desborde', 'banda', 'centro'],
  'El extremo recibe pegado a la banda frente a su lateral: desborde por fuera para centrar o por dentro para tirar. Rematadores esperan en el área.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;a7:66,8;o:68,9;b2:76,11;co:68,9>78,6;co:78,6>88,8;pa:88,8>90,30;a9:76,34;ca:76,34>89,30;ca:76,11>81,8')
T('1 vs 1 con portero desde la frontal', 'tecnica', 'A-R', ['1 vs 1', 'regate', 'finalización', 'tiro'],
  'El atacante recibe en la frontal de espaldas a un defensor, se gira y busca el tiro. El defensor no puede entrar en el área pequeña.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a9:74,32;b4:79,33;a6:58,32;o:60,32;pa:60,32>72,32;co:75,31>83,24;ti:84,24>97,30')
T('Protección del balón 1 vs 1', 'tecnica', 'A-R', ['protección', '1 vs 1', 'fuerza', 'delantero'],
  'Dentro de un cuadrado pequeño, mantener el balón 20 segundos poniendo el cuerpo entre el rival y el balón. Puntúa quien aguanta.',
  'Conos y balones · 8 × 8 m',
  '@libre;z:44,28,10,10;a1:49,33;o:47.5,34;b1:51.5,32;co:47.5,34>46,31;ca:51.5,32>50,29;T:49,24,20 s')
T('2 vs 1 con pared', 'tecnica', 'A-R', ['pared', '2 vs 1', 'superioridad', 'pase'],
  'Dos atacantes contra un defensor: fijar al defensor conduciendo hacia él y combinar con pared para superar la línea. Gol al cruzar conduciendo.',
  'Conos, petos y balones · 20 × 15 m',
  '@libre;z:40,25,22,15;a1:42,30;o:44,30;a2:44,37;b1:52,32;co:44,30>49,30;pa:49,30>51,37;ca:44,37>50,37;ca:49,30>56,29;pa:52,37>57,30;co:57,30>62,30')

# =====================================================================
# 3. PASE Y CONTROL
# =====================================================================
T('Pase y control en parejas', 'tecnica', 'P-R', ['pase', 'control', 'calentamiento', 'técnica'],
  'Por parejas a 10-15 m: pase raso con interior y control orientado con la pierna lejana. Cambiar de pierna cada minuto.',
  'Conos y balones',
  '@libre;k:30,24;k:70,24;k:30,40;k:70,40;a1:30,24;a2:70,24;a3:30,40;a4:70,40;o:32,24;pa:32,24>68,24;pa:68,25>32,25;pa:32,40>68,40;T:50,32,10-15 m')
T('Rueda de pases en cuadrado', 'tecnica', 'B-R', ['rueda de pases', 'pase', 'control', 'calentamiento'],
  'Cuatro conos en cuadrado; pase y sigue al cono al que pasas. Control con la pierna lejana y perfil abierto. Cambiar el sentido cada 2 minutos.',
  'Conos y balones',
  '@libre;k:35,20;k:65,20;k:65,44;k:35,44;a1:35,20;a2:30,20;a3:65,20;a4:65,44;a5:35,44;o:37,21;pa:37,21>63,20;ca:35,23>62,23;pa:65,22>65,42;pa:63,44>37,44;pa:35,42>35,22')
T('Rueda de pases en Y', 'tecnica', 'A-R', ['rueda de pases', 'pase', 'apoyo', 'perfil'],
  'Pase al pivote, que devuelve de cara; pase largo a uno de los dos lados y sigue tu pase. Trabajo de apoyo, perfil y pase tenso.',
  'Conos y balones',
  '@libre;k:22,32;k:44,32;k:66,18;k:66,46;a1:22,32;a2:16,32;a3:44,32;a4:66,18;a5:66,46;o:24,33;pa:24,33>41,33;pa:42,30>25,30;pa:25,31>63,19;ca:22,34>42,35;T:50,52,Sigue tu pase')
T('Rueda de pases en rombo con tercer hombre', 'tecnica', 'I-R', ['rueda de pases', 'tercer hombre', 'pase', 'apoyo'],
  'Rombo de conos: el balón va del de abajo al de arriba pasando por un apoyo que juega de cara, y el que no tocó la bola recibe en carrera.',
  'Conos y balones',
  '@libre;k:30,32;k:50,14;k:70,32;k:50,50;a1:50,50;a2:30,32;a3:70,32;a4:50,14;o:50,48;pa:50,48>32,33;pa:32,33>48,48;ca:70,32>56,22;pa:48,48>57,23;pa:57,23>50,16')
T('Rueda de pases en hexágono', 'tecnica', 'I-R', ['rueda de pases', 'pase', 'control', 'circulación'],
  'Seis conos: pase y sigue. A los 2 minutos, pase a uno, devolución y pase al siguiente (tres toques). Ritmo alto y comunicación.',
  'Conos y balones',
  '@libre;k:50,12;k:68,22;k:68,42;k:50,52;k:32,42;k:32,22;a1:50,12;a2:68,22;a3:68,42;a4:50,52;a5:32,42;a6:32,22;o:52,13;pa:52,13>66,21;pa:68,24>68,40;pa:66,43>52,51;pa:48,51>34,43;pa:32,40>32,24;pa:34,21>48,13')
T('Pase al hueco y desmarque', 'tecnica', 'A-R', ['pase', 'desmarque', 'ruptura', 'pase al espacio'],
  'El receptor finta hacia el balón y ataca el espacio a la espalda de un cono-defensor; el pasador juega al hueco al ver el desmarque. Finaliza en miniportería.',
  'Conos, miniportería y balones',
  '@libre;a1:30,32;o:32,32;a9:52,28;k:56,32;m:80,32;ca:52,28>50,30;ca:50,30>66,24;pa:32,32>66,25;co:66,25>74,30;ti:74,30>79.5,32')
T('Cambio de orientación entre carriles', 'tecnica', 'I-R', ['pase largo', 'cambio de orientación', 'golpeo'],
  'Tres carriles: el balón circula en un carril exterior y, tras 3 pases, se envía al otro lado en largo. El receptor controla orientado hacia dentro.',
  'Conos y balones · 50 × 40 m',
  '@libre;z:25,12,15,40;z:60,12,15,40;a1:32,20;a2:32,42;a3:68,20;a4:68,42;o:33,21;pa:33,21>32,40;pa:33,40>66,21;pa:68,22>68,40;T:50,32,Carril central libre')
T('Pase largo entre cuadrados', 'tecnica', 'C-R', ['pase largo', 'golpeo', 'control', 'cambio de orientación'],
  'Dos cuadrados a 35-40 m: pase largo a la zona contraria, control en el aire o al primer bote y pase corto para preparar el siguiente envío.',
  'Conos y balones',
  '@libre;z:5,8,20,48;z:75,8,20,48;a1:15,20;a2:15,44;a3:85,20;a4:85,44;o:17,21;pa:17,21>85,42;pa:85,42>85,22;pa:83,21>15,42;T:50,60,35-40 m')
T('Control orientado con defensor de espaldas', 'tecnica', 'A-R', ['control', 'perfil', 'giro', 'presión'],
  'El receptor tiene un defensor detrás: control orientado hacia el lado libre (el defensor elige por dónde presionar) y pase al otro extremo.',
  'Conos y balones',
  '@libre;a1:25,32;o:27,32;a2:50,32;b1:55,33;a3:75,24;a4:75,40;pa:27,32>47,32;ca:55,33>55,37;co:51,31>56,26;pa:57,26>73,24')
T('Pared en carrera', 'tecnica', 'A-R', ['pared', 'pase', 'combinación', 'velocidad'],
  'Conducción hacia el compañero, pase, devolución de primeras y salida en carrera por el otro lado del cono. Repetir con las dos piernas.',
  'Conos y balones',
  '@libre;a1:25,32;o:27,32;a2:50,24;k:45,32;co:27,32>38,32;pa:38,32>48,25;ca:38,32>55,36;pa:50,26>55,35;co:55,36>70,34')
T('Pases a un toque en cuadrado', 'tecnica', 'I-R', ['pase', 'un toque', 'circulación', 'calentamiento'],
  'Cuatro jugadores en los lados de un cuadrado de 10 m y dos balones: todo a un toque, con el pie más alejado del balón. Cambian de lado tras pasar.',
  'Conos y balones · 10 × 10 m',
  '@libre;z:44,26,12,12;a1:50,25;a2:57,32;a3:50,39;a4:43,32;o:51,26;o:44,33;pa:51,26>56,31;pa:56,33>51,38;pa:44,33>49,26;pa:49,38>44,34')
T('Pase y control con presión pasiva', 'tecnica', 'B-C', ['pase', 'control', 'presión'],
  'En parejas con un tercero que presiona de forma suave al receptor: control lejos del presionador y pase de vuelta. El presionador cambia cada minuto.',
  'Conos y balones',
  '@libre;a1:30,32;o:32,32;a2:60,32;b1:63,29;pa:32,32>58,32;ca:63,29>61,31;co:60,32>62,36;pa:62,36>32,33')
T('Control de balones aéreos', 'tecnica', 'B-R', ['control', 'juego aéreo', 'recepción'],
  'Un compañero lanza con la mano o el pie balones bombeados: amortiguar con pie, muslo o pecho y salir conduciendo por una de las dos puertas.',
  'Conos y balones',
  '@libre;a1:25,32;o:27,32;a2:55,32;k:70,26;k:70,30;k:70,34;k:70,38;pa:27,32>53,32;co:55,32>69,28;T:40,26,Balón aéreo')
T('Toques de habilidad', 'tecnica', 'P-C', ['habilidad', 'malabares', 'coordinación', 'calentamiento'],
  'Toques con el balón sin que caiga: pie derecho, izquierdo, muslos, cabeza y combinaciones. Cada uno intenta superar su récord.',
  'Un balón por jugador',
  '@libre;r:35,24;r:50,24;r:65,24;r:35,40;r:50,40;r:65,40;a1:35,24;a2:50,24;a3:65,24;a4:35,40;a5:50,40;a6:65,40;T:50,32,Récord de toques')
T('Pases en triángulo con movilidad', 'tecnica', 'B-J', ['pase', 'apoyo', 'movilidad', 'triángulo'],
  'Tres jugadores forman un triángulo que se mueve: quien pasa se desplaza para volver a ofrecer línea de pase. Nunca tres en línea.',
  'Balones · 15 × 15 m',
  '@libre;z:42,24,16,16;a1:44,38;a2:56,38;a3:50,26;o:46,38;pa:46,38>54,38;ca:44,38>46,30;pa:56,36>51,28;pa:50,28>47,30')

# =====================================================================
# 4. TIRO Y FINALIZACIÓN
# =====================================================================
T('Finalización tras pared', 'tecnica', 'A-R', ['finalización', 'tiro', 'pared', 'combinación'],
  'Conducción, pase al apoyo de la frontal, desmarque y tiro de primeras tras la devolución. Alternar lado del apoyo.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;k:58,32;a1:58,32;o:60,32;a2:74,24;co:60,32>66,32;pa:66,32>72,25;ca:66,32>80,36;pa:74,26>80,35;ti:80,35>97,31')
T('Finalización tras conducción', 'tecnica', 'B-R', ['finalización', 'tiro', 'conducción'],
  'Conducción entre picas y tiro cruzado al llegar al borde del área. El portero sale a cerrar ángulo.',
  'Portería, portero, picas y balones',
  '@medio;G:98,32;p:94,32;a1:52,26;o:54,26;i:64,24;i:70,30;co:54,26>63,27;co:63,27>70,26;co:70,26>78,30;ti:78,30>97,35')
T('Pase de la muerte', 'tecnica', 'I-R', ['finalización', 'centro', 'pase atrás', 'remate'],
  'El extremo llega a línea de fondo y da el pase raso hacia atrás al punto de penalti, donde llega el rematador desde segunda línea.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;a7:70,10;o:72,11;co:72,11>94,16;pa:94,16>86,30;a10:70,34;ca:70,34>85,31;ti:86,31>97,33;b4:90,26')
T('Finalización tras centro desde la derecha', 'tecnica', 'A-R', ['finalización', 'centro', 'remate', 'banda'],
  'El extremo desborda y centra; dos rematadores atacan primer y segundo palo con desmarques cruzados.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;k:62,6;k:84,6;a7:62,6;o:64,7;co:64,7>84,8;a9:68,28;a11:70,40;pa:85,9>90,30;ca:68,28>89,29;ca:70,40>88,38;ti:90,30>97,32')
T('Finalización tras centro desde la izquierda', 'tecnica', 'A-R', ['finalización', 'centro', 'remate', 'banda'],
  'Igual que por la derecha, por la banda izquierda: centro tenso al primer palo o pasado al segundo.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;k:62,58;k:84,58;a11:62,58;o:64,57;co:64,57>84,56;a9:68,36;a7:70,24;pa:85,55>90,34;ca:68,36>89,35;ca:70,24>88,26;ti:90,34>97,32')
T('Remate al segundo palo', 'tecnica', 'C-R', ['finalización', 'centro', 'remate', 'cabeceo'],
  'Centro pasado desde la banda contraria: el rematador del segundo palo ataca el balón de cara a la portería.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a7:84,4;o:86,5;pa:86,5>91,44;a11:76,50;ca:76,50>90,45;ti:91,44>97,35;b4:88,34;a9:72,28;ca:72,28>88,30')
T('Tiro desde fuera del área', 'tecnica', 'I-R', ['tiro', 'tiro lejano', 'golpeo'],
  'Apoyo, control orientado y tiro desde 20-25 m por encima o por el lado de una barrera de maniquíes.',
  'Portería, portero, maniquíes y balones',
  '@medio;G:98,32;p:95,32;M:80,28;M:80,32;M:80,36;a6:64,18;o:65,19;a10:62,34;pa:65,19>63,32;ti:64,33>97,27;T:70,46,20-25 m')
T('Volea y media volea', 'tecnica', 'A-R', ['tiro', 'volea', 'golpeo'],
  'El entrenador sirve balones aéreos desde un lado; el jugador remata de volea o media volea, buscando bajar el balón.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;c:76,18;o:77,19;a9:80,32;pa:77,19>80,30;ti:81,31>97,34;T:72,10,Servicio aéreo')
T('Tiro con las dos piernas', 'tecnica', 'B-R', ['tiro', 'pierna mala', 'golpeo'],
  'Dos filas: una conduce y tira con la derecha y la otra con la izquierda. Cambiar de fila tras cada ronda.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;k:70,22;k:70,42;a1:66,22;o:68,22;a2:66,42;o:68,42;co:68,22>78,25;ti:78,25>97,35;co:68,42>78,39;ti:78,39>97,29')
T('Remate de primeras', 'tecnica', 'C-R', ['finalización', 'de primeras', 'remate'],
  'Pase raso desde la banda o desde atrás y remate sin controlar dentro del área. Prima la colocación sobre la fuerza.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a7:72,50;o:73,49;a9:78,32;pa:73,49>83,34;ca:78,32>83,33;ti:83,33>97,30')
T('Finalización tras giro de espaldas', 'tecnica', 'C-R', ['finalización', 'giro', 'de espaldas', 'delantero'],
  'El 9 recibe de espaldas con un defensor encima, gira al lado libre y tira. El defensor varía la presión.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a9:74,32;b5:79,33;a6:54,32;o:56,32;pa:56,32>71,32;co:75,31>83,24;ti:84,24>97,30;ca:79,33>81,29')
T('Rechace y segunda acción', 'tecnica', 'I-R', ['finalización', 'rechace', 'segunda jugada'],
  'Tiro lejano de un jugador y otro ataca el posible rechace del portero. Entrena la atención y la llegada.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a8:68,26;o:70,27;a9:76,38;ti:70,27>96,30;ca:76,38>90,34;ti:90,34>97,35')
T('Vaselina ante la salida del portero', 'tecnica', 'C-R', ['finalización', '1 vs 1', 'vaselina', 'definición'],
  'El atacante recibe un pase al espacio y, ante la salida del portero, define por encima o regatea.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a9:66,32;a6:54,26;o:56,26;pa:56,26>78,30;ca:66,32>78,31;ca:95,32>86,31;ti:80,31>97,31')
T('Penaltis', 'tecnica', 'B-R', ['penalti', 'balón parado', 'tiro'],
  'Rutina de penaltis con el mismo ritual (carrera, mirada, lado). Anotar aciertos para elegir lanzadores.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:96,32;a9:84,32;o:87,32;ti:87,32>97,29;T:86,42,11 m')
T('Finalización 2 vs 1 con portero', 'tecnica', 'A-R', ['finalización', '2 vs 1', 'superioridad'],
  'Dos atacantes contra un defensor: fijar y pasar al compañero libre o tirar si el defensor no sale.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;z:56,10,42,44;a9:58,24;a10:58,40;o:60,24;b4:78,32;co:60,24>72,26;pa:72,26>80,40;ca:58,40>80,41;ti:80,41>97,34;ca:78,32>75,28')
T('Finalización 3 vs 2 con portero', 'tecnica', 'I-R', ['finalización', '3 vs 2', 'superioridad', 'contraataque'],
  'Tres atacantes contra dos defensores, con amplitud y llegada al segundo palo. 10 segundos para tirar.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;z:50,6,48,52;a7:54,18;a9:54,32;a11:54,46;o:56,32;b4:76,26;b5:76,38;pa:56,32>66,18;ca:54,46>84,42;co:66,18>78,16;pa:78,16>85,41;ti:85,41>97,34')
T('Circuito de finalización por estaciones', 'tecnica', 'I-R', ['finalización', 'tiro', 'circuito'],
  'Tres estaciones seguidas: tiro tras conducción, tras pared y tras centro. Cada jugador pasa por todas y se cuentan goles.',
  'Portería, portero, conos y balones',
  '@medio;G:98,32;p:95,32;a1:60,20;o:62,20;co:62,20>78,24;ti:78,24>97,30;a2:60,44;a3:74,48;pa:62,44>73,47;pa:74,46>80,40;ti:80,40>97,34;a7:84,4;pa:86,5>88,30;ti:88,30>97,32')

# =====================================================================
# 5. JUEGO AÉREO Y PORTEROS
# =====================================================================
T('Cabeceo por parejas', 'tecnica', 'A-R', ['cabeceo', 'juego aéreo', 'técnica'],
  'Uno lanza con la mano y el otro cabecea a las manos del compañero: frente, ojos abiertos y empuje del tronco. Luego cabeceo en salto.',
  'Balones',
  '@libre;a1:35,26;a2:50,26;a3:35,40;a4:50,40;o:36,27;pa:36,27>48,26;pa:48,27>37,28;pa:37,40>48,40;T:42,48,5-6 m')
T('Cabeceo a miniportería', 'tecnica', 'A-R', ['cabeceo', 'remate', 'juego aéreo'],
  'Servicio del entrenador y remate de cabeza hacia abajo, a la miniportería. Variante: con defensor que molesta.',
  'Miniportería y balones',
  '@libre;c:30,24;o:31,25;a1:50,24;mh:50,46;pa:31,25>48,24;ti:50,26>50,45;a2:68,24;ca:68,24>54,28')
T('Despejes defensivos de cabeza', 'tecnica', 'I-R', ['cabeceo', 'defensa', 'despeje', 'juego aéreo'],
  'Balones colgados al área: el defensor despeja de cabeza lejos y hacia fuera, alto y a banda. Luego con un atacante que disputa.',
  'Balones y conos',
  '@medio;G:98,32;c:70,10;o:71,11;b4:88,30;a9:84,34;pa:71,11>87,30;pa:88,29>74,52;ca:84,34>87,32')
T('Portero: blocajes y caídas', 'tecnica', 'A-R', ['portero', 'blocaje', 'caída'],
  'Tiros a media altura y rasos a los lados: blocaje con las manos en W, caída lateral y vuelta rápida a la posición.',
  'Portería y balones',
  '@medio;G:98,32;p:95,32;c:80,26;o:82,26;c:80,38;o:82,38;ti:82,26>96,29;ti:82,38>96,35;T:84,48,Portero')
T('Portero: salida a centros', 'tecnica', 'I-R', ['portero', 'centro', 'salida aérea', 'juego aéreo'],
  'Centros desde las bandas con un atacante que molesta: el portero decide salir, blocar alto o despejar de puños.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a7:84,6;o:86,7;pa:86,7>90,30;ca:95,32>91,30;a9:82,34;ca:82,34>89,31')
T('Portero: 1 vs 1 y achique', 'tecnica', 'A-R', ['portero', '1 vs 1', 'salida', 'achique'],
  'El atacante conduce desde 30 m; el portero achica el ángulo, se agacha en el momento justo y tapa con el cuerpo.',
  'Portería, portero y balones',
  '@medio;G:98,32;p:95,32;a9:66,32;o:68,32;co:68,32>82,32;ca:95,32>87,32;ti:82,32>97,29')
T('Portero: juego con los pies', 'tecnica', 'A-R', ['portero', 'juego con el pie', 'salida de balón'],
  'Pases de los centrales al portero con un presionador: control orientado y pase al lado libre o en largo.',
  'Portería, portero, petos y balones',
  '@completo;G:2,32;p:5,32;a4:16,22;a5:16,42;b9:12,30;o:17,23;pa:17,23>7,32;ca:12,30>8,32;pa:7,33>15,41')
T('Portero: reposición en largo y en corto', 'tecnica', 'B-R', ['portero', 'saque', 'reposición'],
  'El portero repone en corto con la mano a un lateral y en largo con el pie a una zona marcada en campo contrario.',
  'Portería, conos y balones',
  '@completo;G:2,32;p:6,32;a2:22,8;z:55,18,15,15;o:7,33;pa:7,33>21,9;ti:7,31>62,25;T:62,14,Zona objetivo')

# =====================================================================
# 6. RONDOS
# =====================================================================
T('Rondo 3 vs 1 en triángulo', 'mixta', 'B-A', ['rondo', 'posesión', 'pase', 'apoyo', 'iniciación'],
  'Tres poseedores en los vértices de un triángulo de 8 m contra un defensor. Quien pierde el balón entra a defender. Ideal para aprender a ofrecer apoyo.',
  'Conos y balones · triángulo de 8 m',
  '@libre;k:50,24;k:42,38;k:58,38;a1:50,24;a2:42,38;a3:58,38;b1:51,33;o:50,26;pa:50,26>43,36;pa:44,38>56,38;ca:51,33>53,36')
T('Rondo 4 vs 1', 'mixta', 'B-I', ['rondo', 'posesión', 'pase', 'calentamiento'],
  'Cuadrado de 10 m: cuatro por fuera a dos toques y uno dentro. Variante: si dan 10 pases, el de dentro repite.',
  'Conos y balones · 10 × 10 m',
  '@libre;z:44,26,12,12;a1:50,26;a2:56,32;a3:50,38;a4:44,32;b1:51,32;o:50,28;pa:50,28>55,31;pa:55,33>46,32;ca:51,32>48,32')
T('Rondo 4 vs 2', 'mixta', 'A-R', ['rondo', 'posesión', 'pase', 'presión', 'calentamiento'],
  'Cuadrado de 12 m, cuatro contra dos a dos toques. El pase que divide a los dos defensores vale doble.',
  'Conos y balones · 12 × 12 m',
  '@libre;z:44,26,12,12;a1:50,26;a2:56,32;a3:50,38;a4:44,32;b1:48,31;b2:52,33;o:50,28;pa:50,28>50,36;pa:52,38>55,34;ca:48,31>50,34')
T('Rondo 5 vs 2', 'mixta', 'A-R', ['rondo', 'posesión', 'pase', 'presión'],
  'Círculo de 14 m: cinco por fuera a un toque contra dos. Gana el que más pases seguidos da antes de perderla.',
  'Conos y balones · círculo de 14 m',
  '@libre;z:43,25,14,14;a1:50,25;a2:57,30;a3:55,38;a4:45,38;a5:43,30;b1:48,31;b2:52,33;o:50,27;pa:50,27>55,36;pa:55,36>45,37;pa:45,37>55,30;ca:52,33>52,30')
T('Rondo 6 vs 3 con comodín interior', 'mixta', 'I-R', ['rondo', 'posesión', 'comodín', 'tercer hombre'],
  'Seis por fuera y un comodín dentro contra tres. Pasar por el comodín vale punto: obliga a jugar entre líneas.',
  'Conos y balones · 16 × 16 m',
  '@libre;z:42,24,16,16;a1:50,24;a2:58,28;a3:58,36;a4:50,40;a5:42,36;a6:42,28;c:50,32;b1:46,29;b2:54,29;b3:50,36;o:50,26;pa:50,26>50,30;pa:50,33>57,36;ca:54,29>56,33')
T('Rondo en rombo 4 vs 2 con transición', 'mixta', 'I-R', ['rondo', 'transición', 'presión tras pérdida'],
  'Dos rondos juntos: cuando roban, el balón sale al otro rondo y los dos que defendían corren a presionar allí.',
  'Conos y balones · dos cuadrados de 12 m',
  '@libre;z:14,18,26,26;z:60,18,26,26;a1:27,18;a2:40,31;a3:27,44;a4:14,31;b1:23,28;b2:31,34;a5:73,18;a6:86,31;a7:73,44;a8:60,31;o:33,37;pa:34,36>58,31;ca:23,28>62,26;ca:31,34>64,36')
T('Rondo de tres equipos 4 vs 4 vs 4', 'mixta', 'I-R', ['rondo', 'posesión', 'presión', 'transición'],
  'Dos equipos poseen juntos (8 contra 4); el equipo que roba pasa a poseer con el otro y el que pierde defiende.',
  'Petos de tres colores y balones · 25 × 25 m',
  '@libre;z:38,20,24,24;a1:40,24;a2:60,24;a3:40,40;a4:60,40;c1:50,21;c2:61,32;c3:50,43;c4:39,32;b1:47,29;b2:53,29;b3:47,35;b4:53,35;o:41,25;pa:41,25>49,22;pa:51,22>60,31;pa:60,33>51,42')
T('Rondo posicional 4 + 3 vs 3', 'tactica', 'C-R', ['rondo', 'juego de posición', 'tercer hombre', 'posesión'],
  'Cuatro por fuera y tres dentro (los dos equipos de dentro se enfrentan 3 contra 3). Los de dentro buscan girarse y jugar con los de fuera.',
  'Conos, petos y balones · 20 × 20 m',
  '@libre;z:40,22,20,20;c:50,22;c:60,32;c:50,42;c:40,32;a1:46,29;a2:54,29;a3:50,36;b1:48,32;b2:53,33;b3:45,36;o:50,24;pa:50,24>46,28;pa:47,30>58,32;ca:54,29>55,27')
T('Rondo de presión 5 vs 3', 'mixta', 'C-R', ['rondo', 'presión', 'coberturas', 'robo'],
  'Los tres de dentro presionan coordinados: uno al balón, dos cerrando líneas. Si roban tres veces, cambian.',
  'Conos y balones · 18 × 18 m',
  '@libre;z:41,23,18,18;a1:50,23;a2:59,30;a3:56,40;a4:44,40;a5:41,30;b1:50,27;b2:54,34;b3:46,34;o:50,25;ca:50,27>50,25;ca:54,34>56,31;ca:46,34>45,32')

# =====================================================================
# 7. POSESIÓN Y JUEGO DE POSICIÓN
# =====================================================================
T('Posesión 4 vs 4 + 2 comodines', 'tactica', 'A-R', ['posesión', 'comodín', 'superioridad', 'apoyos'],
  'Juego de posesión con dos comodines que juegan siempre con el que tiene el balón (6 contra 4). 10 pases seguidos, punto.',
  'Petos y balones · 30 × 25 m',
  '@libre;z:35,20,30,24;c:35,32;c:65,32;a1:42,24;a2:58,24;a3:42,40;a4:58,40;b1:48,28;b2:54,30;b3:47,36;b4:55,37;o:43,25;pa:43,25>36,31;pa:36,33>42,38;pa:44,40>64,33')
T('Posesión 5 vs 5 + 3 en carriles', 'tactica', 'I-R', ['posesión', 'carriles', 'amplitud', 'juego de posición'],
  'Campo dividido en tres carriles: no puede haber más de dos jugadores del mismo equipo en un carril. Obliga a ocupar el ancho.',
  'Petos, conos y balones · 40 × 35 m',
  '@libre;z:30,15,40,34;z:30,15,13,34;z:57,15,13,34;a1:36,20;a2:36,44;a3:50,26;a4:64,22;a5:64,42;b1:42,30;b2:50,36;b3:56,28;b4:46,22;b5:58,40;c:50,15;c:50,49;c:30,32;o:37,21;pa:37,21>49,25;pa:51,26>63,22;pa:64,24>64,40')
T('Posesión con dirección 6 vs 6', 'tactica', 'I-R', ['posesión', 'progresión', 'pase en profundidad'],
  'Se puntúa pasando a un comodín situado en la línea de fondo contraria, que devuelve el balón y la posesión continúa hacia el otro lado.',
  'Petos, conos y balones · 45 × 35 m',
  '@libre;z:28,15,44,34;c:28,32;c:72,32;a1:36,22;a2:36,42;a3:48,32;a4:58,20;a5:58,44;a6:64,32;b1:42,28;b2:44,38;b3:54,26;b4:54,38;b5:62,26;b6:62,40;o:29,33;pa:29,33>35,23;pa:37,23>47,31;pa:49,32>63,32;pa:65,32>71,32')
T('Posesión en tres zonas', 'tactica', 'C-R', ['posesión', 'progresión', 'superar líneas', 'juego de posición'],
  'Tres zonas: el balón tiene que pasar de la primera a la tercera sin saltarse la del medio. Defensores fijos en cada zona.',
  'Petos, conos y balones · 60 × 40 m',
  '@libre;z:20,12,20,40;z:40,12,20,40;z:60,12,20,40;a4:26,24;a5:26,40;a6:34,32;b9:32,26;a8:46,22;a10:54,40;b6:50,30;b8:48,38;a9:70,32;a7:72,18;b4:68,26;b5:74,40;o:27,25;pa:27,25>45,22;pa:47,23>53,39;pa:55,40>69,33')
T('Juego de posición 7 vs 7 + 3', 'tactica', 'C-R', ['juego de posición', 'posesión', 'tercer hombre', 'carriles'],
  'Tres comodines (dos en los extremos y uno dentro). Ocupar las cinco calles y las alturas: encontrar siempre al hombre libre.',
  'Petos, conos y balones · 55 × 45 m',
  '@libre;z:22,10,56,44;c:22,32;c:78,32;c:50,32;a2:30,16;a3:30,48;a4:38,26;a5:38,38;a7:62,14;a11:62,50;a9:70,32;b1:34,30;b2:44,22;b3:44,42;b4:56,26;b5:56,38;b6:66,24;b7:66,40;o:23,33;pa:23,33>37,27;pa:39,27>49,31;pa:51,32>61,15;pa:62,16>70,30')
T('Posesión para cambiar de orientación', 'tactica', 'C-R', ['posesión', 'cambio de orientación', 'amplitud'],
  'Dos porterías pequeñas en cada lado de la misma banda: cada equipo marca en las del lado contrario al que empieza la jugada.',
  'Miniporterías, petos y balones · 50 × 40 m',
  '@libre;z:25,12,50,40;mh:35,12;mh:65,12;mh:35,52;mh:65,52;a1:32,20;a2:44,26;a3:56,22;a4:66,30;a5:50,40;b1:38,24;b2:50,28;b3:60,28;b4:58,40;o:33,21;pa:33,21>43,26;pa:45,27>65,30;co:66,32>66,46;ti:66,46>65,51.5')
T('Juego de posición 4 + 3 vs 4 en rombo', 'tactica', 'J-R', ['juego de posición', 'rombo', 'tercer hombre', 'superioridad'],
  'Rombo de cuatro comodines exteriores y tres interiores contra cuatro. Los interiores tienen que recibir perfilados para jugar hacia el lado contrario.',
  'Conos, petos y balones · rombo de 30 m',
  '@libre;k:50,10;k:72,32;k:50,54;k:28,32;c:50,10;c:72,32;c:50,54;c:28,32;a6:40,24;a8:60,24;a10:50,42;b1:50,20;b2:60,36;b3:40,36;b4:50,31;o:30,30;pa:31,30>38,25;pa:42,26>49,40;pa:52,41>70,33')
T('Posesión 8 vs 8 + 2 a campo medio', 'tactica', 'J-R', ['posesión', 'juego de posición', 'resistencia'],
  'Medio campo, dos comodines. 4 series de 4 minutos con mucha intensidad. Puntuar por 10 pases o por cambio de orientación de lado a lado.',
  'Petos y balones · medio campo',
  '@libre;z:10,6,80,52;c:10,32;c:90,32;a1:20,14;a2:20,50;a3:34,24;a4:34,40;a5:50,14;a6:50,50;a7:62,32;a8:74,22;b1:28,30;b2:42,18;b3:42,46;b4:52,26;b5:52,38;b6:66,20;b7:66,44;b8:78,32;o:21,15;pa:21,15>33,23;pa:35,24>49,15;pa:51,16>73,22')

# =====================================================================
# 8. JUEGOS REDUCIDOS Y PARTIDOS CONDICIONADOS
# =====================================================================
T('1 vs 1 a miniporterías', 'mixta', 'B-R', ['juego reducido', '1 vs 1', 'intermitente', 'regate'],
  'Duelos de 30-40 s en 15 × 10 m. Muy exigente: 4-6 repeticiones con descansos largos. Mucho regate y mucha defensa individual.',
  'Miniporterías y balones · 15 × 10 m',
  '@libre;z:42,27,16,10;m:42,32;m:58,32;a1:46,32;o:47.5,32;b1:53,31;co:47.5,32>52,35;co:52,35>57,33;ca:53,31>54,34')
T('2 vs 2 con apoyos laterales', 'mixta', 'A-R', ['juego reducido', '2 vs 2', 'apoyos', 'intermitente'],
  'Dos contra dos a miniporterías con dos apoyos en las bandas que juegan con el que tiene el balón a un toque.',
  'Miniporterías, petos y balones · 20 × 15 m',
  '@libre;z:40,24,20,16;m:40,32;m:60,32;c:50,24;c:50,40;a1:45,28;a2:46,36;b1:53,29;b2:54,37;o:46.5,29;pa:46.5,29>49,25;pa:51,25>55,36;ca:46,36>56,33;ti:56,34>59.5,32')
T('3 vs 3 con porteros', 'mixta', 'A-R', ['juego reducido', '3 vs 3', 'finalización', 'intermitente'],
  'Formato con muchos tiros y regates. 4 × 3 min con 2 min de pausa. Balones preparados alrededor para que no pare.',
  'Porterías, petos y balones · 25 × 20 m',
  '@libre;z:37,22,26,20;G:37,32;G:63,32;p:39.5,32;p:60.5,32;a1:44,27;a2:44,37;a3:51,32;b1:48,30;b2:54,26;b3:55,37;o:45.5,28;pa:45.5,28>50,31;co:51,32>57,33;ti:57,33>62.5,31')
T('4 vs 4 con porteros', 'mixta', 'I-R', ['juego reducido', '4 vs 4', 'transición', 'intermitente'],
  'Muy intenso, transiciones constantes. 4 × 4 min con 2-3 min de descanso. El gol tras robo en campo contrario vale doble.',
  'Porterías, petos y balones · 35 × 25 m',
  '@libre;z:32,20,36,24;G:32,32;G:68,32;p:34.5,32;p:65.5,32;a1:40,25;a2:40,39;a3:48,32;a4:57,27;b1:45,27;b2:46,37;b3:54,34;b4:60,30;o:41.5,26;pa:41.5,26>47,31;pa:49,32>56,28;co:57,28>62,31;ti:62,31>67.5,33')
T('4 vs 4 + 2 comodines exteriores', 'mixta', 'I-R', ['juego reducido', 'comodín', 'amplitud', 'finalización'],
  'Comodines en las bandas que solo juegan con el atacante: el gol tras centro del comodín vale doble.',
  'Porterías, petos y balones · 40 × 30 m',
  '@libre;z:30,17,40,30;G:30,32;G:70,32;p:32.5,32;p:67.5,32;c:50,17;c:50,47;a1:38,24;a2:40,40;a3:50,30;a4:58,36;b1:44,28;b2:46,38;b3:56,26;b4:62,32;o:51,31;pa:51,31>50,45;co:50,46>62,44;pa:62,44>65,34')
T('5 vs 5 con zona de finalización', 'tactica', 'I-R', ['juego reducido', 'finalización', 'llegada', '5 vs 5'],
  'Solo se puede tirar desde dentro de una zona marcada delante de cada portería. Obliga a progresar y a llegar con varios.',
  'Porterías, conos, petos y balones · 45 × 30 m',
  '@libre;z:27,17,46,30;z:27,17,10,30;z:63,17,10,30;G:27,32;G:73,32;p:29.5,32;p:70.5,32;a1:36,24;a2:36,40;a3:46,32;a4:56,24;a5:56,40;b1:42,28;b2:42,38;b3:52,30;b4:60,30;b5:62,38;o:37,25;pa:37,25>45,31;pa:47,32>55,39;co:56,40>65,36;ti:65,36>72.5,33')
T('6 vs 6 a porterías y miniporterías', 'tactica', 'C-R', ['juego reducido', 'amplitud', 'cambio de orientación', '6 vs 6'],
  'Cada equipo ataca una portería grande y dos miniporterías en las esquinas. La portería grande vale doble.',
  'Porterías, miniporterías, petos y balones · 50 × 40 m',
  '@libre;z:25,12,50,40;G:25,32;G:75,32;m:25,16;m:25,48;m:75,16;m:75,48;p:27.5,32;p:72.5,32;a1:32,20;a2:32,44;a3:42,32;a4:54,22;a5:54,42;a6:64,32;b1:38,26;b2:38,40;b3:48,28;b4:50,38;b5:60,24;b6:62,40;o:43,33;pa:43,33>53,23;co:54,22>70,18;ti:70,18>74.5,16')
T('7 vs 7 con carriles exteriores libres', 'tactica', 'C-R', ['juego reducido', 'amplitud', 'banda', 'centro'],
  'Dos carriles laterales donde no se puede defender: el que entra recibe libre y centra. Muchos centros y remates.',
  'Porterías, conos, petos y balones · 60 × 45 m',
  '@libre;z:20,9,60,46;z:20,9,60,7;z:20,48,60,7;G:20,32;G:80,32;p:22.5,32;p:77.5,32;a2:30,22;a3:30,42;a6:42,32;a8:52,24;a10:56,38;a9:66,32;a7:48,12;b1:36,30;b2:46,28;b3:48,40;b4:60,26;b5:62,40;b6:70,28;o:43,33;pa:43,33>48,14;co:48,12>70,12;pa:70,13>74,30;ca:66,32>75,31')
T('8 vs 8 + 2 comodines con porteros', 'tactica', 'J-R', ['juego reducido', 'superioridad', 'posesión', '8 vs 8'],
  'Dos comodines que juegan con el poseedor (10 contra 8). Exigencia táctica y física alta; 3 × 6 min.',
  'Porterías, petos y balones · 70 × 50 m',
  '@completo;z:15,7,70,50;G:15,32;G:85,32;p:17.5,32;p:82.5,32;c:50,7;c:50,57;a2:26,16;a3:26,48;a4:32,32;a6:44,24;a8:44,40;a7:58,14;a11:58,50;a9:68,32;b1:30,24;b2:30,40;b3:40,32;b4:52,20;b5:52,44;b6:62,26;b7:62,38;b8:74,32;o:33,33;pa:33,33>43,25;pa:45,25>57,15;co:58,14>70,20;pa:70,20>68,30')
T('Partido a dos toques', 'tactica', 'A-R', ['partido', 'partido condicionado', 'toques limitados', 'circulación'],
  'Partido con un máximo de dos toques por jugador: obliga a moverse sin balón y a perfilarse antes de recibir.',
  'Porterías, petos y balones',
  '@completo;z:6,6,88,52;G:6,32;G:94,32;p:9,32;p:91,32;a4:22,22;a5:22,42;a6:36,32;a8:50,22;a10:52,42;a9:66,32;b6:30,28;b8:44,30;b10:56,30;b4:70,26;b5:70,40;o:23,23;pa:23,23>35,31;pa:37,32>49,23;pa:51,23>65,31;T:50,62,Máximo 2 toques')
T('Partido: gol solo de cabeza o volea', 'tactica', 'I-R', ['partido', 'partido condicionado', 'centro', 'remate', 'juego aéreo'],
  'Solo vale el gol de cabeza o de volea: muchos centros, ataque al área y defensa de centros.',
  'Porterías, petos y balones · 60 × 45 m',
  '@libre;z:20,9,60,46;G:20,32;G:80,32;p:22.5,32;p:77.5,32;a7:62,12;o:63,13;a9:66,32;a10:64,42;b4:72,30;b5:72,38;co:63,13>72,12;pa:72,13>75,32;ca:66,32>74,31;ti:75,31>79.5,32')
T('Partido con zona de no presión', 'tactica', 'I-R', ['partido', 'partido condicionado', 'salida de balón'],
  'En la zona de salida de cada equipo el rival no puede entrar: se aprende a construir desde atrás sin prisas.',
  'Porterías, conos, petos y balones',
  '@completo;z:6,6,88,52;z:6,6,18,52;z:76,6,18,52;G:6,32;G:94,32;p:9,32;p:91,32;a4:16,22;a5:16,42;a6:30,32;a8:42,22;a9:58,32;b9:28,24;b10:28,40;b6:42,34;b4:66,26;o:10,32;pa:10,32>15,23;pa:17,23>29,31;pa:31,32>41,23;T:15,2,Sin presión')
T('Partido en superioridad 8 vs 6', 'tactica', 'J-R', ['partido', 'superioridad', 'presión', 'ataque organizado'],
  'Un equipo ataca con dos más y tiene que finalizar en menos de 20 s; el otro defiende en inferioridad y sale a la contra a miniporterías.',
  'Portería, miniporterías, petos y balones · medio campo',
  '@medio;G:98,32;p:95,32;mh:52,6;mh:52,58;a2:60,14;a3:60,50;a6:66,32;a8:72,22;a10:74,42;a7:80,12;a11:80,52;a9:84,32;b2:86,22;b3:86,42;b4:88,28;b5:88,36;b6:80,30;b8:78,38;o:67,33;pa:67,33>79,13;co:80,12>90,16;pa:90,16>84,30;ti:84,31>97,33')
T('Partido 11 vs 11 con temas', 'tactica', 'J-R', ['partido', '11 vs 11', 'sistema de juego'],
  'Partido a campo completo con un tema de la semana (presión alta, salida de balón, transiciones). El entrenador para y corrige.',
  'Campo completo, porterías, petos y balones',
  '@completo;G:2,32;G:98,32;p:5,32;p:95,32;a2:22,8;a4:16,24;a5:16,40;a3:22,56;a6:32,32;a8:40,22;a10:40,42;a7:52,10;a11:52,54;a9:60,32;b2:78,8;b4:84,24;b5:84,40;b3:78,56;b6:68,32;b8:62,22;b10:62,42;b7:50,18;b11:50,46;b9:44,32;o:33,33;pa:33,33>39,23;pa:41,22>51,11')

# =====================================================================
# 9. TÁCTICA OFENSIVA
# =====================================================================
T('Salida de balón con tres atrás', 'tactica', 'I-R', ['salida de balón', 'construcción', 'superioridad'],
  'El pivote se incrusta entre los centrales para salir 3 contra 2; los laterales suben y el balón progresa por fuera o por dentro.',
  'Portería, conos, petos y balones',
  '@completo;G:2,32;p:5,32;a4:16,20;a5:16,44;a6:13,32;a2:34,8;a3:34,56;a8:38,30;b9:26,26;b10:26,38;b8:44,32;o:7,32;pa:7,32>12,32;pa:14,32>16,42;pa:17,44>33,54;ca:38,30>42,44')
T('Salida de balón por banda', 'tactica', 'C-R', ['salida de balón', 'banda', 'triángulos'],
  'Triángulo central-lateral-interior en la banda: superar la primera presión con pases cortos y salir por dentro.',
  'Portería, conos, petos y balones',
  '@completo;G:2,32;p:5,32;a4:18,20;a5:18,44;a2:30,6;a8:30,18;a7:44,10;b9:26,26;b11:26,10;o:7,32;pa:7,32>17,21;pa:19,20>29,7;pa:30,8>30,16;pa:31,18>43,11;ca:44,10>52,8')
T('Salida en largo y segunda jugada', 'tactica', 'C-R', ['juego directo', 'segunda jugada', 'salida de balón'],
  'Saque largo del portero al 9, que prolonga o baja de cabeza; los mediocampistas atacan el rechace antes que el rival.',
  'Portería, petos y balones',
  '@completo;G:2,32;p:5,32;a9:56,28;b4:61,31;a10:46,22;a8:46,40;b6:51,36;o:7,32;ti:7,32>54,28;pa:56,26>50,24;ca:46,22>49,24;ca:46,40>53,33')
T('Progresión por fuera: lateral y extremo', 'tactica', 'I-R', ['ataque', 'banda', 'superioridad', 'centro', '2 vs 1'],
  'Lateral y extremo contra el lateral rival: el extremo fija por dentro y el lateral dobla por fuera para centrar.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a2:56,8;a7:66,12;b3:72,10;o:57,9;pa:57,9>65,12;co:66,12>70,18;ca:56,8>82,5;pa:70,18>81,6;pa:82,7>89,30;a9:76,32;ca:76,32>88,31')
T('Ataque contra bloque bajo', 'tactica', 'J-R', ['ataque posicional', 'bloque bajo', 'paciencia', 'circulación'],
  'Siete atacantes contra seis defensores encerrados en su área: mover el balón de lado a lado hasta encontrar el hueco o el centro.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;b2:84,18;b4:86,28;b5:86,36;b3:84,46;b6:78,26;b8:78,38;a2:66,8;a6:64,26;a8:64,40;a3:66,56;a10:74,32;a7:80,12;a9:84,32;o:65,27;pa:65,27>65,39;pa:65,41>66,54;pa:67,55>80,52;T:60,62,Paciencia')
T('Tercer hombre en ataque', 'tactica', 'C-R', ['tercer hombre', 'combinación', 'pase', 'ataque'],
  'Patrón: pase al delantero de espaldas, que juega de cara al mediocampista, quien encuentra al tercero en carrera a la espalda de la defensa.',
  'Portería, portero, maniquíes y balones',
  '@medio;G:98,32;p:95,32;M:82,26;M:82,38;a6:56,32;o:58,32;a9:76,32;a10:66,22;pa:58,32>74,32;pa:75,33>66,24;ca:56,32>62,36;ca:66,22>88,24;pa:66,24>87,25;ti:88,25>97,31')
T('Desmarque de ruptura y pase al espacio', 'tactica', 'I-R', ['ruptura', 'pase al espacio', 'desmarque', 'fuera de juego'],
  'Línea defensiva de cuatro: el atacante corre a la espalda en el momento del pase, sin caer en fuera de juego.',
  'Portería, portero, conos, petos y balones',
  '@medio;G:98,32;p:95,32;b2:78,14;b4:78,26;b5:78,38;b3:78,50;a6:60,32;o:62,32;a9:74,30;a11:72,46;ca:74,30>90,24;pa:62,32>89,25;ca:72,46>90,40;ti:90,25>97,31')
T('Contraataque 3 vs 2', 'tactica', 'A-R', ['contraataque', 'transición', 'superioridad', '3 vs 2'],
  'Tras robo, tres atacantes atacan a dos defensores que repliegan: conducción central, ataque de espacios y llegada en menos de 10 s.',
  'Porterías, porteros, petos y balones',
  '@completo;G:98,32;p:95,32;a8:40,32;o:42,32;a7:40,14;a11:40,50;b4:60,28;b5:60,38;co:42,32>62,32;ca:40,14>82,22;ca:40,50>82,44;pa:62,32>81,43;ti:82,43>97,34;ca:60,28>76,30')
T('Llegada de segunda línea', 'tactica', 'C-R', ['llegada', 'segunda línea', 'finalización', 'centro'],
  'El delantero arrastra a los centrales hacia el primer palo y el mediocampista llega desde atrás al punto de penalti.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a7:82,6;o:84,7;a9:78,30;a8:64,34;b4:84,30;b5:84,38;ca:78,30>90,26;ca:64,34>86,34;pa:85,8>86,34;ti:86,34>97,32')
T('Patrones ofensivos sin oposición', 'tactica', 'I-R', ['patrones', 'combinación', 'ataque', 'automatismos'],
  'Repetición de 3-4 combinaciones del equipo (pared, tercer hombre, cambio de orientación) contra maniquíes, hasta automatizarlas.',
  'Portería, maniquíes, conos y balones',
  '@medio;G:98,32;p:95,32;M:74,24;M:74,40;M:84,32;a4:52,40;a6:56,28;a10:66,32;a7:70,12;a9:80,20;o:53,39;pa:53,39>55,30;pa:57,29>65,32;pa:66,30>70,14;co:70,12>86,12;pa:86,13>90,30;ca:80,20>89,29')

# =====================================================================
# 10. TÁCTICA DEFENSIVA
# =====================================================================
T('Presión alta tras saque de puerta', 'tactica', 'C-R', ['presión alta', 'recuperación', 'presión'],
  'Los atacantes presionan la salida rival orientándola a banda; el resto del equipo se junta para robar en el segundo pase.',
  'Portería, petos y balones',
  '@completo;G:98,32;p:95,32;b4:84,22;b5:84,42;b2:74,8;b3:74,56;b6:76,32;o:93,32;a9:72,24;a10:70,40;a7:64,12;a8:60,30;pa:93,32>85,23;ca:72,24>82,23;ca:64,12>72,10;ca:60,30>72,30;ca:70,40>80,38')
T('Presión tras pérdida', 'tactica', 'I-R', ['presión tras pérdida', 'transición', 'reacción'],
  'En un espacio reducido, al perder el balón los más cercanos presionan inmediatamente durante 5-6 s; si no roban, repliegan.',
  'Conos, petos y balones · 30 × 30 m',
  '@libre;z:35,17,30,30;b1:50,32;o:51.5,33;b2:40,24;b3:60,42;a1:44,28;a2:56,28;a3:44,38;a4:58,38;ca:44,28>49,30;ca:56,28>52,30;ca:44,38>48,35;ca:58,38>60,40;T:50,13,5-6 s para recuperar')
T('Presión en banda y encierro', 'tactica', 'C-R', ['presión', 'banda', 'basculación'],
  'Cuando el balón llega a la banda, tres jugadores la cierran (uno al balón, uno por dentro, uno a la espalda) para robar junto a la línea.',
  'Conos, petos y balones · 35 × 22 m',
  '@libre;z:40,2,36,22;b2:56,6;o:57,7;b7:66,12;b6:48,16;a1:50,10;a2:62,18;a3:52,22;a4:44,8;ca:50,10>55,7;ca:62,18>64,13;ca:52,22>49,18;ca:44,8>52,4;T:58,28,Encerrar en banda')
T('Repliegue y defensa en bloque bajo', 'tactica', 'C-R', ['repliegue', 'bloque bajo', 'basculación', 'defensa'],
  'Tras pérdida, todos detrás del balón en menos de 6 s; dos líneas de cuatro juntas que basculan hacia el lado del balón.',
  'Portería, petos y balones',
  '@completo;G:2,32;p:5,32;a2:16,14;a4:16,26;a5:16,38;a3:16,50;a7:28,16;a6:28,28;a8:28,36;a11:28,48;b6:46,20;b8:48,40;o:47,21;pa:47,21>47,39;ca:28,28>30,32;ca:28,36>30,40;ca:16,26>18,30;ca:16,38>18,42')
T('Basculación de la línea de cuatro', 'tactica', 'C-R', ['línea defensiva', 'basculación', 'coberturas'],
  'La línea de cuatro se mueve junta según el balón, que los entrenadores mueven por fuera: el lado del balón presiona y los demás cubren.',
  'Conos, petos y balones',
  '@completo;G:2,32;p:5,32;a2:18,12;a4:18,26;a5:18,38;a3:18,52;c:40,8;c:46,32;c:40,56;o:41,9;pa:41,9>45,31;ca:18,12>22,20;ca:18,26>20,30;ca:18,38>20,42;ca:18,52>20,54')
T('Coberturas y permutas 2 vs 2', 'tactica', 'I-R', ['coberturas', 'permutas', 'defensa', '2 vs 2'],
  'Dos defensores contra dos atacantes: uno sale al balón y el otro cubre; si superan al primero, el segundo sale y el primero permuta.',
  'Miniporterías, conos y balones · 20 × 20 m',
  '@libre;z:40,22,20,20;mh:50,42;a1:45,24;o:46.5,25;a2:55,25;b1:47,31;b2:53,35;co:46.5,25>48,30;ca:47,31>47,28;ca:53,35>50,34;T:50,18,Uno sale, otro cubre')
T('Defensa del centro lateral', 'tactica', 'C-R', ['defensa', 'centro', 'juego aéreo', 'marcaje'],
  'Centros desde la banda contra tres rematadores: atacar el balón, cerrar el primer palo y cubrir el segundo.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a7:84,6;o:86,7;a9:78,28;a10:76,36;a11:80,44;b4:90,28;b5:88,36;b3:90,42;pa:86,7>88,30;ca:90,28>88,30;ca:78,28>86,30')
T('Línea defensiva y fuera de juego', 'tactica', 'J-R', ['línea defensiva', 'fuera de juego', 'coordinación'],
  'La línea sube junta cuando el poseedor no tiene presión y el balón va hacia atrás; baja cuando el pasador puede filtrar.',
  'Conos, petos y balones',
  '@completo;G:2,32;p:5,32;b2:24,14;b4:24,26;b5:24,38;b3:24,50;a9:22,30;a7:20,46;a6:44,32;o:45,33;pa:45,33>50,26;ca:24,14>30,14;ca:24,26>30,26;ca:24,38>30,38;ca:24,50>30,50;T:30,58,Subir juntos')
T('Defensa en inferioridad 3 vs 4', 'tactica', 'C-R', ['defensa', 'inferioridad', 'temporizar'],
  'Tres defensores contra cuatro atacantes: temporizar, cerrar el centro y forzar el juego hacia fuera hasta que llegue la ayuda.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a7:66,12;a9:68,28;a10:66,40;a11:64,52;o:69,29;b4:80,24;b5:80,36;b2:78,46;pa:69,29>65,39;ca:80,36>76,38;ca:80,24>80,30')

# =====================================================================
# 11. TRANSICIONES
# =====================================================================
T('Transiciones 4 vs 4 + porteros', 'mixta', 'I-R', ['transición', 'contraataque', 'repliegue'],
  'Al robar, salir rápido a la portería contraria; al perder, replegar. Al marcar, el entrenador mete otro balón al equipo que encajó.',
  'Porterías, petos y balones · 40 × 30 m',
  '@libre;z:22,14,56,36;G:22,32;G:78,32;p:25,32;p:75,32;a1:40,22;a2:40,42;a3:56,40;b1:54,30;b2:62,20;b3:46,32;o:52,31;co:52,31>36,31;ca:40,22>32,24;ca:62,20>40,20;pa:35,30>33,25;ti:31,24>22.5,30;T:50,10,Roba y sale rápido')
T('Oleadas 3 vs 2 + 2 vs 1', 'mixta', 'A-R', ['transición', 'superioridad', 'oleadas', 'contraataque'],
  'Tres atacan a dos; si roban, los dos defensores atacan contra uno de los atacantes en la otra portería. Continuo.',
  'Dos porterías, porteros y balones',
  '@completo;G:2,32;G:98,32;p:5,32;p:95,32;a7:40,20;a9:40,32;a11:40,44;o:42,32;b4:66,28;b5:66,36;co:42,32>60,32;pa:60,32>72,20;ti:72,20>97,30;ca:66,28>40,28;ca:66,36>40,36')
T('Transición defensa-ataque tras robo', 'tactica', 'C-R', ['transición', 'contraataque', 'primer pase'],
  'Robo en zona media: primer pase hacia delante en menos de 3 s, extremos atacando la espalda y llegada de tres al área.',
  'Porterías, petos y balones',
  '@completo;G:98,32;p:95,32;a6:40,32;b10:45,29;o:42,33;a7:46,10;a11:46,54;a9:56,32;pa:42,33>54,32;ca:46,10>80,20;ca:46,54>80,44;pa:57,32>79,21;ti:80,21>97,30;T:41,40,Robo')
T('Cambio de rol 5 vs 5', 'mixta', 'C-R', ['transición', 'cambio de rol', 'reacción'],
  'Partido 5 contra 5 en el que, a la señal, el equipo con balón tiene que dejarlo y defender: entrena la reacción mental.',
  'Porterías, petos y balones · 40 × 30 m',
  '@libre;z:30,17,40,30;G:30,32;G:70,32;a1:40,24;a2:40,40;a3:48,32;a4:56,24;a5:56,40;b1:44,28;b2:44,36;b3:52,28;b4:52,36;b5:62,32;o:49,33;T:50,12,¡Cambio!')

# =====================================================================
# 12. ACCIONES A BALÓN PARADO
# =====================================================================
T('Córner ofensivo al primer palo', 'tactica', 'I-R', ['balón parado', 'ABP', 'córner', 'estrategia'],
  'Bloqueo en el punto de penalti y desmarque al primer palo para prolongar; segundo rematador atacando el segundo palo.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a10:97,3;o:98,2;a5:82,30;a4:84,38;a9:80,24;b2:90,26;b4:90,34;b5:88,40;ca:82,30>92,24;ca:84,38>92,40;pa:98,3>92,24;ca:80,24>86,32')
T('Córner en corto', 'tactica', 'A-R', ['balón parado', 'ABP', 'córner', 'estrategia'],
  'Saque en corto, conducción hacia dentro para mejorar el ángulo y centro al punto de penalti.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a10:97,3;o:98,2;a7:90,8;pa:97,3>90,8;co:90,8>86,16;pa:86,16>89,32;a5:76,30;ca:76,30>88,32;b2:90,28;b4:90,38')
T('Córner defensivo en zona', 'tactica', 'I-R', ['balón parado', 'ABP', 'córner', 'defensa', 'zona'],
  'Seis defensores en zonas fijas del área pequeña y el punto de penalti: cada uno ataca el balón que cae en su zona.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;b10:97,3;o:98,2;a2:91,25;a3:90,32;a4:91,39;a5:86,28;a6:86,36;a8:80,32;b9:80,24;b5:78,36;ca:80,24>88,30;ca:78,36>88,36;pa:98,3>90,33;T:86,50,Defensa en zona')
T('Córner defensivo mixto', 'tactica', 'C-R', ['balón parado', 'ABP', 'córner', 'defensa', 'marcaje'],
  'Tres en zona en el área pequeña y el resto marcando al hombre a los mejores rematadores rivales.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;b10:97,3;o:98,2;a2:91,25;a3:90,32;a4:91,39;b9:80,25;a5:84,27;b5:80,38;a6:84,38;ca:80,25>87,29;ca:84,27>88,30')
T('Falta lateral ofensiva', 'tactica', 'I-R', ['balón parado', 'ABP', 'falta', 'estrategia'],
  'Lanzamiento tenso entre portero y defensa; desmarques en línea al primer palo, punto de penalti y segundo palo.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a8:70,10;o:72,11;a4:74,28;a5:74,36;a9:76,22;b2:84,26;b4:84,32;b5:84,38;pa:72,11>88,30;ca:74,28>89,30;ca:74,36>88,38;ca:76,22>90,24')
T('Falta directa frontal', 'tactica', 'B-R', ['balón parado', 'ABP', 'falta', 'tiro'],
  'Lanzamiento directo con barrera de maniquíes a 9 m. Variante: amago de un primer lanzador y tiro del segundo.',
  'Portería, portero, maniquíes y balones',
  '@medio;G:98,32;p:95,32;M:82,29;M:82,32;M:82,35;M:82,38;a10:70,32;a7:68,28;o:72,33;ti:72,33>97,27;T:64,46,Barrera a 9 m')
T('Saque de banda ofensivo', 'tactica', 'B-R', ['balón parado', 'ABP', 'saque de banda'],
  'Desmarque de apoyo y ruptura: uno viene a recibir al pie y otro ataca la espalda del lateral para recibir de cara.',
  'Portería, petos y balones',
  '@medio;G:98,32;p:95,32;a3:72,1.5;o:72,0.5;a7:76,10;a8:68,12;b2:74,18;pa:72,1.5>76,9;ca:68,12>82,14;pa:76,10>82,13;pa:82,14>90,30')
T('Saque de banda largo al área', 'tactica', 'C-R', ['balón parado', 'ABP', 'saque de banda', 'juego aéreo'],
  'Saque largo con la mano al primer palo: un jugador prolonga y el resto ataca el segundo palo y el rechace.',
  'Portería, portero, petos y balones',
  '@medio;G:98,32;p:95,32;a4:88,1.5;o:88,0.5;a5:86,22;a9:82,30;a10:76,36;b4:90,24;b5:88,32;pa:88,1.5>86,21;pa:86,22>92,36;ca:82,30>91,35;ca:76,36>86,40')

# =====================================================================
# 13. CALENTAMIENTOS CON BALÓN
# =====================================================================
T('Calentamiento en Y con balón', 'tecnica', 'A-R', ['calentamiento', 'pase', 'movilidad', 'activación'],
  'Rueda en Y con movilidad entre pases: skipping, talones, aperturas de cadera y desplazamientos laterales entre los conos.',
  'Conos y balones',
  '@libre;k:22,32;k:44,32;k:64,18;k:64,46;a1:22,32;a2:44,32;a3:64,18;a4:64,46;o:24,32;pa:24,32>42,32;pa:44,30>62,19;pa:64,20>64,44;ca:22,32>42,34;T:44,52,Movilidad entre pases')
T('Activación con rondo y sprint', 'mixta', 'C-R', ['calentamiento', 'rondo', 'activación', 'sprint'],
  'Rondo 5 contra 2 de 3 minutos; al silbato, todos esprintan 10 m hasta un cono y vuelven al rondo.',
  'Conos y balones',
  '@libre;z:40,24,16,16;a1:48,24;a2:56,30;a3:54,40;a4:42,40;a5:40,30;b1:46,31;b2:51,34;k:68,24;k:68,40;o:48,26;pa:48,26>53,38;ca:56,30>67,25;T:68,20,Sprint 10 m')
T('Calentamiento por parejas con pase y movilidad', 'tecnica', 'P-R', ['calentamiento', 'pase', 'movilidad'],
  'Por parejas: pase, el que pasa hace un ejercicio de movilidad (sentadilla, zancada, giro) y vuelve a recibir.',
  'Balones',
  '@libre;a1:35,26;a2:55,26;a3:35,40;a4:55,40;o:37,26;pa:37,26>53,26;pa:37,40>53,40;ca:35,40>35,36;T:45,48,Pase + movilidad')
