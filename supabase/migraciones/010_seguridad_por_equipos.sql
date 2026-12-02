-- =====================================================================
-- 010_seguridad_por_equipos.sql · Fut-Test (Grupo 22)
-- Aprobada por el grupo y aplicada en Supabase el 02/12/2026.
--
-- Hasta ahora (002 y 009) cualquier cuenta con sesión iniciada podía ver
-- y cambiar TODO. Esta migración cambia las políticas RLS (las reglas que
-- dicen quién puede ver o cambiar cada fila) para que:
--
--   * CUERPO TÉCNICO (tiene fila en cuerpo_tecnico y en dirige):
--       ve y gestiona SOLO los datos de los equipos que lleva.
--   * JUGADOR (su email de Supabase Auth coincide con jugador.email):
--       ve sus propios datos, las sesiones de su equipo marcadas como
--       visibles (las individuales, solo si son suyas) y la readaptación
--       que le hayan dejado ver. Puede rellenar su wellness y su RPE.
--   * CATÁLOGOS (test y tareas): los ve cualquiera con sesión; solo el
--       cuerpo técnico puede añadir, cambiar o borrar.
--   * Sin sesión iniciada: nada (como antes).
--
-- Cómo se hace:
--   1. Funciones de ayuda en un esquema "privado" (no accesible desde la
--      web) que responden preguntas como "¿qué equipos llevo?" o "¿cuál es
--      mi DNI?". Se usan dentro de las políticas.
--   2. Función crear_equipo(): crea el equipo y te une a él en "dirige" de
--      una vez. Hace falta porque, con las reglas nuevas, no podrías ver
--      un equipo recién creado hasta estar unido a él.
--   3. Se borran las políticas antiguas ("usuarios con sesion gestionan…")
--      y se crean las nuevas, tabla por tabla.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) FUNCIONES DE AYUDA
-- "security definer": se ejecutan con permisos de administrador para poder
-- consultar las tablas sin caer en las propias reglas (si no, una regla de
-- "dirige" que mira "dirige" se llamaría a sí misma sin fin).
-- "set search_path = ''": obliga a escribir public.tabla, por seguridad.
-- ---------------------------------------------------------------------

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- Equipos que lleva el usuario conectado (cuerpo técnico)
create or replace function privado.mis_equipos()
returns setof bigint
language sql stable security definer set search_path = ''
as $$
  select id_equipo from public.dirige where id_usuario = auth.uid()
$$;

-- ¿Es el usuario conectado miembro de algún cuerpo técnico?
create or replace function privado.es_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.dirige where id_usuario = auth.uid())
$$;

-- DNI del jugador cuyo email coincide con el de la cuenta conectada
create or replace function privado.mi_dni()
returns text
language sql stable security definer set search_path = ''
as $$
  select dni from public.jugador
  where email is not null and lower(email) = lower(auth.jwt() ->> 'email')
  limit 1
$$;

-- Equipo del jugador conectado
create or replace function privado.mi_equipo_jugador()
returns bigint
language sql stable security definer set search_path = ''
as $$
  select id_equipo from public.jugador
  where email is not null and lower(email) = lower(auth.jwt() ->> 'email')
  limit 1
$$;

-- Equipo de un jugador / de una sesión / de una lesión
create or replace function privado.equipo_de_jugador(p_dni text)
returns bigint
language sql stable security definer set search_path = ''
as $$ select id_equipo from public.jugador where dni = p_dni $$;

create or replace function privado.equipo_de_sesion(p_id_sesion bigint)
returns bigint
language sql stable security definer set search_path = ''
as $$ select id_equipo from public.sesion where id_sesion = p_id_sesion $$;

create or replace function privado.dni_de_lesion(p_id_lesion bigint)
returns text
language sql stable security definer set search_path = ''
as $$ select dni from public.lesion where id = p_id_lesion $$;

