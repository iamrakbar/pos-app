import MerchantProfileEditor from "@/screens/settings/merchant-profile/profile-editor";
import { merchantProfileFields, type MerchantProfileSection } from "@/utils/merchant-profile";
import { useLocalSearchParams } from "expo-router";

export default function MerchantProfileEditRoute() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const selected =
    section && Object.hasOwn(merchantProfileFields, section)
      ? (section as MerchantProfileSection)
      : "business";
  return <MerchantProfileEditor section={selected} />;
}
