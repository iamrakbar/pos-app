import { fetch as expoFetch } from "expo/fetch";
import { useAuth } from "@/stores/use-auth";
import { useNetworkStore } from "@/stores/use-network-store";
import { API_BASE_URL, API_TIMEOUT_MS } from "./config";
import { createSessionClient } from "./session-client";

const client = createSessionClient({
  baseUrl: API_BASE_URL,
  timeoutMs: API_TIMEOUT_MS,
  fetch: expoFetch as typeof fetch,
  getSession: useAuth.getState,
  rotate: (payload, version, token) => useAuth.getState().rotate(payload, version, token),
  logout: () => useAuth.getState().logout(),
  network: (online) =>
    online ? useNetworkStore.getState().setOnline() : useNetworkStore.getState().setOffline(),
});
export const apiRequest = client.request;
export const refreshAccessToken = client.refresh;
