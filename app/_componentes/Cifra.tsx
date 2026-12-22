"use client";

import { useEffect, useRef, useState } from "react";
import { formatearMonto, partesDeCifra } from "@/lib/movimientos/formato-monto.ts";
import panel from "../panel.module.css";
import estilos from "./cartel.module.css";

const DURACION_MS = 380;

export function Cifra({ centimos }: { centimos: number }) {
  const { negativo, entero, decimales } = partesDeCifra(useCuentaProgresiva(centimos));

  return (
    <p className={estilos.cifra}>
      <span className={panel.soloLectores}>{formatearMonto(centimos, "PEN")}</span>
      <span aria-hidden="true">
        {negativo && <span className={estilos.menos}>−</span>}
        {entero}
        <span className={estilos.decimales}>.{decimales}</span>
      </span>
    </p>
  );
}

// La cifra corre hasta el nuevo valor en vez de saltar: al tocar un día o
// cambiar de escenario se nota si subió o bajó.
function useCuentaProgresiva(meta: number): number {
  const [mostrado, setMostrado] = useState(meta);
  const ultimo = useRef(meta);

  useEffect(() => {
    const origen = ultimo.current;
    if (origen === meta) return;

    const inicio = performance.now();
    const duracion = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : DURACION_MS;
    let cuadro = requestAnimationFrame(function avanzar(ahora) {
      const progreso = duracion === 0 ? 1 : Math.min(Math.max((ahora - inicio) / duracion, 0), 1);
      const frenado = 1 - (1 - progreso) ** 3;
      ultimo.current = Math.round(origen + (meta - origen) * frenado);
      setMostrado(ultimo.current);
      if (progreso < 1) cuadro = requestAnimationFrame(avanzar);
    });
    return () => cancelAnimationFrame(cuadro);
  }, [meta]);

  return mostrado;
}
