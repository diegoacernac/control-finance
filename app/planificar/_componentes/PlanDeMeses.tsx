"use client";

import { useState, type ReactNode } from "react";
import { nombreDelMes } from "@/lib/fechas/formato.ts";
import { formatearCifra, formatearConSigno, formatearReal } from "@/lib/movimientos/formato-monto.ts";
import type { DescripcionCobros } from "@/lib/panel/describir-cobros.ts";
import type { MesProyectado } from "@/lib/planificar/proyectar-meses.ts";
import cartel from "../../_componentes/cartel.module.css";
import { Cifra } from "../../_componentes/Cifra.tsx";
import { SelectorEscenario } from "../../_componentes/SelectorEscenario.tsx";
import panel from "../../panel.module.css";
import estilos from "../planificar.module.css";
import { CaminoDeMeses } from "./CaminoDeMeses.tsx";

type Props = {
  siLlega: MesProyectado[];
  siNoLlega: MesProyectado[];
  cobrosAtrasados: DescripcionCobros | null;
  selectorRango: ReactNode;
  children: ReactNode;
};

// El cartel y el camino comparten el escenario elegido; lo que va debajo
// (children) llega ya armado del servidor.
export function PlanDeMeses({ siLlega, siNoLlega, cobrosAtrasados, selectorRango, children }: Props) {
  const [contarAtrasados, setContarAtrasados] = useState(true);
  const meses = contarAtrasados ? siLlega : siNoLlega;
  const ultimo = meses.at(-1)!;
  const libreTotal = meses.reduce((suma, mes) => suma + mes.libreCentimos, 0);
  const ahorroTotal = meses.reduce((suma, mes) => suma + mes.ahorroCentimos, 0);
  const quedaCorto = meses.some((mes) => mes.cierreCentimos < 0);

  return (
    <>
      <section data-estado={quedaCorto ? "rojo" : "bien"} aria-label="Cierre estimado" className={cartel.cartel}>
        <div className={estilos.rango}>{selectorRango}</div>
        <div className={cartel.portada}>
          <div aria-live="polite">
            <p className={cartel.cuando}>
              Cierras {nombreDelMes(ultimo.mes)} de {ultimo.mes.slice(0, 4)} con
            </p>
            <Cifra centimos={ultimo.cierreCentimos} />
            <p className={cartel.frase}>{fraseDelPlan(meses)} Ya descuenta tu gasto variable.</p>
          </div>
          <div>
            <dl className={cartel.desglose}>
              <div>
                <dt>Hoy tienes</dt>
                <dd>{formatearReal(meses[0].inicioCentimos)}</dd>
              </div>
              <div>
                <dt>{libreTotal < 0 ? "Te falta en el periodo" : "Te queda libre"}</dt>
                <dd>{formatearConSigno(libreTotal < 0 ? "egreso" : "ingreso", Math.abs(libreTotal))}</dd>
              </div>
              {ahorroTotal > 0 && (
                <div>
                  <dt>Separas para ahorro</dt>
                  <dd>{formatearConSigno("egreso", ahorroTotal)}</dd>
                </div>
              )}
              <div>
                <dt>Cierras con</dt>
                <dd>{formatearReal(ultimo.cierreCentimos)}</dd>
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
      </section>

      <div className={`${panel.contenido} ${estilos.contenido}`}>
        <CaminoDeMeses meses={meses} />
        {children}
      </div>
    </>
  );
}

function fraseDelPlan(meses: MesProyectado[]): string {
  const corto = meses.find((mes) => mes.cierreCentimos < 0);
  if (corto) return `En ${nombreDelMes(corto.mes)} te quedas corto por ${formatearCifra(-corto.cierreCentimos)}.`;

  const masJusto = meses.reduce((peor, mes) => (mes.libreCentimos < peor.libreCentimos ? mes : peor));
  const nombre = nombreDelMes(masJusto.mes);
  return masJusto.libreCentimos < 0
    ? `En ${nombre} gastas ${formatearCifra(-masJusto.libreCentimos)} más de lo que entra.`
    : `El mes más justo es ${nombre}: te quedan libres ${formatearCifra(masJusto.libreCentimos)}.`;
}
