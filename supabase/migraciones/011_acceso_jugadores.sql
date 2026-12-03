-- =====================================================================
-- 011_acceso_jugadores.sql · Fut-Test (Grupo 22)
-- PROPUESTA: pendiente de aprobación del grupo. NO está aplicada.
--
-- Para la pantalla del jugador hacen falta tres cosas que hoy la base de
-- datos no permite:
--
--   1. Que el entrenador decida si sus jugadores ven sus propios test.
--      → columna nueva equipo.jugadores_ven_test (por defecto NO).
--
--   2. Que el jugador vea en el calendario QUÉ es cada día (entreno, test,
--      partido o descanso) aunque el entrenador tenga la sesión oculta,
--      para poder avisarle de que «está oculta». Hoy, si una sesión está
--      oculta, el jugador ni sabe que existe.
--      → función calendario_jugador(desde, hasta): devuelve SOLO la fecha,
--        el tipo, si es de test y si es visible. Nunca el objetivo ni las
--        tareas de una sesión oculta.
--
--   3. Que el jugador pueda apuntar su RPE. Hoy solo puede CAMBIAR una fila
--      de "realiza" que ya exista, y nadie crea esas filas.
--      → política nueva: el jugador puede añadir SU fila de "realiza" en
--        una sesión que puede ver.
-- =====================================================================

-- 1. ¿Los jugadores del equipo ven sus test?
alter table public.equipo
  add column jugadores_ven_test boolean not null default false;
comment on column public.equipo.jugadores_ven_test is
  'Si es true, los jugadores del equipo ven sus resultados de test en la app';

-- 2. Calendario del jugador: qué es cada día de su equipo, sin detalles
create or replace function public.calendario_jugador(p_desde date, p_hasta date)
returns table (fecha date, tipo text, es_test boolean, visible boolean)
language sql stable security definer set search_path = ''
as $$
  select s.fecha,
         s.tipo,
         (coalesce(s.objetivo, '') ilike '%test%'
          or exists (select 1 from public.resultado r where r.id_sesion = s.id_sesion)) as es_test,
         s.visible_jugadores as visible
  from public.sesion s
  where s.id_equipo = privado.mi_equipo_jugador()
    and s.fecha between p_desde and p_hasta
    -- las sesiones individuales, solo si son suyas
    and (s.tipo <> 'individual' or exists (
          select 1 from public.realiza r
          where r.id_sesion = s.id_sesion and r.dni = privado.mi_dni()));
$$;
comment on function public.calendario_jugador(date, date) is
  'Para el jugador conectado: fecha, tipo, si es de test y si es visible de cada sesión de su equipo (sin objetivo ni tareas)';
revoke all on function public.calendario_jugador(date, date) from public, anon;
grant execute on function public.calendario_jugador(date, date) to authenticated;

-- 3. El jugador apunta su RPE (crea su fila en "realiza")
create policy "jugador apunta su rpe" on public.realiza
  for insert to authenticated
  with check (dni = privado.mi_dni() and privado.jugador_ve_sesion(id_sesion));
