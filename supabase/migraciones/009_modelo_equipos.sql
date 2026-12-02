-- =====================================================================
-- 009_modelo_equipos.sql · Fut-Test (Grupo 22)
-- Aprobada por el grupo y aplicada en Supabase el 02/12/2026.
--
-- Deja la base de datos igual que el modelo E-R nuevo (docs/modelo-er.json).
-- Todas las tablas están vacías, así que no se pierde ningún dato.
--
-- Resumen de cambios:
--   1. Tabla nueva "equipo" (con temporada).
--      Jugador N:1 Equipo (JUEGA EN) -> jugador.id_equipo, obligatorio.
--   2. Tablas nuevas "cuerpo_tecnico" y "dirige" (cuerpo técnico N:M equipo,
--      con el rol de cada persona en cada equipo).
--   3. "jugador": + email (con el que el jugador entrará en la app).
--   4. "sesion": la clave pasa de "fecha" a "id_sesion" (para poder tener
--      dos sesiones el mismo día o dos equipos entrenando el mismo día).
--      + id_equipo (ENTRENA), + tipo, + visible_jugadores.
--      Por eso "realiza", "resultado" y los 5 "incluye_*" pasan a apuntar
--      a id_sesion en vez de a fecha.
--   5. "realiza": + minutos (carga = RPE x minutos).
--   6. "test": + categoria, + mas_es_mejor.
--   7. Tablas nuevas "tarea_readaptacion" y "se_prescribe"
--      (lesión N:M tarea de readaptación).
--   8. Seguridad de las tablas nuevas: igual que el resto (ver 002).
--      La seguridad POR EQUIPO (cada entrenador solo ve lo suyo) irá en
--      una migración aparte.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) EQUIPO y JUEGA EN
-- ---------------------------------------------------------------------

create table public.equipo (
  id_equipo  bigint generated always as identity primary key,  -- número que se pone solo
  nombre     text not null,                                     -- p. ej. "Juvenil A"
  categoria  text,                                              -- p. ej. "Juvenil", "Senior"
  temporada  text check (temporada ~ '^[0-9]{4}/[0-9]{2}$')     -- formato "2026/27"
);

comment on table public.equipo is 'Equipos. Separa los datos de cada equipo: cada entrenador ve solo los suyos';

-- Cada jugador pertenece a un solo equipo, y siempre a uno (obligatorio).
-- "restrict": no se puede borrar un equipo que todavía tiene jugadores.
alter table public.jugador
  add column id_equipo bigint not null
    references public.equipo (id_equipo) on delete restrict;

create index jugador_id_equipo_idx on public.jugador (id_equipo);

-- ---------------------------------------------------------------------
-- 2) CUERPO TÉCNICO y DIRIGE
-- ---------------------------------------------------------------------

-- id_usuario es el mismo identificador que la cuenta de Supabase Auth
-- (auth.users). Si se borra la cuenta, se borra también su ficha.
create table public.cuerpo_tecnico (
  id_usuario        uuid primary key references auth.users (id) on delete cascade,
  nombre_apellidos  text not null,
  email             text not null unique
);

comment on table public.cuerpo_tecnico is 'Personas del cuerpo técnico con cuenta en la app (entrenador, preparador físico, fisio...)';

-- N:M: una persona puede estar en varios equipos y un equipo tiene varias
-- personas. El rol va aquí porque depende del equipo.
create table public.dirige (
  id_usuario  uuid   not null references public.cuerpo_tecnico (id_usuario) on delete cascade,
  id_equipo   bigint not null references public.equipo (id_equipo)          on delete cascade,
  rol         text   not null
    check (rol in ('entrenador', 'preparador_fisico', 'fisioterapeuta', 'otro')),
  primary key (id_usuario, id_equipo)
);

create index dirige_id_equipo_idx on public.dirige (id_equipo);

-- ---------------------------------------------------------------------
-- 3) JUGADOR: email para su cuenta
-- ---------------------------------------------------------------------

alter table public.jugador
  add column email text unique;   -- opcional: se puede dar de alta al jugador antes de que tenga cuenta

-- ---------------------------------------------------------------------
-- 4) SESIÓN: nueva clave id_sesion
-- Primero se sueltan las tablas que apuntaban a sesion(fecha), luego se
-- cambia la clave de sesion y al final se vuelven a enlazar con id_sesion.
-- ---------------------------------------------------------------------

alter table public.resultado                drop constraint resultado_fecha_fkey;
alter table public.realiza                  drop constraint realiza_fecha_fkey;
alter table public.incluye_resistencia      drop constraint incluye_resistencia_fecha_fkey;
alter table public.incluye_fuerza           drop constraint incluye_fuerza_fecha_fkey;
alter table public.incluye_salto            drop constraint incluye_salto_fecha_fkey;
alter table public.incluye_cambio_direccion drop constraint incluye_cambio_direccion_fecha_fkey;
alter table public.incluye_sprint           drop constraint incluye_sprint_fecha_fkey;

alter table public.sesion drop constraint sesion_pkey;

alter table public.sesion
  add column id_sesion bigint generated always as identity primary key,
  -- ENTRENA: cada sesión es de un equipo (obligatorio)
  add column id_equipo bigint not null
    references public.equipo (id_equipo) on delete cascade,
  -- entrenamiento, partido o individual (sesión solo para algún jugador)
  add column tipo text not null default 'entrenamiento'
    check (tipo in ('entrenamiento', 'partido', 'individual')),
  -- el cuerpo técnico decide si los jugadores la ven; por defecto, no
  add column visible_jugadores boolean not null default false;

