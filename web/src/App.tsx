import { useEffect, useState, type FormEvent } from "react";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { agregarProducto, cambiarCantidad, quitarProducto, vaciarCarrito } from "./carrito/carritoSlice";
import { calcularTotal } from "./carrito/calcularTotal";
import Catalogo from "./catalogo/componentes/Catalogo";
import { cooperativasDemo } from "./catalogo/cooperativasDemo";
import type { Producto } from "./catalogo/tipos";
import {
  actualizarEstadoPedido,
  cerrarSesion,
  confirmarPedido,
  desactivarProducto,
  ErrorApi,
  guardarProducto,
  iniciarSesion,
  listarPedidos,
  listarProductosPropios,
  obtenerSesion,
  obtenerVentas,
  type DatosProducto,
  type Pedido,
  type ProductoGestion,
  type ResumenVentas,
  type UsuarioSesion,
} from "./servicios/feriaApi";
import estilos from "./App.module.css";

type Vista = "catalogo" | "carrito" | "mis-pedidos" | "productos" | "pedidos" | "ventas";
type EstadoSesion = "cargando" | "anonimo" | "autenticado" | "error";

const formatoMoneda = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const vistasComprador: Array<{ id: Vista; etiqueta: string }> = [
  { id: "catalogo", etiqueta: "Catálogo" },
  { id: "carrito", etiqueta: "Carrito" },
  { id: "mis-pedidos", etiqueta: "Mis pedidos" },
];
const vistasCooperativa: Array<{ id: Vista; etiqueta: string }> = [
  { id: "productos", etiqueta: "Productos" },
  { id: "pedidos", etiqueta: "Pedidos" },
  { id: "ventas", etiqueta: "Ventas" },
];

function fechaLocal(fecha: Date): string {
  const desplazamiento = fecha.getTimezoneOffset() * 60_000;
  return new Date(fecha.getTime() - desplazamiento).toISOString().slice(0, 10);
}

function valoresRangoInicial(): { desde: string; hasta: string } {
  const hoy = new Date();
  return {
    desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1)),
    hasta: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1)),
  };
}

function mensajeError(error: unknown): string {
  if (error instanceof ErrorApi) return error.message;
  return error instanceof Error ? error.message : "No se pudo completar la operación.";
}

function siguienteEstado(estado: Pedido["estado"]): Pedido["estado"] | null {
  if (estado === "recibido") return "preparado";
  if (estado === "preparado") return "entregado";
  return null;
}

