// src/utils/github.ts
import { config } from "dotenv";
import { Octokit } from "@octokit/rest";
import { error, ok, type ToolResult } from "./error.js";

// ---------------------------------------------------------------
// 1. Conexión
// ---------------------------------------------------------------
config({ quiet: true }); // lee el .env sin imprimir nada

const token = process.env.GITHUB_TOKEN;

if (!token) {
  throw new Error("Falta GITHUB_TOKEN en el archivo .env");
}

export const octokit: Octokit = new Octokit({ auth: token });
// ---------------------------------------------------------------
// 2. Tipos y comprobaciones
// ---------------------------------------------------------------
type Headers = Record<string, string | number | undefined>;

// Forma mínima de un error de Octokit que nos interesa leer
type GithubErrorLike = {
  status: number;
  message?: string;
  response?: {
    headers?: Headers;
    data?: {
      message?: string;
      errors?: Array<{ field?: string; code?: string; message?: string }>;
    };
  };
};

function hasStatus(err: unknown): err is GithubErrorLike {
  return (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    typeof (err as { status: unknown }).status === "number"
  );
}

// ---------------------------------------------------------------
// 3. Traducción de errores a mensajes claros
// ---------------------------------------------------------------

// Cuántos minutos faltan para poder volver a intentar (o null si no se sabe)
function minutosParaRenovar(err: GithubErrorLike): number | null {
  const headers: Headers = err.response?.headers ?? {};
  const retryAfter = Number(headers["retry-after"]);
  const reset = Number(headers["x-ratelimit-reset"]);

  if (retryAfter > 0) return Math.max(1, Math.ceil(retryAfter / 60));
  if (reset > 0) return Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60000));
  return null;
}

function errorRateLimit(err: GithubErrorLike) {
  const minutos = minutosParaRenovar(err);
  return error(
    "UPSTREAM_ERROR",
    `Se alcanzó el límite de solicitudes de GitHub (${err.status}). ${
      minutos ? `Probá de nuevo en unos ${minutos} minutos.` : "Esperá un rato y volvé a intentar."
    }`,
    { status: err.status, motivo: "rate_limit" }
  );
}

// Traduce un error lanzado por Octokit a tu formato error(...)
export function fromGithubError(err: unknown, contexto: string) {
  if (hasStatus(err)) {
    switch (err.status) {
      case 400:
        return error(
          "INVALID_INPUT",
          `GitHub rechazó la solicitud por estar mal formada (${contexto}). Revisá que los datos enviados sean correctos.`,
          { status: 400, detalle: err.message }
        );

      case 401:
        return error(
          "UPSTREAM_ERROR",
          "GitHub no reconoce el token (401). Revisá que GITHUB_TOKEN esté en el archivo .env, que no tenga espacios ni comillas de más y que no haya vencido. Si venció, generá uno nuevo en GitHub.",
          { status: 401 }
        );

      case 403: {
        const headers: Headers = err.response?.headers ?? {};
        const sinCupo = String(headers["x-ratelimit-remaining"]) === "0";
        const tieneRetryAfter = Number(headers["retry-after"]) > 0;

        if (sinCupo || tieneRetryAfter) return errorRateLimit(err);

        return error(
          "UPSTREAM_ERROR",
          `El token no tiene permisos para esta acción (403, ${contexto}). Revisá en GitHub que el token tenga permiso sobre repositorios (scope "repo" en un token clásico) y que tenga acceso a este repositorio.`,
          { status: 403, motivo: "permisos" }
        );
      }

      case 404:
        return error(
          "RESOURCE_UNAVAILABLE",
          `No se encontró lo que se buscaba (404, ${contexto}). Revisá que el usuario y el repositorio estén bien escritos. Si el repositorio es privado, confirmá que el token tenga acceso a él.`,
          { status: 404 }
        );

      case 422: {
        const detalles = err.response?.data?.errors
          ?.map((e) => e.message ?? `${e.field ?? "campo"}: ${e.code ?? "inválido"}`)
          .join("; ");
        return error(
          "BUSINESS_RULE",
          `GitHub no pudo procesar los datos (422, ${contexto}). ${
            detalles ? `Motivo: ${detalles}. ` : ""
          }Corregí el dato indicado y volvé a intentar.`,
          { status: 422, errores: err.response?.data?.errors }
        );
      }

      case 429:
        return errorRateLimit(err);
    }

    if (err.status >= 500) {
      return error(
        "UPSTREAM_ERROR",
        `GitHub tuvo un problema de su lado (${err.status}, ${contexto}). No es un error tuyo: esperá unos minutos y volvé a intentar.`,
        { status: err.status }
      );
    }
  }

  const detalle = err instanceof Error ? err.message : String(err);
  return error("UPSTREAM_ERROR", `Error inesperado de GitHub (${contexto}): ${detalle}`);
}

// ---------------------------------------------------------------
// 4. Reintentos con espera (rate limit y fallos del servidor)
// ---------------------------------------------------------------
const MAX_REINTENTOS = 3;
const ESPERA_MAXIMA_MS = 30_000; // si hay que esperar más que esto, no reintentamos

const dormir = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Devuelve cuántos ms esperar antes de reintentar, o null si NO conviene reintentar
function esperaParaReintentar(err: GithubErrorLike, intento: number): number | null {
  const headers: Headers = err.response?.headers ?? {};
  const retryAfter = Number(headers["retry-after"]);
  const reset = Number(headers["x-ratelimit-reset"]);
  const sinCupo = String(headers["x-ratelimit-remaining"]) === "0";

  const esLimite = err.status === 429 || (err.status === 403 && (sinCupo || retryAfter > 0));
  const esFalloDelServidor = err.status >= 500;
  if (!esLimite && !esFalloDelServidor) return null; // 400, 401, 404, 422: reintentar no lo arregla

  let espera: number;
  if (retryAfter > 0) {
    espera = retryAfter * 1000; // GitHub dice cuánto esperar
  } else if (sinCupo && reset > 0) {
    espera = reset * 1000 - Date.now() + 1000; // hasta que se renueve el cupo
  } else {
    espera = 1000 * 2 ** intento; // 1s, 2s, 4s (backoff exponencial)
  }

  return espera > ESPERA_MAXIMA_MS ? null : Math.max(espera, 0);
}

// Ejecuta una llamada a GitHub con reintentos y devuelve ok(...) o error(...)
export async function githubRequest<T>(
  fn: () => Promise<T>,
  contexto: string
): Promise<ToolResult<T>> {
  for (let intento = 0; ; intento++) {
    try {
      return ok(await fn());
    } catch (err) {
      const espera = hasStatus(err) ? esperaParaReintentar(err, intento) : null;

      if (espera === null || intento >= MAX_REINTENTOS) {
        return fromGithubError(err, contexto);
      }
      await dormir(espera);
    }
  }
}