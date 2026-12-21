-- =====================================================================
-- 017_cuentas_codigo_catalogo.sql · Fut-Test (Grupo 22)
-- Propuesta del 21/12/2026 (base de la app antes de meter la IA).
--
-- Resumen de cambios:
--   1. CÓDIGO DE EQUIPO: columna equipo.codigo (6 letras y números, único).
--      Cada equipo recibe uno al crearse. Funciones:
--        * unirse_equipo(codigo, rol): el segundo entrenador (o el fisio…)
--          se une al equipo con el código y queda en "dirige" con los mismos
--          permisos que quien lo creó.
--        * nuevo_codigo_equipo(id_equipo): cambia el código (si se filtra).
--   2. ETIQUETAS en los catálogos (tarea_* y test): columna etiquetas
--      (lista de palabras: "cuádriceps", "finalización", "rueda de pases"…)
--      para el buscador del repositorio.
--      + creado_por: quién creó el ejercicio. Los de serie no tienen dueño.
--      Como ahora cualquiera puede crearse una cuenta, un entrenador solo
--      puede BORRAR los ejercicios que ha creado él; los de serie y los de
--      otros entrenadores no (así nadie vacía el catálogo de todos). Para
--      quitárselos de la vista tiene «Ocultar para mí». Cambiarlos (p. ej.
--      dibujar la pizarra) sigue permitido como hasta ahora.
--   3. PREFERENCIA_TAREA: favoritos y ocultos de cada entrenador
--      ("Ocultar para mí": desaparece solo para él y se puede deshacer).
--   4. INCLUYE_TEST: test programados en una sesión (como los incluye_*),
--      para poder planificar un test antes de apuntar los resultados.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1) CÓDIGO DE EQUIPO
-- ---------------------------------------------------------------------

-- Código al azar de 6 caracteres sin letras que se confunden (sin 0, O, 1, I, L)
create or replace function privado.codigo_al_azar()
returns text
language plpgsql volatile set search_path = ''
as $$
declare
  letras constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
begin
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.equipo where codigo = c);
  end loop;
  return c;
end;
$$;

alter table public.equipo add column codigo text;
update public.equipo set codigo = privado.codigo_al_azar() where codigo is null;
alter table public.equipo
  alter column codigo set not null,
  alter column codigo set default privado.codigo_al_azar(),
  add constraint equipo_codigo_unico unique (codigo);

comment on column public.equipo.codigo is 'Código para que otra persona del cuerpo técnico se una al equipo';

