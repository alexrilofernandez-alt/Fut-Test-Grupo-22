-- 015 · Una sola tabla de técnica y táctica, con pizarra
-- Aprobada por Alejandro (Grupo 22) el 05/12/2026.
--
-- Táctica y técnica recogían casi los mismos datos, así que se juntan en una tabla:
--   tarea_tecnico_tactica: nombre, orientación (técnica, táctica o mixta), explicación,
--     material, vídeo y esquema (el dibujo de la pizarra, en JSON).
--   incluye_tecnico_tactica: qué ejercicios lleva cada sesión: minutos, series,
--     repeticiones, jugadores, espacio, contenido y observaciones (extras). Todo opcional.
-- Las tablas de la migración 014 se borran al final (solo tenían los ejercicios de serie
-- y ninguna sesión las usaba). Se aplicó en dos pasos para que la web publicada no
-- fallara: 015a (crear y copiar) antes de publicar la app nueva y 015b (borrar) después.
-- Las pizarras de los ejercicios de serie las guarda la app (ESQUEMAS_DE_SERIE en pizarra.js).
--
-- Formato del esquema (campo de 100 × 64):
--   { "v": 1, "elementos": [ { "t": "cono", "x": 30, "y": 14 },
--     { "t": "jugador", "x": 50, "y": 20, "eq": "a" | "b" | "c" (comodín) | "p" (portero), "n": "1" },
--     { "t": "balon", ... }, { "t": "porteria", "x", "y", "rot": 0 | 90 },
--     { "t": "zona", "x", "y", "w", "h" },
--     { "t": "pase" | "carrera" | "conduccion", "x1", "y1", "x2", "y2" } ] }

-- ===== 015a =====
create table public.tarea_tecnico_tactica (
  nombre_tarea text primary key,
  orientacion  text not null default 'mixta' check (orientacion in ('tecnica', 'tactica', 'mixta')),
  explicacion  text,
  material     text,
  video_url    text,
  esquema      jsonb
);

create table public.incluye_tecnico_tactica (
  id_sesion     bigint not null references public.sesion (id_sesion) on delete cascade,
  nombre_tarea  text   not null references public.tarea_tecnico_tactica (nombre_tarea) on update cascade on delete restrict,
  tiempo_min    numeric  check (tiempo_min is null or tiempo_min > 0),
  series        smallint check (series is null or series > 0),
  repeticiones  smallint check (repeticiones is null or repeticiones > 0),
  jugadores     text,
  espacio       text,
  contenido     text,
  observaciones text,
  primary key (id_sesion, nombre_tarea)
);

alter table public.tarea_tecnico_tactica   enable row level security;
alter table public.incluye_tecnico_tactica enable row level security;
revoke all on public.tarea_tecnico_tactica, public.incluye_tecnico_tactica from anon;
grant select, insert, update, delete on public.tarea_tecnico_tactica, public.incluye_tecnico_tactica to authenticated;

create policy "todos ven tareas tecnico tacticas" on public.tarea_tecnico_tactica
  for select to authenticated using (true);
create policy "staff gestiona tareas tecnico tacticas" on public.tarea_tecnico_tactica
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());
create policy "staff gestiona incluye_tecnico_tactica" on public.incluye_tecnico_tactica
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_tecnico_tactica" on public.incluye_tecnico_tactica
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

-- Los ejercicios de serie (con su explicación y material) pasan de las tablas de la 014
insert into public.tarea_tecnico_tactica (nombre_tarea, orientacion, explicacion, material)
  select nombre_tarea, 'tactica', explicacion, material from public.tarea_tactica
  union all
  select nombre_tarea, 'tecnica', explicacion, material from public.tarea_tecnica
on conflict do nothing;
update public.tarea_tecnico_tactica set orientacion = 'mixta' where nombre_tarea in ('Rondo 4 vs 2', 'Transiciones 4 vs 4 + porteros');

-- ===== 015b (después de publicar la app nueva) =====
drop table if exists public.incluye_tactica;
drop table if exists public.incluye_tecnica;
drop table if exists public.tarea_tactica;
drop table if exists public.tarea_tecnica;
