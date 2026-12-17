import type {
  CreateIssueInput,
  CreateIssueOutput,
} from "../schemas/create-issue.schema.js";
import { ok, type ToolResult } from "../utils/error.js";
import { githubRequest, octokit } from "../utils/github.js";
import { logRequest } from "../utils/logger.js";

export async function createIssueHandler(
  input: CreateIssueInput
): Promise<ToolResult<CreateIssueOutput>> {
  logRequest("createIssueHandler", input);

  // Llamada real a GitHub, con reintentos y errores traducidos
  const result = await githubRequest(
    () =>
     octokit.issues.create({
  owner: input.owner,
  repo: input.repo,
  title: input.title,
  ...(input.body !== undefined && { body: input.body }),
  ...(input.labels !== undefined && { labels: input.labels }),
}),
    `issue en ${input.owner}/${input.repo}`
  );

  // Si GitHub falló, devolvemos el error ya traducido
  if (!result.ok) return result;

  // Si salió bien, armamos solo los campos de tu contrato de salida
  const issue = result.data.data;
  return ok({
    issueNumber: issue.number,
    url: issue.html_url,
    title: issue.title,
  });
}