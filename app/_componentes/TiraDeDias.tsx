import { diaYMes, inicialDelDia, mesCorto } from "@/lib/fechas/formato.ts";
import { formatearMonto } from "@/lib/movimientos/formato-monto.ts";
import type { DiaConSaldo } from "@/lib/panel/saldo-por-dia.ts";
import estilos from "./cartel.module.css";

type Props = { dias: DiaConSaldo[]; elegido: number; alElegir: (indice: number) => void };

export function TiraDeDias({ dias, elegido, alElegir }: Props) {
  const saldos = dias.map((dia) => dia.saldoCentimos);
  const maximo = Math.max(...saldos, 0);
  const rango = maximo - Math.min(...saldos, 0) || 1;
  const alturaDe = (centimos: number) => (centimos / rango) * 100;
  const cero = alturaDe(maximo);

  return (
    <div className={estilos.tira}>
      <div role="group" aria-label="Saldo de cada día" className={estilos.casillas}>
        {dias.map((dia, indice) => {
          const altura = alturaDe(Math.abs(dia.saldoCentimos));
          const esNegativo = dia.saldoCentimos < 0;
          return (
            <button
              key={dia.fecha}
              type="button"
              aria-pressed={indice === elegido}
              aria-label={`${diaYMes(dia.fecha)}: ${formatearMonto(dia.saldoCentimos, "PEN")}`}
              className={estilos.casilla}
              onClick={() => alElegir(indice)}
            >
              <span className={estilos.grafico}>
                <span className={estilos.cero} style={{ top: `${cero}%` }} />
                <span
                  className={`${estilos.barra} ${esNegativo ? estilos.bajoCero : ""}`}
                  style={{ top: `${esNegativo ? cero : cero - altura}%`, height: `${altura}%` }}
                />
              </span>
              <span className={estilos.pie}>
                {dia.fecha.endsWith("-01") ? mesCorto(dia.fecha) : inicialDelDia(dia.fecha)}
                <strong>{indice === 0 ? "Hoy" : Number(dia.fecha.slice(8))}</strong>
              </span>
              <span className={estilos.marcas}>
                {dia.previstos.map((previsto) => (
                  <span key={previsto.id} className={previsto.tipo === "ingreso" ? estilos.marcaCobro : estilos.marcaPago} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
