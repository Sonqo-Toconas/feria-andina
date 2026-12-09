import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/integracion/productos.integration.ts"],
  },
});