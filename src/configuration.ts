export function readBackendConfiguration(
  urlValue: string = "",
  keyValue: string = "",
) {
  const url = urlValue.trim(),
    key = keyValue.trim();
  if (!url && !key) return { url: "", key: "", error: "" };
  try {
    if (!url || !key)
      throw new Error("请同时填写 Supabase 项目 URL 和浏览器公开 key。");
    const parsed = new URL(url);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      !["", "/"].includes(parsed.pathname)
    )
      throw new Error("项目 URL 应为不含密码、路径或参数的 HTTPS 地址。");
    if (key.startsWith("sb_secret_"))
      throw new Error(
        "这是服务端 secret key，禁止放入浏览器。请换成 publishable key，并在控制台轮换误用的密钥。",
      );
    if (!key.startsWith("sb_publishable_")) {
      let role = "";
      try {
        const payload = key.split(".")[1];
        role = JSON.parse(
          atob(payload.replaceAll("-", "+").replaceAll("_", "/")),
        ).role;
      } catch {
        /* Invalid keys are never echoed. */
      }
      if (role === "service_role")
        throw new Error(
          "service_role 不能用于前端，请换成 publishable 或 anon key。",
        );
      if (role !== "anon")
        throw new Error(
          "请使用 sb_publishable_ 开头的公开 key，或旧版 anon key。",
        );
    }
    return { url: parsed.origin, key, error: "" };
  } catch (error) {
    return {
      url: "",
      key: "",
      error: error instanceof Error ? error.message : "云端配置无效。",
    };
  }
}
