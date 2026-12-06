import { describe, expect, it } from "vitest";

import { DEFAULT_BACKEND_URL, resolveBackendUrl } from "@/lib/backend-url";

describe("resolveBackendUrl (D29)", () => {
  it("falls back to the local backend outside Vercel", () => {
    expect(resolveBackendUrl({})).toBe(DEFAULT_BACKEND_URL);
    expect(resolveBackendUrl({ BACKEND_URL: "  " })).toBe("http://localhost:8000");
  });

  it("fails on Vercel when BACKEND_URL is missing", () => {
    expect(() => resolveBackendUrl({ VERCEL: "1" })).toThrow(/BACKEND_URL is not set/);
  });

  it("uses BACKEND_URL without trailing slashes", () => {
    expect(
      resolveBackendUrl({ VERCEL: "1", BACKEND_URL: "https://hexplore-backend.vercel.app/" }),
    ).toBe("https://hexplore-backend.vercel.app");
    expect(resolveBackendUrl({ BACKEND_URL: "http://127.0.0.1:8000" })).toBe(
      "http://127.0.0.1:8000",
    );
  });

  it("rejects invalid URLs and non-HTTP protocols", () => {
    expect(() => resolveBackendUrl({ BACKEND_URL: "hexplore-backend" })).toThrow(/valid URL/);
    expect(() => resolveBackendUrl({ BACKEND_URL: "ftp://example.com" })).toThrow(/http/);
  });
});
