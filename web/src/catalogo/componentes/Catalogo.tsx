import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import { cargarProductos } from "../catalogoSlice";
import type { CooperativaDemo } from "../cooperativasDemo";
import type { Producto } from "../tipos";
import TarjetaProducto from "./TarjetaProducto";
import estilos from "./Catalogo.module.css";

interface CatalogoProps {
  cooperativas: CooperativaDemo[];
  alAgregar?: (producto: Producto) => void;
  recarga?: number;
}

const MAXIMO_INTEGER = 2_147_483_647;

export default function Catalogo({ cooperativas, alAgregar, recarga = 0 }: CatalogoProps) {
  const dispatch = useAppDispatch();
  const estadoCatalogo = useAppSelector((state) => state.catalogo);
  const [cooperativaId, setCooperativaId] = useState<number | null>(
    cooperativas[0]?.id ?? null,
  );
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);

  const cooperativaSeleccionada = cooperativas.find(
    (cooperativa) => cooperativa.id === cooperativaId,
  );
  const cooperativaSeleccionadaId = cooperativaSeleccionada?.id;
  const consultaVigente =
    cooperativaSeleccionadaId !== undefined &&
    estadoCatalogo.cooperativaId === cooperativaSeleccionadaId &&
    estadoCatalogo.pagina === pagina;
  const cargando =
    cooperativas.length > 0 &&
    (cooperativaSeleccionada === undefined ||
      !consultaVigente ||
      estadoCatalogo.estado === "inicial" ||
      estadoCatalogo.estado === "cargando");
  const productos = consultaVigente ? estadoCatalogo.productos : [];
  const estadoVisible = consultaVigente ? estadoCatalogo.estado : "inicial";

  useEffect(() => {
    if (
      cooperativas.length > 0 &&
      !cooperativas.some((cooperativa) => cooperativa.id === cooperativaId)
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Sincroniza selección y página si cambian las opciones.
      setCooperativaId(cooperativas[0].id);
      setPagina(1);
    }
  }, [cooperativas, cooperativaId]);

  useEffect(() => {
    if (cooperativaSeleccionadaId === undefined) {
      return;
    }

    const solicitud = dispatch(
      cargarProductos({ cooperativaId: cooperativaSeleccionadaId, pagina }),
    );

    return () => solicitud.abort();
  }, [cooperativaSeleccionadaId, dispatch, intento, pagina, recarga]);

  function alCambiarCooperativa(evento: React.ChangeEvent<HTMLSelectElement>) {
    const nuevoId = Number(evento.currentTarget.value);
    setCooperativaId(nuevoId);
    setPagina(1);
  }

  const puedeAvanzar =
    consultaVigente &&
    estadoVisible === "listo" &&
    productos.length === 20 &&
    pagina < MAXIMO_INTEGER;

  return (
    <div className={estilos.catalogo}>
      <div className={estilos.controles}>
        {cooperativas.length > 0 && cooperativaSeleccionada ? (
          <label className={estilos.etiqueta} htmlFor="selector-cooperativa">
            Cooperativa
            <select
              className={estilos.selector}
              id="selector-cooperativa"
              value={cooperativaSeleccionada.id}
              onChange={alCambiarCooperativa}
            >
              {cooperativas.map((cooperativa) => (
                <option key={cooperativa.id} value={cooperativa.id}>
                  {cooperativa.nombre}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {cooperativas.length === 0 ? (
        <p className={estilos.mensaje}>
          No hay cooperativas disponibles para consultar.
        </p>
      ) : (
        <>
          {cargando ? (
            <p className={estilos.mensaje} role="status">
              Cargando productos…
            </p>
          ) : null}

          {!cargando && estadoVisible === "error" ? (
            <div className={estilos.error} role="alert">
              <p>{estadoCatalogo.error}</p>
              <button
                className={estilos.botonReintentar}
                type="button"
                onClick={() => setIntento((actual) => actual + 1)}
              >
                Reintentar
              </button>
            </div>
          ) : null}

          {!cargando && estadoVisible === "listo" ? (
            <>
              <p className={estilos.conteo} aria-live="polite">
                {productos.length} {productos.length === 1 ? "producto" : "productos"} en esta página
              </p>
              {productos.length > 0 ? (
                <div className={estilos.grilla}>
                  {productos.map((producto) => (
                    <TarjetaProducto
                      key={producto.id}
                      producto={producto}
                      alAgregar={alAgregar}
                    />
                  ))}
                </div>
              ) : (
                <p className={estilos.mensaje}>
                  No hay productos para mostrar en esta página.
                </p>
              )}
            </>
          ) : null}

          <nav className={estilos.paginacion} aria-label="Paginación del catálogo">
            <button
              className={estilos.botonPagina}
              type="button"
              disabled={cargando || pagina === 1}
              onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
            >
              Anterior
            </button>
            <span aria-current="page">Página {pagina}</span>
            <button
              className={estilos.botonPagina}
              type="button"
              disabled={cargando || !puedeAvanzar}
              onClick={() =>
                setPagina((actual) => Math.min(MAXIMO_INTEGER, actual + 1))
              }
            >
              Siguiente
            </button>
          </nav>
        </>
      )}
    </div>
  );
}