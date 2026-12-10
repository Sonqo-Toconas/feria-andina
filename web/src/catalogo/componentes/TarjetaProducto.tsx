import type { Producto } from "../tipos";
import estilos from "./TarjetaProducto.module.css";

interface TarjetaProductoProps {
  producto: Producto;
  alAgregar?: (producto: Producto) => void;
}

const formatoPrecio = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function TarjetaProducto({ producto, alAgregar }: TarjetaProductoProps) {
  const tieneStock = producto.stock > 0;
  const claseDisponibilidad = tieneStock ? estilos.disponible : estilos.agotado;

  return (
    <article className={`${estilos.tarjeta} ${claseDisponibilidad}`}>
      <h3 className={estilos.nombre}>{producto.nombre}</h3>

      {tieneStock && (
        <p className={estilos.precio}>
          Precio: {formatoPrecio.format(producto.precio)}
        </p>
      )}

      <p className={estilos.disponibilidad}>
        {tieneStock
          ? `${producto.stock} ${producto.stock === 1 ? "unidad disponible" : "unidades disponibles"}`
          : "Sin stock"}
      </p>
      {alAgregar ? (
        <button
          className={estilos.botonAgregar}
          type="button"
          disabled={!tieneStock}
          onClick={() => alAgregar(producto)}
        >
          Agregar al carrito
        </button>
      ) : null}
    </article>
  );
}