import Constants from "expo-constants";
import { Linking, Platform } from "react-native";

export async function openSubscriptionSnap(token: string): Promise<boolean> {
  const host =
    Constants.expoConfig?.extra?.midtransEnvironment === "sandbox"
      ? "app.sandbox.midtrans.com"
      : "app.midtrans.com";
  const url = `https://${host}/snap/v2/vtweb/${encodeURIComponent(token)}`;

  if (Platform.OS === "web") {
    const tab = window.open("", "_blank");
    if (!tab) return false;
    tab.opener = null;
    tab.location.replace(url);
  } else {
    await Linking.openURL(url);
  }

  return true;
}
