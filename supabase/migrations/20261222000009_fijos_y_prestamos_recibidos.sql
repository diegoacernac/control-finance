-- Cambiar el monto de un fijo, ponerlo en pausa y registrar préstamos que te hacen.

-- Fijos -------------------------------------------------------------------

-- Desde cuándo rige el monto que cambiaste a mano. Los pagos anteriores a esa
-- fecha siguen con su monto y, al confirmarse, no pisan el nuevo.
alter table fijos add column monto_vigente_desde date;

create function cambiar_monto_fijo(p_fijo_id bigint, p_monto_centimos integer)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_hoy date := (now() at time zone 'America/Lima')::date;
begin
  if p_monto_centimos is null or p_monto_centimos <= 0 then
    raise exception 'El monto debe ser mayor a cero';
  end if;

  update fijos
  set monto_centimos = p_monto_centimos, monto_vigente_desde = v_hoy
  where id = p_fijo_id;
  if not found then
    raise exception 'El fijo no existe';
  end if;

  -- Los omitidos también: si los reabres, vuelven con el monto actual.
  update previstos p
  set monto_esperado_centimos = p_monto_centimos
  where p.fijo_id = p_fijo_id
    and p.estado in ('pendiente', 'omitido')
    and p.fecha_esperada >= v_hoy
    and not exists (select 1 from movimientos m where m.previsto_id = p.id);
end;
$$;

-- En pausa no se generan pagos y desaparecen los que venían sin pagar; lo
-- atrasado se sigue debiendo. Al reactivar empieza desde hoy: si conservara su
-- inicio original, asegurar_previstos crearía los meses en pausa como atrasados.
create function cambiar_pausa_fijo(p_fijo_id bigint, p_pausar boolean)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_hoy date := (now() at time zone 'America/Lima')::date;
begin
  if p_pausar then
    update fijos set activo = false where id = p_fijo_id and activo;
    if not found then
      raise exception 'El fijo no existe o ya está en pausa';
    end if;

    delete from previstos p
    where p.fijo_id = p_fijo_id
      and p.estado = 'pendiente'
      and p.fecha_esperada >= v_hoy
      and not exists (select 1 from movimientos m where m.previsto_id = p.id);
    return;
  end if;

  update fijos set activo = true, vigente_desde = v_hoy where id = p_fijo_id and not activo;
  if not found then
    raise exception 'El fijo no existe o ya está activo';
  end if;
end;
$$;

-- Igual que antes, salvo la condición de monto_vigente_desde: cobrar un sueldo
-- atrasado con el monto antiguo no deshace el aumento que ya anotaste.
create or replace function recalcular_previsto(p_previsto_id bigint)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  c_porcentaje_confirmacion constant integer := 90;
  v_previsto previstos%rowtype;
  v_pagado integer;
  v_cantidad integer;
  v_estado estado_previsto;
begin
  select * into v_previsto from previstos where id = p_previsto_id for update;
  if v_previsto.estado = 'omitido' then
    return;
  end if;

  select coalesce(sum(monto_centimos), 0)::integer, count(*)::integer
  into v_pagado, v_cantidad
  from movimientos
  where previsto_id = p_previsto_id;

  v_estado := case
    when v_pagado = 0 then 'pendiente'
    when v_pagado::bigint * 100 >= v_previsto.monto_esperado_centimos::bigint * c_porcentaje_confirmacion then 'confirmado'
    else 'parcial'
  end;

  update previstos set estado = v_estado where id = p_previsto_id;

  -- Un solo cobro que confirma refleja el precio real actual (Disney que sube,
  -- Claude según el tipo de cambio): se usa como referencia hacia adelante.
  if v_estado = 'confirmado' and v_cantidad = 1 and v_previsto.fijo_id is not null then
    update fijos
    set monto_centimos = v_pagado
    where id = v_previsto.fijo_id
      and (monto_vigente_desde is null or v_previsto.fecha_esperada >= monto_vigente_desde);

    if found then
      update previstos
      set monto_esperado_centimos = v_pagado
      where fijo_id = v_previsto.fijo_id
        and estado = 'pendiente'
        and fecha_esperada > v_previsto.fecha_esperada;
    end if;
  end if;
end;
$$;

create view fijos_con_avance with (security_invoker = true) as
select
  f.id,
  f.nombre,
  f.tipo,
  c.nombre_completo as categoria_nombre,
  f.persona,
  f.monto_centimos,
  f.dias_pago,
  f.cuotas_total,
  (f.cuotas_previas + count(p.id) filter (where p.estado = 'confirmado'))::integer as cuotas_pagadas,
  f.activo
from fijos f
join categorias_con_nombre c on c.id = f.categoria_id
left join previstos p on p.fijo_id = f.id
group by f.id, c.nombre_completo;

-- Préstamos recibidos -------------------------------------------------------

