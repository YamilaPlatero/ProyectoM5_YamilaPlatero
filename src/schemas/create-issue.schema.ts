import { z } from "zod";

// Contrato de entrada para crear un issue
export const CreateIssueInputSchema = z.object({
  owner: z
    .string({ error: "El owner es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El owner no puede estar vacío")
    .describe("Usuario u organización dueña del repositorio"),
  repo: z
    .string({ error: "El nombre del repo es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El nombre del repo no puede estar vacío")
    .describe("Nombre del repositorio donde se crea el issue"),
  title: z
    .string({ error: "El título es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El título no puede estar vacío")
    .max(256, "El título no puede superar los 256 caracteres")
    .describe("Título del issue"),
  body: z
    .string({ error: "El cuerpo debe ser texto" })
    .optional()
    .describe("Descripción detallada del issue"),
  labels: z
    .array(z.string(), { error: "labels debe ser una lista de textos" })
    .optional()
    .describe("Etiquetas a aplicar, por ejemplo ['bug', 'urgente']"),
});
  // Contrato de salida: lo que devuelve la tool
export const CreateIssueOutputSchema = z.object({
  issueNumber: z
    .number()
    .int()
    .min(1)
    .describe("Número del issue creado"),
  url: z.url().describe("URL del issue en GitHub"),
  title: z.string().describe("Título del issue creado"),
});

export type CreateIssueInput = z.infer<typeof CreateIssueInputSchema>;
export type CreateIssueOutput = z.infer<typeof CreateIssueOutputSchema>;