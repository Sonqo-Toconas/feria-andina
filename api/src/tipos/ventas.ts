export interface VentaPorProducto {
  productoId: number;
  nombre: string;
  unidades: string;
  importe: string;
}

export interface VentaPorMes {
  mes: string;
  unidades: string;
  importe: string;
}

export interface ResumenVentas {
  unidadesVendidas: string;
  importeTotal: string;
  productos: VentaPorProducto[];
  meses: VentaPorMes[];
}

export interface RepositorioVentas {
  listarPorProducto(desde: string, hasta: string, cooperativaId: number): Promise<VentaPorProducto[]>;
  listarPorMes(desde: string, hasta: string, cooperativaId: number): Promise<VentaPorMes[]>;
}

export interface ServicioVentas {
  obtenerResumen(
    desde: unknown,
    hasta: unknown,
    cooperativaId: number,
  ): Promise<ResumenVentas>;
}