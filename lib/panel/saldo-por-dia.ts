import { sumarDias } from "../fechas/lima.ts";
import { calcularProyeccion, estaAbierto, restanteCentimos, type Proyeccion } from "./proyeccion.ts";
import type { PrevistoPanel } from "./tipos.ts";

// Seis semanas: alcanza a mostrar el siguiente sueldo aunque hoy sea día de pago.
export const DIAS_DE_LA_TIRA = 42;

export type DiaConSaldo = { fecha: string; saldoCentimos: number; previstos: PrevistoPanel[] };

export type Escenario = { proyeccion: Proyeccion; dias: DiaConSaldo[] };

type Vencimiento = Pick<PrevistoPanel, "tipo" | "estado" | "fechaEsperada">;

export function esCobroAtrasado(previsto: Vencimiento, hoy: string): boolean {
  return estaAbierto(previsto) && previsto.tipo === "ingreso" && previsto.fechaEsperada !== null && previsto.fechaEsperada < hoy;
}

type Entrada = { saldoCentimos: number; previstos: PrevistoPanel[]; hoy: string; finDeMes: string };

// Los dos futuros que importan cuando alguien te debe: que pague o que no.
export function calcularEscenarios(entrada: Entrada): { siLlega: Escenario; siNoLlega: Escenario } {
  const sinAtrasados = entrada.previstos.filter((p) => !esCobroAtrasado(p, entrada.hoy));

  return { siLlega: calcularEscenario(entrada), siNoLlega: calcularEscenario({ ...entrada, previstos: sinAtrasados }) };
}

function calcularEscenario({ saldoCentimos, previstos, hoy, finDeMes }: Entrada): Escenario {
  return {
    proyeccion: calcularProyeccion(saldoCentimos, previstos, finDeMes),
    dias: saldoPorDia(saldoCentimos, previstos, hoy),
  };
}

// Hoy muestra el saldo real. Lo atrasado y lo que vence hoy se descuenta desde
// mañana: todavía no pasó. Lo que no tiene fecha no entra en ningún día.
export function saldoPorDia(saldoCentimos: number, previstos: PrevistoPanel[], hoy: string): DiaConSaldo[] {
  const conFecha = previstos.filter((p) => estaAbierto(p) && p.fechaEsperada !== null);
  const manana = sumarDias(hoy, 1);
  let saldo = saldoCentimos;

  return Array.from({ length: DIAS_DE_LA_TIRA }, (_, indice) => {
    const fecha = sumarDias(hoy, indice);
    const delDia = conFecha.filter((p) => p.fechaEsperada === fecha);
    if (fecha === manana) saldo += efecto(conFecha.filter((p) => p.fechaEsperada! <= hoy));
    if (fecha > hoy) saldo += efecto(delDia);
    return { fecha, saldoCentimos: saldo, previstos: delDia };
  });
}

function efecto(previstos: PrevistoPanel[]): number {
  return previstos.reduce((suma, p) => suma + (p.tipo === "ingreso" ? restanteCentimos(p) : -restanteCentimos(p)), 0);
}
