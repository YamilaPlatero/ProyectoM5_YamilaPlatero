import type {
  CreateRepositoryInput,
  CreateRepositoryOutput,
} from "../schemas/create-repository.schema.js";
import { ok, type ToolResult } from "../utils/error.js";
import { githubRequest, octokit } from "../utils/github.js";
import { logRequest } from "../utils/logger.js";

export async function createRepositoryHandler(
  input: CreateRepositoryInput
): Promise<ToolResult<CreateRepositoryOutput>> {
  logRequest("createRepositoryHandler", input);

  // Llamada real a GitHub, con reintentos y errores traducidos
  const result = await githubRequest(
    () =>
      octokit.repos.createForAuthenticatedUser({
        name: input.name,
        private: input.private,
        ...(input.description !== undefined && { description: input.description }),
      }),
    `repositorio "${input.name}"`
  );

  // Si GitHub falló, devolvemos el error ya traducido
  if (!result.ok) return result;

  // Si salió bien, armamos solo los campos de tu contrato de salida
  const repo = result.data.data;
  return ok({
    name: repo.name,
    url: repo.html_url,
    private: repo.private,
  });
}