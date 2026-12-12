import { z } from "zod";

// Contrato de entrada para crear un repositorio
export const CreateRepositoryInputSchema = z
  .object({
    name: z
      .string({ error: "El nombre es obligatorio y debe ser texto" })
      .min(2, "El nombre debe tener al menos 2 caracteres")
      .max(100, "El nombre no puede superar los 100 caracteres")
      .regex(/^[a-zA-Z0-9._-]+$/, "Solo letras, números, '.', '_' y '-' (sin espacios)")
      .describe("Nombre del repositorio, sin espacios (letras, números, '.', '_' y '-')"),
    private: z
      .boolean({ error: "private debe ser true o false" })
      .default(true)
      .describe(
        "Si el repositorio es privado (por defecto true). Usar false solo si el usuario pide explícitamente que sea público."
      ),
    description: z
      .string({ error: "La descripción debe ser texto" })
      .max(200, "La descripción no puede superar los 200 caracteres")
      .optional() // si no es necesario que lo tenga
      .describe("Breve descripción del repositorio"),
  })
  
  export const CreateRepositoryOutputSchema = z.object({
  name: z.string().describe("Nombre del repositorio creado"),
  url: z.url().describe("URL del repositorio en GitHub"),
  private: z.boolean().describe("Si el repositorio quedó privado"),
});

export type CreateRepositoryInput = z.infer<typeof CreateRepositoryInputSchema>;
export type CreateRepositoryOutput = z.infer<typeof CreateRepositoryOutputSchema>;