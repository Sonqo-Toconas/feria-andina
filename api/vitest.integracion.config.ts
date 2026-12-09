import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "tests/integracion/productos.integration.ts",
      "tests/integracion/pedidos.integration.ts",
    ],
    fileParallelism: false,
    testTimeout: 40000,
    hookTimeout: 40000,
  },
});