"use client";

import { useState, useTransition } from "react";
import type { MovimientoPanel, OpcionCategoria, PrevistoPanel } from "@/lib/panel/tipos.ts";
import { valorDestino } from "@/lib/panel/destino.ts";
import { clasificarMovimientos, devolverARevision } from "../acciones-revision.ts";
import panel from "../panel.module.css";
import { BarraClasificar } from "./BarraClasificar.tsx";
import { ListaPorRevisar, totalDe } from "./ListaPorRevisar.tsx";
import estilos from "./revisar.module.css";

type Props = {
  movimientos: MovimientoPanel[];
  previstosAbiertos: PrevistoPanel[];
  categorias: OpcionCategoria[];
  frecuentes: OpcionCategoria[];
};

type Aviso = { mensaje: string; esError: boolean; idsParaDeshacer: number[] };

// Se marcan varios, se elige una categoría y se guarda una sola vez. El
// componente sigue montado con la lista vacía para poder deshacer lo último.
export function PorRevisar({ movimientos, previstosAbiertos, categorias, frecuentes }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [marcados, setMarcados] = useState<number[]>([]);
  const [destino, setDestino] = useState("");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [guardando, iniciar] = useTransition();
  const seleccion = movimientos.filter((m) => marcados.includes(m.id));

  function cambiarMarcados(ids: number[], marcar: boolean) {
    const nuevos = marcar ? [...new Set([...marcados, ...ids])] : marcados.filter((id) => !ids.includes(id));
    setMarcados(nuevos);
    setAviso(null);
    // Un pago esperado lo salda un solo movimiento; sin nada marcado no hay qué elegir.
    if (nuevos.length === 0 || (nuevos.length > 1 && destino.startsWith("previsto:"))) setDestino("");
  }

  function guardar() {
    const nombre = nombreDelDestino(destino, categorias, previstosAbiertos);
    iniciar(async () => {
      const resultado = await clasificarMovimientos(seleccion.map((m) => m.id), destino);
      if (!resultado.ok) return setAviso({ mensaje: resultado.mensaje, esError: true, idsParaDeshacer: [] });

      const { guardados } = resultado;
      const sePuedeDeshacer = destino.startsWith("categoria:");
      setAviso({ mensaje: `Guardaste ${guardados.length} en ${nombre}.`, esError: false, idsParaDeshacer: sePuedeDeshacer ? guardados : [] });
      setMarcados([]);
      setDestino("");
    });
  }

  function deshacer(ids: number[]) {
    iniciar(async () => {
      const resultado = await devolverARevision(ids);
      setAviso(resultado.ok ? null : { mensaje: resultado.mensaje, esError: true, idsParaDeshacer: ids });
    });
  }

  if (movimientos.length === 0 && !aviso) return null;

  const mensaje = aviso && (
    <p role="status" className={aviso.esError ? panel.mensajeError : estilos.aviso}>
      {aviso.mensaje}{" "}
      {aviso.idsParaDeshacer.length > 0 && (
        <button type="button" disabled={guardando} className={panel.botonTexto} onClick={() => deshacer(aviso.idsParaDeshacer)}>
          {guardando ? "Deshaciendo…" : "Deshacer"}
        </button>
      )}
    </p>
  );

  if (movimientos.length === 0) return <section className={`${panel.ancha} ${estilos.resumen}`}>{mensaje}</section>;

  if (!abierto) {
    return (
      <section aria-label="Por revisar" className={`${panel.ancha} ${estilos.resumen}`}>
        <p>
          <strong>
            {movimientos.length} {movimientos.length === 1 ? "movimiento" : "movimientos"} por revisar
          </strong>{" "}
          · <span className={panel.cifra}>{totalDe(movimientos)}</span>
        </p>
        <button type="button" className={panel.boton} onClick={() => setAbierto(true)}>
          Ordenar
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-revisar" className={panel.ancha}>
      <div className={panel.cabeceraTitulo}>
        <h2 id="titulo-revisar" className={panel.titulo}>
          Por revisar
        </h2>
        <button type="button" className={panel.botonTexto} onClick={() => setAbierto(false)}>
          Cerrar
        </button>
      </div>
      {seleccion.length === 0 && (mensaje ?? <p className={estilos.ayuda}>Marca los que son de lo mismo y guárdalos de una vez.</p>)}

      <ListaPorRevisar movimientos={movimientos} seleccion={seleccion} alMarcar={cambiarMarcados} />

      {seleccion.length > 0 && (
        <BarraClasificar
          seleccion={seleccion}
          previstosAbiertos={previstosAbiertos}
          categorias={categorias}
          frecuentes={frecuentes}
          destino={destino}
          nombreDestino={nombreDelDestino(destino, categorias, previstosAbiertos)}
          guardando={guardando}
          error={aviso?.esError ? aviso.mensaje : null}
          alElegir={setDestino}
          alGuardar={guardar}
        />
      )}
    </section>
  );
}

function nombreDelDestino(destino: string, categorias: OpcionCategoria[], previstos: PrevistoPanel[]): string | undefined {
  const categoria = categorias.find((c) => valorDestino("categoria", c.id) === destino);
  return categoria?.nombre ?? previstos.find((p) => valorDestino("previsto", p.id) === destino)?.nombre;
}
