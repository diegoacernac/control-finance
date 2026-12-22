"use server";

import { revalidatePath } from "next/cache";
import { exigirPropietario } from "@/lib/auth/propietario.ts";
import type { TipoMovimiento } from "@/lib/movimientos/tipos.ts";
import { parsearDestino } from "@/lib/panel/destino.ts";
import { leerSeleccion } from "@/lib/panel/seleccion.ts";
import { crearClienteServidor } from "@/lib/supabase/cliente-servidor.ts";

export type ResultadoRevision = { ok: true; guardados: number[] } | { ok: false; mensaje: string };

// Clasifica de una vez todo lo que marcaste en "Por revisar". Una categoría
// sirve para varios; un pago esperado (Netflix, la junta) lo salda uno solo.
export async function clasificarMovimientos(ids: number[], valorDestino: string): Promise<ResultadoRevision> {
  await exigirPropietario();

  const seleccion = leerSeleccion(ids);
  const destino = typeof valorDestino === "string" ? parsearDestino(valorDestino) : null;
  if (!seleccion || !destino) return { ok: false, mensaje: "Marca al menos uno y elige a qué corresponde." };

  if (destino.previstoId === null) return asignarCategoria(seleccion, destino.categoriaId!);
  if (seleccion.length > 1) return { ok: false, mensaje: "Un pago esperado se asigna de a uno." };
  return asignarPrevisto(seleccion[0], destino.previstoId);
}

// Deshacer los devuelve a "Por revisar" sin categoría.
export async function devolverARevision(ids: number[]): Promise<ResultadoRevision> {
  await exigirPropietario();

  const seleccion = leerSeleccion(ids);
  if (!seleccion) return { ok: false, mensaje: "No hay nada que deshacer." };

  const { data, error } = await crearClienteServidor()
    .from("movimientos")
    .update({ categoria_id: null, origen_categoria: null, por_revisar: true })
    .in("id", seleccion)
    .is("previsto_id", null)
    .select("id")
    .overrideTypes<{ id: number }[], { merge: false }>();
  if (error) return { ok: false, mensaje: `No se pudo deshacer: ${error.message}` };

  revalidatePath("/", "layout");
  return { ok: true, guardados: data.map((fila) => fila.id) };
}

async function asignarPrevisto(movimientoId: number, previstoId: number): Promise<ResultadoRevision> {
  const { error } = await crearClienteServidor().rpc("resolver_movimiento", {
    p_movimiento_id: movimientoId,
    p_categoria_id: null,
    p_previsto_id: previstoId,
  });
  if (error) return { ok: false, mensaje: `No se pudo guardar: ${error.message}` };

  revalidatePath("/", "layout");
  return { ok: true, guardados: [movimientoId] };
}

// Un solo UPDATE: o se guardan todos o ninguno. Los filtros repiten las reglas
// de resolver_movimiento (mismo tipo que la categoría) y evitan pisar algo que
// ya clasificaste en otra pestaña. No hay previsto que recalcular: lo que está
// por revisar no tiene uno.
async function asignarCategoria(ids: number[], categoriaId: number): Promise<ResultadoRevision> {
  const supabase = crearClienteServidor();
  const categoria = await supabase.from("categorias").select("tipo").eq("id", categoriaId).maybeSingle<{ tipo: TipoMovimiento }>();
  if (categoria.error || !categoria.data) return { ok: false, mensaje: "No se encontró esa categoría." };

  const { data, error } = await supabase
    .from("movimientos")
    .update({ categoria_id: categoriaId, origen_categoria: "manual", por_revisar: false })
    .in("id", ids)
    .eq("tipo", categoria.data.tipo)
    .eq("por_revisar", true)
    .is("previsto_id", null)
    .select("id")
    .overrideTypes<{ id: number }[], { merge: false }>();
  if (error) return { ok: false, mensaje: `No se pudo guardar: ${error.message}` };

  revalidatePath("/", "layout");
  if (data.length === 0) return { ok: false, mensaje: "Esos movimientos ya estaban clasificados." };
  return { ok: true, guardados: data.map((fila) => fila.id) };
}
