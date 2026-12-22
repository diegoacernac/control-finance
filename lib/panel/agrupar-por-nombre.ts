import { normalizarParaComparar } from "../texto/normalizar.ts";
import type { MovimientoPanel } from "./tipos.ts";

export type GrupoPorNombre = { clave: string; nombre: string; movimientos: MovimientoPanel[] };

// Los correos del banco llegan como "Plin a Rosa Mar" o "Yape a Rosa Mar".
const PATRON_TRANSFERENCIA = /^(?:plin|yape|transferencia) a (.+)$/i;

// Junta lo que fue a la misma persona o comercio, para clasificarlo de una vez.
// Pagos y cobros van en grupos distintos porque sus categorías no se mezclan.
export function agruparPorNombre(movimientos: MovimientoPanel[]): GrupoPorNombre[] {
  const grupos = new Map<string, GrupoPorNombre>();

  for (const movimiento of movimientos) {
    const nombre = movimiento.descripcion.match(PATRON_TRANSFERENCIA)?.[1] ?? movimiento.descripcion;
    const clave = `${movimiento.tipo}:${normalizarParaComparar(nombre)}`;
    const grupo = grupos.get(clave);
    if (grupo) grupo.movimientos.push(movimiento);
    else grupos.set(clave, { clave, nombre, movimientos: [movimiento] });
  }

  return [...grupos.values()].sort((a, b) => b.movimientos.length - a.movimientos.length);
}
