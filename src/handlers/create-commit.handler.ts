import type {
  CreateCommitInput,
  CreateCommitOutput,
} from "../schemas/create-commit.schema.js";
import { ok, type ToolResult } from "../utils/error.js";
import { githubRequest, octokit } from "../utils/github.js";
import { logRequest } from "../utils/logger.js";

export async function createCommitHandler(
  input: CreateCommitInput
): Promise<ToolResult<CreateCommitOutput>> {
  logRequest("createCommitHandler", input);

  const { owner, repo, branch, message, files } = input;
  const ubicacion = `rama "${branch}" de ${owner}/${repo}`;

  // Paso 1: ¿cuál es el último commit de la rama?
  const ref = await githubRequest(
    () => octokit.git.getRef({ owner, repo, ref: `heads/${branch}` }),
    ubicacion
  );
  if (!ref.ok) return ref;
  const parentSha = ref.data.data.object.sha;

  // Paso 2: ¿cuál es el árbol de archivos de ese commit?
  const parent = await githubRequest(
    () => octokit.git.getCommit({ owner, repo, commit_sha: parentSha }),
    `commit actual de la ${ubicacion}`
  );
  if (!parent.ok) return parent;
  const baseTreeSha = parent.data.data.tree.sha;

  // (siguen los pasos 3, 4 y 5 en el próximo bloque)
  // Paso 3: árbol nuevo = árbol actual + tus archivos
  const tree = await githubRequest(
    () =>
      octokit.git.createTree({
        owner,
        repo,
        base_tree: baseTreeSha,
        tree: files.map((f) => ({
          path: f.path,
          mode: "100644" as const, // archivo común
          type: "blob" as const,
          content: f.content,
        })),
      }),
    `árbol de archivos para ${owner}/${repo}`
  );
  if (!tree.ok) return tree;

  // Paso 4: el commit, apuntando al árbol nuevo y al commit anterior
  const commit = await githubRequest(
    () =>
      octokit.git.createCommit({
        owner,
        repo,
        message,
        tree: tree.data.data.sha,
        parents: [parentSha],
      }),
    `commit en ${owner}/${repo}`
  );
  if (!commit.ok) return commit;

  // Paso 5: mover la rama al commit nuevo (recién acá se ve en GitHub)
  const mover = await githubRequest(
    () =>
      octokit.git.updateRef({
        owner,
        repo,
        ref: `heads/${branch}`,
        sha: commit.data.data.sha,
      }),
    `actualizar la ${ubicacion}`
  );
  if (!mover.ok) return mover;

  // Armamos solo los campos de tu contrato de salida
  const creado = commit.data.data;
  return ok({
    sha: creado.sha,
    url: creado.html_url,
    message: creado.message,
    filesChanged: files.length,
  });
}

