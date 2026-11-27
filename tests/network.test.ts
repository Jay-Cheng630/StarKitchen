import { afterEach, describe, it, expect, vi } from "vitest";
import { boundedFetch } from "../src/network";
afterEach(() => vi.unstubAllGlobals());
describe("网络请求边界", () => {
  it("停滞请求到期中断，保留不确定结果供幂等重试", async () => {
    vi.stubGlobal(
      "fetch",
      (_input: RequestInfo | URL, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        }),
    );
    await expect(
      boundedFetch("https://example.test", {}, 5),
    ).rejects.toMatchObject({ name: "TimeoutError" });
  });
  it("调用者取消同样传递，普通响应不被改写", async () => {
    const abort = new AbortController();
    abort.abort(new DOMException("cancelled", "AbortError"));
    vi.stubGlobal("fetch", (_input: RequestInfo | URL, init: RequestInit) =>
      init.signal?.aborted
        ? Promise.reject(init.signal.reason)
        : Promise.resolve(new Response("ok")),
    );
    await expect(
      boundedFetch("https://example.test", { signal: abort.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(await (await boundedFetch("https://example.test")).text()).toBe(
      "ok",
    );
  });
});
