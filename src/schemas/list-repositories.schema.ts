import { z } from "zod";

// Contrato de entrada
export const ListRepositoriesInputSchema = z.object({
    visibility: z
        .enum(["all", "public", "private"], {
            error: "visibility debe ser 'all', 'public' o 'private'",
        })
        .default("all")
        .describe(
            "Qué repositorios listar: 'all' (todos), 'public' (solo públicos) o 'private' (solo privados). Por defecto 'all'"
        ),
    limit: z
        .number({ error: "limit debe ser un número" })
        .int("limit debe ser un número entero")
        .min(1, "limit debe ser 1 o mayor")
        .max(50, "limit no puede superar 50")
        .default(10)
        .describe("Cantidad máxima de repositorios por página (1 a 50). Por defecto 10"),
    page: z
        .number({ error: "page debe ser un número" })
        .int("page debe ser un número entero")
        .min(1, "page debe ser 1 o mayor")
        .default(1)
        .describe("Número de página, desde 1. Por defecto 1. Para ver más, pedir la página siguiente con el mismo limit"),
});

// Resumen de un repositorio dentro de la lista
export const RepositorySummarySchema = z.object({
    nombre: z.string().describe("Nombre del repositorio"),
    visibilidad: z.string().describe("'publico' o 'privado'"),
    descripcion: z.string().nullable().describe("Descripción del repositorio, o null si no tiene"),
    url: z.url().describe("Enlace para abrir el repositorio en GitHub"),
    ultimaActualizacion: z
        .string()
        .nullable()
        .describe("Fecha de la última actualización (AAAA-MM-DD), o null si no se conoce"),
});

// Contrato de salida: un objeto que envuelve la lista
export const ListRepositoriesOutputSchema = z.object({
    page: z.number().int().min(1).describe("Número de página devuelta"),
    total: z.number().int().min(0).describe("Cantidad de repositorios devueltos en esta página"),
    hasMore: z.boolean().describe("true si puede haber más repositorios en la página siguiente"),
    repositories: z.array(RepositorySummarySchema).describe("Lista de repositorios de esta página"),
});

export type ListRepositoriesInput = z.infer<typeof ListRepositoriesInputSchema>;
export type ListRepositoriesOutput = z.infer<typeof ListRepositoriesOutputSchema>;
export type RepositorySummary = z.infer<typeof RepositorySummarySchema>;