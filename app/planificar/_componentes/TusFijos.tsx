import { formatearCifra } from "@/lib/movimientos/formato-monto.ts";
import { agruparFijos, totalAlMes, type Fijo } from "@/lib/planificar/fijos.ts";
import panel from "../../panel.module.css";
import estilos from "../planificar.module.css";
import { FilaFijo } from "./FilaFijo.tsx";

export function TusFijos({ fijos }: { fijos: Fijo[] }) {
  const { pagos, cobros, enPausa } = agruparFijos(fijos);
  if (pagos.length + cobros.length + enPausa.length === 0) return null;

  return (
    <section id="fijos" aria-labelledby="titulo-fijos">
      <h2 id="titulo-fijos" className={panel.titulo}>
        Tus fijos
      </h2>
      <p className={estilos.ayuda}>
        Un cambio de monto o una pausa vale desde hoy. Lo atrasado se queda como estaba.
      </p>
      <Grupo titulo="Pagas al mes" fijos={pagos} />
      <Grupo titulo="Cobras al mes" fijos={cobros} />

      {enPausa.length > 0 && (
        <details className={panel.plegable}>
          <summary>En pausa ({enPausa.length})</summary>
          <Lista fijos={enPausa} />
        </details>
      )}
    </section>
  );
}

function Grupo({ titulo, fijos }: { titulo: string; fijos: Fijo[] }) {
  if (fijos.length === 0) return null;

  return (
    <>
      <h3 className={panel.subtitulo}>
        {titulo}
        <span className={panel.cifra}>{formatearCifra(totalAlMes(fijos))}</span>
      </h3>
      <Lista fijos={fijos} />
    </>
  );
}

function Lista({ fijos }: { fijos: Fijo[] }) {
  return (
    <ul className={panel.lista}>
      {fijos.map((fijo) => (
        <FilaFijo key={fijo.id} fijo={fijo} />
      ))}
    </ul>
  );
}
