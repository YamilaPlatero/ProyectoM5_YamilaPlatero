import { z } from "zod";
import { createRepositoryHandler } from "../handlers/create-repository.handler.js";
import {
  CreateRepositoryInputSchema,
  CreateRepositoryOutputSchema,
} from "../schemas/create-repository.schema.js";
import { error, ok } from "../utils/error.js";

export async function createRepository(rawInput: unknown) {
  // 1. Validar el input
  const input = CreateRepositoryInputSchema.safeParse(rawInput);
  if (!input.success) {
    return error(
      "INVALID_INPUT",
      "El input no cumple con el contrato de validación",
      z.flattenError(input.error).fieldErrors
    );
  }

  // 2. Ejecutar el handler (espera a GitHub)
  const result = await createRepositoryHandler(input.data);
  if (!result.ok) return result; // error ya traducido por githubRequest

  // 3. Validar el output
  const output = CreateRepositoryOutputSchema.safeParse(result.data);
  if (!output.success) {
    return error(
      "INVALID_OUTPUT",
      "El output no cumple con el contrato de validación",
      z.flattenError(output.error).fieldErrors
    );
  }

  return ok(output.data);
}

export const createRepositoryRegistro = {
  name: "Crear-Repositorio",
  description:
    "Crea un repositorio nuevo y vacío en la cuenta personal de GitHub del usuario autenticado. " +
    "Usar solo cuando el usuario pida explícitamente crear un repo nuevo, por ejemplo: 'creá un repo llamado mi-proyecto'. " +
    "NO sirve para borrar ni modificar repositorios, ni para crearlos dentro de una organización, ni para agregar archivos (para eso está Crear-Commit). " +
    "Entrada: name (obligatorio, de 2 a 100 caracteres, solo letras, números, '.', '_' y '-', sin espacios), " +
    "private (opcional, por defecto true; usar false solo si el usuario pide que sea público) y description (opcional, hasta 200 caracteres). " +
    "Falla si ya existe un repo con ese nombre en la cuenta. " +
    "Salida: name, url y private del repositorio creado. " +
    "El repo se crea sin archivos: para hacer un commit sobre él hace falta que tenga un primer commit, por ejemplo un README creado desde GitHub.", inputSchema: CreateRepositoryInputSchema.shape,
  outputSchema: CreateRepositoryOutputSchema.shape,
};