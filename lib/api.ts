/**
 * Client for the backend API (docs/02-tecnico.md §6). Requests go to the same origin
 * and Next.js rewrites /api/* to BACKEND_URL (§2).
 */
import type { MapResponse, ParametersResponse } from "./types";

export type ApiErrorKind =
  /** 422: the backend rejected the request parameters. */
  | "validation"
  /** 5xx or an unexpected status. `code` holds the backend error code when present. */
  | "server"
  /** The request never reached the backend (offline, DNS, connection refused). */
  | "network"
  /** The backend answered 200 with a body that is not JSON. */
  | "invalid_response";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly code?: string;

  constructor(kind: ApiErrorKind, message: string, status?: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

/** True when the request was cancelled with an AbortSignal. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function errorFromResponse(status: number, body: unknown): ApiError {
  if (status === 422) {
    const detail = (body as { detail?: { msg?: unknown }[] } | undefined)?.detail;
    const message =
      Array.isArray(detail) && typeof detail[0]?.msg === "string"
        ? detail[0].msg
        : "Invalid request parameters";
    return new ApiError("validation", message, status);
  }
  const error = (body as { error?: { code?: unknown; message?: unknown } } | undefined)?.error;
  const code = typeof error?.code === "string" ? error.code : undefined;
  const message =
    typeof error?.message === "string" ? error.message : `Unexpected HTTP status ${status}`;
  return new ApiError("server", message, status, code);
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError("network", error instanceof Error ? error.message : "Network error");
  }

  if (!response.ok) {
    throw errorFromResponse(response.status, await readJson(response));
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError("invalid_response", "Response body is not valid JSON", response.status);
  }
}

/** Builds `/api/<path>?seed=…&v=…`; `v` only busts the CDN cache (D17). */
function withSeed(path: string, seed: number, engineVersion?: string): string {
  const params = new URLSearchParams({ seed: String(seed) });
  if (engineVersion) params.set("v", engineVersion);
  return `${path}?${params.toString()}`;
}

/** GET /api/parameters (§6.2). */
export function getParameters(signal?: AbortSignal): Promise<ParametersResponse> {
  return getJson<ParametersResponse>("/api/parameters", signal);
}

/** GET /api/map?seed=&v= (§6.3). */
export function getMap(
  seed: number,
  engineVersion?: string,
  signal?: AbortSignal,
): Promise<MapResponse> {
  return getJson<MapResponse>(withSeed("/api/map", seed, engineVersion), signal);
}