-- ¿Puede el jugador conectado ver esta sesión?
-- Tiene que ser de su equipo y estar visible. Si es individual, además
-- tiene que aparecer él en "realiza".
create or replace function privado.jugador_ve_sesion(p_id_sesion bigint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.sesion s
    where s.id_sesion = p_id_sesion
      and s.visible_jugadores
      and s.id_equipo = privado.mi_equipo_jugador()
      and (s.tipo <> 'individual' or exists (
            select 1 from public.realiza r
            where r.id_sesion = s.id_sesion and r.dni = privado.mi_dni()))
  )
$$;

-- ¿Comparte equipo el usuario conectado con esta persona del cuerpo técnico?
create or replace function privado.comparte_equipo(p_id_usuario uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.dirige
    where id_usuario = p_id_usuario
      and id_equipo in (select id_equipo from public.dirige where id_usuario = auth.uid())
  )
$$;

revoke all on all functions in schema privado from public, anon;
grant execute on all functions in schema privado to authenticated;

-- ---------------------------------------------------------------------
-- 2) CREAR EQUIPO (equipo + dirige de una vez)
-- Solo puede usarla alguien con ficha en cuerpo_tecnico.
-- ---------------------------------------------------------------------

create or replace function public.crear_equipo(
  p_nombre text, p_categoria text, p_temporada text, p_rol text
)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  nuevo_id bigint;
begin
  if not exists (select 1 from public.cuerpo_tecnico where id_usuario = auth.uid()) then
    raise exception 'Solo el cuerpo técnico puede crear equipos' using errcode = '42501';
  end if;

  insert into public.equipo (nombre, categoria, temporada)
  values (p_nombre, p_categoria, p_temporada)
  returning id_equipo into nuevo_id;

  insert into public.dirige (id_usuario, id_equipo, rol)
  values (auth.uid(), nuevo_id, p_rol);

  return nuevo_id;
end;
$$;

revoke all on function public.crear_equipo(text, text, text, text) from public, anon;
grant execute on function public.crear_equipo(text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3) BORRAR LAS POLÍTICAS ANTIGUAS ("todo para todos con sesión")
-- ---------------------------------------------------------------------

drop policy "usuarios con sesion gestionan jugadores"                       on public.jugador;
drop policy "usuarios con sesion gestionan test"                            on public.test;
drop policy "usuarios con sesion gestionan sesiones"                        on public.sesion;
drop policy "usuarios con sesion gestionan resultados"                      on public.resultado;
drop policy "usuarios con sesion gestionan realiza"                         on public.realiza;
drop policy "usuarios con sesion gestionan tareas de resistencia"           on public.tarea_resistencia;
drop policy "usuarios con sesion gestionan tareas de fuerza"                on public.tarea_fuerza;
drop policy "usuarios con sesion gestionan tareas de salto"                 on public.tarea_salto;
drop policy "usuarios con sesion gestionan tareas de cambio de direccion"   on public.tarea_cambio_direccion;
drop policy "usuarios con sesion gestionan tareas de sprint"                on public.tarea_sprint;
drop policy "usuarios con sesion gestionan incluye_resistencia"             on public.incluye_resistencia;
drop policy "usuarios con sesion gestionan incluye_fuerza"                  on public.incluye_fuerza;
drop policy "usuarios con sesion gestionan incluye_salto"                   on public.incluye_salto;
drop policy "usuarios con sesion gestionan incluye_cambio_direccion"        on public.incluye_cambio_direccion;
drop policy "usuarios con sesion gestionan incluye_sprint"                  on public.incluye_sprint;
drop policy "usuarios con sesion gestionan lesiones"                        on public.lesion;
drop policy "usuarios con sesion gestionan bienestar"                       on public.bienestar;
drop policy "usuarios con sesion gestionan equipos"                         on public.equipo;
drop policy "usuarios con sesion gestionan cuerpo tecnico"                  on public.cuerpo_tecnico;
drop policy "usuarios con sesion gestionan dirige"                          on public.dirige;
drop policy "usuarios con sesion gestionan tareas de readaptacion"          on public.tarea_readaptacion;
drop policy "usuarios con sesion gestionan se_prescribe"                    on public.se_prescribe;

