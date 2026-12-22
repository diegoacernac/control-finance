import { formatearCifra } from "@/lib/movimientos/formato-monto.ts";
import type { TipoMovimiento } from "@/lib/movimientos/tipos.ts";
import type { PrevistosAgrupados } from "@/lib/panel/agrupar-previstos.ts";
import { restanteCentimos } from "@/lib/panel/proyeccion.ts";
import type { PrevistoPanel } from "@/lib/panel/tipos.ts";
import panel from "../panel.module.css";
import { FilaPrevisto } from "./FilaPrevisto.tsx";

const TEXTOS: Record<TipoMovimiento, { titulo: string; vacio: string }> = {
  ingreso: { titulo: "Te deben", vacio: "Nadie te debe nada este mes." },
  egreso: { titulo: "Debes", vacio: "No te queda nada por pagar este mes." },
};

type Props = { tipo: TipoMovimiento; grupos: PrevistosAgrupados; hoy: string };

// Lo atrasado y lo que vence este mes va a la vista y es lo que suma el total,
// el mismo "Falta cobrar / Falta pagar" del cartel. El resto queda plegado.
export function Pendientes({ tipo, grupos, hoy }: Props) {
  const delTipo = (previstos: PrevistoPanel[]) => previstos.filter((p) => p.tipo === tipo);
  const delMes = delTipo([...grupos.atrasados, ...grupos.proximos]);
  const total = delMes.reduce((suma, p) => suma + restanteCentimos(p), 0);
  const idTitulo = `titulo-${tipo}`;

  return (
    <section aria-labelledby={idTitulo}>
      <div className={panel.cabeceraTitulo}>
        <h2 id={idTitulo} className={panel.titulo}>
          {TEXTOS[tipo].titulo}
        </h2>
        <span className={`${panel.cifra} ${panel[tipo]}`}>{formatearCifra(total)}</span>
      </div>

      {delMes.length === 0 ? <p className={panel.vacio}>{TEXTOS[tipo].vacio}</p> : <Lista previstos={delMes} hoy={hoy} />}

      <Plegado titulo="Sin fecha" previstos={delTipo(grupos.sinFecha)} hoy={hoy} />
      <Plegado titulo="Más adelante" previstos={delTipo(grupos.masAdelante)} hoy={hoy} />
      <Plegado titulo="Resuelto este mes" previstos={delTipo(grupos.resueltos)} hoy={hoy} />
    </section>
  );
}

type PropsLista = { previstos: PrevistoPanel[]; hoy: string };

function Lista({ previstos, hoy }: PropsLista) {
  return (
    <ul className={panel.lista}>
      {previstos.map((previsto) => (
        <FilaPrevisto key={previsto.id} previsto={previsto} hoy={hoy} />
      ))}
    </ul>
  );
}

function Plegado({ titulo, ...lista }: PropsLista & { titulo: string }) {
  if (lista.previstos.length === 0) return null;

  return (
    <details className={panel.plegable}>
      <summary>
        {titulo} ({lista.previstos.length})
      </summary>
      <Lista {...lista} />
    </details>
  );
}
