-- =====================================================================
-- 018 · Test programados en cada sesión (21/12/2026, aprobada por Alejandro)
-- Hasta ahora los test de una sesión se escribían en el objetivo («Test: CMJ, 505»).
-- Ahora tienen su propia tabla, igual que los ejercicios (incluye_fuerza, incluye_sprint…):
--   incluye_test: la sesión X incluye el test Y (N:M sesión–test).
-- Permisos: los mismos que las demás incluye_* (el cuerpo técnico de ese equipo gestiona;
-- el jugador ve las de las sesiones que puede ver).
-- Al final se rellenan con lo que ya había: test escritos tras «Test:» en el objetivo y test
-- que ya tienen resultados apuntados en esa sesión.
-- =====================================================================

create table public.incluye_test (
  id_sesion   bigint not null references public.sesion (id_sesion) on delete cascade,
  nombre_test text   not null references public.test (nombre_test) on update cascade on delete restrict,
  orden       smallint,
  primary key (id_sesion, nombre_test)
);
comment on table public.incluye_test is 'Test programados en cada sesión (N:M sesión–test). Migración 018.';

create index incluye_test_nombre_test_idx on public.incluye_test (nombre_test);

alter table public.incluye_test enable row level security;

create policy "staff gestiona incluye_test" on public.incluye_test
  for all to authenticated
  using (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()))
  with check (privado.equipo_de_sesion(id_sesion) in (select privado.mis_equipos()));

create policy "jugador ve incluye_test" on public.incluye_test
  for select to authenticated
  using (privado.jugador_ve_sesion(id_sesion));

-- Lo que ya había: test nombrados tras «Test:» (o «Retest:») en el objetivo…
insert into public.incluye_test (id_sesion, nombre_test)
select distinct s.id_sesion, t.nombre_test
from public.sesion s
join public.test t on position(lower(t.nombre_test) in split_part(lower(s.objetivo), 'test:', 2)) > 0
where s.objetivo ilike '%test:%'
on conflict do nothing;

-- …y test que ya tienen resultados en esa sesión
insert into public.incluye_test (id_sesion, nombre_test)
select distinct r.id_sesion, r.nombre_test from public.resultado r
on conflict do nothing;
