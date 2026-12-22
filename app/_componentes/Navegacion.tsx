"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useRef, type ReactNode } from "react";
import { HojaAnotar } from "./HojaAnotar.tsx";
import estilos from "./navegacion.module.css";

const SECCIONES = [
  { ruta: "/", nombre: "Hoy" },
  { ruta: "/planificar", nombre: "Plan" },
  { ruta: "/movimientos", nombre: "Historial" },
];

const RUTA_INGRESO = "/ingresar";

// Los mismos enlaces dos veces: arriba en escritorio y en una cápsula al pie en
// el celular. La cápsula flota porque la barra de Safari en iOS también flota y
// recorta lo que se pega al borde.
export function Navegacion({ ajustes }: { ajustes: ReactNode }) {
  const rutaActual = usePathname();
  const hoja = useRef<HTMLDialogElement>(null);
  if (rutaActual === RUTA_INGRESO) return null;

  const enlaces = SECCIONES.map(({ ruta, nombre }) => (
    <Link key={ruta} href={ruta} aria-current={ruta === rutaActual ? "page" : undefined}>
      {nombre}
    </Link>
  ));
  const anotar = (
    <button type="button" className={estilos.anotar} onClick={() => hoja.current?.showModal()}>
      Anotar
    </button>
  );

  return (
    <>
      <header className={estilos.barra}>
        <Link href="/" className={estilos.marca}>
          Finanzas
        </Link>
        <nav aria-label="Secciones" className={estilos.enlaces}>
          {enlaces}
          {anotar}
        </nav>
        {/* key: el menú vive en el layout y, sin esto, seguiría abierto al cambiar de sección. */}
        <Fragment key={rutaActual}>{ajustes}</Fragment>
      </header>
      <nav aria-label="Secciones" className={estilos.capsula} data-capsula>
        {enlaces}
        {anotar}
      </nav>
      <HojaAnotar ref={hoja} />
    </>
  );
}
