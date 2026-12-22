"use client";

import type { MouseEvent, Ref } from "react";
import estilos from "./navegacion.module.css";
import { RegistroRapido } from "./RegistroRapido.tsx";

export function HojaAnotar({ ref }: { ref: Ref<HTMLDialogElement> }) {
  // Un toque en el fondo llega al propio <dialog>; dentro, a sus hijos.
  function cerrarSiTocaElFondo(evento: MouseEvent<HTMLDialogElement>) {
    if (evento.target === evento.currentTarget) evento.currentTarget.close();
  }

  return (
    <dialog ref={ref} className={estilos.hoja} aria-labelledby="titulo-registro" onClick={cerrarSiTocaElFondo}>
      <div className={estilos.hojaContenido}>
        <form method="dialog" className={estilos.hojaCabecera}>
          <h2 id="titulo-registro">Anotar</h2>
          <button className={estilos.cerrar}>Cerrar</button>
        </form>
        <RegistroRapido />
      </div>
    </dialog>
  );
}
