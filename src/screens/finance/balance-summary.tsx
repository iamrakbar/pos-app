import { Frame, Typography } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useTranslation } from "@/stores/use-locale";
import { formatRupiah } from "@/utils/format";
import type { Balance } from "@/api/endpoints/finance";

export default function BalanceSummary({ balance }: { balance: Balance }) {
  const { t } = useTranslation();
  const [success, warning] = useCSSVariable([
    "--color-success-foreground",
    "--color-warning-foreground",
  ]) as [string, string];
  return (
    <Frame variant="plain">
      <Frame.Panel>
        <Frame.Row wrap>
          <Frame.Media>
            <AppIcon icon={AppIcons.checkmarkCircle} size={20} color={success} />
          </Frame.Media>
          <Frame.Content>
            <Typography>{t("finance.available")}</Typography>
          </Frame.Content>
          <Frame.Actions>
            <Typography
              weight="semibold"
              className="text-success-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatRupiah(balance.payable_amount)}
            </Typography>
          </Frame.Actions>
        </Frame.Row>
        <Frame.Row wrap>
          <Frame.Media>
            <AppIcon icon={AppIcons.informationCircle} size={18} color={warning} />
          </Frame.Media>
          <Frame.Content>
            <Typography type="body-sm" muted>
              {t("finance.pendingShort")}
            </Typography>
            <Frame.Description>{t("finance.pendingOrdersHint")}</Frame.Description>
          </Frame.Content>
          <Frame.Actions className="max-w-1/2">
            <Typography
              type="body-sm"
              className="text-warning-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatRupiah(balance.pending_amount)}
            </Typography>
          </Frame.Actions>
        </Frame.Row>
      </Frame.Panel>
    </Frame>
  );
}
