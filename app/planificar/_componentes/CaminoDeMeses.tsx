import { mesCorto, nombreDelMes } from "@/lib/fechas/formato.ts";
import { formatearConSigno, formatearReal } from "@/lib/movimientos/formato-monto.ts";
import type { MesProyectado } from "@/lib/planificar/proyectar-meses.ts";
import panel from "../../panel.module.css";
import estilos from "../planificar.module.css";

// Aire a la derecha para que la franja más larga no toque el borde.
const HOLGURA = 1.04;

// Una fila por mes. La franja de fondo mide lo que tienes al cerrarlo, a la
// misma escala en todos: seguidas, dibujan cómo sube o baja tu saldo.
export function CaminoDeMeses({ meses }: { meses: MesProyectado[] }) {
  const cierres = meses.map((mes) => mes.cierreCentimos);
  const minimo = Math.min(...cierres, 0);
  const rango = (Math.max(...cierres, 0) - minimo) * HOLGURA || 1;
  const cero = (-minimo / rango) * 100;

  return (
    <section aria-labelledby="titulo-meses" className={estilos.camino}>
      <h2 id="titulo-meses" className={panel.titulo}>
        Mes a mes
      </h2>
      <ol className={estilos.meses}>
        {meses.map((mes, indice) => {
          const ancho = (Math.abs(mes.cierreCentimos) / rango) * 100;
          const esNegativo = mes.cierreCentimos < 0;
          return (
            <li key={mes.mes}>
              <span
                aria-hidden="true"
                className={`${estilos.franja} ${esNegativo ? estilos.bajoCero : ""}`}
                style={{ left: `${esNegativo ? cero - ancho : cero}%`, width: `${ancho}%` }}
              />
              <details>
                <summary>
                  <abbr title={`${nombreDelMes(mes.mes)} ${mes.mes.slice(0, 4)}`}>{mesCorto(mes.mes)}</abbr>
                  <span>
                    <strong>
                      {mes.libreCentimos < 0 ? "Faltan " : "Libre "}
                      <span className={panel.cifra}>{formatearReal(Math.abs(mes.libreCentimos))}</span>
                    </strong>
                    <small className={estilos.verDetalle}>{indice === 0 ? "Lo que falta del mes" : "Ver detalle"}</small>
                  </span>
                  <span className={estilos.cierre}>
                    <span className={panel.cifra}>{formatearReal(mes.cierreCentimos)}</span>
                    <small>al cierre</small>
                  </span>
                </summary>
                <Desglose mes={mes} />
              </details>
            </li>
          );
        })}
        <li aria-hidden="true" className={estilos.eje} style={{ left: `${cero}%` }} />
      </ol>
      <p className={estilos.ayuda}>
        Libre es lo que entra menos fijos, únicos y gasto variable. Lo omitido y lo que no tiene fecha no cuenta.
      </p>
    </section>
  );
}

function Desglose({ mes }: { mes: MesProyectado }) {
  const partidas = [
    { nombre: "Entra", tipo: "ingreso", centimos: mes.entraCentimos },
    { nombre: "Fijos y cuotas", tipo: "egreso", centimos: mes.fijosCentimos },
    { nombre: "Únicos", tipo: "egreso", centimos: mes.unicosCentimos },
    { nombre: "Gasto variable", tipo: "egreso", centimos: mes.variableCentimos },
    { nombre: "Ahorro", tipo: "egreso", centimos: mes.ahorroCentimos },
  ] as const;

  return (
    <dl className={estilos.desglose}>
      <div>
        <dt>Empiezas con</dt>
        <dd className={panel.cifra}>{formatearReal(mes.inicioCentimos)}</dd>
      </div>
      {partidas
        .filter(({ centimos }) => centimos !== 0)
        .map(({ nombre, tipo, centimos }) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd className={panel.cifra}>{formatearConSigno(tipo, centimos)}</dd>
          </div>
        ))}
    </dl>
  );
}
