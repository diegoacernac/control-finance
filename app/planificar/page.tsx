import { connection } from "next/server";
import { exigirPropietario } from "@/lib/auth/propietario.ts";
import { fechaEnLima, finDeMes } from "@/lib/fechas/lima.ts";
import { describirCobros } from "@/lib/panel/describir-cobros.ts";
import { esCobroAtrasado } from "@/lib/panel/saldo-por-dia.ts";
import { cargarPlanificacion } from "@/lib/planificar/cargar-planificacion.ts";
import { cuotasQueTerminan, planeadosPendientes, previstosDelRango, totalesPorCategoria } from "@/lib/planificar/lista-del-rango.ts";
import { proyectarMeses } from "@/lib/planificar/proyectar-meses.ts";
import { leerRango } from "@/lib/planificar/rango.ts";
import type { PrevistoPlan } from "@/lib/planificar/tipos.ts";
import panel from "../panel.module.css";
import { AjustesPlan } from "./_componentes/AjustesPlan.tsx";
import { CuotasQueTerminan } from "./_componentes/CuotasQueTerminan.tsx";
import { ListaDelRango } from "./_componentes/ListaDelRango.tsx";
import { Planeados } from "./_componentes/Planeados.tsx";
import { PlanDeMeses } from "./_componentes/PlanDeMeses.tsx";
import { SelectorRango } from "./_componentes/SelectorRango.tsx";
import { TusFijos } from "./_componentes/TusFijos.tsx";
import { TotalesPorCategoria } from "./_componentes/TotalesPorCategoria.tsx";
import estilos from "./planificar.module.css";

// Lee el rango de la URL; el permiso del layout no cubre los datos de la URL.
export const instant = false;

export default async function PaginaPlanificar({ searchParams }: PageProps<"/planificar">) {
  await connection();
  await exigirPropietario();

  const hoy = fechaEnLima(new Date());
  const rango = leerRango(await searchParams, hoy);
  // La proyección siempre cubre el mes actual: el siguiente parte de su cierre.
  const hasta = rango.hasta < finDeMes(hoy) ? finDeMes(hoy) : rango.hasta;
  const datos = await cargarPlanificacion(hoy, hasta);

  const cobrosAtrasados = datos.previstos.filter((p) => esCobroAtrasado(p, hoy));
  const proyectar = (previstos: PrevistoPlan[]) =>
    proyectarMeses({
      hoy,
      hasta,
      saldoCentimos: datos.saldoCentimos,
      previstos,
      gastoVariableMensualCentimos: datos.gastoVariableMensualCentimos,
      gastoVariableDelMesCentimos: datos.gastoVariableDelMesCentimos,
    });
  const grupos = previstosDelRango(datos.previstos, { ...rango, tipo: "todo" });
  const lista = rango.tipo === "todo" ? grupos : previstosDelRango(datos.previstos, rango);

  return (
    <main className={panel.pagina}>
      <PlanDeMeses
        siLlega={proyectar(datos.previstos)}
        siNoLlega={proyectar(datos.previstos.filter((p) => !cobrosAtrasados.includes(p)))}
        cobrosAtrasados={cobrosAtrasados.length > 0 ? describirCobros(cobrosAtrasados) : null}
        selectorRango={<SelectorRango rango={rango} hoy={hoy} />}
      >
        <div className={estilos.lista}>
          <ListaDelRango grupos={lista} rango={rango} />
        </div>
        <div className={estilos.lateral}>
          <TotalesPorCategoria totales={totalesPorCategoria(grupos)} />
          <CuotasQueTerminan cuotas={cuotasQueTerminan(datos.previstos, hoy, hasta)} />
          <TusFijos fijos={datos.fijos} />
          <Planeados planeados={planeadosPendientes(datos.previstos)} categorias={datos.categorias} hoy={hoy} />
          <AjustesPlan
            ahorroMensual={datos.ahorroMensual}
            gastoVariableMensualCentimos={datos.gastoVariableMensualCentimos}
            gastoVariableDelMesCentimos={datos.gastoVariableDelMesCentimos}
          />
        </div>
      </PlanDeMeses>
    </main>
  );
}
