import { expect, test } from "bun:test";
import { createSessionClient, retryAfterMs } from "../src/api/session-client";
import type { AuthToken } from "../src/api/auth-contracts";

const payload = { access_token: "replacement", expires_in: 3600 } as AuthToken;
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function harness(handler: (path: string, init: RequestInit) => Promise<Response> | Response) {
  let state = {
    token: "original" as string | null,
    sessionVersion: 1,
    merchantId: "merchant" as string | null,
  };
  let logouts = 0;
  let rotations = 0;
  const client = createSessionClient({
    baseUrl: "https://merchant.example/api/v0/merchant",
    timeoutMs: 100,
    fetch: ((url: string, init: RequestInit) =>
      handler(new URL(url).pathname.split("/merchant")[1], init)) as typeof fetch,
    getSession: () => state,
    rotate: async (data, version, token) => {
      if (state.sessionVersion !== version || state.token !== token) return false;
      rotations++;
      state.token = data.access_token;
      return true;
    },
    logout: () => {
      logouts++;
      state = { ...state, token: null, sessionVersion: state.sessionVersion + 1 };
    },
    network: () => undefined,
  });
  return {
    ...client,
    get state() {
      return state;
    },
    get logouts() {
      return logouts;
    },
    get rotations() {
      return rotations;
    },
  };
}
const response = (status: number, body: unknown = {}, headers?: HeadersInit) =>
  new Response(JSON.stringify(body), { status, headers });
const tokenOf = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;

test("simultaneous explicit 401s share one bearer refresh and retry writes once", async () => {
  let refreshes = 0;
  const calls: string[] = [];
  const gate = deferred<Response>();
  const h = harness((path, init) => {
    if (path === "/refresh") {
      refreshes++;
      expect(tokenOf(init)).toBe("Bearer original");
      return gate.promise;
    }
    calls.push(tokenOf(init));
    return response(tokenOf(init) === "Bearer original" ? 401 : 200, { ok: true });
  });
  const a = h.request("/orders", { method: "POST", body: { item: 1 } });
  const b = h.request("/me");
  await new Promise((done) => setTimeout(done, 0));
  expect(refreshes).toBe(1);
  gate.resolve(response(200, { data: payload }));
  expect(await a).toEqual({ ok: true });
  expect(await b).toEqual({ ok: true });
  expect(h.rotations).toBe(1);
  expect(calls.length).toBe(4);
  expect(h.logouts).toBe(0);
});

test("late 401 from the old bearer does not invalidate the replacement with a second rotation", async () => {
  const late = deferred<Response>();
  let refreshes = 0;
  const h = harness((path, init) => {
    if (path === "/refresh") {
      refreshes++;
      return response(200, { data: payload });
    }
    if (path === "/late" && tokenOf(init) === "Bearer original") return late.promise;
    return response(tokenOf(init) === "Bearer original" ? 401 : 200);
  });
  const pending = h.request("/late");
  await h.request("/me");
  late.resolve(response(401));
  await pending;
  expect(refreshes).toBe(1);
});

test("refresh 401 clears local auth", async () => {
  const h = harness(() => response(401));
  await expect(h.request("/me")).rejects.toMatchObject({ status: 401 });
  expect(h.logouts).toBe(1);
  expect(h.state.token).toBe(null);
});

for (const status of [429, 503])
  test(`refresh ${status} retains saved auth for recovery`, async () => {
    const h = harness((path) => response(path === "/refresh" ? status : 401));
    await expect(h.request("/me")).rejects.toMatchObject({ status });
    expect(h.state.token).toBe("original");
    expect(h.logouts).toBe(0);
  });

test("offline restore and failed refresh retain bearer without retrying writes", async () => {
  let requests = 0;
  const h = harness(() => {
    requests++;
    throw new Error("offline");
  });
  await expect(h.request("/orders", { method: "POST" })).rejects.toMatchObject({
    code: "NETWORK_ERROR",
  });
  expect(requests).toBe(1);
  expect(h.state.token).toBe("original");
  await expect(h.refresh()).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  expect(h.logouts).toBe(0);
});

test("merchant 403 keeps account signed in and never refreshes", async () => {
  let requests = 0;
  const h = harness(() => {
    requests++;
    return response(403);
  });
  await expect(h.request("/merchant/orders")).rejects.toMatchObject({ status: 403 });
  expect(requests).toBe(1);
  expect(h.logouts).toBe(0);
});

test("refresh response after sign-out or account switch cannot restore old auth", async () => {
  const gate = deferred<Response>();
  const h = harness(() => gate.promise);
  const refresh = h.refresh();
  h.state.sessionVersion++;
  h.state.token = "other-account";
  gate.resolve(response(200, { data: payload }));
  await expect(refresh).rejects.toMatchObject({ code: "SESSION_CHANGED" });
  expect(h.state.token).toBe("other-account");
  expect(h.rotations).toBe(0);
});

test("an old refresh rejection cannot sign out the new account", async () => {
  const gate = deferred<Response>();
  const h = harness(() => gate.promise);
  const pending = h.refresh();
  h.state.sessionVersion++;
  h.state.token = "other";
  gate.resolve(response(401));
  await expect(pending).rejects.toMatchObject({ status: 401 });
  expect(h.logouts).toBe(0);
});

