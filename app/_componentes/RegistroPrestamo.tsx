"use client";

import { useState } from "react";
import estilos from "../panel.module.css";
import { FormularioPrestamo } from "./FormularioPrestamo.tsx";
import { FormularioPrestamoRecibido } from "./FormularioPrestamoRecibido.tsx";

export function RegistroPrestamo({ hoy }: { hoy: string }) {
  const [meLoPrestan, setMeLoPrestan] = useState(false);

  return (
    <>
      <div role="radiogroup" aria-label="Quién presta" className={estilos.opciones}>
        <button type="button" role="radio" aria-checked={!meLoPrestan} onClick={() => setMeLoPrestan(false)} className={estilos.opcion}>
          Yo presto
        </button>
        <button type="button" role="radio" aria-checked={meLoPrestan} onClick={() => setMeLoPrestan(true)} className={estilos.opcion}>
          Me prestan
        </button>
      </div>
      {meLoPrestan ? <FormularioPrestamoRecibido hoy={hoy} /> : <FormularioPrestamo hoy={hoy} />}
    </>
  );
}
