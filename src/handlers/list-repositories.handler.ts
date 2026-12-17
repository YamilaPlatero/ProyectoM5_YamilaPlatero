import type {
    ListRepositoriesInput,
    ListRepositoriesOutput,
    RepositorySummary,
} from "../schemas/list-repositories.schema.js";
import { ok, type ToolResult } from "../utils/error.js";
import { githubRequest, octokit } from "../utils/github.js";
import { logRequest } from "../utils/logger.js";

// Forma mínima de un repositorio crudo de GitHub que nos interesa leer
type RawRepo = {
    name: string;
    private: boolean;
    description: string | null;
    html_url: string;
    updated_at?: string | null | undefined;
};

// Se queda solo con los campos útiles de un repositorio
function formatRepo(repo: RawRepo): RepositorySummary {
    return {
        nombre: repo.name,
        visibilidad: repo.private ? "privado" : "publico",
        descripcion: repo.description,
        url: repo.html_url,
        ultimaActualizacion: repo.updated_at?.slice(0, 10) ?? null,
    };
}

export async function listRepositoriesHandler(
    input: ListRepositoriesInput
): Promise<ToolResult<ListRepositoriesOutput>> {
    logRequest("listRepositoriesHandler", input);

    // Llamada real a GitHub, con reintentos y errores traducidos
    const result = await githubRequest(
        () =>
            octokit.repos.listForAuthenticatedUser({
                visibility: input.visibility,
                affiliation: "owner", // solo repos propios, no los de organizaciones o colaboraciones
                sort: "updated",      // los más recientes primero
                per_page: input.limit,
                page: input.page,
            }),
        "listar los repositorios de la cuenta"
    );

    // Si GitHub falló, devolvemos el error ya traducido
    if (!result.ok) return result;

    const raw = result.data.data;
    const repositories = raw.map(formatRepo);

    return ok({
        page: input.page,
        total: repositories.length,
        hasMore: raw.length === input.limit,
        repositories,
    });
}