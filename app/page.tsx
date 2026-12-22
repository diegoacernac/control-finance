import { connection } from "next/server";
import { exigirPropietario } from "@/lib/auth/propietario.ts";
import { nombreDelMes } from "@/lib/fechas/formato.ts";
import { fechaEnLima, finDeMes, inicioDeMes } from "@/lib/fechas/lima.ts";
import { agruparPrevistos } from "@/lib/panel/agrupar-previstos.ts";
import { cargarPanel } from "@/lib/panel/cargar-panel.ts";
import { categoriasFrecuentes } from "@/lib/panel/categorias-frecuentes.ts";
import { describirCobros } from "@/lib/panel/describir-cobros.ts";
import { calcularGastoDelMes } from "@/lib/panel/gasto-por-categoria.ts";
import { estaAbierto } from "@/lib/panel/proyeccion.ts";
import { calcularEscenarios, esCobroAtrasado } from "@/lib/panel/saldo-por-dia.ts";
import type { OpcionCategoria } from "@/lib/panel/tipos.ts";
import { CartelHoy } from "./_componentes/CartelHoy.tsx";
import { GastoPorCategoria } from "./_componentes/GastoPorCategoria.tsx";
import { Pendientes } from "./_componentes/Pendientes.tsx";
import { PorRevisar } from "./_componentes/PorRevisar.tsx";
import panel from "./panel.module.css";

export default async function PaginaHoy() {
  await connection();
  await exigirPropietario();

  // "Hoy" cambia en cada visita: se calcula al momento del pedido, nunca de antemano.
  const hoy = fechaEnLima(new Date());
  const fin = finDeMes(hoy);
  const { saldos, previstos, movimientosDelMes, porRevisar, categorias } = await cargarPanel(hoy);

  const saldoCentimos = saldos.reduce((suma, cuenta) => suma + cuenta.saldoCentimos, 0);
  const cobrosAtrasados = previstos.filter((p) => esCobroAtrasado(p, hoy));
  const grupos = agruparPrevistos(previstos, hoy, fin);
  const delTipo = (tipo: OpcionCategoria["tipo"]) => categorias.filter((c) => c.tipo === tipo);

  return (
    <main className={panel.pagina}>
      <CartelHoy
        key={hoy}
        mes={nombreDelMes(hoy)}
        cuentas={saldos}
        cobrosAtrasados={cobrosAtrasados.length > 0 ? describirCobros(cobrosAtrasados) : null}
        {...calcularEscenarios({ saldoCentimos, previstos, hoy, finDeMes: fin })}
      />

      <div className={panel.contenido}>
        <PorRevisar
          movimientos={porRevisar}
          previstosAbiertos={previstos.filter(estaAbierto)}
          categorias={categorias}
          frecuentes={[
            ...categoriasFrecuentes(movimientosDelMes, delTipo("egreso")),
            ...categoriasFrecuentes(movimientosDelMes, delTipo("ingreso")),
          ]}
        />
        <Pendientes tipo="ingreso" grupos={grupos} hoy={hoy} />
        <Pendientes tipo="egreso" grupos={grupos} hoy={hoy} />
        <GastoPorCategoria gasto={calcularGastoDelMes(movimientosDelMes)} inicioDelMes={inicioDeMes(hoy)} />
      </div>
    </main>
  );
}
