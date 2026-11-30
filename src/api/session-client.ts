import { ApiError } from "./api-error";
import type { AuthToken } from "./auth-contracts";

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  auth?: boolean;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};
type Session = { token: string | null; sessionVersion: number; merchantId: string | null };
type Dependencies = {
  baseUrl: string;
  timeoutMs: number;
  fetch: typeof fetch;
  getSession: () => Session;
  rotate: (payload: AuthToken, version: number, token: string) => Promise<boolean>;
  logout: () => void;
  network: (online: boolean) => void;
};

export function retryAfterMs(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  const delay = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - now;
  return Number.isFinite(delay) ? Math.max(0, delay) : undefined;
}

export function createSessionClient(deps: Dependencies) {
  let refreshFlight: { version: number; promise: Promise<string> } | null = null;
  const cooldowns = new Map<string, number>();
  const sameSession = (version: number) => deps.getSession().sessionVersion === version;
  const cancelled = () =>
    new ApiError({ status: 0, code: "SESSION_CHANGED", message: "Session changed" });

  async function send(path: string, opts: RequestOptions, token: string | null): Promise<unknown> {
    const cooldownKey = `${opts.method ?? "GET"}:${path}`;
    const until = cooldowns.get(cooldownKey) ?? 0;
    if (until > Date.now())
      throw new ApiError({
        status: 429,
        message: "Too many requests",
        retryAfterMs: until - Date.now(),
      });
    const url = new URL(`${deps.baseUrl}${path}`);
    for (const [key, value] of Object.entries(opts.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
    const headers: Record<string, string> = { ...opts.headers, Accept: "application/json" };
    const form = typeof FormData !== "undefined" && opts.body instanceof FormData;
    if (opts.body !== undefined && !form) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const controller = new AbortController();
    const abort = () => controller.abort();
    opts.signal?.addEventListener("abort", abort, { once: true });
    if (opts.signal?.aborted) controller.abort();
    const timeout = setTimeout(() => controller.abort(), deps.timeoutMs);
    try {
      const response = await deps.fetch(url.toString(), {
        method: opts.method ?? "GET",
        headers,
        body:
          opts.body === undefined
            ? undefined
            : form
              ? (opts.body as FormData)
              : JSON.stringify(opts.body),
        signal: controller.signal,
      });
      const json = await response.json().catch(() => null);
      deps.network(true);
      if (!response.ok) {
        const delay = retryAfterMs(response.headers.get("Retry-After"));
        if (response.status === 429 && delay !== undefined)
          cooldowns.set(cooldownKey, Date.now() + delay);
        throw new ApiError({
          status: response.status,
          message: json?.message ?? `Request failed (${response.status})`,
          code: json?.error_code,
          errors: json?.errors,
          retryAfterMs: delay,
        });
      }
      return json;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (opts.signal?.aborted)
        throw new ApiError({ status: 0, code: "REQUEST_CANCELLED", message: "Request cancelled" });
      deps.network(false);
      throw new ApiError({
        status: 0,
        code: (error as Error)?.name === "AbortError" ? "NETWORK_TIMEOUT" : "NETWORK_ERROR",
        message: "Network request failed",
      });
    } finally {
      clearTimeout(timeout);
      opts.signal?.removeEventListener("abort", abort);
    }
  }

  function refresh(): Promise<string> {
    const { token, sessionVersion: version } = deps.getSession();
    if (!token) return Promise.reject(cancelled());
    if (refreshFlight?.version === version) return refreshFlight.promise;
    const promise = (async () => {
      try {
        const result = (await send("/refresh", { method: "POST" }, token)) as { data: AuthToken };
        if (!sameSession(version)) throw cancelled();
        if (!result?.data?.access_token || !Number.isFinite(result.data.expires_in)) {
          throw new ApiError({ status: 502, message: "Invalid refresh response" });
        }
        if (!(await deps.rotate(result.data, version, token))) throw cancelled();
        return result.data.access_token;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 && sameSession(version))
          deps.logout();
        throw error;
      }
    })();
    refreshFlight = { version, promise };
    void promise
      .finally(() => {
        if (refreshFlight?.promise === promise) refreshFlight = null;
      })
      .catch(() => undefined);
    return promise;
  }

  async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const initial = { ...deps.getSession() };
    const protectedRequest = opts.auth !== false;
    if (protectedRequest && !initial.token) throw cancelled();
    // New requests wait for rotation to be durably stored before using its replacement.
    if (protectedRequest && refreshFlight?.version === initial.sessionVersion)
      await refreshFlight.promise;
    const token = protectedRequest ? deps.getSession().token : null;
    const checkScope = () => {
      if (
        protectedRequest &&
        (!sameSession(initial.sessionVersion) ||
          deps.getSession().merchantId !== initial.merchantId)
      )
        throw cancelled();
    };
    checkScope();
    try {
      const result = await send(path, opts, token);
      checkScope();
      return result as T;
    } catch (error) {
      checkScope();
      if (!(error instanceof ApiError) || error.status !== 401 || !protectedRequest) throw error;
      // A late 401 for an already-rotated bearer uses the replacement without rotating again.
      if (refreshFlight?.version === initial.sessionVersion) await refreshFlight.promise;
      else if (deps.getSession().token === token) await refresh();
      checkScope();
      const result = await send(path, opts, deps.getSession().token);
      checkScope();
      return result as T;
    }
  }
  return { request, refresh };
}
