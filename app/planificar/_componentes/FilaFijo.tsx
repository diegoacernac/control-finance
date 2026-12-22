"use client";

import { useActionState, useState } from "react";
import { formatearCifra, formatearConSigno } from "@/lib/movimientos/formato-monto.ts";
import { describirDias, type Fijo } from "@/lib/planificar/fijos.ts";
import { BotonEnviar } from "../../_componentes/BotonEnviar.tsx";
import panel from "../../panel.module.css";
import { cambiarMontoFijo, cambiarPausaFijo } from "../acciones-fijos.ts";

export function FilaFijo({ fijo }: { fijo: Fijo }) {
  const [editando, setEditando] = useState(false);
  const nombre = fijo.persona && fijo.persona !== fijo.nombre ? `${fijo.nombre} · ${fijo.persona}` : fijo.nombre;

  return (
    <li className={panel.fila}>
      <span className={panel.filaNombre}>{nombre}</span>
      <span className={`${panel.cifra} ${fijo.activo ? panel[fijo.tipo] : ""}`}>
        {formatearConSigno(fijo.tipo, fijo.montoCentimos)}
      </span>

      <div className={panel.filaDetalle}>
        {detalles(fijo).join(" · ")}
        <div className={panel.accionesFila}>
          {fijo.activo && (
            <button
              type="button"
              aria-expanded={editando}
              aria-label={editando ? `Cerrar ${nombre}` : `Cambiar monto de ${nombre}`}
              className={panel.botonTexto}
              onClick={() => setEditando(!editando)}
            >
              {editando ? "Cerrar" : "Cambiar monto"}
            </button>
          )}
          <form action={cambiarPausaFijo.bind(null, fijo.id, fijo.activo)}>
            <BotonEnviar className={panel.botonTexto} textoEnviando={fijo.activo ? "Pausando…" : "Reactivando…"}>
              {fijo.activo ? "Pausar" : "Reactivar"}
            </BotonEnviar>
          </form>
        </div>
      </div>

      {editando && <FormularioMonto fijo={fijo} />}
    </li>
  );
}

function FormularioMonto({ fijo }: { fijo: Fijo }) {
  const [resultado, accion, guardando] = useActionState(cambiarMontoFijo.bind(null, fijo.id), null);
  const idMonto = `fijo-${fijo.id}-monto`;

  return (
    <form action={accion} className={`${panel.formularioEdicion} ${panel.campoAncho}`}>
      <div className={panel.campoEdicion}>
        <label htmlFor={idMonto}>Nuevo monto (S/)</label>
        <input
          id={idMonto}
          name="monto"
          required
          inputMode="decimal"
          autoComplete="off"
          defaultValue={formatearCifra(fijo.montoCentimos)}
          className={panel.selector}
        />
      </div>
      <div className={panel.pieEdicion}>
        <button type="submit" disabled={guardando} aria-busy={guardando} className={panel.boton}>
          {guardando ? "Guardando…" : "Guardar"}
        </button>
        <p role="status" className={resultado?.ok === false ? panel.mensajeError : panel.mensajeOk}>
          {resultado?.mensaje}
        </p>
      </div>
    </form>
  );
}

function detalles(fijo: Fijo): string[] {
  const partes = [describirDias(fijo.diasPago), fijo.categoriaNombre];
  if (fijo.cuotasTotal !== null) {
    const faltan = fijo.cuotasTotal - fijo.cuotasPagadas;
    partes.push(faltan === 1 ? "falta 1 cuota" : `faltan ${faltan} cuotas`);
  }
  return partes;
}
