-- 014 · Tareas de táctica y de técnica
-- Aprobada por Alejandro (Grupo 22) el 05/12/2026.
--
-- Igual que los otros tipos de tarea: un catálogo (tarea_*) y una tabla que dice
-- qué tareas lleva cada sesión y con qué datos (incluye_*). Todo opcional salvo
-- el nombre de la tarea y la sesión.

-- ---------- Catálogos ----------
create table public.tarea_tactica (
  nombre_tarea text primary key,
  explicacion  text,
  material     text,
  video_url    text
);

create table public.tarea_tecnica (
  nombre_tarea text primary key,
  explicacion  text,
  material     text,
  video_url    text
);

-- ---------- Qué tareas lleva cada sesión ----------
-- Táctica: minutos, bloques (series), jugadores (p. ej. «7 vs 7 + 2 comodines»),
-- espacio (p. ej. «40 × 30 m») y contenido táctico (p. ej. «Salida de balón»).
create table public.incluye_tactica (
  id_sesion    bigint not null references public.sesion (id_sesion) on delete cascade,
  nombre_tarea text   not null references public.tarea_tactica (nombre_tarea) on update cascade on delete restrict,
  tiempo_min   numeric  check (tiempo_min is null or tiempo_min > 0),
  series       smallint check (series is null or series > 0),
  jugadores    text,
  espacio      text,
  contenido    text,
  primary key (id_sesion, nombre_tarea)
);

-- Técnica: minutos, series, repeticiones, espacio y gesto técnico
-- (p. ej. «Pase interior», «Control orientado», «Finalización»).
create table public.incluye_tecnica (
  id_sesion    bigint not null references public.sesion (id_sesion) on delete cascade,
  nombre_tarea text   not null references public.tarea_tecnica (nombre_tarea) on update cascade on delete restrict,
  tiempo_min   numeric  check (tiempo_min is null or tiempo_min > 0),
  series       smallint check (series is null or series > 0),
  repeticiones smallint check (repeticiones is null or repeticiones > 0),
  espacio      text,
  gesto        text,
  primary key (id_sesion, nombre_tarea)
);

-- ---------- Seguridad (igual que el resto de tareas, migración 010) ----------
alter table public.tarea_tactica   enable row level security;
alter table public.tarea_tecnica   enable row level security;
alter table public.incluye_tactica enable row level security;
alter table public.incluye_tecnica enable row level security;

revoke all on public.tarea_tactica, public.tarea_tecnica, public.incluye_tactica, public.incluye_tecnica from anon;
grant select, insert, update, delete on
  public.tarea_tactica, public.tarea_tecnica, public.incluye_tactica, public.incluye_tecnica
  to authenticated;

-- Catálogos: los ve cualquiera con sesión; solo los cambia el cuerpo técnico
create policy "todos ven tareas de tactica" on public.tarea_tactica
  for select to authenticated using (true);
create policy "staff gestiona tareas de tactica" on public.tarea_tactica
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());
create policy "todos ven tareas de tecnica" on public.tarea_tecnica
  for select to authenticated using (true);
create policy "staff gestiona tareas de tecnica" on public.tarea_tecnica
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

-- Tareas de cada sesión: el cuerpo técnico, las de sus equipos; el jugador, las de las sesiones que ve
create policy "staff gestiona incluye_tactica" on public.incluye_tactica
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_tactica" on public.incluye_tactica
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));
create policy "staff gestiona incluye_tecnica" on public.incluye_tecnica
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_tecnica" on public.incluye_tecnica
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

-- ---------- Ejercicios de serie para empezar ----------
insert into public.tarea_tactica (nombre_tarea, explicacion, material) values
  ('Rondo 4 vs 2', 'Cuatro mantienen el balón y dos presionan; quien pierde el balón entra a presionar.', 'Conos y balones'),
  ('Posesión 6 vs 6 + 2 comodines', 'Mantener la posesión con superioridad gracias a los comodines.', 'Petos, conos y balones'),
  ('Juego de posición 7 vs 7 + 3', 'Posesión por zonas para progresar y fijar rivales.', 'Petos, conos y balones'),
  ('Salida de balón', 'Iniciar el juego desde el portero ante presión rival.', 'Petos, porterías y balones'),
  ('Presión tras pérdida', 'Recuperar el balón en los segundos siguientes a perderlo.', 'Petos y balones'),
  ('Ataque contra defensa 6 vs 5', 'Ataque organizado contra defensa en inferioridad.', 'Petos, portería y balones'),
  ('Transiciones 4 vs 4 + porteros', 'Cambios rápidos de ataque a defensa al recuperar o perder.', 'Petos, porterías y balones'),
  ('Partido condicionado', 'Partido con reglas que obligan a trabajar el contenido del día.', 'Petos, porterías y balones'),
  ('Balón parado ofensivo', 'Córners y faltas a favor: movimientos y bloqueos.', 'Balones y portería'),
  ('Balón parado defensivo', 'Córners y faltas en contra: marcajes y zona.', 'Balones y portería')
on conflict do nothing;

insert into public.tarea_tecnica (nombre_tarea, explicacion, material) values
  ('Pase y control en parejas', 'Pases a uno y dos toques alternando pierna.', 'Conos y balones'),
  ('Rueda de pases', 'Circuito de pases con desmarque y cambio de posición.', 'Conos y balones'),
  ('Conducción con cambios de dirección', 'Conducir entre conos cambiando de ritmo y de dirección.', 'Conos y balones'),
  ('Regate 1 vs 1', 'Superar al defensor en espacio reducido.', 'Conos, petos y balones'),
  ('Control orientado', 'Recibir orientando el cuerpo hacia el siguiente pase.', 'Conos y balones'),
  ('Finalización tras centro', 'Remate a portería tras centro desde banda.', 'Balones y portería'),
  ('Tiro a portería', 'Golpeo a portería desde distintas posiciones.', 'Balones y portería'),
  ('Juego de cabeza', 'Despejes y remates de cabeza por parejas.', 'Balones')
on conflict do nothing;
