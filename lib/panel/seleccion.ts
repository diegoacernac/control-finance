// Tope de una clasificación en grupo: más que esto no es una selección a mano.
const MAXIMO_SELECCIONADOS = 200;

// Los ids llegan del navegador: se aceptan solo enteros positivos sin repetir.
export function leerSeleccion(ids: unknown): number[] | null {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAXIMO_SELECCIONADOS) return null;
  const sonValidos = ids.every((id) => typeof id === "number" && Number.isSafeInteger(id) && id > 0);
  return sonValidos ? [...new Set(ids as number[])] : null;
}
