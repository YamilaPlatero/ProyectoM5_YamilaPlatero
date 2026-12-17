// src/test.ts
import { createRepository } from "./tools/create-repository.tool.js";
import { createIssue } from "./tools/create-issue.tool.js";
import { createCommit } from "./tools/create-commit.tool.js";
import { listIssues } from "./tools/list-issues.tool.js";
import { listRepositories } from "./tools/list-repositories.tool.js";

type Caso = { titulo: string; input: unknown };

// ---------------------------------------------------------------
// Crear-Respositorio (los casos válidos crean repos REALES)
// ---------------------------------------------------------------
const casos: Caso[] = [
  // Válidos
  // { titulo: "Válido - solo name", input: { name: "" } },
  // {
  //   titulo: "Válido - completo",
  //   input: {
  //     name: "prueba-mcp-borrar-2",
  //     private: true,
  //     description: "Repo de prueba",
  //   },
  // },

  // Inválidos (los frena el schema, no llegan a GitHub)
  { titulo: "Inválido - nombre con espacio", input: { name: "mi repo" } },
  { titulo: "Inválido - nombre muy corto", input: { name: "!" } },
  { titulo: "Inválido - nombre de 101 caracteres", input: { name: "a".repeat(101) } },
  { titulo: "Inválido - falta name", input: {} },
  { titulo: "Inválido - private no es booleano", input: { name: "ok", private: "si" } },
  { titulo: "Inválido - description muy larga", input: { name: "ok", description: "x".repeat(201) } },
];

console.log("\n########## Crear-Respositorio ##########");
for (const caso of casos) {
  console.log(`\n${caso.titulo}`);
  console.log("Input:", JSON.stringify(caso.input));
  console.log("Output:", JSON.stringify(await createRepository(caso.input), null, 2));
}

// ---------------------------------------------------------------
// Crear-Issue (los casos válidos crean issues REALES)
// ---------------------------------------------------------------
const casosIssue: Caso[] = [
  // Válidos: el repo tiene que existir (lo crea el test de arriba)
  // {
  //   titulo: "Válido - solo lo obligatorio",
  //   input: { owner: "YamilaPlatero", repo: "prueba-mcp-borrar-1", title: "Error en el login" },
  // },
  // {
  //   titulo: "Válido - completo",
  //   input: {
  //     owner: "YamilaPlatero",
  //     repo: "prueba-mcp-borrar-1",
  //     title: "Error en el login",
  //     body: "Al ingresar con email falla",
  //     labels: ["bug"],
  //   },
  // },


  // Inválidos (los frena el schema, no llegan a GitHub)
  { titulo: "Inválido - falta owner", input: { repo: "mi-repo", title: "Bug" } },
  { titulo: "Inválido - title vacío", input: { owner: "ana", repo: "mi-repo", title: "" } },
  {
    titulo: "Inválido - title de 257 caracteres",
    input: { owner: "ana", repo: "mi-repo", title: "x".repeat(257) },
  },
  {
    titulo: "Inválido - labels no es lista",
    input: { owner: "ana", repo: "mi-repo", title: "Bug", labels: "bug" },
  },
  {
    titulo: "Inválido - title solo con espacios",
    input: {
      owner: "ana",
      repo: "mi-repo",
      title: "   "
    }
  },

];

console.log("\n########## Create-Issue ##########");
for (const caso of casosIssue) {
  console.log(`\n${caso.titulo}`);
  console.log("Input:", JSON.stringify(caso.input));
  console.log("Output:", JSON.stringify(await createIssue(caso.input), null, 2));
}

// ---------------------------------------------------------------
// Create-Commit (los casos válidos ESCRIBEN en un repo REAL)
// Necesita un repo con al menos un commit: creá "prueba-mcp-commit"
// desde GitHub, privado y marcando "Add a README".
// ---------------------------------------------------------------
const casosCommit: Caso[] = [
  // Válidos
  {
    titulo: "Válido - un archivo (branch por defecto)",
    input: {
      owner: "YamilaPlatero",
      repo: "prueba-mcp-commit",
      message: "Agrega archivo de prueba",
      files: [{ path: "notas/prueba.txt", content: "Hola desde el servidor MCP" }],
    },
  },
  {
    titulo: "Válido - dos archivos",
    input: {
      owner: "YamilaPlatero",
      repo: "prueba-mcp-commit",
      branch: "main",
      message: "Agrega dos archivos",
      files: [
        { path: "notas/uno.txt", content: "Primer archivo" },
        { path: "notas/dos.txt", content: "Segundo archivo" },
      ],
    },
  },

  // Errores de la API (pasan el schema, GitHub los rechaza)
  {
    titulo: "Error de API - rama inexistente",
    input: {
      owner: "YamilaPlatero",
      repo: "prueba-mcp-commit",
      branch: "rama-que-no-existe",
      message: "Mensaje",
      files: [{ path: "a.txt", content: "x" }],
    },
  },
  {
    titulo: "Error de API - repo inexistente",
    input: {
      owner: "YamilaPlatero",
      repo: "repo-que-no-existe-12345",
      message: "Mensaje",
      files: [{ path: "a.txt", content: "x" }],
    },
  },

  // Inválidos (los frena el schema, no llegan a GitHub)
  {
    titulo: "Inválido - falta owner",
    input: { repo: "mi-repo", message: "Mensaje", files: [{ path: "a.ts", content: "x" }] },
  },
  {
    titulo: "Inválido - message vacío",
    input: { owner: "ana", repo: "mi-repo", message: "", files: [{ path: "a.ts", content: "x" }] },
  },
  {
    titulo: "Inválido - message de 73 caracteres",
    input: { owner: "ana", repo: "mi-repo", message: "x".repeat(73), files: [{ path: "a.ts", content: "x" }] },
  },
  {
    titulo: "Inválido - files vacío",
    input: { owner: "ana", repo: "mi-repo", message: "Mensaje", files: [] },
  },
  {
    titulo: "Inválido - files no es una lista",
    input: { owner: "ana", repo: "mi-repo", message: "Mensaje", files: "a.ts" },
  },
  {
    titulo: "Inválido - un archivo sin path",
    input: { owner: "ana", repo: "mi-repo", message: "Mensaje", files: [{ content: "x" }] },
  },
  {
    titulo: "Inválido - path empieza con /",
    input: { owner: "ana", repo: "mi-repo", message: "Mensaje", files: [{ path: "/a.ts", content: "x" }] },
  },
  {
    titulo: "Inválido - path con ..",
    input: { owner: "ana", repo: "mi-repo", message: "Mensaje", files: [{ path: "../a.ts", content: "x" }] },
  },
  {
    titulo: "Inválido - 21 archivos",
    input: {
      owner: "ana",
      repo: "mi-repo",
      message: "Mensaje",
      files: Array.from({ length: 21 }, (_, i) => ({ path: `f${i}.txt`, content: "x" })),
    },
  },
];

