import { describe, it, expect } from "vitest";
import { readBackendConfiguration } from "../src/configuration";
const jwt = (role: string) =>
  "header." + btoa(JSON.stringify({ role })) + ".signature";
describe("浏览器公开配置边界", () => {
  it("未配置保留本机演示；半配置明确报错", () => {
    expect(readBackendConfiguration().error).toBe("");
    expect(
      readBackendConfiguration("https://example.supabase.co", "").error,
    ).not.toBe("");
  });
  it("接受 publishable 和旧 anon，拒绝高权限 key，错误不回显密钥", () => {
    expect(
      readBackendConfiguration(
        "https://example.supabase.co",
        "sb_publishable_example",
      ).error,
    ).toBe("");
    expect(
      readBackendConfiguration("https://example.supabase.co", jwt("anon"))
        .error,
    ).toBe("");
    for (const key of ["sb_secret_private", jwt("service_role")]) {
      const result = readBackendConfiguration(
        "https://example.supabase.co",
        key,
      );
      expect(result.error).not.toBe("");
      expect(result.key).toBe("");
      expect(result.error).not.toContain(key);
    }
  });
  it("拒绝带凭据、参数、路径及不安全协议的 URL", () => {
    for (const url of [
      "http://example.test",
      "https://user:password@example.test",
      "https://example.test/?key=secret",
      "https://example.test/rest/v1",
    ])
      expect(
        readBackendConfiguration(url, "sb_publishable_example").error,
      ).not.toBe("");
  });
});
