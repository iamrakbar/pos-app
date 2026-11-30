const API_ROOT_URL = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");
if (!API_ROOT_URL || new URL(API_ROOT_URL).protocol !== "https:") {
  throw new Error("EXPO_PUBLIC_API_BASE_URL must be a configured HTTPS URL");
}

export const API_BASE_URL = `${API_ROOT_URL.replace(/\/api$/, "")}/api/v0/merchant`;

export const API_TIMEOUT_MS = 30_000;
