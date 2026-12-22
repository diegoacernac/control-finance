import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { agruparPorNombre } from "../lib/panel/agrupar-por-nombre.ts";
import { categoriasFrecuentes } from "../lib/panel/categorias-frecuentes.ts";
import { leerSeleccion } from "../lib/panel/seleccion.ts";
import type { MovimientoPanel, OpcionCategoria } from "../lib/panel/tipos.ts";

let siguienteId = 1;

function movimiento(descripcion: string, campos: Partial<MovimientoPanel> = {}): MovimientoPanel {
  return {
    id: siguienteId++,
    tipo: "egreso",
    montoCentimos: 1000,
    moneda: "PEN",
    fecha: "2026-12-20",
    descripcion,
    categoriaNombre: null,
    categoriaRaiz: null,
    previstoNombre: null,
    cuentaComoGasto: true,
    conCorreo: true,
    ...campos,
  };
}

describe("agruparPorNombre", () => {
  it("junta Plin y Yape a la misma persona, sin importar tildes ni mayúsculas", () => {
    const grupos = agruparPorNombre([
      movimiento("BODEGA LUIS"),
      movimiento("Plin a María Mar"),
      movimiento("Yape a MARIA MAR"),
    ]);
    assert.deepEqual(grupos.map((g) => [g.nombre, g.movimientos.length]), [["María Mar", 2], ["BODEGA LUIS", 1]]);
  });

  it("un cobro y un pago con el mismo nombre no se juntan", () => {
    assert.equal(agruparPorNombre([movimiento("Plin a Rosa"), movimiento("Rosa", { tipo: "ingreso" })]).length, 2);
  });

  it("un texto normal con ' a ' no se recorta", () => {
    assert.equal(agruparPorNombre([movimiento("taxi a casa")])[0].nombre, "taxi a casa");
  });
});

describe("categoriasFrecuentes", () => {
  const categorias: OpcionCategoria[] = ["Alquiler", "Comida", "Mascota", "Salud", "Servicios", "Taxi"].map((nombre, i) => ({
    id: i + 1,
    tipo: "egreso",
    nombre,
  }));

  it("primero las más usadas y completa hasta cinco", () => {
    const usados = [movimiento("a", { categoriaNombre: "Taxi" }), movimiento("b", { categoriaNombre: "Taxi" }), movimiento("c", { categoriaNombre: "Comida" })];
    assert.deepEqual(categoriasFrecuentes(usados, categorias).map((c) => c.nombre), ["Taxi", "Comida", "Alquiler", "Mascota", "Salud"]);
  });
});

describe("leerSeleccion", () => {
  it("acepta ids válidos y quita repetidos", () => {
    assert.deepEqual(leerSeleccion([3, 5, 3]), [3, 5]);
  });

  it("rechaza lo que no es una lista de ids", () => {
    for (const valor of [null, "1,2", [], [0], [-1], [1.5], ["1"], [NaN], Array.from({ length: 201 }, (_, i) => i + 1)]) {
      assert.equal(leerSeleccion(valor), null);
    }
  });
});
