import type { PrevistoPanel } from "./tipos.ts";

const CATEGORIA_SUELDO = "Sueldo";

export type DescripcionCobros = { frase: string; siLlega: string };

// "2 sueldos", "1 cobro", "2 sueldos y 1 cobro más": lo que falta que te paguen,
// dicho como lo dirías tú.
export function describirCobros(cobros: Pick<PrevistoPanel, "categoriaNombre">[]): DescripcionCobros {
  const sueldos = cobros.filter((c) => c.categoriaNombre === CATEGORIA_SUELDO).length;
  const otros = cobros.length - sueldos;

  if (sueldos === 0) return { frase: contar(otros, "cobro"), siLlega: "Si llega lo atrasado" };
  if (otros > 0) return { frase: `${contar(sueldos, "sueldo")} y ${contar(otros, "cobro")} más`, siLlega: "Si llega lo atrasado" };
  return { frase: contar(sueldos, "sueldo"), siLlega: sueldos === 1 ? "Si llega el sueldo" : "Si llegan los sueldos" };
}

function contar(cantidad: number, singular: string): string {
  return `${cantidad} ${singular}${cantidad === 1 ? "" : "s"}`;
}
