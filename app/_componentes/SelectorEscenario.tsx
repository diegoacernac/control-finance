import estilos from "./cartel.module.css";

type Props = { siLlega: string; contarAtrasados: boolean; alCambiar: (contar: boolean) => void };

export function SelectorEscenario({ siLlega, contarAtrasados, alCambiar }: Props) {
  return (
    <div role="group" aria-label="Cobros atrasados" className={estilos.dilema}>
      <button type="button" aria-pressed={contarAtrasados} onClick={() => alCambiar(true)}>
        {siLlega}
      </button>
      <button type="button" aria-pressed={!contarAtrasados} onClick={() => alCambiar(false)}>
        {siLlega.startsWith("Si llegan") ? "Si no llegan" : "Si no llega"}
      </button>
    </div>
  );
}
