/**
 * Resolves the backend base URL used by the /api rewrites (02-tecnico.md §2, §11; D29).
 *
 * - On Vercel (VERCEL=1) BACKEND_URL is required: a missing value fails the build
 *   instead of silently proxying every request to localhost.
 * - Elsewhere (local development, tests) it falls back to the local FastAPI server.
 */
export const DEFAULT_BACKEND_URL = "http://localhost:8000";

type Env = Readonly<Record<string, string | undefined>>;

export function resolveBackendUrl(env: Env): string {
  const raw = env.BACKEND_URL?.trim();

  if (!raw) {
    if (env.VERCEL === "1") {
      throw new Error(
        "BACKEND_URL is not set. Define it in the Vercel project settings " +
          "(Production and Preview), e.g. https://hexplore-backend.vercel.app",
      );
    }
    return DEFAULT_BACKEND_URL;
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`BACKEND_URL is not a valid URL: "${raw}"`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`BACKEND_URL must use http or https: "${raw}"`);
  }

  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}
