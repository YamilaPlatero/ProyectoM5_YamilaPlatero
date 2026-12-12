import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createRepository, createRepositoryRegistro } from "./tools/create-repository.tool.js";
import { toMcpResult } from "./utils/error.js";
import { createIssue, createIssueRegistro } from "./tools/create-issue.tool.js";
import { createCommit, createCommitRegistro } from "./tools/create-commit.tool.js";
import { listRepositories, listRepositoriesRegistro } from "./tools/list-repositories.tool.js";
import { listIssues, listIssuesRegistro } from "./tools/list-issues.tool.js";


export function createServer(): McpServer {
  const server = new McpServer({
    name: 'YamilaPlatero-agent',
    version: '1.0.0',
  });

  //TODO: REGISTRAR NUESTRAS TOOLS

  server.registerTool(
    createRepositoryRegistro.name,
    {
      title: "Crear repositorio",
      description: createRepositoryRegistro.description,
      inputSchema: createRepositoryRegistro.inputSchema,
      outputSchema: createRepositoryRegistro.outputSchema,
    },
    async (args) => toMcpResult(await createRepository(args))
  );

  server.registerTool(
    createIssueRegistro.name,
    {
      title: "Crear issue",
      description: createIssueRegistro.description,
      inputSchema: createIssueRegistro.inputSchema,
      outputSchema: createIssueRegistro.outputSchema,
    },
    async (args) => toMcpResult(await createIssue(args))
  );

  server.registerTool(
    createCommitRegistro.name,
    {
      title: "Crear commit",
      description: createCommitRegistro.description,
      inputSchema: createCommitRegistro.inputSchema,
      outputSchema: createCommitRegistro.outputSchema,
    },
    async (args) => toMcpResult(await createCommit(args))
  );

  server.registerTool(
    listIssuesRegistro.name,
    {
      title: "Listar issues",
      description: listIssuesRegistro.description,
      inputSchema: listIssuesRegistro.inputSchema,
      outputSchema: listIssuesRegistro.outputSchema,
      annotations: { readOnlyHint: true },
    },
    async (args) => toMcpResult(await listIssues(args))
  );

  server.registerTool(
    listRepositoriesRegistro.name,
    {
      title: "Listar repositorios",
      description: listRepositoriesRegistro.description,
      inputSchema: listRepositoriesRegistro.inputSchema,
      outputSchema: listRepositoriesRegistro.outputSchema,
      annotations: { readOnlyHint: true },
    },
    async (args) => toMcpResult(await listRepositories(args))
  );

  return server;
}
