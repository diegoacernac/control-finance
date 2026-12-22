import Link from "next/link";
import { formatearCifra } from "@/lib/movimientos/formato-monto.ts";
import type { GastoDelMes } from "@/lib/panel/gasto-por-categoria.ts";
import { nombreDelMes } from "@/lib/fechas/formato.ts";
import estilos from "../panel.module.css";
import propios from "./gasto.module.css";

type Props = { gasto: GastoDelMes; inicioDelMes: string };

export function GastoPorCategoria({ gasto, inicioDelMes }: Props) {
  return (
    <section aria-labelledby="titulo-gasto" className={estilos.ancha}>
      <div className={estilos.cabeceraTitulo}>
        <h2 id="titulo-gasto" className={estilos.titulo}>
          Gastado en {nombreDelMes(inicioDelMes)}
        </h2>
        <span className={estilos.cifra}>{formatearCifra(gasto.totalCentimos)}</span>
      </div>

      {gasto.categorias.length === 0 ? (
        <p className={estilos.vacio}>Todavía no registras gastos este mes.</p>
      ) : (
        <>
          <div className={propios.franja} aria-hidden="true">
            {gasto.categorias.map((categoria) => (
              <span key={categoria.nombre} style={{ flexGrow: categoria.centimos }} />
            ))}
          </div>
          <ul className={propios.categorias}>
            {gasto.categorias.map((categoria) => (
              <li key={categoria.nombre}>
                <Link
                  href={{ pathname: "/movimientos", query: { mes: inicioDelMes.slice(0, 7), categoria: categoria.nombre } }}
                  className={propios.fila}
                >
                  <span className={propios.muestra} aria-hidden="true" />
                  <span className={propios.nombre}>{categoria.nombre}</span>
                  <span className={estilos.cifra}>{formatearCifra(categoria.centimos)}</span>
                  <span className={propios.porcentaje}>{categoria.porcentaje}%</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
