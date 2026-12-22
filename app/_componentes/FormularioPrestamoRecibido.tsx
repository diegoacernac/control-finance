"use client";

import { startTransition, useActionState, useRef, type FormEvent } from "react";
import { CUOTAS_MAXIMAS } from "@/lib/prestamos/prestamo-recibido.ts";
import { registrarPrestamoRecibidoDesdeWeb } from "../acciones-prestamos.ts";
import type { ResultadoAccion } from "../acciones.ts";
import estilos from "../panel.module.css";

export function FormularioPrestamoRecibido({ hoy }: { hoy: string }) {
  const formulario = useRef<HTMLFormElement>(null);
  const [resultado, registrar, enviando] = useActionState(
    async (anterior: ResultadoAccion, campos: FormData): Promise<ResultadoAccion> => {
      const respuesta = await registrarPrestamoRecibidoDesdeWeb(anterior, campos);
      if (respuesta?.ok) formulario.current?.reset();
      return respuesta;
    },
    null,
  );

  // Con `action`, React vacía el formulario también cuando hay un error, y aquí
  // son demasiados campos para volver a escribirlos.
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const campos = new FormData(evento.currentTarget);
    startTransition(() => registrar(campos));
  }

  return (
    <form ref={formulario} onSubmit={enviar} className={estilos.formularioEdicion}>
      <div className={`${estilos.campoEdicion} ${estilos.campoAncho}`}>
        <label htmlFor="recibido-persona">Quién te presta</label>
        <input id="recibido-persona" name="persona" required maxLength={60} autoComplete="off" placeholder="Gaby" className={estilos.selector} />
      </div>
      <div className={estilos.campoEdicion}>
        <label htmlFor="recibido-monto">Te presta (S/)</label>
        <input id="recibido-monto" name="monto" required inputMode="decimal" placeholder="500" className={estilos.selector} />
      </div>
      <div className={estilos.campoEdicion}>
        <label htmlFor="recibido-fecha">Cuándo te lo dio</label>
        <input id="recibido-fecha" name="fecha" type="date" required max={hoy} defaultValue={hoy} className={estilos.selector} />
      </div>
      <div className={estilos.campoEdicion}>
        <label htmlFor="recibido-devolucion">Devuelves en total (S/)</label>
        <input id="recibido-devolucion" name="devolucion" required inputMode="decimal" placeholder="550" className={estilos.selector} />
      </div>
      <div className={estilos.campoEdicion}>
        <label htmlFor="recibido-cuotas">Cuotas mensuales</label>
        <input
          id="recibido-cuotas"
          name="cuotas"
          type="number"
          required
          min={1}
          max={CUOTAS_MAXIMAS}
          defaultValue={1}
          className={estilos.selector}
        />
      </div>
      <div className={`${estilos.campoEdicion} ${estilos.campoAncho}`}>
        <label htmlFor="recibido-primera">Cuándo devuelves (la primera, si son varias)</label>
        <input id="recibido-primera" name="primeraFecha" type="date" required className={estilos.selector} />
      </div>
      <label className={`${estilos.casillaTexto} ${estilos.campoAncho}`}>
        <input type="checkbox" name="entraAlSaldo" defaultChecked />
        Sumarlo a mi saldo
      </label>

      <div className={estilos.pieEdicion}>
        <button type="submit" disabled={enviando} className={estilos.boton}>
          {enviando ? "Anotando…" : "Anotar préstamo"}
        </button>
        <p role="status" className={resultado?.ok === false ? estilos.mensajeError : estilos.mensajeOk}>
          {resultado?.mensaje}
        </p>
      </div>
    </form>
  );
}