-- Unirse a un equipo con su código. Devuelve el id del equipo.
create or replace function public.unirse_equipo(p_codigo text, p_rol text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  eq bigint;
begin
  if not exists (select 1 from public.cuerpo_tecnico where id_usuario = auth.uid()) then
    raise exception 'Solo el cuerpo técnico puede unirse a equipos' using errcode = '42501';
  end if;
  select id_equipo into eq from public.equipo where codigo = upper(trim(p_codigo));
  if eq is null then
    raise exception 'No hay ningún equipo con ese código' using errcode = 'P0002';
  end if;
  insert into public.dirige (id_usuario, id_equipo, rol)
  values (auth.uid(), eq, p_rol)
  on conflict (id_usuario, id_equipo) do nothing;
  return eq;
end;
$$;

-- Cambiar el código de un equipo (solo quien lo lleva)
create or replace function public.nuevo_codigo_equipo(p_id_equipo bigint)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  c text;
begin
  if not exists (select 1 from public.dirige where id_usuario = auth.uid() and id_equipo = p_id_equipo) then
    raise exception 'No llevas este equipo' using errcode = '42501';
  end if;
  c := privado.codigo_al_azar();
  update public.equipo set codigo = c where id_equipo = p_id_equipo;
  return c;
end;
$$;

revoke all on function privado.codigo_al_azar() from public, anon;
grant execute on function privado.codigo_al_azar() to authenticated;
revoke all on function public.unirse_equipo(text, text) from public, anon;
grant execute on function public.unirse_equipo(text, text) to authenticated;
revoke all on function public.nuevo_codigo_equipo(bigint) from public, anon;
grant execute on function public.nuevo_codigo_equipo(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- 2) ETIQUETAS Y DUEÑO EN LOS CATÁLOGOS
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['tarea_resistencia', 'tarea_fuerza', 'tarea_salto', 'tarea_cambio_direccion',
                           'tarea_sprint', 'tarea_tecnico_tactica', 'tarea_readaptacion', 'test'] loop
    execute format('alter table public.%I add column etiquetas text[] not null default ''{}''', t);
    execute format('alter table public.%I add column creado_por uuid default auth.uid() references auth.users (id) on delete set null', t);
  end loop;
end;
$$;

-- Los ejercicios y test que ya estaban son "de serie": sin dueño
update public.tarea_resistencia set creado_por = null;
update public.tarea_fuerza set creado_por = null;
update public.tarea_salto set creado_por = null;
update public.tarea_cambio_direccion set creado_por = null;
update public.tarea_sprint set creado_por = null;
update public.tarea_tecnico_tactica set creado_por = null;
update public.tarea_readaptacion set creado_por = null;
update public.test set creado_por = null;

-- Reglas nuevas: el cuerpo técnico crea y cambia; solo el dueño borra
do $$
declare
  t text;
  pol record;
begin
  foreach t in array array['tarea_resistencia', 'tarea_fuerza', 'tarea_salto', 'tarea_cambio_direccion',
                           'tarea_sprint', 'tarea_tecnico_tactica', 'tarea_readaptacion', 'test'] loop
    -- se quitan las reglas antiguas de "staff gestiona…" (las de ver se quedan)
    for pol in select policyname from pg_policies
               where schemaname = 'public' and tablename = t and cmd <> 'SELECT' loop
      execute format('drop policy %I on public.%I', pol.policyname, t);
    end loop;
    execute format('create policy "staff crea en %1$s" on public.%1$I for insert to authenticated
                      with check (privado.es_staff() and creado_por = auth.uid())', t);
    execute format('create policy "staff cambia en %1$s" on public.%1$I for update to authenticated
                      using (privado.es_staff()) with check (privado.es_staff())', t);
    execute format('create policy "dueno borra en %1$s" on public.%1$I for delete to authenticated
                      using (creado_por = auth.uid())', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 3) FAVORITOS Y OCULTOS DE CADA ENTRENADOR
-- tipo: resistencia, fuerza, salto, cambio_direccion, sprint,
--       tecnico_tactica, readaptacion o test. Sin clave ajena a la tarea
--       porque cada tipo está en su propia tabla.
-- ---------------------------------------------------------------------

create table public.preferencia_tarea (
  id_usuario   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo         text not null check (tipo in ('resistencia', 'fuerza', 'salto', 'cambio_direccion', 'sprint',
                                             'tecnico_tactica', 'readaptacion', 'test')),
  nombre_tarea text not null,
  favorita     boolean not null default false,
  oculta       boolean not null default false,
  primary key (id_usuario, tipo, nombre_tarea)
);

comment on table public.preferencia_tarea is 'Favoritos y ejercicios ocultos de cada persona del cuerpo técnico';

alter table public.preferencia_tarea enable row level security;
create policy "cada uno gestiona sus preferencias" on public.preferencia_tarea
  for all to authenticated
  using (id_usuario = auth.uid())
  with check (id_usuario = auth.uid());

-- ---------------------------------------------------------------------
-- 4) TEST PROGRAMADOS EN UNA SESIÓN (sesión N:M test)
-- ---------------------------------------------------------------------

create table public.incluye_test (
  id_sesion     bigint not null references public.sesion (id_sesion) on delete cascade,
  nombre_test   text not null references public.test (nombre_test) on update cascade on delete cascade,
  orden         smallint,
  parte         text check (parte in ('calentamiento', 'principal', 'vuelta_calma')),
  observaciones text,
  primary key (id_sesion, nombre_test)
);

comment on table public.incluye_test is 'Test programados en cada sesión (los resultados van en "resultado")';

alter table public.incluye_test enable row level security;
create policy "staff gestiona incluye_test" on public.incluye_test
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));
create policy "jugador ve incluye_test" on public.incluye_test
  for select to authenticated using (privado.jugador_ve_sesion(id_sesion));

-- Los días que ya tienen resultados de test quedan apuntados como test programados
insert into public.incluye_test (id_sesion, nombre_test, orden, parte)
select distinct r.id_sesion, r.nombre_test, 100, 'principal' from public.resultado r
on conflict do nothing;

commit;
