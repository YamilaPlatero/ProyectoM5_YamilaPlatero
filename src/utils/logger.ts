/**
 * Imprime logs simples en stderr (console.error) sin afectar stdout del protocolo MCP.
 */
export function logRequest(origen: string, data?: unknown): void {
  if (data === undefined) {
    console.error(`[${origen}]`);
    return;
  }

  console.error(`[${origen}]`, data);
}
