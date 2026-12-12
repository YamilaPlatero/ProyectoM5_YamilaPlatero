import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { unknown } from "zod/v4";

async function main(): Promise<void> {
    const server = createServer()
    const transport = new StdioServerTransport()

    await server.connect(transport)
    console.error("server mcp L2 funcionado")
}

main().catch((error: unknown) => {
    console.error("fallo cricito del servidor:", error)
    process.exit(1);
})