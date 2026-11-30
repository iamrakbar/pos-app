import { useEffect } from "react";
import { BackHandler, Keyboard, Platform, useWindowDimensions } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Leave room for the keyboard around the entire sheet, so its body can scroll. */
export function useFormSheetKeyboard(open: boolean) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardState((state) => state.height);
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const active = open && (keyboardVisible || keyboardHeight > 0);

  useEffect(() => {
    if (!active || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      Keyboard.dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [active]);

  const offset = Math.max(0, keyboardHeight - insets.bottom);
  return {
    active,
    style: active
      ? { marginBottom: offset, maxHeight: Math.max(0, height - insets.top - offset - 8) }
      : undefined,
  };
}
