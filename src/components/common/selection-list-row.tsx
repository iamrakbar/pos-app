import { View } from "react-native";
import { Frame } from "panelui-native";
import { useCSSVariable } from "uniwind";
import type { ComponentProps } from "react";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";

export default function SelectionListRow({
  label,
  description,
  icon,
  checked,
  onPress,
}: {
  label: string;
  description?: string;
  icon: ComponentProps<typeof AppIcon>["icon"];
  checked: boolean;
  onPress: () => void;
}) {
  const [mutedColor, primaryColor] = useCSSVariable([
    "--color-muted-foreground",
    "--color-primary",
  ]) as [string, string];
  return (
    <Frame.Row
      className="min-h-16"
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      onPress={onPress}
    >
      <Frame.Media>
        <AppIcon icon={icon} size={22} color={mutedColor} />
      </Frame.Media>
      <Frame.Content>
        <Frame.Title numberOfLines={2}>{label}</Frame.Title>
        {description ? <Frame.Description>{description}</Frame.Description> : null}
      </Frame.Content>
      <Frame.Actions>
        <View accessible={false} pointerEvents="none">
          {checked ? (
            <AppIcon icon={AppIcons.checkmarkCircle} size={24} color={primaryColor} />
          ) : (
            <View className="size-6 rounded-full border border-border" />
          )}
        </View>
      </Frame.Actions>
    </Frame.Row>
  );
}