-- la fecha sigue siendo obligatoria, pero ya no es la clave
create index sesion_equipo_fecha_idx on public.sesion (id_equipo, fecha);

-- REALIZA: jugador N:M sesión, con RPE y minutos
alter table public.realiza drop constraint realiza_pkey;
alter table public.realiza drop column fecha;
alter table public.realiza
  add column id_sesion bigint not null
    references public.sesion (id_sesion) on delete cascade,
  add column minutos smallint check (minutos between 0 and 600),
  add primary key (id_sesion, dni);
create index realiza_dni_idx on public.realiza (dni);

-- RESULTADO: ahora apunta a id_sesion
alter table public.resultado drop constraint resultado_pkey;
alter table public.resultado drop column fecha;
alter table public.resultado
  add column id_sesion bigint not null
    references public.sesion (id_sesion) on delete restrict,
  add primary key (dni, nombre_test, id_sesion, parametro, lado);
create index resultado_id_sesion_idx on public.resultado (id_sesion);

-- INCLUYE_*: sesión N:M cada tipo de tarea
alter table public.incluye_resistencia drop constraint incluye_resistencia_pkey;
alter table public.incluye_resistencia drop column fecha;
alter table public.incluye_resistencia
  add column id_sesion bigint not null references public.sesion (id_sesion) on delete cascade,
  add primary key (id_sesion, nombre_tarea);

alter table public.incluye_fuerza drop constraint incluye_fuerza_pkey;
alter table public.incluye_fuerza drop column fecha;
alter table public.incluye_fuerza
  add column id_sesion bigint not null references public.sesion (id_sesion) on delete cascade,
  add primary key (id_sesion, nombre_tarea);

alter table public.incluye_salto drop constraint incluye_salto_pkey;
alter table public.incluye_salto drop column fecha;
alter table public.incluye_salto
  add column id_sesion bigint not null references public.sesion (id_sesion) on delete cascade,
  add primary key (id_sesion, nombre_tarea);

alter table public.incluye_cambio_direccion drop constraint incluye_cambio_direccion_pkey;
alter table public.incluye_cambio_direccion drop column fecha;
alter table public.incluye_cambio_direccion
  add column id_sesion bigint not null references public.sesion (id_sesion) on delete cascade,
  add primary key (id_sesion, nombre_tarea);

alter table public.incluye_sprint drop constraint incluye_sprint_pkey;
alter table public.incluye_sprint drop column fecha;
alter table public.incluye_sprint
  add column id_sesion bigint not null references public.sesion (id_sesion) on delete cascade,
  add primary key (id_sesion, nombre_tarea);

-- ---------------------------------------------------------------------
-- 6) TEST: categoría y si más es mejor
-- ---------------------------------------------------------------------

alter table public.test
  add column categoria text
    check (categoria in ('salto', 'velocidad', 'cambio_direccion', 'resistencia', 'fuerza', 'otra')),
  -- true: un valor más alto es mejor (CMJ). false: más bajo es mejor (sprint en segundos)
  add column mas_es_mejor boolean not null default true;

-- ---------------------------------------------------------------------
-- 7) READAPTACIÓN: catálogo y SE PRESCRIBE (lesión N:M tarea)
-- ---------------------------------------------------------------------

create table public.tarea_readaptacion (
  nombre_tarea  text primary key,
  explicacion   text,
  material      text,
  video_url     text
);

create table public.se_prescribe (
  id_lesion        bigint not null references public.lesion (id) on delete cascade,
  nombre_tarea     text   not null references public.tarea_readaptacion (nombre_tarea)
                     on update cascade on delete restrict,
  series           smallint check (series > 0),
  repeticiones     smallint check (repeticiones > 0),
  visible_jugador  boolean not null default false,   -- el cuerpo técnico decide si el lesionado lo ve
  primary key (id_lesion, nombre_tarea)
);

create index se_prescribe_tarea_idx on public.se_prescribe (nombre_tarea);

comment on table public.se_prescribe is 'Ejercicios de readaptación mandados para una lesión (solo lesionados)';

-- ---------------------------------------------------------------------
-- 8) SEGURIDAD de las tablas nuevas (igual que en 002)
--    anon (sin sesión): nada. authenticated (con sesión): todo.
-- ---------------------------------------------------------------------

alter table public.equipo             enable row level security;
alter table public.cuerpo_tecnico     enable row level security;
alter table public.dirige             enable row level security;
alter table public.tarea_readaptacion enable row level security;
alter table public.se_prescribe       enable row level security;

revoke all on public.equipo, public.cuerpo_tecnico, public.dirige,
              public.tarea_readaptacion, public.se_prescribe
  from anon;

grant select, insert, update, delete on
  public.equipo, public.cuerpo_tecnico, public.dirige,
  public.tarea_readaptacion, public.se_prescribe
  to authenticated;

create policy "usuarios con sesion gestionan equipos"
  on public.equipo for all to authenticated using (true) with check (true);

create policy "usuarios con sesion gestionan cuerpo tecnico"
  on public.cuerpo_tecnico for all to authenticated using (true) with check (true);

create policy "usuarios con sesion gestionan dirige"
  on public.dirige for all to authenticated using (true) with check (true);

create policy "usuarios con sesion gestionan tareas de readaptacion"
  on public.tarea_readaptacion for all to authenticated using (true) with check (true);

create policy "usuarios con sesion gestionan se_prescribe"
  on public.se_prescribe for all to authenticated using (true) with check (true);

commit;
