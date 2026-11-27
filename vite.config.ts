import { defineConfig, loadEnv, type Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";
import { readBackendConfiguration } from "./src/configuration.ts";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
function researchTheme(enabled: boolean): Plugin {
  const assets: Record<
    string,
    {
      src: string;
      alt: string;
      credit: string;
      source: string;
      scope: "local-research";
    }
  > = {};
  const files = new Map<string, string>();
  const root = path.resolve("twinkle-reference-library");
  const selection = path.join(root, "selected/local-theme.json");
  if (enabled && fs.existsSync(selection)) {
    const data: Record<string, unknown> = JSON.parse(
      fs.readFileSync(selection, "utf8"),
    );
    for (const role of [
      "hero",
      "empty",
      "search",
      "waiting",
      "preparing",
      "completed",
      "success",
    ]) {
      const raw = data[role];
      if (!raw || typeof raw !== "object") continue;
      const entry = raw as Record<string, unknown>;
      if (
        typeof entry.localPath !== "string" ||
        !/^research-originals\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(
          entry.localPath,
        ) ||
        entry.scope !== "local-research"
      )
        continue;
      const absolute = path.resolve(root, entry.localPath);
      if (!absolute.startsWith(root + path.sep) || !fs.existsSync(absolute))
        continue;
      const token = path.basename(absolute);
      files.set("/__local_research/" + token, absolute);
      assets[role] = {
        src: "/__local_research/" + token,
        alt: String(entry.alt ?? "星星人本机研究参考"),
        credit: String(entry.credit ?? "版权归原权利人"),
        source: String(entry.source ?? ""),
        scope: "local-research",
      };
    }
  }
  return {
    name: "local-research-theme",
    resolveId(id) {
      if (id === "virtual:local-research-theme")
        return "\0local-research-theme";
    },
    load(id) {
      if (id === "\0local-research-theme")
        return `export default ${JSON.stringify(assets)};`;
    },
    configureServer(server) {
      if (!enabled) return;
      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
        if (!pathname.startsWith("/__local_research/")) return next();
        const file = files.get(pathname);
        if (
          req.method !== "GET" ||
          !file ||
          req.headers["sec-fetch-site"] === "cross-site"
        ) {
          res.statusCode = 404;
          res.end();
          return;
        }
        const mime: Record<string, string> = {
          ".jpg": "image/jpeg",
          ".png": "image/png",
          ".webp": "image/webp",
          ".avif": "image/avif",
        };
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Type", mime[path.extname(file)]);
        fs.createReadStream(file)
          .on("error", () => res.destroy())
          .pipe(res);
      });
    },
  };
}
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (
    Object.keys(env).some((name) =>
      /VITE_.*(SECRET|SERVICE_ROLE|PASSWORD|TOKEN)/i.test(name),
    )
  )
    throw new Error(
      "检测到可能的敏感 VITE 环境变量，已停止启动/构建。服务端凭据不能进入浏览器。",
    );
  const keys = [
    env.VITE_SUPABASE_PUBLISHABLE_KEY,
    env.VITE_SUPABASE_ANON_KEY,
  ].filter(Boolean);
  for (const key of keys.length ? keys : [""]) {
    const config = readBackendConfiguration(env.VITE_SUPABASE_URL, key);
    if (config.error)
      throw new Error(`云端配置错误，已停止启动/构建：${config.error}`);
  }
  return {
    plugins: [
      react(),
      tailwind(),
      researchTheme(command === "serve" && mode === "visual-review"),
    ],
    server: { host: "127.0.0.1" },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "supabase", test: /node_modules[\\/]@supabase[\\/]/ },
              {
                name: "react",
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
            ],
          },
        },
      },
    },
  };
});
