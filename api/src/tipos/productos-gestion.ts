export interface ProductoGestion {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: string;
  stock: number;
  activo: boolean;
}

export interface DatosProductoGestion {
  nombre?: string;
  descripcion?: string;
  precio?: string;
  stock?: number;
}

export interface RepositorioGestionProductos {
  listarPropios(cooperativaId: number): Promise<ProductoGestion[]>;
  crear(cooperativaId: number, datos: Required<DatosProductoGestion>): Promise<ProductoGestion>;
  actualizar(
    productoId: number,
    cooperativaId: number,
    datos: DatosProductoGestion,
  ): Promise<ProductoGestion | null>;
  desactivar(productoId: number, cooperativaId: number): Promise<boolean>;
}

export interface ServicioGestionProductos {
  listarPropios(cooperativaId: number): Promise<ProductoGestion[]>;
  crear(cooperativaId: number, datos: unknown): Promise<ProductoGestion>;
  actualizar(
    productoId: number,
    cooperativaId: number,
    datos: unknown,
  ): Promise<ProductoGestion | null>;
  desactivar(productoId: number, cooperativaId: number): Promise<boolean>;
}