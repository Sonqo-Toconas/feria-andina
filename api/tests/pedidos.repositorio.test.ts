import type { PoolClient } from "pg";
import { describe, expect, it, vi } from "vitest";
import { crearRepositorioPedidos } from "../src/repositorios/pedidos.repositorio.js";

function clienteDePrueba(query: ReturnType<typeof vi.fn>): PoolClient {
  return { query } as unknown as PoolClient;
}

describe("repositorio de pedidos", () => {
  it("consulta y bloquea el rol comprador con parámetro", async () => {
    const query = vi.fn(async () => ({ rows: [{ rol: "comprador" }] }));
    const repo = crearRepositorioPedidos();
    await expect(repo.verificarComprador(clienteDePrueba(query), 7)).resolves.toBe("comprador");
    const llamadas = query.mock.calls as unknown as Array<[string, unknown]>;
    expect(llamadas[0][1]).toEqual([7]);
    expect(llamadas[0][0]).toContain("FOR SHARE");
  });

  it("bloquea productos solicitados en SQL parametrizado y orden ascendente", async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const repo = crearRepositorioPedidos();
    await repo.consultarYBloquearProductos(clienteDePrueba(query), [9, 2, 5]);
    const [sql, params] = query.mock.calls[0] as unknown as [string, number[][]];
    expect(sql).toContain("WHERE id = ANY($1::INTEGER[])");
    expect(sql).toContain("ORDER BY id ASC");
    expect(sql).toContain("FOR UPDATE");
    expect(params).toEqual([[9, 2, 5]]);
  });

  it("verifica cooperativas por rol y orden", async () => {
    const query = vi.fn(async () => ({ rows: [{ id: 4 }] }));
    const repo = crearRepositorioPedidos();
    await expect(repo.verificarCooperativas(clienteDePrueba(query), [8, 4])).resolves.toEqual([4]);
    const [sql, params] = query.mock.calls[0] as unknown as [string, number[][]];
    expect(sql).toContain("rol = 'cooperativa'");
    expect(sql).not.toContain("cooperativas");
    expect(sql).toContain("ORDER BY id ASC");
    expect(sql).toContain("FOR SHARE");
    expect(params).toEqual([[8, 4]]);
  });

  it("inserta pedido con RETURNING y conserva el timestamp como ISO", async () => {
    const query = vi.fn(async () => ({ rows: [{
      id: 12,
      compradorId: 3,
      cooperativaId: 4,
      estado: "recibido",
      confirmadoEn: new Date("2026-12-09T12:00:00Z"),
    }] }));
    const repo = crearRepositorioPedidos();
    await expect(repo.insertarPedido(clienteDePrueba(query), 3, 4)).resolves.toEqual({
      id: 12, compradorId: 3, cooperativaId: 4, estado: "recibido",
      confirmadoEn: "2026-12-09T12:00:00.000Z", preparadoEn: null, entregadoEn: null,
    });
    const llamadas = query.mock.calls as unknown as Array<[string, unknown]>;
    expect(llamadas[0][0]).toContain("INSERT INTO pedidos");
    expect(llamadas[0][0]).toContain("RETURNING");
    expect(llamadas[0][1]).toEqual([3, 4]);
  });

  it("inserta líneas con precios históricos como texto", async () => {
    const query = vi.fn(async () => ({ rows: [] }));
    const repo = crearRepositorioPedidos();
    const cliente = clienteDePrueba(query);
    await repo.insertarLineas(cliente, 12, 4, [{
      productoId: 2, cantidad: 3, precioUnitario: "12.30",
    }]);
    const llamadas = query.mock.calls as unknown as Array<[string, unknown]>;
    expect(llamadas[0][0]).toContain("INSERT INTO detalle_pedido");
    expect(llamadas[0][1]).toEqual([12, 2, 4, 3, "12.30"]);
    expect(cliente.query).toBe(query);
  });

  it("conserva el precio NUMERIC como string al mapear productos", async () => {
    const query = vi.fn(async () => ({ rows: [{
      id: 2,
      cooperativaId: 4,
      precio: "9999999999.99",
      stock: 7,
      activo: true,
    }] }));
    const repo = crearRepositorioPedidos();
    const productos = await repo.consultarYBloquearProductos(clienteDePrueba(query), [2]);
    expect(productos[0].precio).toBe("9999999999.99");
    expect(typeof productos[0].precio).toBe("string");
  });

  it("descuento defensivo exige stock suficiente y exactamente una fila", async () => {
    const query = vi.fn(async () => ({ rowCount: 1 }));
    const repo = crearRepositorioPedidos();
    await expect(repo.descontarStock(clienteDePrueba(query), 2, 4, 3)).resolves.toBe(true);
    const [sql, params] = query.mock.calls[0] as unknown as [string, number[]];
    expect(sql).toContain("stock = stock - $3");
    expect(sql).toContain("actualizado_en = CURRENT_TIMESTAMP");
    expect(sql).toContain("stock >= $3");
    expect(params).toEqual([2, 4, 3]);
  });

  it("devuelve false si el descuento no modifica exactamente una fila", async () => {
    const repo = crearRepositorioPedidos();
    for (const rowCount of [0, 2]) {
      const query = vi.fn(async () => ({ rowCount }));
      await expect(repo.descontarStock(clienteDePrueba(query), 2, 4, 3)).resolves.toBe(false);
    }
  });
});
