import { logout } from "@/api/endpoints/auth";
import { useAuth } from "@/stores/use-auth";

/** false means local sign-out completed but server revocation was not confirmed. */
export async function signOut(): Promise<boolean> {
  const state = useAuth.getState();
  if (!state.token) return true;
  try {
    await logout(state.deviceTokenId);
    return true;
  } catch {
    if (useAuth.getState().sessionVersion === state.sessionVersion) {
      useAuth.getState().logout();
      useAuth.setState({ logoutUnconfirmed: true });
    }
    return false;
  } finally {
    if (useAuth.getState().sessionVersion === state.sessionVersion) useAuth.getState().logout();
  }
}
