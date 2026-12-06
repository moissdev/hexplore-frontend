import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, getMap, getParameters, getRun, isAbortError } from "@/lib/api";

import parametersFixture from "./fixtures/parameters.json";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockFetch(impl: (url: string) => Promise<Response>) {
  const fn = vi.fn((input: RequestInfo | URL) => impl(String(input)));
  vi.stubGlobal("fetch", fn);
  return fn;
}

async function catchError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client", () => {
  it("requests /api/parameters and returns the body", async () => {
    const fetchMock = mockFetch(async () => jsonResponse(parametersFixture));
    const result = await getParameters();
    expect(fetchMock).toHaveBeenCalledWith("/api/parameters", expect.any(Object));
    expect(result.engine_version).toBe("1.0.0");
    expect(result.visible.price_mxn_kg).toBe(50);
  });

  it("builds the map URL with seed and engine version", async () => {
    const fetchMock = mockFetch(async () => jsonResponse({}));
    await getMap(4821, "1.0.0");
    await getMap(0);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/map?seed=4821&v=1.0.0");
    expect(fetchMock.mock.calls[1][0]).toBe("/api/map?seed=0");
  });

  it("maps 422 to a validation error with FastAPI's message", async () => {
    mockFetch(async () =>
      jsonResponse(
        {
          detail: [
            {
              type: "greater_than_equal",
              loc: ["query", "seed"],
              msg: "Input should be greater than or equal to 0",
            },
          ],
        },
        422,
      ),
    );
    const error = await catchError(getMap(-1));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: "validation", status: 422 });
    expect((error as ApiError).message).toMatch(/greater than or equal to 0/);
  });

  it("maps 500 with an error body to a server error with its code", async () => {
    mockFetch(async () =>
      jsonResponse({ error: { code: "MAP_GENERATION_FAILED", message: "No valid map" } }, 500),
    );
    const error = await catchError(getMap(7));
    expect(error).toMatchObject({
      kind: "server",
      status: 500,
      code: "MAP_GENERATION_FAILED",
      message: "No valid map",
    });
  });

  it("maps a non-JSON error page to a server error without code", async () => {
    mockFetch(async () => new Response("<html>Bad gateway</html>", { status: 502 }));
    const error = await catchError(getParameters());
    expect(error).toMatchObject({ kind: "server", status: 502, code: undefined });
  });

  it("maps a failed fetch to a network error", async () => {
    mockFetch(async () => {
      throw new TypeError("fetch failed");
    });
    const error = await catchError(getParameters());
    expect(error).toMatchObject({ kind: "network" });
  });

  it("maps a 200 response that is not JSON to invalid_response", async () => {
    mockFetch(async () => new Response("not json", { status: 200 }));
    const error = await catchError(getParameters());
    expect(error).toMatchObject({ kind: "invalid_response" });
  });

  it("lets aborted requests through as AbortError", async () => {
    mockFetch(async () => {
      throw new DOMException("The operation was aborted.", "AbortError");
    });
    const controller = new AbortController();
    controller.abort();
    const error = await catchError(getMap(1, "1.0.0", controller.signal));
    expect(error).not.toBeInstanceOf(ApiError);
    expect(isAbortError(error)).toBe(true);
  });
});

describe("getRun (D42)", () => {
  /** fetch that only settles when its signal aborts, like a slow /api/run. */
  function hangingFetch() {
    const fn = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    vi.stubGlobal("fetch", fn);
    return fn;
  }

  it("builds the run URL with seed and engine version", async () => {
    const fetchMock = mockFetch(async () => jsonResponse({}));
    await getRun(4821, "1.0.0");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/run?seed=4821&v=1.0.0");
  });

  it("fails with kind timeout when the client limit expires", async () => {
    hangingFetch();
    const error = await catchError(getRun(4821, "1.0.0", undefined, 20));
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: "timeout" });
  });

  it("rejects with AbortError when the user cancels", async () => {
    hangingFetch();
    const controller = new AbortController();
    const pending = getRun(4821, "1.0.0", controller.signal, 5_000);
    controller.abort();
    const error = await catchError(pending);
    expect(isAbortError(error)).toBe(true);
  });
});
