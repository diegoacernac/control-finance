import { valorDestino } from "@/lib/panel/destino.ts";
import type { MovimientoPanel, OpcionCategoria, PrevistoPanel } from "@/lib/panel/tipos.ts";
import panel from "../panel.module.css";
import { totalDe } from "./ListaPorRevisar.tsx";
import estilos from "./revisar.module.css";
import { SelectorDestino } from "./SelectorDestino.tsx";

type Props = {
  seleccion: MovimientoPanel[];
  previstosAbiertos: PrevistoPanel[];
  categorias: OpcionCategoria[];
  frecuentes: OpcionCategoria[];
  destino: string;
  nombreDestino: string | undefined;
  guardando: boolean;
  error: string | null;
  alElegir: (destino: string) => void;
  alGuardar: () => void;
};

export function BarraClasificar(props: Props) {
  const { seleccion, previstosAbiertos, categorias, frecuentes, destino, nombreDestino, guardando, error, alElegir, alGuardar } = props;
  const { tipo, moneda } = seleccion[0];
  const cantidad = seleccion.length;
  const textoGuardar = nombreDestino ? `Guardar ${cantidad} en ${nombreDestino}` : "Elige una categoría";

  return (
    <div className={estilos.barra}>
      <p className={estilos.conteo}>
        <span>
          {cantidad} {cantidad === 1 ? "marcado" : "marcados"}
        </span>
        <span className={panel.cifra}>{totalDe(seleccion)}</span>
      </p>

      <div role="group" aria-label="Categorías que más usas" className={estilos.frecuentes}>
        {frecuentes
          .filter((categoria) => categoria.tipo === tipo)
          .map((categoria) => {
            const valor = valorDestino("categoria", categoria.id);
            return (
              <button key={categoria.id} type="button" aria-pressed={destino === valor} onClick={() => alElegir(valor)}>
                {categoria.nombre}
              </button>
            );
          })}
      </div>

      <label htmlFor="destino-seleccion" className={panel.soloLectores}>
        Todas las opciones
      </label>
      <SelectorDestino
        id="destino-seleccion"
        tipo={tipo}
        moneda={moneda}
        previstosAbiertos={cantidad === 1 ? previstosAbiertos : []}
        categorias={categorias}
        opcionVacia={{ texto: "Ver todas las opciones", obligatoria: true }}
        control={{ valor: destino, alCambiar: alElegir }}
      />

      {error && (
        <p role="alert" className={panel.mensajeError}>
          {error}
        </p>
      )}
      <button type="button" disabled={!nombreDestino || guardando} aria-busy={guardando} className={panel.boton} onClick={alGuardar}>
        {guardando ? "Guardando…" : textoGuardar}
      </button>
    </div>
  );
}
