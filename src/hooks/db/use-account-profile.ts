import { isLocale } from "@/locales";
import { useLocale } from "@/stores/use-locale";
import { getCurrentUser, updateCurrentUser } from "@/api/endpoints/auth";
import type { ProfileUpdate } from "@/api/auth-contracts";
import { useAuth } from "@/stores/use-auth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const ACCOUNT_STALE_TIME_MS = 5 * 60 * 1000;
export const accountProfileKey = ["account-profile"] as const;

export function useAccountProfile() {
  const token = useAuth((state) => state.token);

  const user = useAuth((s) => s.user);
  const query = useQuery({
    queryKey: accountProfileKey,
    queryFn: async () => {
      const response = await getCurrentUser();
      useAuth.getState().applyProfile(response.data);
      return response.data.user;
    },
    enabled: Boolean(token),
    staleTime: ACCOUNT_STALE_TIME_MS,
  });
  return { ...query, data: user ?? query.data };
}

export function useUpdateAccountProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: ProfileUpdate) => {
      const response = await updateCurrentUser(values);
      useAuth.getState().applyProfile(response.data);
      return response.data.user;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: accountProfileKey });
    },
    onSuccess: (user) => {
      if (isLocale(user.locale)) useLocale.getState().setLocale(user.locale);
      queryClient.setQueryData(accountProfileKey, user);
    },
  });
}
