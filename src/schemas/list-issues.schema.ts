import { z } from "zod";

// Contrato de entrada
export const ListIssuesInputSchema = z.object({
  owner: z
    .string({ error: "El owner es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El owner no puede estar vacío")
    .describe("Usuario u organización dueña del repositorio"),
  repo: z
    .string({ error: "El nombre del repo es obligatorio y debe ser texto" })
    .trim()
    .min(1, "El nombre del repo no puede estar vacío")
    .describe("Nombre del repositorio del que se listan los issues"),
  state: z
    .enum(["open", "closed", "all"], {
      error: "state debe ser 'open', 'closed' o 'all'",
    })
    .default("open")
    .describe(
      "Estado de los issues a listar: 'open' (abiertos), 'closed' (cerrados) o 'all' (todos). Por defecto 'open'"
    ),
  limit: z
    .number({ error: "limit debe ser un número" })
    .int("limit debe ser un número entero")
    .min(1, "limit debe ser 1 o mayor")
    .max(50, "limit no puede superar 50")
    .default(10)
    .describe("Cantidad máxima de issues a devolver (1 a 50). Por defecto 10"),
});

// Resumen de un issue dentro de la lista
export const IssueSummarySchema = z.object({
  number: z.number().int().describe("Número del issue"),
  title: z.string().describe("Título del issue"),
  state: z.string().describe("Estado: open o closed"),
  author: z.string().nullable().describe("Usuario que lo creó, o null si no se conoce"),
  labels: z.array(z.string()).describe("Nombres de las etiquetas"),
  url: z.url().describe("URL del issue"),
  createdAt: z.string().describe("Fecha de creación (AAAA-MM-DD)"),
});

// Contrato de salida: un objeto que envuelve la lista
export const ListIssuesOutputSchema = z.object({
  total: z.number().int().min(0).describe("Cantidad de issues devueltos"),
  hasMore: z.boolean().describe("true si puede haber más issues sin mostrar"),
  issues: z.array(IssueSummarySchema).describe("Lista de issues"),
});

export type ListIssuesInput = z.infer<typeof ListIssuesInputSchema>;
export type ListIssuesOutput = z.infer<typeof ListIssuesOutputSchema>;
export type IssueSummary = z.infer<typeof IssueSummarySchema>;