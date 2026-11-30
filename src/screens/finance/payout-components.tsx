import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, Button, Fab, Frame, Typography } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useTranslation } from "@/stores/use-locale";
import { formatRupiah } from "@/utils/format";
import { maskAccount, payoutStatusVariant } from "@/utils/payout";

export function PayoutSection({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <Frame variant="plain">
      {title ? (
        <Frame.Header>
          <Frame.Title>{title}</Frame.Title>
        </Frame.Header>
      ) : null}
      <Frame.Panel dividers={false}>
        {Children.toArray(children).map((child, index) =>
          isValidElement<{ divided?: boolean }>(child)
            ? cloneElement(child, { divided: child.props.divided ?? index > 0 })
            : child
        )}
      </Frame.Panel>
    </Frame>
  );
}
export function PayoutValue({
  label,
  value,
  description,
  stacked = false,
  divided,
}: {
  label: string;
  value: ReactNode;
  description?: string;
  stacked?: boolean;
  divided?: boolean;
}) {
  return (
    <Frame.Row divided={divided} className={stacked ? "flex-col items-stretch gap-2" : ""} wrap>
      <Frame.Content>
        <Typography type="body-sm" muted>
          {label}
        </Typography>
        {description ? <Frame.Description>{description}</Frame.Description> : null}
      </Frame.Content>
      <Frame.Actions className={stacked ? "w-full items-start" : "max-w-3/5"}>
        {typeof value === "string" ? (
          <Typography
            selectable
            weight="semibold"
            className={stacked ? "flex-1" : "shrink text-right"}
          >
            {value}
          </Typography>
        ) : (
          value
        )}
      </Frame.Actions>
    </Frame.Row>
  );
}
export function PayoutMoney({
  label,
  value,
  description,
  divided,
}: {
  label: string;
  value: number;
  description?: string;
  divided?: boolean;
}) {
  return (
    <PayoutValue
      label={label}
      divided={divided}
      description={description}
      value={
        <Typography weight="semibold" style={{ fontVariant: ["tabular-nums"] }}>
          {formatRupiah(value)}
        </Typography>
      }
    />
  );
}
export function PayoutFees({
  fee,
  appFee,
  total,
  amount,
  available,
}: {
  fee: number;
  appFee: number;
  total: number;
  amount?: number;
  available?: number;
}) {
  const { t } = useTranslation();
  return (
    <PayoutSection title={amount !== undefined ? t("finance.breakdown") : undefined}>
      {amount !== undefined ? <PayoutMoney label={t("finance.amount")} value={amount} /> : null}
      <PayoutMoney label={t("finance.bankFee")} value={fee} />
      <PayoutMoney label={t("finance.appFee")} value={appFee} />
      <PayoutMoney label={t("finance.total")} value={total} />
      {available !== undefined ? (
        <PayoutMoney label={t("finance.available")} value={available} />
      ) : null}
    </PayoutSection>
  );
}
export function Destination({
  bank,
  number,
  holder,
  method,
}: {
  bank: string | null;
  number: string | null;
  holder: string | null;
  method?: string;
}) {
  const { t } = useTranslation();
  const muted = useCSSVariable("--color-muted-foreground") as string;
  return (
    <PayoutSection title={t("finance.destination")}>
      <Frame.Row>
        <Frame.Media>
          <AppIcon icon={AppIcons.bank} size={22} color={muted} />
        </Frame.Media>
        <Frame.Content>
          <Typography weight="semibold">{bank ?? t("finance.bankUnavailable")}</Typography>
          <Typography type="body-sm">{holder || t("finance.holderUnconfirmed")}</Typography>
          <Typography type="body-sm" muted>
            {maskAccount(number)}
          </Typography>
          {method ? (
            <Typography type="body-sm" muted>
              {method}
            </Typography>
          ) : null}
        </Frame.Content>
      </Frame.Row>
    </PayoutSection>
  );
}
export function PayoutStatus({ value, label }: { value: string; label: string }) {
  const variant = payoutStatusVariant(value);
  return (
    <Badge size="sm" variant={variant} className="self-end">
      {label}
    </Badge>
  );
}
export function PayoutFab({
  action,
  onPress,
  disabled = false,
}: {
  action: "withdraw" | "add";
  onPress: () => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const inset = useSafeAreaInsets();
  const foreground = useCSSVariable("--color-primary-foreground") as string;
  return (
    <Fab
      icon={
        <AppIcon
          icon={action === "add" ? AppIcons.add : AppIcons.withdraw}
          size={22}
          color={foreground}
        />
      }
      placement="bottom-right"
      style={{ bottom: Math.max(inset.bottom, 24), right: 24, zIndex: 50 }}
      accessibilityLabel={t(action === "add" ? "finance.addAccount" : "finance.withdraw")}
      disabled={disabled}
      onPress={onPress}
    />
  );
}
export function PayoutActions({
  confirm,
  cancel,
  onConfirm,
  onCancel,
  busy = false,
  disabled = false,
  destructive = false,
}: {
  confirm: string;
  cancel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <View className="w-full flex-row items-stretch gap-3">
      <Button className="flex-1" variant="outline" disabled={busy} onPress={onCancel}>
        {cancel}
      </Button>
      <Button
        className="flex-3"
        variant={destructive ? "destructive" : "primary"}
        disabled={busy || disabled}
        loading={busy}
        onPress={onConfirm}
      >
        {confirm}
      </Button>
    </View>
  );
}
