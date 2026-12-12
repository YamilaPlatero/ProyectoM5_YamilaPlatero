import { z } from "zod";

// Un archivo dentro del commit
const CommitFileSchema = z.object({
  path: z
    .string({ error: "path es obligatorio y debe ser texto" })
    .trim()
    .min(1, "path no puede estar vacío")
    .refine((p) => !p.startsWith("/"), "path no puede empezar con '/'")
    .refine((p) => !p.split("/").includes(".."), "path no puede contener '..'")
    .describe("Ruta del archivo dentro del repo, sin '/' inicial, por ejemplo 'src/index.ts'"),
  content: z
    .string({ error: "content es obligatorio y debe ser texto" })
    .describe("Contenido completo del archivo (reemplaza el contenido anterior si ya existe)"),
});

// Contrato de entrada
export const CreateCommitInputSchema = z.object({
  owner: z
    .string({ error: "El owner es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El owner no puede estar vacío")
    .describe("Usuario u organización dueña del repositorio"),
  repo: z
    .string({ error: "El nombre del repo es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El nombre del repo no puede estar vacío")
    .describe("Nombre del repositorio"),
  branch: z
    .string({ error: "La rama debe ser texto" })
    .trim()
    .min(1, "La rama no puede estar vacía")
    .default("main")
    .describe("Rama donde se crea el commit (por defecto 'main'). Tiene que existir"),
  message: z
    .string({ error: "El mensaje es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El mensaje no puede estar vacío")
    .max(72, "El mensaje no puede superar los 72 caracteres")
    .describe("Mensaje del commit, breve y enfocado en la modificación"),
  files: z
    .array(CommitFileSchema, { error: "files debe ser una lista de archivos" })
    .min(1, "El commit necesita al menos un archivo")
    .max(20, "Un commit no puede tener más de 20 archivos")
    .describe("Archivos a crear o modificar en el commit"),
});

// Contrato de salida
export const CreateCommitOutputSchema = z.object({
  sha: z.string().min(1).describe("Identificador (SHA) del commit creado"),
  url: z.url().describe("URL del commit en GitHub"),
  message: z.string().describe("Mensaje del commit creado"),
  filesChanged: z
    .number()
    .int()
    .min(1)
    .describe("Cantidad de archivos incluidos en el commit"),
});

export type CreateCommitInput = z.infer<typeof CreateCommitInputSchema>;
export type CreateCommitOutput = z.infer<typeof CreateCommitOutputSchema>;