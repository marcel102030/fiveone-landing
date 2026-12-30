import { describe, expect, it } from "vitest";
import { onRequest } from "./_middleware";

const get = (path: string, contentType: string) =>
  onRequest({
    request: new Request(`https://fiveonemovement.com${path}`),
    env: {} as never,
    next: async () =>
      new Response("x", {
        headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" },
      }),
  });

describe("arquivos em /assets/", () => {
  it("devolve 404 sem cache quando a Pages responde com o index.html", async () => {
    const r = await get("/assets/index-novo.js", "text/html; charset=utf-8");
    expect(r.status).toBe(404);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
  });

  it("deixa passar o arquivo de verdade, com o cache longo", async () => {
    const r = await get("/assets/index-novo.js", "application/javascript");
    expect(r.status).toBe(200);
    expect(r.headers.get("Cache-Control")).toContain("immutable");
  });
});
