-- =====================================================================
-- 016 · Orden y parte de cada ejercicio de la sesión, y datos del partido
-- Aprobada por Alejandro el 07/12/2026.
--
-- Solo añade columnas opcionales: no borra nada y los datos de antes
-- siguen igual. Las reglas de seguridad (RLS) de cada tabla ya cubren
-- las columnas nuevas.
-- =====================================================================

-- En qué orden se hace cada ejercicio (1, 2, 3…) y en qué parte de la
-- sesión va: calentamiento, principal o vuelta a la calma (vacío = principal)
do $$
declare t text;
begin
  foreach t in array array['incluye_fuerza', 'incluye_resistencia', 'incluye_salto',
                           'incluye_cambio_direccion', 'incluye_sprint', 'incluye_tecnico_tactica']
  loop
    execute format('alter table public.%I add column if not exists orden smallint', t);
    execute format('alter table public.%I add column if not exists parte text', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_parte_ck');
    execute format('alter table public.%I add constraint %I check (parte in (''calentamiento'', ''principal'', ''vuelta_calma''))', t, t || '_parte_ck');
  end loop;
end $$;

-- Datos del partido (el rival sigue en sesion.objetivo; los minutos de
-- cada jugador, en realiza.minutos)
alter table public.sesion
  add column if not exists en_casa boolean,
  add column if not exists goles_favor smallint check (goles_favor >= 0),
  add column if not exists goles_contra smallint check (goles_contra >= 0);

comment on column public.sesion.en_casa is 'Partido: true = en casa, false = fuera';
comment on column public.sesion.goles_favor is 'Partido: goles del equipo';
comment on column public.sesion.goles_contra is 'Partido: goles del rival';
