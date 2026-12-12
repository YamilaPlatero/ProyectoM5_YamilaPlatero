import { z } from "zod";
import { createCommitHandler } from "../handlers/create-commit.handler.js";
import {
  CreateCommitInputSchema,
  CreateCommitOutputSchema,
} from "../schemas/create-commit.schema.js";
import { error, ok } from "../utils/error.js";

export async function createCommit(rawInput: unknown) {
  // 1. Validar el input
  const input = CreateCommitInputSchema.safeParse(rawInput);
  if (!input.success) {
    return error(
      "INVALID_INPUT",
      "El input no cumple con el contrato de validación",
      z.flattenError(input.error).fieldErrors
    );
  }

  // 2. Ejecutar el handler (espera a GitHub)
  const result = await createCommitHandler(input.data);
  if (!result.ok) return result; // error ya traducido por githubRequest

  // 3. Validar el output
  const output = CreateCommitOutputSchema.safeParse(result.data);
  if (!output.success) {
    return error(
      "INVALID_OUTPUT",
      "El output no cumple con el contrato de validación",
      z.flattenError(output.error).fieldErrors
    );
  }

  return ok(output.data);
}

export const createCommitRegistro = {
  name: "Crear-Commit",
  description:
    "Crea un commit en una rama existente de un repositorio de GitHub, agregando o modificando los archivos indicados. Escribe en el repositorio de verdad: la rama avanza al commit nuevo. " +
    "Usar solo cuando el usuario pida explícitamente hacer un commit o subir archivos, por ejemplo: 'subí un README a ana/mi-repo con el mensaje Agrega README'. " +
    "NO sirve para borrar archivos, crear ramas, abrir pull requests, hacer merge ni reescribir historia. Solo maneja archivos de texto. Los archivos que no se mencionan se conservan sin cambios. " +
    "Si un archivo ya existe en esa ruta, su contenido se reemplaza por completo, no se agrega al final. " +
    "Entrada: owner, repo, message y files (obligatorios) y branch (opcional; por defecto 'main'; tiene que existir). " +
    "message: de 1 a 72 caracteres, breve y enfocado en el cambio. " +
    "files: lista de 1 a 20 archivos, cada uno con path (ruta dentro del repo, sin '/' inicial ni '..', por ejemplo 'src/index.ts') y content (el texto completo del archivo). " +
    "Falla si el repositorio o la rama no existen, si el repositorio está vacío (necesita al menos un commit previo, por ejemplo un README creado desde GitHub) o si el token no tiene permiso de escritura sobre el repo. " +
    "Salida: sha (identificador del commit), url (enlace al commit en GitHub), message (el mensaje del commit) y filesChanged (cantidad de archivos incluidos). " +
    "Después de crearlo, mostrarle al usuario la url y la cantidad de archivos para que pueda verificarlo.",
  inputSchema: CreateCommitInputSchema.shape,
  outputSchema: CreateCommitOutputSchema.shape,
};