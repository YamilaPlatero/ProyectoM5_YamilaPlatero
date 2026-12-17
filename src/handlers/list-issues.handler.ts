import {
  type IssueSummary,
  type ListIssuesInput,
  type ListIssuesOutput,
} from "../schemas/list-issues.schema.js";
import { ok, type ToolResult } from "../utils/error.js";
import { githubRequest, octokit } from "../utils/github.js";
import { logRequest } from "../utils/logger.js";

// Forma mínima de un issue crudo de GitHub que nos interesa leer
type RawIssue = {
  number: number;
  title: string;
  state: string;
  html_url: string;
  created_at: string;
  user: { login: string } | null;
  labels: Array<string | { name?: string | undefined }>;
};

// Se queda solo con los campos útiles de un issue
function formatIssue(issue: RawIssue): IssueSummary {
  return {
    number: issue.number,
    title: issue.title,
    state: issue.state,
    author: issue.user?.login ?? null,
    labels: issue.labels
      .map((l) => (typeof l === "string" ? l : l.name ?? ""))
      .filter((n) => n !== ""),
    url: issue.html_url,
    createdAt: issue.created_at.slice(0, 10),
  };
}

export async function listIssuesHandler(
  input: ListIssuesInput
): Promise<ToolResult<ListIssuesOutput>> {
  logRequest("listIssuesHandler", input);

  // Llamada real a GitHub, con reintentos y errores traducidos
  const result = await githubRequest(
    () =>
      octokit.issues.listForRepo({
        owner: input.owner,
        repo: input.repo,
        state: input.state,
        per_page: input.limit,
      }),
    `issues de ${input.owner}/${input.repo}`
  );

  // Si GitHub falló, devolvemos el error ya traducido
  if (!result.ok) return result;

  const raw = result.data.data;

  // GitHub mezcla pull requests con issues: los sacamos
  const issues = raw.filter((i) => !i.pull_request).map(formatIssue);

  return ok({
    total: issues.length,
    hasMore: raw.length === input.limit,
    issues,
  });
}