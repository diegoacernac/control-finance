"use client";

import { useState } from "react";
import { diaYMes } from "@/lib/fechas/formato.ts";
import { diasEntre } from "@/lib/fechas/lima.ts";
import { formatearCifra, formatearConSigno } from "@/lib/movimientos/formato-monto.ts";
import { estaAbierto, restanteCentimos } from "@/lib/panel/proyeccion.ts";
import type { PrevistoPanel } from "@/lib/panel/tipos.ts";
import { omitirPrevisto, reabrirPrevisto } from "../acciones.ts";
import panel from "../panel.module.css";
import { BotonEnviar } from "./BotonEnviar.tsx";
import { ConfirmarPrevisto } from "./ConfirmarPrevisto.tsx";
import estilos from "./pendientes.module.css";

export function FilaPrevisto({ previsto, hoy }: { previsto: PrevistoPanel; hoy: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const abierto = estaAbierto(previsto);
  const omitido = previsto.estado === "omitido";
  const esCobro = previsto.tipo === "ingreso";
  const centimos = abierto ? restanteCentimos(previsto) : omitido ? previsto.montoEsperadoCentimos : previsto.pagadoCentimos;
  const claseMonto = omitido ? panel.tachado : esCobro ? panel.ingreso : panel.egreso;
  const diasTarde = abierto && previsto.fechaEsperada ? diasEntre(previsto.fechaEsperada, hoy) : 0;

  return (
    <li className={panel.fila}>
      <div>
        <p className={`${panel.filaNombre} ${omitido ? panel.tachado : ""}`}>
          {previsto.nombre}
          {previsto.persona && previsto.persona !== previsto.nombre ? ` · ${previsto.persona}` : ""}
        </p>
        <p className={estilos.detalle}>
          {diasTarde > 0 && <span className={estilos.tarde}>{diasTarde === 1 ? "1 día tarde" : `${diasTarde} días tarde`} · </span>}
          {detalles(previsto).join(" · ")}
        </p>
      </div>

      <div className={estilos.lado}>
        <span className={`${panel.cifra} ${claseMonto}`}>{formatearConSigno(previsto.tipo, centimos)}</span>
        {abierto && (
          <button
            type="button"
            aria-expanded={confirmando}
            className={panel.botonBorde}
            onClick={() => setConfirmando(!confirmando)}
          >
            {confirmando ? "Cerrar" : esCobro ? "Ya llegó" : "Ya pagué"}
          </button>
        )}
        {omitido && (
          <form action={reabrirPrevisto.bind(null, previsto.id)}>
            <BotonEnviar className={panel.botonTexto} textoEnviando="Reabriendo…">
              Reabrir
            </BotonEnviar>
          </form>
        )}
      </div>

      {abierto && confirmando && (
        <div className={estilos.confirmacion}>
          {/* key: tras un pago parcial, el formulario vuelve a proponer lo que falta. */}
          <ConfirmarPrevisto key={centimos} previstoId={previsto.id} restanteCentimos={centimos} hoy={hoy} esCobro={esCobro} />
          <form action={omitirPrevisto.bind(null, previsto.id)}>
            <BotonEnviar className={panel.botonTexto} textoEnviando="Omitiendo…">
              {esCobro ? "Este no lo voy a cobrar" : "Este no lo voy a pagar"}
            </BotonEnviar>
          </form>
        </div>
      )}
    </li>
  );
}

function detalles(previsto: PrevistoPanel): string[] {
  const partes = [previsto.fechaEsperada ? diaYMes(previsto.fechaEsperada) : "sin fecha"];
  if (previsto.numeroCuota && previsto.cuotasTotal) partes.push(`cuota ${previsto.numeroCuota} de ${previsto.cuotasTotal}`);
  if (previsto.estado === "parcial") {
    const verbo = previsto.tipo === "ingreso" ? "recibiste" : "pagaste";
    partes.push(`${verbo} ${formatearCifra(previsto.pagadoCentimos)} de ${formatearCifra(previsto.montoEsperadoCentimos)}`);
  }
  if (previsto.prestadoCentimos !== null && previsto.tipo === "egreso") {
    partes.push(`te prestaron ${formatearCifra(previsto.prestadoCentimos)}`);
  }
  if (previsto.prestadoCentimos !== null && previsto.tipo === "ingreso") {
    const ganancia = previsto.montoEsperadoCentimos - previsto.prestadoCentimos;
    partes.push(`prestaste ${formatearCifra(previsto.prestadoCentimos)}`);
    if (ganancia > 0) partes.push(`ganas ${formatearCifra(ganancia)}`);
  }
  if (previsto.estado === "omitido") partes.push("omitido");
  return partes;
}
