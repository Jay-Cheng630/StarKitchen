import { createClient } from "@supabase/supabase-js";
import { readBackendConfiguration } from "./configuration";
import { boundedFetch } from "./network";
const { url, key, error } = readBackendConfiguration(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY,
);
export const configurationError = error;
export const supabase =
  url && key
    ? createClient(url, key, { global: { fetch: boundedFetch } })
    : null;
export function message(error: unknown): string {
  return error instanceof Error
    ? error.message
    : typeof error === "object" && error !== null && "message" in error
      ? String(error.message)
      : "暂时没有完成，请稍后重试。";
}
