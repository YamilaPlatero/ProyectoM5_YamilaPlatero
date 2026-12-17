import { describe, expect, it } from "vitest";
import { CreateCommitInputSchema } from "../src/schemas/create-commit.schema.js";
import { CreateIssueInputSchema } from "../src/schemas/create-issue.schema.js";
import { CreateRepositoryInputSchema } from "../src/schemas/create-repository.schema.js";
import { ListIssuesInputSchema } from "../src/schemas/list-issues.schema.js";
import { ListRepositoriesInputSchema } from "../src/schemas/list-repositories.schema.js";

describe("Validación de schemas Zod", () => {
  it("CreateRepositoryInputSchema acepta un nombre válido y aplica private=true por defecto", () => {
    const parsed = CreateRepositoryInputSchema.safeParse({ name: "mi-repo_01" });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        name: "mi-repo_01",
        private: true,
      });
    }
  });

  it("CreateRepositoryInputSchema rechaza nombres con espacios con mensaje específico", () => {
    const parsed = CreateRepositoryInputSchema.safeParse({ name: "mi repo" });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.name).toContain(
        "Solo letras, números, '.', '_' y '-' (sin espacios)"
      );
    }
  });

  it("CreateIssueInputSchema rechaza un título vacío tras hacer trim", () => {
    const parsed = CreateIssueInputSchema.safeParse({
      owner: "YamilaPlatero",
      repo: "prueba",
      title: "   ",
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.title).toContain(
        "El título no puede estar vacío"
      );
    }
  });

  it("CreateCommitInputSchema rechaza rutas con '/' inicial o '..' en files", () => {
    const conBarraInicial = CreateCommitInputSchema.safeParse({
      owner: "YamilaPlatero",
      repo: "prueba",
      message: "Agrega archivo",
      files: [{ path: "/src/index.ts", content: "console.log(1);" }],
    });
    const conTraversal = CreateCommitInputSchema.safeParse({
      owner: "YamilaPlatero",
      repo: "prueba",
      message: "Agrega archivo",
      files: [{ path: "../secreto.txt", content: "x" }],
    });

    expect(conBarraInicial.success).toBe(false);
    expect(conTraversal.success).toBe(false);
    if (!conBarraInicial.success) {
      expect(conBarraInicial.error.issues[0]?.message).toBe(
        "path no puede empezar con '/'"
      );
    }
    if (!conTraversal.success) {
      expect(conTraversal.error.issues[0]?.message).toBe(
        "path no puede contener '..'"
      );
    }
  });

  it("ListIssuesInputSchema y ListRepositoriesInputSchema aplican defaults y rechazan limit > 50", () => {
    const issuesDefaults = ListIssuesInputSchema.safeParse({
      owner: "YamilaPlatero",
      repo: "prueba",
    });
    const reposDefaults = ListRepositoriesInputSchema.safeParse({});
    const invalidLimit = ListRepositoriesInputSchema.safeParse({ limit: 51 });

    expect(issuesDefaults.success).toBe(true);
    if (issuesDefaults.success) {
      expect(issuesDefaults.data).toEqual({
        owner: "YamilaPlatero",
        repo: "prueba",
        state: "open",
        limit: 10,
      });
    }
    expect(reposDefaults.success).toBe(true);
    if (reposDefaults.success) {
      expect(reposDefaults.data).toEqual({
        visibility: "all",
        limit: 10,
        page: 1,
      });
    }
    expect(invalidLimit.success).toBe(false);
    if (!invalidLimit.success) {
      expect(invalidLimit.error.flatten().fieldErrors.limit).toContain(
        "limit no puede superar 50"
      );
    }
  });
});
