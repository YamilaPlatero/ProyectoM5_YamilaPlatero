import { z } from "zod";
import { listIssuesHandler } from "../handlers/list-issues.handler.js";
import {
  ListIssuesInputSchema,
  ListIssuesOutputSchema,
} from "../schemas/list-issues.schema.js";
import { error, ok } from "../utils/error.js";

export async function listIssues(rawInput: unknown) {
  // 1. Validar el input
  const input = ListIssuesInputSchema.safeParse(rawInput);
  if (!input.success) {
    return error(
      "INVALID_INPUT",
      "El input no cumple con el contrato de validación",
      z.flattenError(input.error).fieldErrors
    );
  }

  // 2. Ejecutar el handler (espera a GitHub)
  const result = await listIssuesHandler(input.data);
  if (!result.ok) return result; // error ya traducido por githubRequest

  // 3. Validar el output
  const output = ListIssuesOutputSchema.safeParse(result.data);
  if (!output.success) {
    return error(
      "INVALID_OUTPUT",
      "El output no cumple con el contrato de validación",
      z.flattenError(output.error).fieldErrors
    );
  }

  return ok(output.data);
}

export const listIssuesRegistro = {
  name: "Listar-Issues",
  description:
    "Lista los issues de un repositorio de GitHub. Es una tool de solo lectura: no crea ni modifica nada. " +
    "Usar cuando el usuario pida ver, listar o revisar los issues de un repo, por ejemplo: 'mostrame los issues abiertos de ana/mi-repo'. " +
    "NO sirve para crear, cerrar o comentar issues (para crear está Crear-Issue), ni para listar pull requests, que se excluyen del resultado. Tampoco devuelve el cuerpo del issue ni sus comentarios. " +
    "Entrada: owner y repo (obligatorios), state (opcional: 'open', 'closed' o 'all'; por defecto 'open') y limit (opcional: entero de 1 a 50; por defecto 10). " +
    "Falla si el repo no existe o el token no tiene acceso a él. " +
    "Salida: total (cantidad devuelta), hasMore (true si puede haber más issues sin mostrar) e issues, una lista donde cada issue trae number, title, state, author (puede ser null), labels, url y createdAt (AAAA-MM-DD). " +
    "Si hasMore es true, avisarle al usuario que hay más y ofrecer subir el limit.",
  inputSchema: ListIssuesInputSchema.shape,
  outputSchema: ListIssuesOutputSchema.shape,
};