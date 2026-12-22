import Link from "next/link";
import type { Tema } from "@/lib/tema.ts";
import { cerrarSesion } from "../ingresar/acciones.ts";
import { BotonEnviar } from "./BotonEnviar.tsx";
import estilos from "./navegacion.module.css";
import { SelectorTema } from "./SelectorTema.tsx";

export function MenuAjustes({ tema }: { tema: Tema }) {
  return (
    <details className={estilos.ajustes}>
      <summary>Ajustes</summary>
      <div className={estilos.panelAjustes}>
        <SelectorTema actual={tema} />
        <Link href="/planificar#fijos" className={estilos.enlaceAjustes}>
          Cambiar o pausar fijos
        </Link>
        <form action={cerrarSesion}>
          <BotonEnviar className={estilos.salir} textoEnviando="Saliendo…">
            Salir
          </BotonEnviar>
        </form>
      </div>
    </details>
  );
}
