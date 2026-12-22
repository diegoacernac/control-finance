import { diaYMes } from "../fechas/formato.ts";
import { formatearMonto } from "../movimientos/formato-monto.ts";
import { crearClienteServidor } from "../supabase/cliente-servidor.ts";
import { PATRONES_DE_DEUDA, type PrestamoRecibido } from "./prestamo-recibido.ts";

export async function registrarPrestamoRecibido(prestamo: PrestamoRecibido): Promise<string> {
  const { error } = await crearClienteServidor().rpc("registrar_prestamo_recibido", {
    p_texto: `préstamo recibido desde la web: ${prestamo.persona}`,
    p_persona: prestamo.persona,
    p_monto_centimos: prestamo.montoCentimos,
    p_fecha: prestamo.fecha,
    p_entra_al_saldo: prestamo.entraAlSaldo,
    p_fechas_cuotas: prestamo.cuotas.map((cuota) => cuota.fecha),
    p_montos_cuotas: prestamo.cuotas.map((cuota) => cuota.montoCentimos),
    p_patrones: PATRONES_DE_DEUDA,
  });
  if (error) throw new Error(`No se pudo registrar el préstamo: ${error.message}`);

  return mensajeDePrestamoRecibido(prestamo);
}

export function mensajeDePrestamoRecibido({ persona, montoCentimos, cuotas }: PrestamoRecibido): string {
  const [primera] = cuotas;
  const devolucion =
    cuotas.length === 1
      ? `devuelves ${formatearMonto(primera.montoCentimos, "PEN")} el ${diaYMes(primera.fecha)}`
      : `devuelves en ${cuotas.length} cuotas de ${formatearMonto(primera.montoCentimos, "PEN")} desde el ${diaYMes(primera.fecha)}`;
  return `${persona} te prestó ${formatearMonto(montoCentimos, "PEN")} · ${devolucion}`;
}