console.log("\n########## Crear-Commit ##########");
for (const caso of casosCommit) {
  console.log(`\n${caso.titulo}`);
  console.log("Input:", JSON.stringify(caso.input));
  console.log("Output:", JSON.stringify(await createCommit(caso.input), null, 2));
}

// ---------------------------------------------------------------
// list_repositories (solo lectura: es seguro correrlo las veces que quieras)
// ---------------------------------------------------------------
const casosListRepos: Caso[] = [
  // Válidos
  { titulo: "Válido - sin datos (todos los defaults)", input: {} },
  { titulo: "Válido - solo privados", input: { visibility: "private" } },
  { titulo: "Válido - solo públicos", input: { visibility: "public" } },
  { titulo: "Válido - limit 2", input: { limit: 2 } },
  { titulo: "Válido - página 2 con limit 1", input: { limit: 1, page: 2 } },
  {
    titulo: "Válido - todos los campos",
    input: { visibility: "all", limit: 5, page: 1 },
  },

  // Inválidos (los frena el schema, no llegan a GitHub)
  { titulo: "Inválido - visibility no permitido", input: { visibility: "privados" } },
  { titulo: "Inválido - limit en 0", input: { limit: 0 } },
  { titulo: "Inválido - limit mayor a 50", input: { limit: 51 } },
  { titulo: "Inválido - limit decimal", input: { limit: 2.5 } },
  { titulo: "Inválido - limit como texto", input: { limit: "10" } },
  { titulo: "Inválido - page en 0", input: { page: 0 } },
  { titulo: "Inválido - page decimal", input: { page: 1.5 } },
];

console.log("\n########## list_repositories ##########");
for (const caso of casosListRepos) {
  console.log(`\n${caso.titulo}`);
  console.log("Input:", JSON.stringify(caso.input));
  console.log("Output:", JSON.stringify(await listRepositories(caso.input), null, 2));
}
// ---------------------------------------------------------------
// Listar-Issues (solo lectura: es seguro correrlo las veces que quieras)
// ---------------------------------------------------------------
const casosListIssues: Caso[] = [
  // Válidos: el repo tiene que existir y ser accesible con tu token
  // {
  //   titulo: "Válido - solo lo obligatorio (state y limit por defecto)",
  //   input: { owner: "YamilaPlatero", repo: "prueba-mcp-borrar-1" },
  // },
  // {
  //   titulo: "Válido - todos los issues, máximo 5",
  //   input: { owner: "YamilaPlatero", repo: "prueba-mcp-borrar-1", state: "all", limit: 5 },
  // },
  // {
  //   titulo: "Válido - cerrados (puede dar lista vacía)",
  //   input: { owner: "YamilaPlatero", repo: "prueba-mcp-borrar-1", state: "closed" },
  // },

  // Error de GitHub: pasa el schema, pero el repo no existe (404)
  {
    titulo: "Error de API - repo inexistente",
    input: { owner: "YamilaPlatero", repo: "repo-que-no-existe-12345" },
  },

  // Inválidos (los frena el schema, no llegan a GitHub)
  { titulo: "Inválido - falta owner", input: { repo: "mi-repo" } },
  { titulo: "Inválido - repo solo con espacios", input: { owner: "ana", repo: "   " } },
  { titulo: "Inválido - state no permitido", input: { owner: "ana", repo: "mi-repo", state: "abiertos" } },
  { titulo: "Inválido - limit en 0", input: { owner: "ana", repo: "mi-repo", limit: 0 } },
  { titulo: "Inválido - limit mayor a 50", input: { owner: "ana", repo: "mi-repo", limit: 51 } },
  { titulo: "Inválido - limit decimal", input: { owner: "ana", repo: "mi-repo", limit: 2.5 } },
  { titulo: "Inválido - limit como texto", input: { owner: "ana", repo: "mi-repo", limit: "10" } },
];

console.log("\n########## Listar-Issues ##########");
for (const caso of casosListIssues) {
  console.log(`\n${caso.titulo}`);
  console.log("Input:", JSON.stringify(caso.input));
  console.log("Output:", JSON.stringify(await listIssues(caso.input), null, 2));
}
