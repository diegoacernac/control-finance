import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describirCobros } from "../lib/panel/describir-cobros.ts";
import { calcularEscenarios, DIAS_DE_LA_TIRA, saldoPorDia } from "../lib/panel/saldo-por-dia.ts";
import type { PrevistoPanel } from "../lib/panel/tipos.ts";

const HOY = "2026-12-22";
const FIN_DE_MES = "2026-12-31";

let siguienteId = 1;

function previsto(tipo: PrevistoPanel["tipo"], fechaEsperada: string | null, monto: number, campos: Partial<PrevistoPanel> = {}): PrevistoPanel {
  return {
    id: siguienteId++,
    fijoId: 1,
    nombre: "algo",
    tipo,
    categoriaNombre: "Servicios",
    persona: null,
    fechaEsperada,
    numeroCuota: null,
    cuotasTotal: null,
    estado: "pendiente",
    montoEsperadoCentimos: monto,
    pagadoCentimos: 0,
    prestadoCentimos: null,
    ...campos,
  };
}

const PREVISTOS = [
  previsto("ingreso", "2026-11-30", 280000),
  previsto("ingreso", "2026-12-15", 280000),
  previsto("egreso", "2026-12-05", 75000),
  previsto("egreso", "2026-12-15", 30000, { estado: "parcial", pagadoCentimos: 10000 }),
  previsto("egreso", HOY, 1000),
  previsto("egreso", "2026-12-23", 500),
  previsto("egreso", "2027-01-05", 75000),
  previsto("egreso", null, 99999),
  previsto("egreso", "2026-12-24", 99999, { estado: "omitido" }),
];

const saldoEl = (dias: ReturnType<typeof saldoPorDia>, fecha: string) => dias.find((d) => d.fecha === fecha)!.saldoCentimos;

describe("saldoPorDia", () => {
  const dias = saldoPorDia(4000, PREVISTOS, HOY);

  it("hoy es el saldo real, aunque algo venza hoy", () => {
    assert.equal(dias[0].saldoCentimos, 4000);
    assert.equal(dias[0].previstos.length, 1);
    assert.equal(dias.length, DIAS_DE_LA_TIRA);
  });

  it("mañana aplica lo atrasado, lo de hoy y lo de ese día", () => {
    assert.equal(saldoEl(dias, "2026-12-23"), 4000 + 560000 - 75000 - 20000 - 1000 - 500);
  });

  it("sin fecha y omitidos no cambian el saldo; el mes siguiente sí continúa", () => {
    assert.equal(saldoEl(dias, "2026-12-31"), saldoEl(dias, "2026-12-23"));
    assert.equal(saldoEl(dias, "2027-01-05"), saldoEl(dias, "2026-12-23") - 75000);
  });
});

describe("calcularEscenarios", () => {
  const { siLlega, siNoLlega } = calcularEscenarios({ saldoCentimos: 4000, previstos: PREVISTOS, hoy: HOY, finDeMes: FIN_DE_MES });

  it("si no llega, quita solo los cobros atrasados", () => {
    assert.equal(siLlega.proyeccion.cierreCentimos - siNoLlega.proyeccion.cierreCentimos, 560000);
    assert.equal(siLlega.proyeccion.porPagarCentimos, siNoLlega.proyeccion.porPagarCentimos);
  });

  it("el último día del mes coincide con el cierre", () => {
    assert.equal(saldoEl(siLlega.dias, FIN_DE_MES), siLlega.proyeccion.cierreCentimos);
    assert.equal(saldoEl(siNoLlega.dias, FIN_DE_MES), siNoLlega.proyeccion.cierreCentimos);
  });
});

describe("describirCobros", () => {
  const sueldo = { categoriaNombre: "Sueldo" };
  const cuota = { categoriaNombre: "Cuotas de plataformas" };

  it("nombra los sueldos y cuenta el resto", () => {
    assert.deepEqual(describirCobros([sueldo]), { frase: "1 sueldo", siLlega: "Si llega el sueldo" });
    assert.deepEqual(describirCobros([sueldo, sueldo]), { frase: "2 sueldos", siLlega: "Si llegan los sueldos" });
    assert.equal(describirCobros([sueldo, sueldo, cuota]).frase, "2 sueldos y 1 cobro más");
    assert.equal(describirCobros([cuota, cuota]).frase, "2 cobros");
  });
});
