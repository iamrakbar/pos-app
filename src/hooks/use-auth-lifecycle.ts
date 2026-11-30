import { useEffect, createContext } from "react";
import { AppState } from "react-native";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { getCurrentUser } from "@/api/endpoints/auth";
import { refreshAccessToken } from "@/api/client";
import { useAuth } from "@/stores/use-auth";

/** Validate before mounting merchant screens; browser email actions are rechecked on resume. */
export function useAuthLifecycle(queryClient: QueryClient) {
  const authenticated = useAuth((s) => Boolean(s.token));
  const version = useAuth((s) => s.sessionVersion);
  const hydrated = useAuth((s) => s.hasHydrated);
  const expiresAt = useAuth((s) => s.expiresAt);
  const profile = useQuery(
    {
      queryKey: ["auth-restore", version],
      enabled: hydrated && authenticated,
      staleTime: Infinity,
      retry: false,
      queryFn: async () => {
        const response = await getCurrentUser();
        if (useAuth.getState().sessionVersion === version)
          useAuth.getState().applyProfile(response.data);
        return response.data;
      },
    },
    queryClient
  );
  const { refetch } = profile;

  useEffect(() => {
    if (!hydrated || !authenticated) return;
    return watchSessionRefresh(() => {
      void refetch();
    });
  }, [hydrated, authenticated, version, expiresAt, refetch]);
  return {
    error: profile.error,
    checking: profile.isFetching,
    retry: async () => {
      await refetch();
    },
  };
}

export const AuthLifecycleContext = createContext<{
  error: unknown;
  checking: boolean;
  retry: () => Promise<void>;
}>({ error: null, checking: true, retry: async () => undefined });

function watchSessionRefresh(onResume: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const schedule = (retryDelay?: number) => {
    clearTimeout(timer);
    if (stopped || AppState.currentState !== "active") return;
    const expiry = useAuth.getState().expiresAt;
    if (!expiry && retryDelay === undefined) return;
    const delay = retryDelay ?? Math.max(1000, (expiry ?? Date.now()) - Date.now() - 60_000);
    timer = setTimeout(
      async () => {
        timer = undefined;
        if (stopped) return;
        try {
          await refreshAccessToken();
        } catch {
          schedule(60_000);
        } // Transient failures retain bearer; the client enforces Retry-After.
      },
      Math.min(delay, 2_147_483_647)
    );
  };
  schedule();
  const subscription = AppState.addEventListener("change", (state) => {
    clearTimeout(timer);
    if (state === "active") {
      onResume();
      schedule();
    }
  });
  return () => {
    stopped = true;
    clearTimeout(timer);
    subscription.remove();
  };
}
