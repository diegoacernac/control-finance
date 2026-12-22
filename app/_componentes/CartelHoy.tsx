"use client";

import { useState } from "react";
import { fechaLarga } from "@/lib/fechas/formato.ts";
import { formatearCifra, formatearConSigno, formatearReal } from "@/lib/movimientos/formato-monto.ts";
import type { DescripcionCobros } from "@/lib/panel/describir-cobros.ts";
import type { DiaConSaldo, Escenario } from "@/lib/panel/saldo-por-dia.ts";
import { restanteCentimos } from "@/lib/panel/proyeccion.ts";
import type { SaldoCuenta } from "@/lib/panel/tipos.ts";
import estilos from "./cartel.module.css";
import { Cifra } from "./Cifra.tsx";
import { SelectorEscenario } from "./SelectorEscenario.tsx";
import { TiraDeDias } from "./TiraDeDias.tsx";

type Props = {
  mes: string;
  cuentas: SaldoCuenta[];
  siLlega: Escenario;
  siNoLlega: Escenario;
  // null si nadie te debe nada atrasado: entonces no hay nada que comparar.
  cobrosAtrasados: DescripcionCobros | null;
};

export function CartelHoy({ mes, cuentas, siLlega, siNoLlega, cobrosAtrasados }: Props) {
  const [contarAtrasados, setContarAtrasados] = useState(true);
  const [elegido, setElegido] = useState(0);
  const { proyeccion, dias } = contarAtrasados ? siLlega : siNoLlega;
  const cierre = proyeccion.cierreCentimos;
  const estado = cierre < 0 ? "rojo" : cobrosAtrasados ? "espera" : "bien";
  const dia = dias[elegido];
  const esHoy = elegido === 0;

  return (
    <section data-estado={estado} aria-label="Tu saldo" className={estilos.cartel}>
      <div className={estilos.portada}>
        <div aria-live="polite">
          <p className={estilos.cuando}>{esHoy ? "Hoy tienes, en soles" : `El ${fechaLarga(dia.fecha)} tendrías`}</p>
          <Cifra centimos={dia.saldoCentimos} />
          <p className={estilos.frase}>
            {esHoy ? fraseDeHoy(cierre, mes, cobrosAtrasados, contarAtrasados) : fraseDelDia(dia)}
          </p>
          {esHoy && cuentas.length > 1 && (
            <p className={estilos.cuentas}>
              {cuentas.map((cuenta) => `${cuenta.nombre} ${formatearReal(cuenta.saldoCentimos)}`).join(" · ")}
            </p>
          )}
        </div>

        <div>
          <dl className={estilos.desglose}>
            <div>
              <dt>Falta cobrar</dt>
              <dd>{formatearConSigno("ingreso", proyeccion.porCobrarCentimos)}</dd>
            </div>
            <div>
              <dt>Falta pagar</dt>
              <dd>{formatearConSigno("egreso", proyeccion.porPagarCentimos)}</dd>
            </div>
            <div>
              <dt>Quedas en</dt>
              <dd>{formatearReal(cierre)}</dd>
            </div>
          </dl>
          {cobrosAtrasados && (
            <SelectorEscenario
              siLlega={cobrosAtrasados.siLlega}
              contarAtrasados={contarAtrasados}
              alCambiar={setContarAtrasados}
            />
          )}
        </div>
      </div>

      <TiraDeDias dias={dias} elegido={elegido} alElegir={setElegido} />
    </section>
  );
}

function fraseDeHoy(cierre: number, mes: string, cobros: DescripcionCobros | null, contarAtrasados: boolean): string {
  const monto = formatearCifra(Math.abs(cierre));

  if (cobros && contarAtrasados) {
    const resultado = cierre < 0 ? `Aun con eso te faltan ${monto} para cubrir ${mes}.` : `Con eso pagas lo pendiente y te quedan ${monto}.`;
    return `Te deben ${cobros.frase}. ${resultado}`;
  }
  if (cobros) {
    return cierre < 0
      ? `Sin ${cobros.frase} te faltan ${monto} para cubrir ${mes}.`
      : `Aun sin ${cobros.frase} pagas lo pendiente y te quedan ${monto}.`;
  }
  return cierre < 0 ? `Te faltan ${monto} para cubrir ${mes}.` : `Pagas lo pendiente y te quedan ${monto}.`;
}

function fraseDelDia(dia: DiaConSaldo): string {
  if (dia.previstos.length === 0) return "Ese día no hay pagos ni cobros.";
  return `Ese día: ${dia.previstos.map((p) => `${p.nombre} ${formatearConSigno(p.tipo, restanteCentimos(p))}`).join(", ")}.`;
}