-- ---------------------------------------------------------------------
-- 4) POLÍTICAS NUEVAS
-- using (...)      -> qué filas puede VER / cambiar / borrar
-- with check (...) -> qué filas puede GUARDAR
-- Si hay varias políticas para la misma acción, basta con cumplir UNA.
-- ---------------------------------------------------------------------

-- EQUIPO: el cuerpo técnico ve y cambia sus equipos; el jugador ve el suyo.
-- Los equipos nuevos se crean con crear_equipo() (por eso no hay "insert").
create policy "staff ve sus equipos" on public.equipo
  for select to authenticated
  using (id_equipo in (select privado.mis_equipos()));
create policy "jugador ve su equipo" on public.equipo
  for select to authenticated
  using (id_equipo = privado.mi_equipo_jugador());
create policy "staff cambia sus equipos" on public.equipo
  for update to authenticated
  using (id_equipo in (select privado.mis_equipos()))
  with check (id_equipo in (select privado.mis_equipos()));
create policy "staff borra sus equipos" on public.equipo
  for delete to authenticated
  using (id_equipo in (select privado.mis_equipos()));

-- CUERPO TÉCNICO: cada uno crea y cambia su propia ficha (los jugadores no
-- pueden crearse ficha de staff); ve la suya y la de sus compañeros de equipo.
create policy "ve su ficha y la de sus companeros" on public.cuerpo_tecnico
  for select to authenticated
  using (id_usuario = auth.uid() or privado.comparte_equipo(id_usuario));
create policy "crea su propia ficha" on public.cuerpo_tecnico
  for insert to authenticated
  with check (id_usuario = auth.uid() and privado.mi_dni() is null);
create policy "cambia su propia ficha" on public.cuerpo_tecnico
  for update to authenticated
  using (id_usuario = auth.uid())
  with check (id_usuario = auth.uid());

-- DIRIGE: el cuerpo técnico de un equipo ve quién lo lleva y puede añadir,
-- cambiar o quitar personas de ese equipo.
create policy "staff gestiona dirige de sus equipos" on public.dirige
  for all to authenticated
  using (id_equipo in (select privado.mis_equipos()))
  with check (id_equipo in (select privado.mis_equipos()));

-- JUGADOR
create policy "staff gestiona jugadores de sus equipos" on public.jugador
  for all to authenticated
  using (id_equipo in (select privado.mis_equipos()))
  with check (id_equipo in (select privado.mis_equipos()));
create policy "jugador ve su ficha" on public.jugador
  for select to authenticated
  using (dni = privado.mi_dni());

-- SESIÓN
create policy "staff gestiona sesiones de sus equipos" on public.sesion
  for all to authenticated
  using (id_equipo in (select privado.mis_equipos()))
  with check (id_equipo in (select privado.mis_equipos()));
create policy "jugador ve sesiones visibles" on public.sesion
  for select to authenticated
  using (privado.jugador_ve_sesion(id_sesion));

-- REALIZA (RPE y minutos)
create policy "staff gestiona realiza de sus equipos" on public.realiza
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos())
              and privado.equipo_de_jugador(dni) in (select privado.mis_equipos()));
create policy "jugador ve su realiza" on public.realiza
  for select to authenticated
  using (dni = privado.mi_dni());
create policy "jugador rellena su rpe" on public.realiza
  for update to authenticated
  using (dni = privado.mi_dni())
  with check (dni = privado.mi_dni()
              and privado.equipo_de_sesion(id_sesion) = privado.mi_equipo_jugador());

