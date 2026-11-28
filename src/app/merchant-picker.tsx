import { useContext } from "react";
import AuthGate from "@/components/common/auth-gate";
import { AuthLifecycleContext } from "@/hooks/use-auth-lifecycle";
export default function MerchantPickerRoute() {
  return <AuthGate {...useContext(AuthLifecycleContext)} />;
}
