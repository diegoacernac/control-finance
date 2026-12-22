import type { TipoMovimiento } from "../movimientos/tipos.ts";
import { CATEGORIA_AHORRO } from "./tipos.ts";

export type Fijo = {
  id: number;
  nombre: string;
  tipo: TipoMovimiento;
  categoriaNombre: string;
  persona: string | null;
  montoCentimos: number;
  diasPago: number[];
  cuotasTotal: number | null;
  cuotasPagadas: number;
  activo: boolean;
};

export type FijosAgrupados = { pagos: Fijo[]; cobros: Fijo[]; enPausa: Fijo[] };

// Fuera de la lista: el ahorro, que se ajusta en Supuestos, y lo que ya terminó
// de pagarse.
export function agruparFijos(fijos: Fijo[]): FijosAgrupados {
  const vigentes = fijos
    .filter((f) => !(f.tipo === "egreso" && f.categoriaNombre === CATEGORIA_AHORRO))
    .filter((f) => f.cuotasTotal === null || f.cuotasPagadas < f.cuotasTotal)
    .sort((a, b) => b.montoCentimos - a.montoCentimos);
  const activos = vigentes.filter((f) => f.activo);

  return {
    pagos: activos.filter((f) => f.tipo === "egreso"),
    cobros: activos.filter((f) => f.tipo === "ingreso"),
    enPausa: vigentes.filter((f) => !f.activo),
  };
}

// Un sueldo que llega el 15 y el 30 cuenta dos veces: el monto es por pago.
export function totalAlMes(fijos: Fijo[]): number {
  return fijos.reduce((suma, f) => suma + f.montoCentimos * f.diasPago.length, 0);
}

export function describirDias(dias: number[]): string {
  const ordenados = [...dias].sort((a, b) => a - b);
  if (ordenados.length === 1) return `día ${ordenados[0]}`;
  return `días ${ordenados.slice(0, -1).join(", ")} y ${ordenados.at(-1)}`;
}
