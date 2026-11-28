import { Button, cn } from "panelui-native";
import { useCSSVariable } from "uniwind";
import type { ComponentProps } from "react";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";

type SignOutButtonProps = Omit<
  ComponentProps<typeof Button>,
  "variant" | "labelClassName" | "children" | "native" | "glass" | "startContent" | "endContent"
> & {
  children: string;
  showIcon?: boolean;
};

/** Shared sign-out treatment, including icons and loading feedback. */
export default function SignOutButton({
  children,
  showIcon = false,
  className,
  spinnerProps,
  ...props
}: SignOutButtonProps) {
  const danger = useCSSVariable("--color-destructive") as string;
  return (
    <Button
      {...props}
      variant="ghost"
      className={cn("min-h-12", className)}
      labelClassName="text-destructive"
      startContent={
        showIcon ? <AppIcon icon={AppIcons.logout} size={18} color={danger} /> : undefined
      }
      spinnerProps={{ ...spinnerProps, color: danger }}
    >
      {children}
    </Button>
  );
}
