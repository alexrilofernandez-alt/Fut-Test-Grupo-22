-- =====================================================================
-- 008_fecha_nacimiento_jugador.sql · Fut-Test (Grupo 22)
-- Añade a "jugador" la fecha de nacimiento, para calcular la edad.
--
-- Se guarda la fecha y no la edad porque la edad cambia cada año y habría
-- que actualizarla a mano; con la fecha, la app la calcula sola.
--
-- OJO: esta migración YA ESTÁ APLICADA en Supabase (17/11/2026). Se aplicó
-- directamente, sin archivo en el repositorio ni Pull Request. Este archivo
-- solo deja el repositorio igual que la base de datos.
-- =====================================================================

alter table public.jugador
  add column fecha_nacimiento date
  constraint jugador_fecha_nacimiento_check check (fecha_nacimiento >= date '1900-01-01');

comment on column public.jugador.fecha_nacimiento is 'Fecha de nacimiento del jugador (para calcular la edad)';
