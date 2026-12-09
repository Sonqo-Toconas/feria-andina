export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export type EstadoCarga = "inicial" | "cargando" | "listo" | "error";

export interface ParametrosCatalogo {
  cooperativaId: number;
  pagina?: number;
}

export interface EstadoCatalogo {
  productos: Producto[];
  estado: EstadoCarga;
  error: string | null;
  cooperativaId: number | null;
  pagina: number;
  solicitudActivaId: string | null;
}