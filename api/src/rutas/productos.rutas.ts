import { Router } from "express";
import { crearControladorProductos } from "../controladores/productos.controlador.js";
import { crearServicioProductos } from "../servicios/productos.servicio.js";
import type { RepositorioProductos } from "../tipos/productos.js";

/** Declara la ruta interna /productos y conecta el controlador con el servicio. */
export function crearRutasProductos(repositorio: RepositorioProductos): Router {
  const rutas = Router();
  rutas.get("/productos", crearControladorProductos(crearServicioProductos(repositorio)));
  return rutas;
}