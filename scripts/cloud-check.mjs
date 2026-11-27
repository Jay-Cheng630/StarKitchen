// Read-only public configuration probes. Never log keys, user data or orders.
import fs from "node:fs";
import { loadEnv } from "vite";
import { readBackendConfiguration } from "../src/configuration.ts";
const env = loadEnv("development", process.cwd(), "VITE_");
const config = readBackendConfiguration(
  env.VITE_SUPABASE_URL,
  env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY,
);
if (config.error || !config.url)
  throw new Error(config.error || "尚未填写本机公开配置。");
const report = {
  checkedAt: new Date().toISOString(),
  configured: true,
  auth: null,
  tables: [],
  cloudFlowVerified: false,
};
try {
  const response = await fetch(config.url + "/auth/v1/settings", {
    headers: { apikey: config.key },
    signal: AbortSignal.timeout(15000),
  });
  const json = await response.json();
  report.auth = {
    status: response.status,
    publicSignupDisabled: json.disable_signup === true,
    anonymousSignInEnabled: json.external?.anonymous_users === true,
  };
} catch (error) {
  report.auth = { status: "unreachable", reason: error.name };
}
for (const table of [
  "categories",
  "dishes",
  "orders",
  "order_items",
  "favorites",
  "kitchen_admins",
  "kitchen_members",
]) {
  try {
    const response = await fetch(
      config.url + `/rest/v1/${table}?select=*&limit=0`,
      { headers: { apikey: config.key }, signal: AbortSignal.timeout(15000) },
    );
    const data = await response.json();
    report.tables.push({
      table,
      status: response.status,
      code: Array.isArray(data)
        ? "no-rows-requested"
        : (data.code ?? "unknown"),
    });
  } catch (error) {
    report.tables.push({ table, status: "unreachable", reason: error.name });
  }
}
fs.mkdirSync("artifacts/v3.1", { recursive: true });
fs.writeFileSync(
  "artifacts/v3.1/cloud-preflight.json",
  JSON.stringify(report, null, 2),
);
console.log(report);
