/** Named aliases for the checked-in merchant API contracts. */
export type MerchantUser = App.Data.Merchant.Auth.MerchantUserProfileData;
export type AuthToken = App.Data.Merchant.Auth.AuthTokenData;
export type AuthProfile = Pick<AuthToken, "user" | "merchants">;
export type ProfileUpdate = App.Requests.Merchant.Auth.UpdateProfileRequest;
export type PasswordReset = App.Requests.Merchant.Auth.ResetPasswordRequest;
export type PasswordChange = App.Requests.Merchant.Auth.ChangePasswordRequest;
export type MerchantSession = App.Data.Merchant.Auth.MerchantSessionData;
export type AccountDeletion = App.Data.Merchant.Auth.MerchantAccountDeletionData;
