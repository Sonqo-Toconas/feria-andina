export type Entorno = {
  nodeEnv: "development" | "test" | "production";
  port: number;
  host: string;
  dbHost: string;
  dbPort: number;
  dbName: string;
  dbUser: string;
  dbPassword: string;
};

type VariablesEntorno = Readonly<Record<string, string | undefined>>;

const entornosPermitidos = ["development", "test", "production"] as const;

function leerTextoObligatorio(
  variables: VariablesEntorno,
  nombre: string,
  errores: string[],
): string | undefined {
  const valor = variables[nombre]?.trim();
  if (!valor) {
    errores.push(nombre);
    return undefined;
  }
  return valor;
}

function leerPuerto(
  variables: VariablesEntorno,
  nombre: string,
  errores: string[],
): number | undefined {
  const valor = variables[nombre]?.trim();
  if (!valor || !/^\d+$/.test(valor)) {
    errores.push(nombre);
    return undefined;
  }

  const puerto = Number(valor);
  if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    errores.push(nombre);
    return undefined;
  }
  return puerto;
}

/** Valida y transforma la configuración sin leer el entorno al importar el módulo. */
export function cargarEntorno(
  entorno?: VariablesEntorno,
): Entorno {
  const variables = entorno ?? process.env;
  const errores: string[] = [];
  const nodeEnv = leerTextoObligatorio(variables, "NODE_ENV", errores);
  const port = leerPuerto(variables, "PORT", errores);
  const host = leerTextoObligatorio(variables, "HOST", errores);
  const dbHost = leerTextoObligatorio(variables, "DB_HOST", errores);
  const dbPort = leerPuerto(variables, "DB_PORT", errores);
  const dbName = leerTextoObligatorio(variables, "DB_NAME", errores);
  const dbUser = leerTextoObligatorio(variables, "DB_USER", errores);
  const dbPassword = variables.DB_PASSWORD;

  if (!dbPassword) {
    errores.push("DB_PASSWORD");
  }

  if (
    nodeEnv &&
    !entornosPermitidos.includes(nodeEnv as Entorno["nodeEnv"])
  ) {
    errores.push("NODE_ENV");
  }

  if (nodeEnv === "test" && (dbName !== "feria_andina_test" || dbUser !== "feria_test")) {
    errores.push("DB_NAME/DB_USER para NODE_ENV=test");
  }

  if (dbUser?.toLowerCase() === "postgres") {
    errores.push("DB_USER no puede ser el usuario administrador");
  }

  if (errores.length > 0) {
    throw new Error(`Configuración inválida: ${errores.join(", ")}.`);
  }

  return {
    nodeEnv: nodeEnv as Entorno["nodeEnv"],
    port: port as number,
    host: host as string,
    dbHost: dbHost as string,
    dbPort: dbPort as number,
    dbName: dbName as string,
    dbUser: dbUser as string,
    dbPassword: dbPassword as string,
  };
}