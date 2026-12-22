import type { ReactNode } from "react";
import { diaYMes } from "@/lib/fechas/formato.ts";
import { formatearMonto } from "@/lib/movimientos/formato-monto.ts";
import { agruparPorNombre } from "@/lib/panel/agrupar-por-nombre.ts";
import type { MovimientoPanel } from "@/lib/panel/tipos.ts";
import panel from "../panel.module.css";
import estilos from "./revisar.module.css";

type Props = {
  movimientos: MovimientoPanel[];
  seleccion: MovimientoPanel[];
  alMarcar: (ids: number[], marcar: boolean) => void;
};

export function ListaPorRevisar({ movimientos, seleccion, alMarcar }: Props) {
  const tipoMarcado = seleccion[0]?.tipo;

  return (
    <ul className={panel.lista}>
      {agruparPorNombre(movimientos).map(({ clave, nombre, movimientos: delGrupo }) => {
        // Pagos y cobros no comparten categorías: con uno marcado, el otro tipo espera.
        const comunes = { seleccion, alMarcar, bloqueado: tipoMarcado !== undefined && tipoMarcado !== delGrupo[0].tipo };
        const esCobro = delGrupo[0].tipo === "ingreso";

        return (
          <li key={clave}>
            <Casilla movimientos={delGrupo} {...comunes}>
              <strong>{nombre}</strong>
              <small>
                {delGrupo.length === 1 ? diaYMes(delGrupo[0].fecha) : `${delGrupo.length} movimientos`}
                {esCobro && " · cobro"}
              </small>
            </Casilla>
            {delGrupo.length > 1 &&
              delGrupo.map((movimiento) => (
                <Casilla key={movimiento.id} movimientos={[movimiento]} esHija {...comunes}>
                  {diaYMes(movimiento.fecha)}
                </Casilla>
              ))}
          </li>
        );
      })}
    </ul>
  );
}

type PropsCasilla = Props & { bloqueado: boolean; esHija?: boolean; children: ReactNode };

function Casilla({ movimientos, seleccion, alMarcar, bloqueado, esHija = false, children }: PropsCasilla) {
  const marcados = movimientos.filter((m) => seleccion.includes(m)).length;
  const todos = marcados === movimientos.length;

  return (
    <label className={`${estilos.casilla} ${esHija ? estilos.hija : ""}`}>
      <input
        type="checkbox"
        checked={todos}
        disabled={bloqueado}
        ref={(casilla) => {
          if (casilla) casilla.indeterminate = marcados > 0 && !todos;
        }}
        onChange={(evento) => alMarcar(movimientos.map((m) => m.id), evento.target.checked)}
      />
      <span>{children}</span>
      <span className={panel.cifra}>{totalDe(movimientos)}</span>
    </label>
  );
}

// Sumar soles con dólares daría un total falso.
export function totalDe(movimientos: MovimientoPanel[]): string {
  const { moneda } = movimientos[0];
  if (movimientos.some((m) => m.moneda !== moneda)) return "soles y dólares";
  return formatearMonto(movimientos.reduce((suma, m) => suma + m.montoCentimos, 0), moneda);
}
