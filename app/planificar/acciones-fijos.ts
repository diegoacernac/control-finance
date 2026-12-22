"use server";

import { revalidatePath } from "next/cache";
import { exigirPropietario } from "@/lib/auth/propietario.ts";
import { leerMontoExacto } from "@/lib/ingreso/leer-monto-exacto.ts";
import { formatearCifra } from "@/lib/movimientos/formato-monto.ts";
import { crearClienteServidor } from "@/lib/supabase/cliente-servidor.ts";
import type { ResultadoAccion } from "../acciones.ts";

export async function cambiarMontoFijo(
  fijoId: number,
  _anterior: ResultadoAccion,
  formulario: FormData,
): Promise<ResultadoAccion> {
  await exigirPropietario();

  const montoCentimos = leerMontoExacto(String(formulario.get("monto") ?? ""));
  if (montoCentimos === null) return { ok: false, mensaje: "Escribe solo el monto, por ejemplo 89.90." };

  const { error } = await crearClienteServidor().rpc("cambiar_monto_fijo", {
    p_fijo_id: idValido(fijoId),
    p_monto_centimos: montoCentimos,
  });
  if (error) return { ok: false, mensaje: `No se pudo guardar: ${error.message}` };

  revalidatePath("/", "layout");
  return { ok: true, mensaje: `Queda en ${formatearCifra(montoCentimos)} desde hoy.` };
}

export async function cambiarPausaFijo(fijoId: number, pausar: boolean): Promise<void> {
  await exigirPropietario();

  const { error } = await crearClienteServidor().rpc("cambiar_pausa_fijo", {
    p_fijo_id: idValido(fijoId),
    p_pausar: pausar === true,
  });
  if (error) throw new Error(`No se pudo completar la acción: ${error.message}`);

  revalidatePath("/", "layout");
}

function idValido(id: unknown): number {
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) throw new Error("Identificador inválido");
  return id;
}
