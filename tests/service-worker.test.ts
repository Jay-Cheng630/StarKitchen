import { describe, it, expect } from "vitest";
import fs from "node:fs";
import vm from "node:vm";
function worker() {
  const listeners = new Map<string, (e: unknown) => void>();
  const hits: string[] = [];
  const cache = {
    match: async (req: Request | string) => {
      hits.push(typeof req === "string" ? req : req.url);
      return new Response("cached shell");
    },
    put: async () => {},
    addAll: async () => {},
  };
  vm.runInNewContext(
    fs
      .readFileSync("public/sw.js", "utf8")
      .replace(
        "const BUILD_ASSETS = [];",
        'const BUILD_ASSETS = ["/assets/app.js"];',
      ),
    {
      URL,
      self: {
        location: { origin: "https://kitchen.test" },
        addEventListener: (type: string, fn: (e: unknown) => void) =>
          listeners.set(type, fn),
      },
      caches: { open: async () => cache },
      fetch: async () => {
        throw new Error("offline");
      },
    },
  );
  return { listeners, hits };
}
describe("PWA 缓存隐私边界", () => {
  it("不拦截 Supabase、私有 API、订单、认证或 POST", () => {
    const w = worker();
    let responses = 0;
    for (const [url, method] of [
      ["https://project.supabase.co/rest/v1/orders", "GET"],
      ["https://kitchen.test/api/orders", "GET"],
      ["https://kitchen.test/auth/callback", "GET"],
      ["https://kitchen.test/assets/unknown.js", "GET"],
      ["https://kitchen.test/", "POST"],
    ])
      w.listeners.get("fetch")?.({
        request: { url, method, mode: "cors" },
        respondWith: () => responses++,
      });
    expect(responses).toBe(0);
    expect(w.hits).toEqual([]);
  });
  it("已声明的静态脚本在断网时返回缓存", async () => {
    const w = worker();
    let response: Promise<Response> | null = null;
    w.listeners.get("fetch")?.({
      request: new Request("https://kitchen.test/assets/app.js"),
      respondWith: (value: Promise<Response>) => {
        response = value;
      },
    });
    expect(response).not.toBeNull();
    expect(await (await response!).text()).toBe("cached shell");
  });
  it("导航失败可返回应用壳，未触发后台订单提交", async () => {
    const w = worker();
    let response: Promise<Response> | null = null;
    w.listeners.get("fetch")?.({
      request: {
        url: "https://kitchen.test/",
        method: "GET",
        mode: "navigate",
      },
      respondWith: (value: Promise<Response>) => {
        response = value;
      },
    });
    expect(await (await response!).text()).toBe("cached shell");
    expect(w.hits).toEqual(["/"]);
  });
});
