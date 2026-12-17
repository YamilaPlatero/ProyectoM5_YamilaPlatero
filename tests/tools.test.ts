import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockOctokit = vi.hoisted(() => ({
  repos: {
    createForAuthenticatedUser: vi.fn(),
    listForAuthenticatedUser: vi.fn(),
  },
  issues: {
    create: vi.fn(),
    listForRepo: vi.fn(),
  },
  git: {
    getRef: vi.fn(),
    getCommit: vi.fn(),
    createTree: vi.fn(),
    createCommit: vi.fn(),
    updateRef: vi.fn(),
  },
}));

vi.mock("@octokit/rest", () => ({
  Octokit: vi.fn(function () {
    return mockOctokit;
  }),
}));

import { createCommit } from "../src/tools/create-commit.tool.js";
import { createIssue } from "../src/tools/create-issue.tool.js";
import { createRepository } from "../src/tools/create-repository.tool.js";
import { listIssues } from "../src/tools/list-issues.tool.js";
import { listRepositories } from "../src/tools/list-repositories.tool.js";

describe("Lógica de operaciones con Octokit mockeado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("createRepository devuelve INVALID_INPUT y no llama a Octokit ante un input inválido", async () => {
    const result = await createRepository({ name: "nombre con espacios" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_INPUT");
      expect(result.error.message).toBe(
        "El input no cumple con el contrato de validación"
      );
    }
    expect(mockOctokit.repos.createForAuthenticatedUser).not.toHaveBeenCalled();
  });

  it("createRepository crea el repo usando el mock y mapea name, url y private", async () => {
    mockOctokit.repos.createForAuthenticatedUser.mockResolvedValueOnce({
      data: {
        name: "nuevo-repo",
        html_url: "https://github.com/YamilaPlatero/nuevo-repo",
        private: true,
      },
    });

    const result = await createRepository({ name: "nuevo-repo" });

    expect(mockOctokit.repos.createForAuthenticatedUser).toHaveBeenCalledWith({
      name: "nuevo-repo",
      private: true,
    });
    expect(result).toEqual({
      ok: true,
      data: {
        name: "nuevo-repo",
        url: "https://github.com/YamilaPlatero/nuevo-repo",
        private: true,
      },
    });
  });

  it("createIssue envía los parámetros correctos a GitHub y devuelve issueNumber, url y title", async () => {
    mockOctokit.issues.create.mockResolvedValueOnce({
      data: {
        number: 12,
        html_url: "https://github.com/YamilaPlatero/prueba/issues/12",
        title: "Error en login",
      },
    });

    const result = await createIssue({
      owner: "YamilaPlatero",
      repo: "prueba",
      title: "Error en login",
      labels: ["bug"],
    });

    expect(mockOctokit.issues.create).toHaveBeenCalledWith({
      owner: "YamilaPlatero",
      repo: "prueba",
      title: "Error en login",
      labels: ["bug"],
    });
    expect(result).toEqual({
      ok: true,
      data: {
        issueNumber: 12,
        url: "https://github.com/YamilaPlatero/prueba/issues/12",
        title: "Error en login",
      },
    });
  });

  it("listIssues excluye pull requests y formatea etiquetas y fecha createdAt", async () => {
    mockOctokit.issues.listForRepo.mockResolvedValueOnce({
      data: [
        {
          number: 7,
          title: "Issue real",
          state: "open",
          html_url: "https://github.com/YamilaPlatero/prueba/issues/7",
          created_at: "2026-12-11T23:46:00Z",
          user: { login: "YamilaPlatero" },
          labels: [{ name: "bug" }, "urgente"],
        },
        {
          number: 8,
          title: "PR que debe filtrarse",
          state: "open",
          html_url: "https://github.com/YamilaPlatero/prueba/pull/8",
          created_at: "2026-12-12T10:00:00Z",
          user: null,
          labels: [],
          pull_request: { url: "https://api.github.com/repos/..." },
        },
      ],
    });

    const result = await listIssues({
      owner: "YamilaPlatero",
      repo: "prueba",
      limit: 2,
    });

    expect(result).toEqual({
      ok: true,
      data: {
        total: 1,
        hasMore: true,
        issues: [
          {
            number: 7,
            title: "Issue real",
            state: "open",
            author: "YamilaPlatero",
            labels: ["bug", "urgente"],
            url: "https://github.com/YamilaPlatero/prueba/issues/7",
            createdAt: "2026-12-11",
          },
        ],
      },
    });
  });

  it("listRepositories transforma visibilidad booleana a 'publico'/'privado' y calcula hasMore", async () => {
    mockOctokit.repos.listForAuthenticatedUser.mockResolvedValueOnce({
      data: [
        {
          name: "comandos",
          private: true,
          description: null,
          html_url: "https://github.com/YamilaPlatero/comandos",
          updated_at: "2026-03-06T12:00:00Z",
        },
        {
          name: "prueba",
          private: false,
          description: "Repo de pruebas",
          html_url: "https://github.com/YamilaPlatero/prueba",
          updated_at: "2026-03-12T09:30:00Z",
        },
      ],
    });

    const result = await listRepositories({ visibility: "all", limit: 10, page: 1 });

    expect(mockOctokit.repos.listForAuthenticatedUser).toHaveBeenCalledWith({
      visibility: "all",
      affiliation: "owner",
      sort: "updated",
      per_page: 10,
      page: 1,
    });
    expect(result).toEqual({
      ok: true,
      data: {
        page: 1,
        total: 2,
        hasMore: false,
        repositories: [
          {
            nombre: "comandos",
            visibilidad: "privado",
            descripcion: null,
            url: "https://github.com/YamilaPlatero/comandos",
            ultimaActualizacion: "2026-03-06",
          },
          {
            nombre: "prueba",
            visibilidad: "publico",
            descripcion: "Repo de pruebas",
            url: "https://github.com/YamilaPlatero/prueba",
            ultimaActualizacion: "2026-03-12",
          },
        ],
      },
    });
  });

  it("createCommit ejecuta la secuencia Git de 5 pasos sobre Octokit mockeado", async () => {
    mockOctokit.git.getRef.mockResolvedValueOnce({
      data: { object: { sha: "sha-padre" } },
    });
    mockOctokit.git.getCommit.mockResolvedValueOnce({
      data: { tree: { sha: "sha-arbol-base" } },
    });
    mockOctokit.git.createTree.mockResolvedValueOnce({
      data: { sha: "sha-arbol-nuevo" },
    });
    mockOctokit.git.createCommit.mockResolvedValueOnce({
      data: {
        sha: "sha-commit-nuevo",
        html_url: "https://github.com/YamilaPlatero/prueba/commit/sha-commit-nuevo",
        message: "Agrega README",
      },
    });
    mockOctokit.git.updateRef.mockResolvedValueOnce({ data: {} });

    const result = await createCommit({
      owner: "YamilaPlatero",
      repo: "prueba",
      message: "Agrega README",
      files: [{ path: "README.md", content: "# Prueba" }],
    });

    expect(mockOctokit.git.getRef).toHaveBeenCalledWith({
      owner: "YamilaPlatero",
      repo: "prueba",
      ref: "heads/main",
    });
    expect(mockOctokit.git.createTree).toHaveBeenCalledWith({
      owner: "YamilaPlatero",
      repo: "prueba",
      base_tree: "sha-arbol-base",
      tree: [
        {
          path: "README.md",
          mode: "100644",
          type: "blob",
          content: "# Prueba",
        },
      ],
    });
    expect(mockOctokit.git.updateRef).toHaveBeenCalledWith({
      owner: "YamilaPlatero",
      repo: "prueba",
      ref: "heads/main",
      sha: "sha-commit-nuevo",
    });
    expect(result).toEqual({
      ok: true,
      data: {
        sha: "sha-commit-nuevo",
        url: "https://github.com/YamilaPlatero/prueba/commit/sha-commit-nuevo",
        message: "Agrega README",
        filesChanged: 1,
      },
    });
  });
});
