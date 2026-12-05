-- 013 · Hora de cada sesión
-- PENDIENTE DE APROBACIÓN DEL GRUPO: no se aplica en Supabase hasta que el grupo diga que sí.
--
-- Qué hace: añade a la tabla sesion una columna "hora" (por ejemplo 19:30) para saber
-- a qué hora es cada entrenamiento o partido. Es opcional: puede quedarse vacía.
-- La app ya está preparada: mientras esta columna no exista, el campo «Hora» no sale.
-- «Usar esta hora todos los lunes» no necesita nada más en la base de datos: la app
-- la pone en las sesiones de ese día de la semana que ya estén planificadas.

alter table public.sesion
  add column if not exists hora time;

comment on column public.sesion.hora is 'Hora de la sesión (opcional), por ejemplo 19:30';