export default function App() {
  const dispatch = useAppDispatch();
  const itemsCarrito = useAppSelector((state) => state.carrito.items);
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [estadoSesion, setEstadoSesion] = useState<EstadoSesion>("cargando");
  const [vista, setVista] = useState<Vista>("catalogo");
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [productos, setProductos] = useState<ProductoGestion[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [ventas, setVentas] = useState<ResumenVentas | null>(null);
  const [productoEditando, setProductoEditando] = useState<number | null>(null);
  const [productoFormulario, setProductoFormulario] = useState<DatosProducto>({
    nombre: "", descripcion: "", precio: "", stock: 0,
  });
  const rangoInicial = valoresRangoInicial();
  const [desde, setDesde] = useState(rangoInicial.desde);
  const [hasta, setHasta] = useState(rangoInicial.hasta);

  useEffect(() => {
    let vigente = true;
    obtenerSesion().then((sesion) => {
      if (!vigente) return;
      setUsuario(sesion);
      setEstadoSesion(sesion ? "autenticado" : "anonimo");
      if (sesion?.rol === "cooperativa") setVista("productos");
    }).catch((causa: unknown) => {
      if (!vigente) return;
      setError(mensajeError(causa));
      setEstadoSesion("error");
    });
    return () => { vigente = false; };
  }, []);

  useEffect(() => {
    if (!usuario || !["productos", "pedidos", "mis-pedidos", "ventas"].includes(vista)) return;
    let vigente = true;
    if (vista === "productos") {
      listarProductosPropios().then((resultado) => {
        if (vigente) { setProductos(resultado); setError(""); }
      })
        .catch((causa: unknown) => { if (vigente) setError(mensajeError(causa)); });
    } else if (vista === "pedidos" || vista === "mis-pedidos") {
      listarPedidos().then((resultado) => {
        if (vigente) { setPedidos(resultado); setError(""); }
      })
        .catch((causa: unknown) => { if (vigente) setError(mensajeError(causa)); });
    } else {
      obtenerVentas(desde, hasta).then((resultado) => {
        if (vigente) { setVentas(resultado); setError(""); }
      })
        .catch((causa: unknown) => { if (vigente) setError(mensajeError(causa)); });
    }
    return () => { vigente = false; };
  }, [desde, hasta, usuario, vista]);

  async function enviarLogin(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setOcupado(true);
    setError("");
    try {
      const sesion = await iniciarSesion(email, contrasena);
      setUsuario(sesion);
      setVista(sesion.rol === "cooperativa" ? "productos" : "catalogo");
      setContrasena("");
      setEstadoSesion("autenticado");
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function salir() {
    setOcupado(true);
    setError("");
    try {
      await cerrarSesion();
      setUsuario(null);
      setEstadoSesion("anonimo");
      setVista("catalogo");
      dispatch(vaciarCarrito());
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setOcupado(true);
    setError("");
    try {
      await guardarProducto(productoFormulario, productoEditando ?? undefined);
      setProductos(await listarProductosPropios());
      setProductoEditando(null);
      setProductoFormulario({ nombre: "", descripcion: "", precio: "", stock: 0 });
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function baja(productoId: number) {
    if (!window.confirm("¿Dar de baja este producto? Dejará de aparecer en el catálogo.")) return;
    setOcupado(true);
    setError("");
    try {
      await desactivarProducto(productoId);
      setProductos(await listarProductosPropios());
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarCompra() {
    setOcupado(true);
    setError("");
    try {
      await confirmarPedido(itemsCarrito.map(({ id, cantidad }) => ({ productoId: id, cantidad })));
      dispatch(vaciarCarrito());
      setVista("mis-pedidos");
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function cambiarEstado(pedido: Pedido, estado: Pedido["estado"]) {
    setOcupado(true);
    setError("");
    try {
      await actualizarEstadoPedido(pedido.id, estado);
      setPedidos(await listarPedidos());
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  function editar(producto: ProductoGestion) {
    setProductoEditando(producto.id);
    setProductoFormulario({
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? "",
      precio: producto.precio,
      stock: producto.stock,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const total = calcularTotal(itemsCarrito.map(({ precio, cantidad }) => ({ precio, cantidad })));
  const opcionesVista = usuario?.rol === "cooperativa" ? vistasCooperativa : vistasComprador;

  return (
    <div className={estilos.aplicacion}>
      <header className={estilos.encabezado}>
        <div className={estilos.barra}>
          <a className={estilos.marca} href="#inicio" onClick={(evento) => evento.preventDefault()}>
            Feria Andina
          </a>
          {usuario ? (
            <div className={estilos.identidad}>
              <span>{usuario.nombre}</span>
              <button className={estilos.botonSecundario} type="button" onClick={salir} disabled={ocupado}>
                Cerrar sesión
              </button>
            </div>
          ) : null}
        </div>
        {usuario ? (
          <nav className={estilos.navegacion} aria-label="Navegación principal">
            {opcionesVista.map((opcion) => (
              <button
                key={opcion.id}
                className={vista === opcion.id ? estilos.enlaceActivo : estilos.enlace}
                type="button"
                aria-current={vista === opcion.id ? "page" : undefined}
                onClick={() => { setError(""); setVista(opcion.id); }}
              >
                {opcion.etiqueta}{opcion.id === "carrito" && itemsCarrito.length > 0 ? ` (${itemsCarrito.length})` : ""}
              </button>
            ))}
          </nav>
        ) : null}
      </header>

      <main className={estilos.contenido}>
        {estadoSesion === "cargando" ? <p role="status">Verificando sesión…</p> : null}
        {estadoSesion === "error" ? <p className={estilos.error} role="alert">{error}</p> : null}
        {estadoSesion === "anonimo" ? (
          <section className={estilos.panelLogin} aria-labelledby="titulo-login">
            <p className={estilos.sobrelinea}>FERIA ANDINA · JUJUY</p>
            <h1 id="titulo-login">Ingresar</h1>
            <p className={estilos.textoSecundario}>Accedé con tu cuenta de comprador o cooperativa.</p>
            <form className={estilos.formulario} onSubmit={enviarLogin}>
              <label htmlFor="email">Correo electrónico</label>
              <input id="email" type="email" autoComplete="username" required value={email} onChange={(evento) => setEmail(evento.target.value)} />
              <label htmlFor="contrasena">Contraseña</label>
              <input id="contrasena" type="password" autoComplete="current-password" required value={contrasena} onChange={(evento) => setContrasena(evento.target.value)} />
              {error ? <p className={estilos.error} role="alert">{error}</p> : null}
              <button className={estilos.botonPrimario} type="submit" disabled={ocupado}>
                {ocupado ? "Ingresando…" : "Ingresar"}
              </button>
            </form>
          </section>
        ) : null}

        {usuario && vista === "catalogo" ? (
          <section aria-labelledby="titulo-catalogo">
            <h1 className={estilos.tituloVista} id="titulo-catalogo">Catálogo de productos</h1>
            <Catalogo cooperativas={cooperativasDemo} alAgregar={(producto) => dispatch(agregarProducto(producto))} />
          </section>
        ) : null}

        {usuario && vista === "carrito" ? (
          <section aria-labelledby="titulo-carrito">
            <h1 className={estilos.tituloVista} id="titulo-carrito">Carrito</h1>
            {itemsCarrito.length === 0 ? <p className={estilos.vacio}>Todavía no agregaste productos.</p> : (
              <>
                <div className={estilos.lista}>
                  {itemsCarrito.map((item) => (
                    <article className={estilos.fila} key={item.id}>
                      <div><h2>{item.nombre}</h2><p>{formatoMoneda.format(item.precio)} por unidad</p></div>
                      <label className={estilos.cantidad}>Cantidad
                        <input type="number" min="1" max={item.stock} value={item.cantidad} onChange={(evento) => dispatch(cambiarCantidad({ productoId: item.id, cantidad: Number(evento.target.value) }))} />
                      </label>
                      <strong>{formatoMoneda.format(item.precio * item.cantidad)}</strong>
                      <button className={estilos.botonSecundario} type="button" onClick={() => dispatch(quitarProducto(item.id))}>Quitar</button>
                    </article>
                  ))}
                </div>
                <div className={estilos.resumen}><strong>Total {formatoMoneda.format(total)}</strong>
                  <button className={estilos.botonPrimario} type="button" onClick={confirmarCompra} disabled={ocupado}>{ocupado ? "Confirmando…" : "Confirmar pedido"}</button>
                </div>
              </>
            )}
          </section>
        ) : null}

        {usuario && (vista === "mis-pedidos" || vista === "pedidos") ? (
          <section aria-labelledby="titulo-pedidos">
            <h1 className={estilos.tituloVista} id="titulo-pedidos">{vista === "pedidos" ? "Gestión de pedidos" : "Mis pedidos"}</h1>
            {pedidos.length === 0 ? <p className={estilos.vacio}>No hay pedidos para mostrar.</p> : (
              <div className={estilos.lista}>
                {pedidos.map((pedido) => {
                  const estadoSiguiente = siguienteEstado(pedido.estado);
                  return <article className={estilos.pedido} key={pedido.id}>
                    <div className={estilos.pedidoCabecera}><h2>Pedido #{pedido.id}</h2><span className={estilos.estado}>{pedido.estado}</span></div>
                    <p>{new Date(pedido.confirmadoEn).toLocaleString("es-AR")} · {formatoMoneda.format(Number(pedido.total))}</p>
                    <ul>{pedido.lineas.map((linea) => <li key={linea.productoId}>{linea.nombre} · {linea.cantidad} × {formatoMoneda.format(Number(linea.precioUnitario))}</li>)}</ul>
                    {usuario.rol === "cooperativa" && estadoSiguiente ? <button className={estilos.botonPrimario} type="button" disabled={ocupado} onClick={() => cambiarEstado(pedido, estadoSiguiente)}>{estadoSiguiente === "preparado" ? "Marcar preparado" : "Marcar entregado"}</button> : null}
                  </article>;
                })}
              </div>
            )}
          </section>
        ) : null}

        {usuario?.rol === "cooperativa" && vista === "productos" ? (
          <section aria-labelledby="titulo-productos">
            <h1 className={estilos.tituloVista} id="titulo-productos">Productos</h1>
            <form className={estilos.formularioProducto} onSubmit={guardar}>
              <h2>{productoEditando === null ? "Nuevo producto" : "Editar producto"}</h2>
              <label htmlFor="nombre-producto">Nombre</label><input id="nombre-producto" required maxLength={120} value={productoFormulario.nombre} onChange={(evento) => setProductoFormulario({ ...productoFormulario, nombre: evento.target.value })} />
              <label htmlFor="descripcion-producto">Descripción</label><textarea id="descripcion-producto" maxLength={1000} value={productoFormulario.descripcion} onChange={(evento) => setProductoFormulario({ ...productoFormulario, descripcion: evento.target.value })} />
              <div className={estilos.camposNumericos}>
                <label htmlFor="precio-producto">Precio (ARS)<input id="precio-producto" type="number" min="0.01" step="0.01" required value={productoFormulario.precio} onChange={(evento) => setProductoFormulario({ ...productoFormulario, precio: evento.target.value })} /></label>
                <label htmlFor="stock-producto">Stock<input id="stock-producto" type="number" min="0" step="1" required value={productoFormulario.stock} onChange={(evento) => setProductoFormulario({ ...productoFormulario, stock: Number(evento.target.value) })} /></label>
              </div>
              <div className={estilos.accionesFormulario}><button className={estilos.botonPrimario} type="submit" disabled={ocupado}>{productoEditando === null ? "Crear producto" : "Guardar cambios"}</button>
                {productoEditando !== null ? <button className={estilos.botonSecundario} type="button" onClick={() => { setProductoEditando(null); setProductoFormulario({ nombre: "", descripcion: "", precio: "", stock: 0 }); }}>Cancelar</button> : null}
              </div>
            </form>
            <h2 className={estilos.subtitulo}>Inventario</h2>
            {productos.length === 0 ? <p className={estilos.vacio}>Todavía no hay productos cargados.</p> : <div className={estilos.lista}>{productos.map((producto) => <article className={estilos.fila} key={producto.id}>
              <div><h2>{producto.nombre}{!producto.activo ? " (inactivo)" : ""}</h2><p>{producto.stock} unidades · {formatoMoneda.format(Number(producto.precio))}</p></div>
              <button className={estilos.botonSecundario} type="button" onClick={() => editar(producto)}>Editar</button>
              {producto.activo ? <button className={estilos.botonPeligro} type="button" disabled={ocupado} onClick={() => baja(producto.id)}>Dar de baja</button> : null}
            </article>)}</div>}
          </section>
        ) : null}

        {usuario?.rol === "cooperativa" && vista === "ventas" ? (
          <section aria-labelledby="titulo-ventas">
            <h1 className={estilos.tituloVista} id="titulo-ventas">Ventas</h1>
            <form className={estilos.filtros} onSubmit={(evento) => evento.preventDefault()}>
              <label htmlFor="desde">Desde<input id="desde" type="date" value={desde} onChange={(evento) => setDesde(evento.target.value)} /></label>
              <label htmlFor="hasta">Hasta (sin incluir)<input id="hasta" type="date" value={hasta} onChange={(evento) => setHasta(evento.target.value)} /></label>
            </form>
            {ventas ? <>
              <div className={estilos.indicadores}><p><span>Unidades vendidas</span><strong>{ventas.unidadesVendidas}</strong></p><p><span>Importe total</span><strong>{formatoMoneda.format(Number(ventas.importeTotal))}</strong></p></div>
              <h2 className={estilos.subtitulo}>Por producto</h2>
              <div className={estilos.lista}>{ventas.productos.map((producto) => <article className={estilos.fila} key={producto.productoId}><strong>{producto.nombre}</strong><span>{producto.unidades} unidades</span><strong>{formatoMoneda.format(Number(producto.importe))}</strong></article>)}</div>
              <h2 className={estilos.subtitulo}>Por mes</h2>
              <div className={estilos.lista}>{ventas.meses.map((mes) => <article className={estilos.fila} key={mes.mes}><strong>{mes.mes}</strong><span>{mes.unidades} unidades</span><strong>{formatoMoneda.format(Number(mes.importe))}</strong></article>)}</div>
            </> : null}
          </section>
        ) : null}

        {error && usuario ? <p className={estilos.error} role="alert">{error}</p> : null}
      </main>
      <footer className={estilos.pie}><span>Feria Andina · Quebrada y Puna jujeña</span></footer>
    </div>
  );
}