// A timed-out submit remains uncertain and must retain its idempotency key.
export async function boundedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 20_000,
): Promise<Response> {
  const controller = new AbortController();
  const abort = () => controller.abort(init.signal?.reason);
  const timer = setTimeout(
    () =>
      controller.abort(
        new DOMException("请求超时，请重试核对原请求。", "TimeoutError"),
      ),
    timeoutMs,
  );
  init.signal?.addEventListener("abort", abort, { once: true });
  if (init.signal?.aborted) abort();
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", abort);
  }
}
