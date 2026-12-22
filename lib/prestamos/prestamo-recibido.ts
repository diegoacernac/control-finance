import { esFechaIsoValida, finDeMes, mesDespues } from "../fechas/lima.ts";
import { leerMontoExacto } from "../ingreso/leer-monto-exacto.ts";
import { leerNombreDePersona } from "./prestamo.ts";

export type Cuota = { fecha: string; montoCentimos: number };

export type PrestamoRecibido = {
  persona: string;
  montoCentimos: number;
  fecha: string;
  entraAlSaldo: boolean;
  cuotas: Cuota[];
};

type CamposPrestamo = {
  persona: string;
  monto: string;
  fecha: string;
  devolucion: string;
  cuotas: string;
  primeraFecha: string;
  entraAlSaldo: boolean;
};

type Resultado = { ok: true; prestamo: PrestamoRecibido } | { ok: false; error: string };

export const CUOTAS_MAXIMAS = 36;

// Aquí el nombre solo no basta para reconocer la devolución: un "Plin a Gaby"
// puede ser un almuerzo. Hay que decir "préstamo" o "deuda" (y el nombre).
export const PATRONES_DE_DEUDA = ["prestamo", "deuda"];

export function validarPrestamoRecibido(campos: CamposPrestamo, hoy: string): Resultado {
  const persona = leerNombreDePersona(campos.persona);
  if (persona === null) return { ok: false, error: "Escribe quién te presta, solo el nombre." };

  const montoCentimos = leerMontoExacto(campos.monto);
  if (montoCentimos === null) return { ok: false, error: "Escribe cuánto te prestan, por ejemplo 500." };
  if (!esFechaIsoValida(campos.fecha) || campos.fecha > hoy) {
    return { ok: false, error: "Elige cuándo te prestaron: hoy o antes." };
  }

  const devolucionCentimos = leerMontoExacto(campos.devolucion);
  if (devolucionCentimos === null) return { ok: false, error: "Escribe cuánto devuelves en total, por ejemplo 550." };

  const cantidad = Number(campos.cuotas);
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > CUOTAS_MAXIMAS) {
    return { ok: false, error: `Elige entre 1 y ${CUOTAS_MAXIMAS} cuotas.` };
  }
  if (devolucionCentimos < cantidad) return { ok: false, error: "Son demasiadas cuotas para ese monto." };
  if (!esFechaIsoValida(campos.primeraFecha) || campos.primeraFecha < campos.fecha) {
    return { ok: false, error: "La devolución no puede ser antes del préstamo." };
  }

  return {
    ok: true,
    prestamo: {
      persona,
      montoCentimos,
      fecha: campos.fecha,
      entraAlSaldo: campos.entraAlSaldo,
      cuotas: repartirEnCuotas(devolucionCentimos, cantidad, campos.primeraFecha),
    },
  };
}

// Cuotas iguales, una por mes el mismo día (o el último, si el mes es más
// corto). Los céntimos que no se reparten van en la última.
export function repartirEnCuotas(totalCentimos: number, cantidad: number, primeraFecha: string): Cuota[] {
  const base = Math.floor(totalCentimos / cantidad);
  const sobrante = totalCentimos - base * cantidad;

  return Array.from({ length: cantidad }, (_, indice) => ({
    fecha: mismoDiaDespues(primeraFecha, indice),
    montoCentimos: indice === cantidad - 1 ? base + sobrante : base,
  }));
}

function mismoDiaDespues(fecha: string, meses: number): string {
  const ultimoDia = finDeMes(mesDespues(fecha, meses));
  const mismoDia = `${ultimoDia.slice(0, 8)}${fecha.slice(8)}`;
  return mismoDia < ultimoDia ? mismoDia : ultimoDia;
}
