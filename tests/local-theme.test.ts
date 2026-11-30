import { describe, expect, it } from "vitest";
import { resolveLocalTheme } from "../src/local-theme";
import type { LocalReference } from "../src/local-reference";
const hero: LocalReference = {
  blob: new Blob(),
  name: "hero",
  source: "original source",
  scope: "local-research",
  importedAt: "2026-11-30",
  scenes: ["basket", "preparing"],
};
describe("本机独立场景与旧设置兼容", () => {
  it("独立场景优先于首页复用，移除后回退且不影响其他场景", () => {
    const scene = { ...hero, name: "basket" };
    const result = resolveLocalTheme(
      {},
      hero,
      "blob:hero",
      { basket: scene },
      { basket: "blob:basket" },
    );
    expect(result.empty?.src).toBe("blob:basket");
    expect(result.preparing?.src).toBe("blob:hero");
    expect(result.hero?.source).toBe(hero.source);
    expect(resolveLocalTheme({}, hero, "blob:hero", {}, {}).empty?.src).toBe(
      "blob:hero",
    );
  });
  it("只设置订单完成也可独立显示，不要求先导入首页；不把完成图放到成功提示", () => {
    const result = resolveLocalTheme(
      {},
      null,
      "",
      { completed: hero },
      { completed: "blob:done" },
    );
    expect(result.completed?.src).toBe("blob:done");
    expect(result.hero).toBeUndefined();
    expect(result.success).toBeUndefined();
  });
});
