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

import { createIssue } from "../src/tools/create-issue.tool.js";
import { createRepository } from "../src/tools/create-repository.tool.js";
import { listIssues } from "../src/tools/list-issues.tool.js";

describe("Transformación de errores de GitHub", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("transforma un error 404 en RESOURCE_UNAVAILABLE con mensaje claro", async () => {
    mockOctokit.issues.listForRepo.mockRejectedValueOnce({ status: 404 });

    const result = await listIssues({
      owner: "YamilaPlatero",
      repo: "repo-inexistente",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("RESOURCE_UNAVAILABLE");
      expect(result.error.message).toContain(
        "No se encontró lo que se buscaba (404, issues de YamilaPlatero/repo-inexistente)"
      );
      expect(result.error.details).toEqual({ status: 404 });
    }
  });

  it("transforma un error 401 en UPSTREAM_ERROR indicando problema con GITHUB_TOKEN", async () => {
    mockOctokit.issues.create.mockRejectedValueOnce({ status: 401 });

    const result = await createIssue({
      owner: "YamilaPlatero",
      repo: "prueba",
      title: "Test auth",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("UPSTREAM_ERROR");
      expect(result.error.message).toContain("GitHub no reconoce el token (401)");
      expect(result.error.details).toEqual({ status: 401 });
    }
  });

  it("transforma un error 403 sin rate limit en UPSTREAM_ERROR por falta de permisos", async () => {
    mockOctokit.issues.create.mockRejectedValueOnce({
      status: 403,
      response: { headers: {} },
    });

    const result = await createIssue({
      owner: "YamilaPlatero",
      repo: "prueba",
      title: "Sin permisos",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("UPSTREAM_ERROR");
      expect(result.error.message).toContain(
        "El token no tiene permisos para esta acción (403, issue en YamilaPlatero/prueba)"
      );
      expect(result.error.details).toEqual({ status: 403, motivo: "permisos" });
    }
  });

  it("transforma un error 429 con retry-after largo en UPSTREAM_ERROR de rate limit", async () => {
    mockOctokit.issues.listForRepo.mockRejectedValueOnce({
      status: 429,
      response: { headers: { "retry-after": "120" } },
    });

    const result = await listIssues({
      owner: "YamilaPlatero",
      repo: "prueba",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("UPSTREAM_ERROR");
      expect(result.error.message).toContain(
        "Se alcanzó el límite de solicitudes de GitHub (429). Probá de nuevo en unos 2 minutos."
      );
      expect(result.error.details).toEqual({ status: 429, motivo: "rate_limit" });
    }
  });

  it("transforma un error 422 en BUSINESS_RULE incluyendo el motivo devuelto por GitHub", async () => {
    mockOctokit.repos.createForAuthenticatedUser.mockRejectedValueOnce({
      status: 422,
      response: {
        data: {
          errors: [{ message: "name already exists on this account" }],
        },
      },
    });

    const result = await createRepository({ name: "prueba" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("BUSINESS_RULE");
      expect(result.error.message).toContain(
        "Motivo: name already exists on this account."
      );
    }
  });
});
