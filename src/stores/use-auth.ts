import type { QueryClient } from "@tanstack/react-query";
import { defaultMerchant } from "@/utils/default-merchant";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useReceiptStore } from "@/stores/use-receipt-store";
import { resetCurrentOrder } from "@/stores/reset-current-order";
import { useParkedOrdersStore } from "@/stores/use-parked-orders-store";
import { useDiscountProductDraft } from "@/stores/use-discount-product-draft-store";
import { usePOSStore } from "@/stores/use-pos-store";
import type { AuthProfile, AuthToken, MerchantUser } from "@/api/auth-contracts";

type Merchant = App.Data.Merchant.Auth.MerchantSummaryData;
type AuthState = {
  token: string | null;
  expiresAt: number | null;
  user: MerchantUser | null;
  merchantId: string | null;
  merchants: Merchant[];
  activeMerchant: Merchant | null;
  deviceTokenId: string | null;
  sessionVersion: number;
  validated: boolean;
  logoutUnconfirmed: boolean;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  login: (payload: AuthToken) => Promise<boolean>;
  rotate: (payload: AuthToken, version: number, previousToken: string) => Promise<boolean>;
  applyProfile: (payload: AuthProfile) => void;
  selectMerchant: (id: string | null) => void;
  logout: () => void;
  updateActiveMerchant: (patch: Partial<Merchant>) => void;
};

let queryClientRef: Pick<QueryClient, "clear" | "cancelQueries" | "removeQueries"> | null = null;
export function setQueryClientRef(
  client: Pick<QueryClient, "clear" | "cancelQueries" | "removeQueries">
) {
  queryClientRef = client;
}

function clearAccountData() {
  queryClientRef?.clear();
  resetCurrentOrder();
  useReceiptStore.getState().resetSettings();
  usePOSStore.setState({ searchQuery: "", categoryId: null });
  useParkedOrdersStore.setState({ drafts: [] });
  useDiscountProductDraft.getState().clear();
}

// Serialize writes so a slow rotation cannot overwrite a later sign-out/account switch.
let persistence: Promise<void> = Promise.resolve();
const platformStorage = {
  getItem: (name: string) =>
    Platform.OS === "web" ? sessionStorage.getItem(name) : SecureStore.getItemAsync(name),
  setItem: (name: string, value: string) => {
    persistence = persistence
      .catch(() => undefined)
      .then(() =>
        Platform.OS === "web"
          ? sessionStorage.setItem(name, value)
          : SecureStore.setItemAsync(name, value)
      );
    return persistence;
  },
  removeItem: (name: string) => {
    persistence = persistence
      .catch(() => undefined)
      .then(() =>
        Platform.OS === "web" ? sessionStorage.removeItem(name) : SecureStore.deleteItemAsync(name)
      );
    return persistence;
  },
};

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      expiresAt: null,
      user: null,
      merchantId: null,
      merchants: [],
      activeMerchant: null,
      deviceTokenId: null,
      sessionVersion: 0,
      validated: false,
      logoutUnconfirmed: false,
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      login: async (payload) => {
        const previous = get();
        const savedId = previous.user?.id === payload.user.id ? previous.merchantId : null;
        const activeMerchant = defaultMerchant(payload.merchants, savedId);
        clearAccountData();
        const version = get().sessionVersion + 1;
        set({
          token: payload.access_token,
          expiresAt: Date.now() + payload.expires_in * 1000,
          user: payload.user,
          merchants: payload.merchants,
          merchantId: activeMerchant?.id ?? null,
          activeMerchant,
          deviceTokenId: null,
          sessionVersion: version,
          validated: false,
          logoutUnconfirmed: false,
        });
        try {
          await persistence;
          if (get().sessionVersion !== version) return false;
          set({ validated: true });
          return true;
        } catch (error) {
          if (get().sessionVersion === version) get().logout();
          throw error;
        }
      },
      rotate: async (payload, version, previousToken) => {
        if (get().sessionVersion !== version || get().token !== previousToken) return false;
        set({ token: payload.access_token, expiresAt: Date.now() + payload.expires_in * 1000 });
        await persistence;
        if (get().sessionVersion !== version || get().token !== payload.access_token) return false;
        get().applyProfile(payload);
        return true;
      },
      applyProfile: (payload) => {
        const state = get();
        if (state.user && state.user.id !== payload.user.id) {
          state.logout();
          return;
        }
        if (state.user?.role !== payload.user.role) {
          void queryClientRef?.cancelQueries({ queryKey: ["finance"] });
          queryClientRef?.removeQueries({ queryKey: ["finance"] });
        }
        const activeMerchant = defaultMerchant(payload.merchants, state.merchantId);
        if (state.merchantId && !activeMerchant) clearAccountData();
        set({
          user: payload.user,
          merchants: payload.merchants,
          activeMerchant,
          merchantId: activeMerchant?.id ?? null,
          validated: true,
        });
      },
      selectMerchant: (id) => {
        const merchant = get().merchants.find((m) => m.id === id) ?? null;
        if (get().merchantId !== merchant?.id) clearAccountData();
        set({ merchantId: merchant?.id ?? null, activeMerchant: merchant });
      },
      updateActiveMerchant: (patch) =>
        set((state) =>
          state.activeMerchant
            ? {
                activeMerchant: { ...state.activeMerchant, ...patch },
                merchants: state.merchants.map((m) =>
                  m.id === state.merchantId ? { ...m, ...patch } : m
                ),
              }
            : state
        ),
      logout: () => {
        clearAccountData();
        set({
          token: null,
          expiresAt: null,
          user: null,
          merchantId: null,
          merchants: [],
          activeMerchant: null,
          deviceTokenId: null,
          validated: false,
          sessionVersion: get().sessionVersion + 1,
        });
      },
    }),
    {
      name: "soeat-order-auth",
      storage: createJSONStorage(() => platformStorage),
      partialize: (s) => ({
        token: s.token,
        expiresAt: s.expiresAt,
        user: s.user,
        merchantId: s.merchantId,
        deviceTokenId: s.deviceTokenId,
      }),
      // Never trust old cached memberships or a persisted validation flag.
      merge: (saved, current) => ({
        ...current,
        ...Object.fromEntries(
          Object.entries((saved ?? {}) as object).filter(([key]) =>
            ["token", "expiresAt", "user", "merchantId", "deviceTokenId"].includes(key)
          )
        ),
        validated: false,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
