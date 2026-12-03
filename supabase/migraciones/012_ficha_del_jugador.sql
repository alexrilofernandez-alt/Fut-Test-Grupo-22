-- =====================================================================
-- 012_ficha_del_jugador.sql · Fut-Test (Grupo 22)
-- PROPUESTA: pendiente de aprobación del grupo. NO está aplicada.
--
-- Queremos que el entrenador solo ponga DNI, nombre y email del jugador,
-- y que el resto de la ficha (fecha de nacimiento, dorsal, posición,
-- pierna dominante, altura y peso) la rellene el propio jugador.
--
-- Hoy el jugador solo puede VER su ficha. En vez de dejarle cambiar la
-- fila entera (podría cambiarse de equipo, de email o de DNI), creamos una
-- función que SOLO cambia esos seis datos y SOLO en su propia ficha.
-- No se crea ninguna tabla ni columna, y no se toca ninguna política.
-- =====================================================================

create or replace function public.actualizar_mi_ficha(
  p_fecha_nacimiento date,
  p_dorsal smallint,
  p_posicion text,
  p_pierna_dominante text,
  p_altura_cm numeric,
  p_peso_kg numeric)
returns void
language sql security definer set search_path = ''
as $$
  update public.jugador
     set fecha_nacimiento = p_fecha_nacimiento,
         dorsal           = p_dorsal,
         posicion         = p_posicion,
         pierna_dominante = p_pierna_dominante,
         altura_cm        = p_altura_cm,
         peso_kg          = p_peso_kg
   where dni = privado.mi_dni();   -- solo su propia ficha
$$;
comment on function public.actualizar_mi_ficha(date, smallint, text, text, numeric, numeric) is
  'El jugador conectado rellena su ficha: fecha de nacimiento, dorsal, posición, pierna, altura y peso';
revoke all on function public.actualizar_mi_ficha(date, smallint, text, text, numeric, numeric) from public, anon;
grant execute on function public.actualizar_mi_ficha(date, smallint, text, text, numeric, numeric) to authenticated;