test("responses received after merchant switch are discarded", async () => {
  const gate = deferred<Response>();
  const h = harness(() => gate.promise);
  const pending = h.request("/merchant/orders");
  h.state.merchantId = "other-merchant";
  gate.resolve(response(200));
  await expect(pending).rejects.toMatchObject({ code: "SESSION_CHANGED" });
});

test("a repeated 401 retries only once", async () => {
  let requests = 0;
  let refreshes = 0;
  const h = harness((path) => {
    if (path === "/refresh") {
      refreshes++;
      return response(200, { data: payload });
    }
    requests++;
    return response(401);
  });
  await expect(h.request("/me")).rejects.toMatchObject({ status: 401 });
  expect(requests).toBe(2);
  expect(refreshes).toBe(1);
});

test("Retry-After accepts seconds and HTTP dates and blocks early resubmission", async () => {
  expect(retryAfterMs("15", 0)).toBe(15000);
  expect(retryAfterMs("Thu, 01 Jan 1970 00:00:10 GMT", 1000)).toBe(9000);
  let requests = 0;
  const h = harness(() => {
    requests++;
    return response(429, {}, { "Retry-After": "30" });
  });
  await expect(h.request("/email/change", { method: "POST" })).rejects.toMatchObject({
    status: 429,
  });
  await expect(h.request("/email/change", { method: "POST" })).rejects.toMatchObject({
    status: 429,
  });
  expect(requests).toBe(1);
});

test("new requests wait until replacement is durably stored", async () => {
  let state = { token: "original", sessionVersion: 1, merchantId: null };
  const persisted = deferred<void>();
  let requests = 0;
  const client = createSessionClient({
    baseUrl: "https://merchant.example",
    timeoutMs: 100,
    getSession: () => state,
    logout: () => undefined,
    network: () => undefined,
    fetch: (async (url: string) => {
      if (url.endsWith("/refresh")) return response(200, { data: payload });
      requests++;
      return response(200);
    }) as typeof fetch,
    rotate: async () => {
      state = { ...state, token: "replacement" };
      await persisted.promise;
      return true;
    },
  });
  const rotation = client.refresh();
  await new Promise((done) => setTimeout(done, 0));
  const request = client.request("/me");
  await new Promise((done) => setTimeout(done, 0));
  expect(requests).toBe(0);
  persisted.resolve();
  await rotation;
  await request;
  expect(requests).toBe(1);
});

test("timed-out writes are never automatically repeated", async () => {
  let requests = 0;
  const h = harness((_path, init) => {
    requests++;
    return new Promise<Response>((_resolve, reject) => {
      init.signal?.addEventListener("abort", () =>
        reject(new DOMException("Aborted", "AbortError"))
      );
    });
  });
  await expect(h.request("/orders", { method: "POST", body: { item: 1 } })).rejects.toMatchObject({
    code: "NETWORK_TIMEOUT",
  });
  expect(requests).toBe(1);
  expect(h.state.token).toBe("original");
});

test("public sign-in does not attach or refresh an existing bearer", async () => {
  let requests = 0;
  const h = harness((_path, init) => {
    requests++;
    const headers = init.headers as Record<string, string>;
    expect(headers.Accept).toBe("application/json");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers.Authorization).toBe(undefined);
    return response(401);
  });
  await expect(
    h.request("/login", {
      method: "POST",
      body: { email: "test@example.com", password: "test-fixture" },
      auth: false,
    })
  ).rejects.toMatchObject({ status: 401 });
  expect(requests).toBe(1);
  expect(h.logouts).toBe(0);
});

test("late 401 waits for an in-flight replacement to finish secure persistence", async () => {
  let state = { token: "original", sessionVersion: 1, merchantId: null };
  const persisted = deferred<void>();
  const late401 = deferred<Response>();
  let retries = 0;
  const client = createSessionClient({
    baseUrl: "https://merchant.example",
    timeoutMs: 1000,
    getSession: () => state,
    logout: () => undefined,
    network: () => undefined,
    fetch: (async (url: string, init: RequestInit) => {
      if (url.endsWith("/refresh")) return response(200, { data: payload });
      if (tokenOf(init) === "Bearer original") return late401.promise;
      retries++;
      return response(200);
    }) as typeof fetch,
    rotate: async () => {
      state = { ...state, token: "replacement" };
      await persisted.promise;
      return true;
    },
  });
  const request = client.request("/late");
  const rotation = client.refresh();
  await new Promise((done) => setTimeout(done, 0));
  late401.resolve(response(401));
  await new Promise((done) => setTimeout(done, 0));
  expect(retries).toBe(0);
  persisted.resolve();
  await rotation;
  await request;
  expect(retries).toBe(1);
});

test("caller cancellation aborts finance transport without replaying the write", async () => {
  let calls = 0;
  const h = harness((_path, init) => {
    calls++;
    return new Promise((_resolve, reject) => {
      init.signal?.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true }
      );
    });
  });
  const controller = new AbortController();
  const request = h.request("/merchant/payouts", {
    method: "POST",
    signal: controller.signal,
    headers: { "Idempotency-Key": "same-confirmed-intent" },
  });
  controller.abort();
  await expect(request).rejects.toMatchObject({ code: "REQUEST_CANCELLED", status: 0 });
  expect(calls).toBe(1);
  expect(h.rotations).toBe(0);
  expect(h.logouts).toBe(0);
});
