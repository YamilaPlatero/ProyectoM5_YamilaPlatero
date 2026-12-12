
import { mkdirSync, writeFileSync } from "node:fs";
import { CreateRepositoryInputSchema, CreateRepositoryOutputSchema } from "./create-repository.schema.js";
import { CreateIssueInputSchema, CreateIssueOutputSchema } from "./create-issue.schema.js";
import { CreateCommitInputSchema, CreateCommitOutputSchema } from "./create-commit.schema.js";
import { ListIssuesInputSchema, ListIssuesOutputSchema } from "./list-issues.schema.js";
import { ListRepositoriesInputSchema, ListRepositoriesOutputSchema } from "./list-repositories.schema.js";
import { z } from "zod";
//Evaluando existencia de una carpeta para crearla.  
// EL MKDIR CREA UNA CARPETA
mkdirSync("contracts", { recursive: true });

const archivos = [
    { ruta: "contracts/list-issues.input.schema.json", schema: ListIssuesInputSchema },
    { ruta: "contracts/list-issues.output.schema.json", schema: ListIssuesOutputSchema },
    { ruta: "contracts/create-repository.input.schema.json", schema: CreateRepositoryInputSchema },
    { ruta: "contracts/create-repository.output.schema.json", schema: CreateRepositoryOutputSchema },
    { ruta: "contracts/create-issue.input.schema.json", schema: CreateIssueInputSchema },
    { ruta: "contracts/create-issue.output.schema.json", schema: CreateIssueOutputSchema },
    { ruta: "contracts/create-commit.input.schema.json", schema: CreateCommitInputSchema },
    { ruta: "contracts/create-commit.output.schema.json", schema: CreateCommitOutputSchema },
    { ruta: "contracts/list-repositories.input.schema.json", schema: ListRepositoriesInputSchema },
    { ruta: "contracts/list-repositories.output.schema.json", schema: ListRepositoriesOutputSchema },
];

for (const archivo of archivos) {
    const jsonSchema = z.toJSONSchema(archivo.schema); writeFileSync(archivo.ruta, JSON.stringify(jsonSchema));
    console.log("Generado:", archivo.ruta);
}