-- Es plata que entra y se devuelve: ni ingreso ni gasto.
insert into categorias (nombre, tipo, cuenta_como_gasto) values
  ('Préstamo recibido', 'ingreso', false),
  ('Devolución de préstamo', 'egreso', false);

-- Las cuotas de un fijo salen del fijo; las de un préstamo, de aquí.
alter table previstos add column cuotas_total smallint check (cuotas_total > 0);

create or replace view previstos_con_pago with (security_invoker = true) as
select
  p.id,
  p.fijo_id,
  p.nombre,
  p.tipo,
  p.categoria_id,
  c.nombre_completo as categoria_nombre,
  p.persona,
  p.fecha_esperada,
  p.numero_cuota,
  coalesce(p.cuotas_total, f.cuotas_total) as cuotas_total,
  p.estado,
  p.monto_esperado_centimos,
  coalesce(sum(m.monto_centimos), 0)::integer as pagado_centimos,
  o.monto_centimos as prestado_centimos,
  p.planeado
from previstos p
join categorias_con_nombre c on c.id = p.categoria_id
left join fijos f on f.id = p.fijo_id
left join movimientos m on m.previsto_id = p.id
left join movimientos o on o.id = p.origen_movimiento_id
group by p.id, c.nombre_completo, f.cuotas_total, o.monto_centimos;

-- origen_movimiento_id: las cuotas de un mismo préstamo no son ambiguas entre sí.
create or replace view previstos_abiertos with (security_invoker = true) as
select
  p.id,
  p.fijo_id,
  p.nombre,
  p.tipo,
  p.categoria_id,
  c.nombre_completo as categoria_nombre,
  p.persona,
  p.patrones,
  p.fecha_esperada,
  p.origen_movimiento_id
from previstos p
join categorias_con_nombre c on c.id = p.categoria_id
where p.estado in ('pendiente', 'parcial');

-- La plata que te prestaron (movimiento) y lo que devolverás (un previsto por
-- cuota). Si no pasó por tu cuenta, el movimiento queda sin cuenta y no mueve
-- el saldo. Al eliminarlo se van sus cuotas (origen_movimiento_id).
create function registrar_prestamo_recibido(
  p_texto text,
  p_persona text,
  p_monto_centimos integer,
  p_fecha date,
  p_entra_al_saldo boolean,
  p_fechas_cuotas date[],
  p_montos_cuotas integer[],
  p_patrones text[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_cuotas integer := coalesce(cardinality(p_fechas_cuotas), 0);
  v_categoria_entrada bigint;
  v_categoria_devolucion bigint;
  v_movimiento bigint;
begin
  if v_cuotas = 0 or v_cuotas <> coalesce(cardinality(p_montos_cuotas), 0) then
    raise exception 'Cada cuota necesita fecha y monto';
  end if;
  if p_fecha > (now() at time zone 'America/Lima')::date then
    raise exception 'La fecha del préstamo no puede ser futura';
  end if;
  if exists (select 1 from unnest(p_fechas_cuotas) as f (fecha) where f.fecha is null or f.fecha < p_fecha) then
    raise exception 'Cada devolución necesita una fecha, desde la del préstamo';
  end if;

  select id into v_categoria_entrada
  from categorias where nombre = 'Préstamo recibido' and tipo = 'ingreso' and padre_id is null;
  select id into v_categoria_devolucion
  from categorias where nombre = 'Devolución de préstamo' and tipo = 'egreso' and padre_id is null;

  insert into movimientos (
    tipo, monto_centimos, moneda, fecha, descripcion, persona,
    categoria_id, origen_categoria, por_revisar, cuenta_id
  )
  values (
    'ingreso', p_monto_centimos, 'PEN', p_fecha, 'Préstamo de ' || p_persona, p_persona,
    v_categoria_entrada, 'manual', false,
    case when p_entra_al_saldo then (select id from cuentas where predeterminada) end
  )
  returning id into v_movimiento;

  insert into fuentes (movimiento_id, tipo, contenido)
  values (v_movimiento, 'manual', p_texto);

  insert into previstos (
    nombre, tipo, categoria_id, persona, patrones,
    monto_esperado_centimos, fecha_esperada, numero_cuota, cuotas_total, origen_movimiento_id
  )
  select
    'Préstamo', 'egreso', v_categoria_devolucion, p_persona, p_patrones,
    cuota.monto, cuota.fecha,
    case when v_cuotas > 1 then cuota.numero end,
    case when v_cuotas > 1 then v_cuotas end,
    v_movimiento
  from unnest(p_fechas_cuotas, p_montos_cuotas) with ordinality as cuota (fecha, monto, numero);
end;
$$;

revoke execute on function cambiar_monto_fijo from public, anon, authenticated;
revoke execute on function cambiar_pausa_fijo from public, anon, authenticated;
revoke execute on function registrar_prestamo_recibido from public, anon, authenticated;
