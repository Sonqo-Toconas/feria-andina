import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { obtenerProductos } from "./productosApi";
import type { EstadoCatalogo, ParametrosCatalogo, Producto } from "./tipos";

const crearEstadoInicial = (): EstadoCatalogo => ({
  productos: [],
  estado: "inicial",
  error: null,
  cooperativaId: null,
  pagina: 1,
  solicitudActivaId: null,
});

export const cargarProductos = createAsyncThunk<
  Producto[],
  ParametrosCatalogo,
  { rejectValue: string }
>("catalogo/cargarProductos", async (parametros, { signal, rejectWithValue }) => {
  try {
    return await obtenerProductos(
      { ...parametros, pagina: parametros.pagina ?? 1 },
      signal,
    );
  } catch (error) {
    if (signal.aborted) {
      throw error;
    }

    return rejectWithValue(
      error instanceof Error
        ? error.message
        : "No se pudo cargar el catálogo. Intentá nuevamente.",
    );
  }
});

const catalogoSlice = createSlice({
  name: "catalogo",
  initialState: crearEstadoInicial,
  reducers: {
    reiniciarCatalogo: crearEstadoInicial,
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductos.pending, (state, action) => {
        state.estado = "cargando";
        state.error = null;
        state.productos = [];
        state.cooperativaId = action.meta.arg.cooperativaId;
        state.pagina = action.meta.arg.pagina ?? 1;
        state.solicitudActivaId = action.meta.requestId;
      })
      .addCase(cargarProductos.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.solicitudActivaId) {
          return;
        }

        state.estado = "listo";
        state.productos = action.payload;
        state.error = null;
        state.solicitudActivaId = null;
      })
      .addCase(cargarProductos.rejected, (state, action) => {
        if (action.meta.requestId !== state.solicitudActivaId) {
          return;
        }

        if (action.meta.aborted) {
          return crearEstadoInicial();
        }

        state.estado = "error";
        state.productos = [];
        state.error =
          action.payload ?? "No se pudo cargar el catálogo. Intentá nuevamente.";
        state.solicitudActivaId = null;
      });
  },
});

export const { reiniciarCatalogo } = catalogoSlice.actions;
export const catalogoReducer = catalogoSlice.reducer;