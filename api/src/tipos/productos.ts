export interface ProductoDesdePostgres {
  id: number;
  nombre: string;
  precio: string;
  stock: number;
}

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface RepositorioProductos {
  existeCooperativa(cooperativaId: number): Promise<boolean>;
  listarActivos(cooperativaId: number, pagina: number): Promise<ProductoDesdePostgres[]>;
}

export interface ServicioProductos {
  listarProductos(cooperativaId: number, pagina: number): Promise<Producto[] | null>;
}