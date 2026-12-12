import { z } from "zod";
import { listRepositoriesHandler } from "../handlers/list-repositories.handler.js";
import {
    ListRepositoriesInputSchema,
    ListRepositoriesOutputSchema,
} from "../schemas/list-repositories.schema.js";
import { error, ok } from "../utils/error.js";

export async function listRepositories(rawInput: unknown) {
    // 1. Validar el input
    const input = ListRepositoriesInputSchema.safeParse(rawInput);
    if (!input.success) {
        return error(
            "INVALID_INPUT",
            "El input no cumple con el contrato de validación",
            z.flattenError(input.error).fieldErrors
        );
    }

    // 2. Ejecutar el handler (espera a GitHub)
    const result = await listRepositoriesHandler(input.data);
    if (!result.ok) return result; // error ya traducido por githubRequest

    // 3. Validar el output
    const output = ListRepositoriesOutputSchema.safeParse(result.data);
    if (!output.success) {
        return error(
            "INVALID_OUTPUT",
            "El output no cumple con el contrato de validación",
            z.flattenError(output.error).fieldErrors
        );
    }

    return ok(output.data);
}

export const listRepositoriesRegistro = {
    name: "list_repositories",
    description:
        "Lista los repositorios propios de la cuenta de GitHub del usuario autenticado, ordenados del más recientemente actualizado al más antiguo. Es una tool de solo lectura: no crea ni modifica nada. " +
        "Usar cuando el usuario pida ver, listar o revisar sus repositorios, por ejemplo: 'mostrame mis repos privados'. " +
        "NO sirve para crear repositorios (para eso está create_repository), ni para listar los de otro usuario, ni los de organizaciones, ni aquellos donde el usuario solo es colaborador. Tampoco devuelve archivos, issues ni commits. " +
        "Entrada, todo opcional: visibility ('all', 'public' o 'private'; por defecto 'all'), limit (entero de 1 a 50; por defecto 10) y page (entero desde 1; por defecto 1). " +
        "Falla si el token es inválido o no tiene permiso sobre repositorios. " +
        "Salida: page, total (cantidad devuelta en esta página), hasMore (true si puede haber más en la página siguiente) y repositories, una lista donde cada repo trae nombre, visibilidad ('publico' o 'privado'), descripcion (puede ser null), url y ultimaActualizacion (AAAA-MM-DD, puede ser null). " +
        "Si hasMore es true, avisarle al usuario que hay más y, si lo pide, volver a llamar con page + 1 y el mismo limit.",
    inputSchema: ListRepositoriesInputSchema.shape,
    outputSchema: ListRepositoriesOutputSchema.shape,
};