-- RESULTADO
create policy "staff gestiona resultados de sus equipos" on public.resultado
  for all to authenticated
  using (privado.equipo_de_jugador(dni) in (select privado.mis_equipos()))
  with check (privado.equipo_de_jugador(dni) in (select privado.mis_equipos())
              and privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve sus resultados" on public.resultado
  for select to authenticated
  using (dni = privado.mi_dni());

-- INCLUYE_* (tareas de cada sesión)
create policy "staff gestiona incluye_resistencia" on public.incluye_resistencia
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_resistencia" on public.incluye_resistencia
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

create policy "staff gestiona incluye_fuerza" on public.incluye_fuerza
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_fuerza" on public.incluye_fuerza
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

create policy "staff gestiona incluye_salto" on public.incluye_salto
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_salto" on public.incluye_salto
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

create policy "staff gestiona incluye_cambio_direccion" on public.incluye_cambio_direccion
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_cambio_direccion" on public.incluye_cambio_direccion
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

create policy "staff gestiona incluye_sprint" on public.incluye_sprint
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_sprint" on public.incluye_sprint
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

-- LESIÓN (datos de salud): el cuerpo técnico de su equipo y el propio jugador
create policy "staff gestiona lesiones de sus equipos" on public.lesion
  for all to authenticated
  using (privado.equipo_de_jugador(dni) in (select privado.mis_equipos()))
  with check (privado.equipo_de_jugador(dni) in (select privado.mis_equipos()));
create policy "jugador ve sus lesiones" on public.lesion
  for select to authenticated
  using (dni = privado.mi_dni());

-- BIENESTAR (wellness): el cuerpo técnico lo ve; el jugador rellena el suyo
create policy "staff gestiona bienestar de sus equipos" on public.bienestar
  for all to authenticated
  using (privado.equipo_de_jugador(dni) in (select privado.mis_equipos()))
  with check (privado.equipo_de_jugador(dni) in (select privado.mis_equipos()));
create policy "jugador ve su bienestar" on public.bienestar
  for select to authenticated
  using (dni = privado.mi_dni());
create policy "jugador rellena su bienestar" on public.bienestar
  for insert to authenticated
  with check (dni = privado.mi_dni());
create policy "jugador corrige su bienestar" on public.bienestar
  for update to authenticated
  using (dni = privado.mi_dni())
  with check (dni = privado.mi_dni());

-- SE PRESCRIBE (readaptación): el jugador solo ve lo marcado como visible
create policy "staff gestiona readaptacion de sus equipos" on public.se_prescribe
  for all to authenticated
  using (privado.equipo_de_jugador(privado.dni_de_lesion(id_lesion)) in (select privado.mis_equipos()))
  with check (privado.equipo_de_jugador(privado.dni_de_lesion(id_lesion)) in (select privado.mis_equipos()));
create policy "jugador ve su readaptacion visible" on public.se_prescribe
  for select to authenticated
  using (visible_jugador and privado.dni_de_lesion(id_lesion) = privado.mi_dni());

-- CATÁLOGOS: todos con sesión los ven; solo el cuerpo técnico los cambia
create policy "todos ven test" on public.test
  for select to authenticated using (true);
create policy "staff gestiona test" on public.test
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create policy "todos ven tareas de resistencia" on public.tarea_resistencia
  for select to authenticated using (true);
create policy "staff gestiona tareas de resistencia" on public.tarea_resistencia
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create policy "todos ven tareas de fuerza" on public.tarea_fuerza
  for select to authenticated using (true);
create policy "staff gestiona tareas de fuerza" on public.tarea_fuerza
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create policy "todos ven tareas de salto" on public.tarea_salto
  for select to authenticated using (true);
create policy "staff gestiona tareas de salto" on public.tarea_salto
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create policy "todos ven tareas de cambio de direccion" on public.tarea_cambio_direccion
  for select to authenticated using (true);
create policy "staff gestiona tareas de cambio de direccion" on public.tarea_cambio_direccion
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create policy "todos ven tareas de sprint" on public.tarea_sprint
  for select to authenticated using (true);
create policy "staff gestiona tareas de sprint" on public.tarea_sprint
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

create policy "todos ven tareas de readaptacion" on public.tarea_readaptacion
  for select to authenticated using (true);
create policy "staff gestiona tareas de readaptacion" on public.tarea_readaptacion
  for all to authenticated using (privado.es_staff()) with check (privado.es_staff());

commit;
