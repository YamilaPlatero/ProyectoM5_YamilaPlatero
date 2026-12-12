
// Un solo idioma para todos los códigos, con guion bajo
export type ErrorCode =
  | "INVALID_INPUT"         // el input no cumple el schema
  | "BUSINESS_RULE"         // regla de negocio (ej. el repo ya existe)
  | "INVALID_OUTPUT"        // la salida no cumple el contrato
  | "RESOURCE_UNAVAILABLE"  // algo que no se encuentra o no es accesible
  | "UPSTREAM_ERROR";       // falló la API externa (token, permisos, red)

export type ToolError = {
  code: ErrorCode;
  message: string;
  details?: unknown;
};

export type ToolResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ToolError };

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function error(
  code: ErrorCode,
  message: string,
  details?: unknown
): { ok: false; error: ToolError } {
  return { ok: false, error: { code, message, details } };
}

// Convierte tu ToolResult al formato que espera MCP
export function toMcpResult<T extends Record<string, unknown>>(
  result: ToolResult<T>
) {
  if (result.ok) {
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result.data) }],
      structuredContent: result.data,
    };
  }

  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: `${result.error.code}: ${result.error.message}`,
      },
    ],
  };
}

