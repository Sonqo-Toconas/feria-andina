export interface UsuarioAutenticado {
  usuarioId: number;
  nombre: string;
  email: string;
  rol: "cooperativa" | "comprador";
}

export interface UsuarioConHash extends UsuarioAutenticado {
  contrasenaHash: string;
}

export interface RepositorioAutenticacion {
  buscarUsuarioPorEmail(email: string): Promise<UsuarioConHash | null>;
  crearSesion(usuarioId: number, tokenHash: string, expiraEn: Date): Promise<void>;
  buscarSesion(tokenHash: string): Promise<UsuarioAutenticado | null>;
  revocarSesion(tokenHash: string): Promise<void>;
}

export interface ServicioAutenticacion {
  iniciarSesion(datos: unknown): Promise<{
    token: string;
    usuario: UsuarioAutenticado;
  } | null>;
  resolverSesion(token: string | undefined): Promise<UsuarioAutenticado | null>;
  cerrarSesion(token: string | undefined): Promise<void>;
}