import { apiRequest } from "../client";
import type {
  AuthProfile,
  AuthToken,
  ProfileUpdate,
  PasswordReset,
  PasswordChange,
  MerchantSession,
  AccountDeletion,
} from "../auth-contracts";

type Data<T> = { data: T };
type Message = { message?: string; success: boolean };
export const login = (body: App.Requests.Merchant.Auth.LoginRequest) =>
  apiRequest<Data<AuthToken>>("/login", { method: "POST", body, auth: false });
export const getCurrentUser = () => apiRequest<Data<AuthProfile>>("/me");
export const updateCurrentUser = (body: ProfileUpdate) =>
  apiRequest<Data<AuthProfile>>("/me", { method: "PUT", body });
export const logout = (deviceTokenId?: string | null) =>
  apiRequest<Message>("/logout", {
    method: "POST",
    body: deviceTokenId ? { device_token_id: deviceTokenId } : undefined,
  });
export const forgotPassword = (body: App.Requests.Merchant.Auth.ForgotPasswordRequest) =>
  apiRequest<Message>("/password/forgot", { method: "POST", body, auth: false });
export const resetPassword = (body: PasswordReset) =>
  apiRequest<Message>("/password/reset", { method: "POST", body, auth: false });
export const changePassword = (body: PasswordChange) =>
  apiRequest<Message>("/password", { method: "PUT", body });
export const resendVerification = () =>
  apiRequest<Message>("/email/verification-notification", { method: "POST" });
export const changeEmail = (body: App.Requests.Merchant.Auth.ChangeEmailRequest) =>
  apiRequest<Message>("/email/change", { method: "POST", body });
export const getSessions = () => apiRequest<Data<MerchantSession[]>>("/sessions");
export const revokeSession = (id: string) =>
  apiRequest<Message>(`/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
export const revokeAllSessions = () => apiRequest<Message>("/sessions", { method: "DELETE" });
export const getAccountDeletion = () => apiRequest<Data<AccountDeletion>>("/account/deletion");
export const requestAccountDeletion = (
  body: App.Requests.Merchant.Auth.RequestAccountDeletionRequest
) => apiRequest<Message>("/account/deletion", { method: "POST", body });
