import type { MovimientoPanel, OpcionCategoria } from "./tipos.ts";

const CANTIDAD_SUGERIDA = 5;

// Las que más usaste este mes van como botones; el resto queda en la lista
// completa. Con pocos registros se completa con las primeras de la lista.
export function categoriasFrecuentes(movimientos: MovimientoPanel[], categorias: OpcionCategoria[]): OpcionCategoria[] {
  const usos = (categoria: OpcionCategoria) =>
    movimientos.filter((m) => m.tipo === categoria.tipo && m.categoriaNombre === categoria.nombre).length;

  return categorias
    .map((categoria) => ({ categoria, usos: usos(categoria) }))
    .sort((a, b) => b.usos - a.usos)
    .slice(0, CANTIDAD_SUGERIDA)
    .map(({ categoria }) => categoria);
}
