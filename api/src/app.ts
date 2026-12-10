import express, { type ErrorRequestHandler } from "express";
import { crearRutasPedidos } from "./rutas/pedidos.rutas.js";
import { crearRutasProductos } from "./rutas/productos.rutas.js";
import { crearRutasAutenticacion } from "./autenticacion/autenticacion.rutas.js";
import type { ServicioAutenticacion } from "./autenticacion/tipos.js";
import type { ServicioGestionProductos } from "./tipos/productos-gestion.js";
import type { ResolverIdentidadAutenticada } from "./middleware/pedidos.middleware.js";
import { crearRutasVentas } from "./rutas/ventas.rutas.js";
import type { ServicioVentas } from "./tipos/ventas.js";
import type { DependenciasPedidosHttp } from "./middleware/pedidos.middleware.js";
import type { RepositorioProductos } from "./tipos/productos.js";

function esErrorDeTipo(error: unknown, tipoEsperado: string): boolean {
  if (typeof error !== "object" || error === null || !("type" in error)) {
    return false;
  }

  return typeof error.type === "string" && error.type === tipoEsperado;
}

/** Construye una aplicación HTTP sin iniciar el servidor ni crear conexiones a PostgreSQL. */
export function crearApp(
  repositorioProductos: RepositorioProductos,
  dependenciasPedidos?: DependenciasPedidosHttp,
  dependenciasAutenticacion?: { servicio: ServicioAutenticacion; cookieSecure: boolean },
  dependenciasGestionProductos?: {
    servicio: ServicioGestionProductos;
    resolverIdentidad: ResolverIdentidadAutenticada;
  },
  dependenciasVentas?: {
    servicio: ServicioVentas;
    resolverIdentidad: ResolverIdentidadAutenticada;
  },
) {
  const app = express();

  app.disable("x-powered-by");
  app.use("/api", crearRutasPedidos(dependenciasPedidos));
  app.use(express.json({ limit: "32kb" }));

  app.get("/api/health", (_solicitud, respuesta) => {
    respuesta.status(200).json({ status: "ok" });
  });

  if (dependenciasAutenticacion) {
    app.use(
      "/api",
      crearRutasAutenticacion(
        dependenciasAutenticacion.servicio,
        dependenciasAutenticacion.cookieSecure,
      ),
    );
  }

  app.use("/api", crearRutasProductos(repositorioProductos, dependenciasGestionProductos));

  if (dependenciasVentas) {
    app.use(
      "/api",
      crearRutasVentas(dependenciasVentas.servicio, dependenciasVentas.resolverIdentidad),
    );
  }

  app.use((_solicitud, respuesta) => {
    respuesta.status(404).json({ error: "Ruta no encontrada" });
  });

  const manejarErrores: ErrorRequestHandler = (
    error: unknown,
    _solicitud,
    respuesta,
    siguiente,
  ) => {
    if (respuesta.headersSent) {
      siguiente(error);
      return;
    }

    if (esErrorDeTipo(error, "entity.parse.failed")) {
      respuesta.status(400).json({ error: "Solicitud JSON inválida" });
      return;
    }

    if (esErrorDeTipo(error, "entity.too.large")) {
      respuesta.status(413).json({ error: "El cuerpo de la solicitud es demasiado grande" });
      return;
    }

    respuesta.status(500).json({ error: "Error interno del servidor" });
  };

  app.use(manejarErrores);
  return app;
}