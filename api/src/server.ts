import { createServer, type Server } from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { crearApp } from "./app.js";
import { cerrarPool, crearPool, verificarConexion } from "./config/baseDatos.js";
import { cargarEntorno } from "./config/entorno.js";
import { crearResolvedorIdentidad } from "./autenticacion/autenticacion.middleware.js";
import { crearRepositorioAutenticacion } from "./autenticacion/autenticacion.repositorio.js";
import { crearServicioAutenticacion } from "./autenticacion/autenticacion.servicio.js";
import { crearRepositorioPedidos } from "./repositorios/pedidos.repositorio.js";
import { crearRepositorioGestionPedidos } from "./repositorios/pedidos-gestion.repositorio.js";
import { crearRepositorioProductos } from "./repositorios/productos.repositorio.js";
import { crearRepositorioGestionProductos } from "./repositorios/productos-gestion.repositorio.js";
import { crearRepositorioVentas } from "./repositorios/ventas.repositorio.js";
import { crearServicioPedidos } from "./servicios/pedidos.servicio.js";
import { crearServicioGestionPedidos } from "./servicios/pedidos-gestion.servicio.js";
import { crearServicioGestionProductos } from "./servicios/productos-gestion.servicio.js";
import { crearServicioVentas } from "./servicios/ventas.servicio.js";
import type { Pool } from "pg";

async function cerrarRecursos(servidor: Server | undefined, pool: Pool): Promise<void> {
  try {
    if (servidor?.listening) {
      await new Promise<void>((resolver, rechazar) => {
        servidor.close((error) => {
          if (error) {
            rechazar(error);
          } else {
            resolver();
          }
        });
      });
    }
  } finally {
    await cerrarPool(pool);
  }
}

async function iniciarServidor(): Promise<void> {
  let pool: Pool | undefined;
  let servidor: Server | undefined;

  try {
    const configuracion = cargarEntorno();
    const poolCreado = crearPool(configuracion);
    pool = poolCreado;
    await verificarConexion(poolCreado);

    const repositorioProductos = crearRepositorioProductos(poolCreado);
    const servicioAutenticacion = crearServicioAutenticacion(
      crearRepositorioAutenticacion(poolCreado),
    );
    const resolverIdentidad = crearResolvedorIdentidad(servicioAutenticacion);
    const servicioGestionProductos = crearServicioGestionProductos(
      crearRepositorioGestionProductos(poolCreado),
    );
    const servicioVentas = crearServicioVentas(crearRepositorioVentas(poolCreado));
    const servicioPedidos = crearServicioPedidos(
      poolCreado,
      crearRepositorioPedidos(),
    );
    const servicioGestionPedidos = crearServicioGestionPedidos(
      crearRepositorioGestionPedidos(poolCreado),
    );
    servidor = createServer(crearApp(repositorioProductos, {
      servicioPedidos,
      resolverIdentidad,
      servicioGestionPedidos,
    }, {
      servicio: servicioAutenticacion,
      cookieSecure: configuracion.nodeEnv === "production",
    }, {
      servicio: servicioGestionProductos,
      resolverIdentidad,
    }, {
      servicio: servicioVentas,
      resolverIdentidad,
    }));
    await new Promise<void>((resolver, rechazar) => {
      const manejarErrorDeInicio = (error: Error) => rechazar(error);
      servidor?.once("error", manejarErrorDeInicio);
      servidor?.listen(configuracion.port, configuracion.host, () => {
        servidor?.off("error", manejarErrorDeInicio);
        resolver();
      });
    });

    console.info(`Servidor HTTP escuchando en ${configuracion.host}:${configuracion.port}.`);

    let cierreEnCurso = false;
    const cerrar = async (motivo: string) => {
      if (cierreEnCurso) return;
      cierreEnCurso = true;
      console.info(`Cerrando el servidor (${motivo}).`);
      try {
        await cerrarRecursos(servidor, poolCreado);
      } catch {
        console.error("No se pudieron cerrar correctamente los recursos del servidor.");
        process.exitCode = 1;
      }
    };

    process.once("SIGINT", () => void cerrar("SIGINT"));
    process.once("SIGTERM", () => void cerrar("SIGTERM"));
    servidor.on("error", () => {
      console.error("Se produjo un error en el servidor HTTP.");
      process.exitCode = 1;
      void cerrar("error HTTP");
    });
  } catch {
    console.error(
      "No se pudo iniciar el backend. Verifique la configuración, la conexión a PostgreSQL y la disponibilidad del puerto.",
    );
    process.exitCode = 1;
    if (pool) {
      await cerrarPool(pool).catch(() => {
        console.error("No se pudo cerrar el pool PostgreSQL.");
      });
    }
  }
}

const archivoEjecutado = process.argv[1]
  ? pathToFileURL(resolve(process.argv[1])).href
  : undefined;

if (archivoEjecutado === import.meta.url) {
  void iniciarServidor();
}