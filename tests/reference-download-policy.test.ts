import { describe, it, expect } from "vitest";
import {
  publicImageURL,
  acquisitionDecision,
} from "../scripts/reference-download-policy.mjs";
describe("研究下载：传输、来源条件与发布权分离", () => {
  it("允许公开图片的正常尺寸/格式查询参数", () => {
    expect(
      publicImageURL(
        "https://images.example.com/a.jpg?width=1200&format=webp",
      ).searchParams.get("width"),
    ).toBe("1200");
  });
  it("拒绝凭据、非HTTPS和本机地址", () => {
    for (const url of [
      "http://images.example.com/a",
      "https://user:pass@images.example.com/a",
      "https://127.0.0.1/a",
      "https://localhost/a",
    ])
      expect(() => publicImageURL(url)).toThrow();
  });
  it("缺少来源复核标为待复核，不能冒称下载失败；来源禁止仍生效", () => {
    expect(acquisitionDecision({})).toBe("needs-personal-use-review");
    expect(
      acquisitionDecision({
        sourceRestriction: "download-prohibited",
        personalUseCondition: {
          decision: "personal-download-permitted",
          evidence: "fixture",
        },
      }),
    ).toBe("source-prohibits-download");
    expect(
      acquisitionDecision({
        personalUseCondition: {
          decision: "personal-download-permitted",
          evidence: "fixture",
        },
      }),
    ).toBe("eligible");
  });
});
