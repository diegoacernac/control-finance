import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { agruparPrevistos } from "../lib/panel/agrupar-previstos.ts";
import type { PrevistoPanel } from "../lib/panel/tipos.ts";
import { agruparFijos, describirDias, totalAlMes, type Fijo } from "../lib/planificar/fijos.ts";
import { PATRONES_DE_DEUDA, repartirEnCuotas, validarPrestamoRecibido } from "../lib/prestamos/prestamo-recibido.ts";
import { mensajeDePrestamoRecibido } from "../lib/prestamos/registrar-prestamo-recibido.ts";
import { elegirPrevisto, type PrevistoAbierto } from "../lib/previstos/elegir-previsto.ts";

const HOY = "2026-12-22";

describe("agruparFijos", () => {
  const fijo = (nombre: string, campos: Partial<Fijo> = {}): Fijo => ({
    id: 1,
    nombre,
    tipo: "egreso",
    categoriaNombre: "Servicios",
    persona: null,
    montoCentimos: 1000,
    diasPago: [15],
    cuotasTotal: null,
    cuotasPagadas: 0,
    activo: true,
    ...campos,
  });

  const { pagos, cobros, enPausa } = agruparFijos([
    fijo("internet"),
    fijo("alquiler", { montoCentimos: 75000 }),
    fijo("sueldo", { tipo: "ingreso", montoCentimos: 140000, diasPago: [15, 30] }),
    fijo("hbo", { activo: false }),
    fijo("ahorro", { categoriaNombre: "Ahorro" }),
    fijo("laptop", { cuotasTotal: 12, cuotasPagadas: 12 }),
    fijo("junta", { cuotasTotal: 11, cuotasPagadas: 10 }),
  ]);

  it("separa pagos, cobros y pausados; deja fuera el ahorro y lo terminado", () => {
    assert.deepEqual(pagos.map((f) => f.nombre), ["alquiler", "internet", "junta"]);
    assert.deepEqual(cobros.map((f) => f.nombre), ["sueldo"]);
    assert.deepEqual(enPausa.map((f) => f.nombre), ["hbo"]);
  });

  it("un fijo de dos pagos al mes suma dos veces", () => {
    assert.equal(totalAlMes(cobros), 280000);
  });

  it("describe los días", () => {
    assert.equal(describirDias([5]), "día 5");
    assert.equal(describirDias([30, 15]), "días 15 y 30");
  });
});

describe("repartirEnCuotas", () => {
  it("los céntimos que sobran van en la última", () => {
    assert.deepEqual(repartirEnCuotas(10000, 3, "2027-01-15").map((c) => c.montoCentimos), [3333, 3333, 3334]);
  });

  it("el día 31 cae el último día en meses cortos y vuelve al 31", () => {
    assert.deepEqual(repartirEnCuotas(400, 4, "2026-12-31").map((c) => c.fecha), ["2026-12-31", "2027-01-31", "2027-02-28", "2027-03-31"]);
  });
});

describe("validarPrestamoRecibido", () => {
  const campos = {
    persona: "mi papá",
    monto: "500",
    fecha: "2026-12-10",
    devolucion: "550",
    cuotas: "2",
    primeraFecha: "2027-01-15",
    entraAlSaldo: true,
  };

  it("arma el préstamo con sus cuotas", () => {
    const resultado = validarPrestamoRecibido(campos, HOY);
    assert.ok(resultado.ok);
    assert.equal(resultado.prestamo.persona, "Papá");
    assert.deepEqual(resultado.prestamo.cuotas, [
      { fecha: "2027-01-15", montoCentimos: 27500 },
      { fecha: "2027-02-15", montoCentimos: 27500 },
    ]);
    assert.match(mensajeDePrestamoRecibido(resultado.prestamo), /^Papá te prestó .*500\.00 · devuelves en 2 cuotas/);
  });

  const invalidos: [string, Partial<typeof campos>][] = [
    ["sin persona", { persona: " " }],
    ["monto cero", { monto: "0" }],
    ["fecha futura", { fecha: "2026-12-23" }],
    ["devolver antes de recibir", { primeraFecha: "2026-12-09" }],
    ["cero cuotas", { cuotas: "0" }],
    ["cuotas con decimales", { cuotas: "1.5" }],
    ["demasiadas cuotas", { cuotas: "37" }],
    ["menos de un céntimo por cuota", { devolucion: "0.05", cuotas: "10" }],
    ["fecha inexistente", { primeraFecha: "2027-02-30" }],
  ];
  for (const [nombre, cambio] of invalidos) {
    it(`rechaza ${nombre}`, () => assert.equal(validarPrestamoRecibido({ ...campos, ...cambio }, HOY).ok, false));
  }
});

describe("reconocer la devolución de lo que te prestaron", () => {
  const cuota = (id: number, fechaEsperada: string, campos: Partial<PrevistoAbierto> = {}): PrevistoAbierto => ({
    id,
    fijoId: null,
    origenMovimientoId: 70,
    nombre: "Préstamo",
    tipo: "egreso",
    categoriaId: 1,
    categoriaNombre: "Devolución de préstamo",
    persona: "Gaby",
    patrones: PATRONES_DE_DEUDA,
    fechaEsperada,
    ...campos,
  });
  const CUOTAS = [cuota(2, "2027-02-15"), cuota(1, "2027-01-15")];

  it("salda la cuota más antigua del mismo préstamo", () => {
    const eleccion = elegirPrevisto("préstamo gaby", "egreso", HOY, CUOTAS);
    assert.ok(eleccion.resultado === "elegido");
    assert.equal(eleccion.previsto.id, 1);
  });

  it("un plin a esa persona, sin decir préstamo, no se toma como devolución", () => {
    assert.equal(elegirPrevisto("Plin a Gaby", "egreso", HOY, CUOTAS).resultado, "ninguno");
  });

  it("dos préstamos de la misma persona sí son ambiguos", () => {
    const otro = cuota(3, "2027-01-20", { origenMovimientoId: 71 });
    assert.equal(elegirPrevisto("deuda gaby", "egreso", HOY, [...CUOTAS, otro]).resultado, "ambiguo");
  });
});

describe("cuotas de un préstamo en Hoy", () => {
  const previsto = (id: number, fechaEsperada: string, numeroCuota: number | null): PrevistoPanel => ({
    id,
    fijoId: null,
    nombre: "Préstamo",
    tipo: "egreso",
    categoriaNombre: "Devolución de préstamo",
    persona: "Gaby",
    fechaEsperada,
    numeroCuota,
    cuotasTotal: numeroCuota && 6,
    estado: "pendiente",
    montoEsperadoCentimos: 100,
    pagadoCentimos: 0,
    prestadoCentimos: 500,
  });

  it("solo muestra las cuotas hasta el mes siguiente; un pago único, siempre", () => {
    const previstos = [previsto(1, "2027-01-15", 1), previsto(2, "2027-02-15", 2), previsto(3, "2027-05-15", null)];
    assert.deepEqual(agruparPrevistos(previstos, HOY, "2026-12-31").masAdelante.map((p) => p.id), [1, 3]);
  });
});
