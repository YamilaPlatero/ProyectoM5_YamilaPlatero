import { z } from "zod";
import { createIssueHandler } from "../handlers/create-issue.handler.js";
import {
  CreateIssueInputSchema,
  CreateIssueOutputSchema,
} from "../schemas/create-issue.schema.js";
import { error, ok } from "../utils/error.js";

export async function createIssue(rawInput: unknown) {
  // 1. Validar el input
  const input = CreateIssueInputSchema.safeParse(rawInput);
  if (!input.success) {
    return error(
      "INVALID_INPUT",
      "El input no cumple con el contrato de validación",
      z.flattenError(input.error).fieldErrors
    );
  }

  // 2. Ejecutar el handler (espera a GitHub)
  const result = await createIssueHandler(input.data);
  if (!result.ok) return result; // error ya traducido por githubRequest

  // 3. Validar el output
  const output = CreateIssueOutputSchema.safeParse(result.data);
  if (!output.success) {
    return error(
      "INVALID_OUTPUT",
      "El output no cumple con el contrato de validación",
      z.flattenError(output.error).fieldErrors
    );
  }

  return ok(output.data);
}

export const createIssueRegistro = {
  name: "Crear-Issue",
  description:
    "Crea un issue nuevo en un repositorio de GitHub. Usar cuando el usuario pida abrir o reportar un issue. Devuelve el número y la URL del issue creado.",
  inputSchema: CreateIssueInputSchema.shape,
  outputSchema: CreateIssueOutputSchema.shape,
};