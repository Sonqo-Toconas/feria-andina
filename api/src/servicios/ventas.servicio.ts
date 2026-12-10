import type { RepositorioVentas, ServicioVentas } from "../tipos/ventas.js";
import { precioDecimalACentavos, centavosAStringDecimal, sumarCentavos } from "../utilidades/importes.js";

export class ErrorConsultaVentas extends Error {
  constructor() {
    super("RANGO_VENTAS_INVALIDO");
  }
}

function esFechaIsoValida(valor: unknown): valor is string {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

function validarRango(desde: unknown, hasta: unknown): asserts desde is string {
  if (!esFechaIsoValida(desde) || !esFechaIsoValida(hasta) || desde >= hasta) {
    throw new ErrorConsultaVentas();
  }
}

export function crearServicioVentas(repositorio: RepositorioVentas): ServicioVentas {
  return {
    async obtenerResumen(desde, hasta, cooperativaId) {
      validarRango(desde, hasta);
      const [productos, meses] = await Promise.all([
        repositorio.listarPorProducto(desde, hasta as string, cooperativaId),
        repositorio.listarPorMes(desde, hasta as string, cooperativaId),
      ]);
      const unidadesVendidas = productos.reduce(
        (total, venta) => total + BigInt(venta.unidades),
        0n,
      );
      const importeTotal = centavosAStringDecimal(sumarCentavos(
        productos.map((venta) => precioDecimalACentavos(venta.importe)),
      ));
      return {
        unidadesVendidas: unidadesVendidas.toString(),
        importeTotal,
        productos,
        meses,
      };
    },
  };
}