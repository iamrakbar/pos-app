import RequestError from "@/components/common/request-error";
import { statusChipVariant } from "@/utils/status-chip-variant";
import {
  Surface,
  Typography,
  Separator,
  Button,
  Spinner,
  Accordion,
  Countdown,
  Dialog,
  Textarea,
  useToast,
  EmptyState,
  cn,
  Chip,
} from "panelui-native";
import { useCSSVariable } from "uniwind";
import { useOrder, useUpdateOrderStatus } from "@/hooks/db/use-orders";
import { usePaymentStatus } from "@/hooks/db/use-payment-status";
import { useTables } from "@/hooks/db/use-tables";
import {
  extractPaymentDetailsRows,
  extractPaymentExpiry,
  extractPaymentLink,
  extractPaymentQrUrl,
} from "@/api/mappers/checkout";
import {
  extractCustomerName,
  extractNumber,
  extractOrderItems,
  extractPaymentName,
  extractTableName,
  getOrderStatus,
  getPaymentStatus,
  isPaymentExpired,
  normalizeStatusColor,
} from "@/api/mappers/order";
import { countdownTimestamp, useCountdownLabel } from "@/hooks/use-countdown-label";
import { useAdaptiveOverlayPresentation } from "@/hooks/use-adaptive-overlay-presentation";
import { ReceiptPaper } from "@/components/receipt/receipt-paper";
import { useReceiptPrinter, type PrinterPrompt } from "@/hooks/printer/use-receipt-printer";
import { toReceiptData } from "@/services/printer/receipt-data";
import {
  captureReceiptPng,
  ReceiptExportError,
  saveReceiptImage,
  shareReceiptImage,
  type ReceiptExportResult,
} from "@/services/receipt/receipt-export";
import { useReceiptStore } from "@/stores/use-receipt-store";
import { usePrinterStore } from "@/stores/use-printer-store";
import { formatDateTime, formatRupiah } from "@/utils/format";
import { getErrorMessage } from "@/api/api-error";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { TrueSheet } from "@lodev09/react-native-true-sheet";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyledImage as Image } from "@/components/common/styled-image";
import { ActivityIndicator, Linking, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect, useRef, useState } from "react";
import Constants from "expo-constants";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import type { TranslationKey } from "@/locales";
import { useTranslation } from "@/stores/use-locale";
import { useAuth } from "@/stores/use-auth";
import { hasMerchantFeature } from "@/utils/merchant-features";

type ViewType = import("react").ComponentRef<typeof View>;

function formatPickupTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) {
    return formatDateTime(date, {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const time = /^(\d{2}):(\d{2})/.exec(value);
  return time ? `${time[1]}:${time[2]}` : value;
}

function SectionTitle({ children }: { children: string }) {
  return (
    <Typography type="body-sm" weight="semibold">
      {children}
    </Typography>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-4">
      <Typography type="body-sm" muted>
        {label}
      </Typography>
      <Typography type="body-sm" weight="medium" className="flex-1" align="right">
        {value}
      </Typography>
    </View>
  );
}

function MoneyRow({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: number;
  emphasized?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <Typography
        type={emphasized ? "body" : "body-sm"}
        weight={emphasized ? "bold" : undefined}
        muted={!emphasized}
      >
        {label}
      </Typography>
      <Typography
        type={emphasized ? "body" : "body-sm"}
        weight={emphasized ? "bold" : "medium"}
        className="tabular-nums"
      >
        {formatRupiah(value)}
      </Typography>
    </View>
  );
}

function OrderCancelAction({
  status,
  orderId,
  isPending,
  error,
  canCancel,
  onUpdate,
}: {
  status: string;
  orderId: string;
  isPending: boolean;
  error: unknown;
  canCancel: boolean;
  onUpdate: (input: {
    id: string;
    status: "completed" | "cancelled";
    reason?: string | null;
  }) => void;
}) {
  const { t } = useTranslation();
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelReasonInvalid, setIsCancelReasonInvalid] = useState(false);
  const themeColorDanger = useCSSVariable("--color-destructive") as string;
  if (status !== "open" || !canCancel) return null;

  const handleCancel = () => {
    const reason = cancelReason.trim();
    if (!reason) {
      setIsCancelReasonInvalid(true);
      return;
    }

    onUpdate({ id: orderId, status: "cancelled", reason });
    setIsCancelOpen(false);
    setCancelReason("");
    setIsCancelReasonInvalid(false);
  };

  return (
    <View className="flex-1 gap-2">
      <Button
        variant="destructive"
        className="w-full"
        onPress={() => setIsCancelOpen(true)}
        disabled={isPending}
      >
        <AppIcon icon={AppIcons.closeCircle} size={16} color={themeColorDanger} />
        {t("orders.detail.cancelOrder")}
      </Button>
      {error ? (
        <Typography className="text-destructive" type="body-xs">
          {getErrorMessage(error)}
        </Typography>
      ) : null}
      <Dialog open={isCancelOpen} onOpenChange={setIsCancelOpen}>
        <Dialog.Content>
          <Dialog.Title>{t("orders.detail.cancelOrder")}</Dialog.Title>
          <Dialog.Description>{t("orders.detail.cancelOrderDescription")}</Dialog.Description>
          <Textarea
            size="sm"
            label={t("orders.detail.cancellationReason")}
            value={cancelReason}
            onChangeText={(value) => {
              setCancelReason(value);
              if (value.trim()) setIsCancelReasonInvalid(false);
            }}
            placeholder={t("orders.detail.cancelReasonPrompt")}
            rows={3}
            isRequired
            errorMessage={
              isCancelReasonInvalid ? t("orders.detail.cancelReasonRequired") : undefined
            }
          />
          <Dialog.Footer>
            <Dialog.Close>
              <Button variant="ghost" size="sm">
                {t("common.cancel")}
              </Button>
            </Dialog.Close>
            <Button variant="destructive" size="sm" onPress={handleCancel}>
              {t("orders.detail.cancelOrder")}
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </View>
  );
}

function PaymentQrDialog({
  isOpen,
  onOpenChange,
  code,
  qrUrl,
  total,
  expiresAt,
}: {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  code: string;
  qrUrl: string;
  total: number;
  expiresAt: string | null | undefined;
}) {
  const { t } = useTranslation();
  const target = countdownTimestamp(expiresAt);
  const countdownLabel = useCountdownLabel(target, t("orders.detail.qrValidFor"));
  const { isPhonePortrait, sheetRef, handleDidDismiss } = useAdaptiveOverlayPresentation(
    isOpen,
    onOpenChange
  );

  const content = (
    <>
      <Separator />
      <View className="items-center gap-3 p-6">
        <View className="h-64 w-64 items-center justify-center rounded-lg border border-border bg-paper">
          <Image source={{ uri: qrUrl }} className="size-60" contentFit="contain" />
        </View>
        <Typography type="body" weight="semibold">
          {formatRupiah(total)}
        </Typography>
        {target !== null ? (
          <View className="flex-row items-center gap-1">
            <Typography
              type="body-xs"
              weight="semibold"
              className="text-warning"
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              {t("orders.detail.qrValidFor")}
            </Typography>
            <Countdown
              to={target}
              variant="inline"
              size="sm"
              units={["hours", "minutes", "seconds"]}
              onComplete={() => onOpenChange(false)}
              {...countdownLabel}
            />
          </View>
        ) : null}
      </View>
    </>
  );

  if (isPhonePortrait) {
    return (
      <TrueSheet
        ref={sheetRef}
        detents={[0.9]}
        scrollable
        cornerRadius={24}
        grabber
        dimmed
        onDidDismiss={handleDidDismiss}
        header={
          <View className="bg-surface gap-2 px-6 pb-5 pr-16 pt-8">
            <Typography type="h4" weight="semibold">
              {t("orders.detail.qrisPayment")}
            </Typography>
            <Typography type="body-sm" muted>
              {code}
            </Typography>
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel={t("common.close")}
              className="absolute right-3 top-3"
              onPress={() => onOpenChange(false)}
            >
              <AppIcon icon={AppIcons.close} size={20} />
            </Button>
          </View>
        }
      >
        {content}
      </TrueSheet>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <Dialog.Content
        dismissible={false}
        className="w-full max-w-md self-center overflow-hidden p-0"
      >
        <Button
          variant="ghost"
          size="icon"
          accessibilityLabel={t("common.close")}
          className="absolute right-3 top-3 z-50"
          onPress={() => onOpenChange(false)}
        >
          <AppIcon icon={AppIcons.close} size={20} />
        </Button>
        <View className="gap-2 px-6 pb-5 pr-16 pt-8">
          <Dialog.Title>{t("orders.detail.qrisPayment")}</Dialog.Title>
          <Dialog.Description>{code}</Dialog.Description>
        </View>
        {content}
      </Dialog.Content>
    </Dialog>
  );
}

function PrinterPromptDialog({
  prompt,
  onClose,
  onAction,
}: {
  prompt: PrinterPrompt | null;
  onClose: () => void;
  onAction: () => void | Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={prompt !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content className="w-full max-w-md self-center">
        <Dialog.Title>{prompt?.title}</Dialog.Title>
        {prompt?.message ? <Dialog.Description>{prompt.message}</Dialog.Description> : null}
        <Dialog.Footer>
          <Button variant="ghost" size="sm" onPress={onClose}>
            {prompt?.actionLabel ? t("common.cancel") : t("common.close")}
          </Button>
          {prompt?.actionLabel ? (
            <Button size="sm" className="flex-1" onPress={() => void onAction()}>
              {prompt.actionLabel}
            </Button>
          ) : null}
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

function ReceiptPreviewSheet({
  order,
  isOpen,
  onOpenChange,
  onPrint,
}: {
  order: App.Data.Merchant.Order.OrderData;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onPrint: () => void | Promise<void>;
}) {
  type ReceiptSheetLifecycle = "closed" | "presenting" | "presented" | "dismissing";

  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const receiptSettings = useReceiptStore((state) => state.settings);
  const printerSettings = usePrinterStore((state) => state.settings);
  const themeColorForeground = useCSSVariable("--color-foreground") as string;
  const sheetRef = useRef<TrueSheet | null>(null);
  const sheetLifecycle = useRef<ReceiptSheetLifecycle>("closed");
  const receiptRef = useRef<ViewType | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const cachedExport = useRef<{ fingerprint: string; result: ReceiptExportResult } | null>(null);
  const data = toReceiptData(order);
  const paperWidth = printerSettings.paperWidth;
  const columns = printerSettings.charactersPerLine;
  const exportWidth = paperWidth === "80mm" ? 576 : 384;
  const fingerprint = JSON.stringify({
    orderId: order.id,
    settings: receiptSettings,
    paperWidth,
    columns,
    logoWidthDots: printerSettings.logoWidthDots,
  });

  const dismissSheet = () => {
    if (sheetLifecycle.current === "closed" || sheetLifecycle.current === "dismissing") return;
    sheetLifecycle.current = "dismissing";
    void sheetRef.current?.dismiss();
  };

  useEffect(() => {
    if (!isOpen) {
      if (sheetLifecycle.current === "presenting" || sheetLifecycle.current === "presented") {
        dismissSheet();
      }
      return;
    }

    if (sheetLifecycle.current === "presented") {
      void sheetRef.current?.resize(0);
      return;
    }
    if (sheetLifecycle.current !== "closed") return;

    sheetLifecycle.current = "presenting";
    void sheetRef.current?.present(0).catch(() => {
      sheetLifecycle.current = "closed";
      onOpenChange(false);
    });
  }, [isOpen, onOpenChange]);

  const ensureExport = async () => {
    if (cachedExport.current?.fingerprint === fingerprint) return cachedExport.current.result;
    if (!receiptRef.current) throw new Error(t("orders.detail.receiptExportFailed"));
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const result = await captureReceiptPng(receiptRef, order.code, exportWidth);
    cachedExport.current = { fingerprint, result };
    return result;
  };

  const runExportAction = async (
    action: (result: ReceiptExportResult) => Promise<void>,
    success: string
  ) => {
    setIsBusy(true);
    try {
      await action(await ensureExport());
      toast.show({ variant: "success", label: success });
    } catch (error) {
      const code = error instanceof ReceiptExportError ? error.code : "CAPTURE_FAILED";
      const key =
        code === "PERMISSION_DENIED"
          ? "orders.detail.receiptPermissionDenied"
          : code === "MEDIA_LIBRARY_UNAVAILABLE"
            ? "orders.detail.receiptSaveUnavailable"
            : code === "SHARING_UNAVAILABLE"
              ? "orders.detail.receiptSharingUnavailable"
              : "orders.detail.receiptExportFailed";
      toast.show({
        variant: "destructive",
        label: t(key),
        description: error instanceof Error ? error.message : undefined,
      });
    }
    setIsBusy(false);
  };

  const handlePrint = async () => {
    dismissSheet();
    await onPrint();
  };

  return (
    <TrueSheet
      ref={sheetRef}
      detents={[0.84, 1]}
      presentation="page"
      maxContentWidth={720}
      scrollable
      grabber
      cornerRadius={24}
      onDidPresent={() => {
        sheetLifecycle.current = "presented";
      }}
      onWillDismiss={() => {
        sheetLifecycle.current = "dismissing";
      }}
      onDidDismiss={() => {
        sheetLifecycle.current = "closed";
        onOpenChange(false);
      }}
      header={
        <View className="bg-surface gap-2 px-6 pb-5 pr-16 pt-8">
          <Typography type="h4" weight="semibold">
            {t("orders.detail.previewReceipt")}
          </Typography>
          <Typography type="body-sm" muted>
            {order.code}
          </Typography>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-3 top-3"
            onPress={dismissSheet}
            accessibilityLabel={t("common.close")}
          >
            <AppIcon icon={AppIcons.close} size={20} color={themeColorForeground} />
          </Button>
        </View>
      }
      footer={
        <View
          className="flex-row gap-2 bg-surface border-t border-border pt-3"
          style={{
            paddingBottom: Math.max(insets.bottom, 12),
            paddingLeft: Math.max(insets.left, 16),
            paddingRight: Math.max(insets.right, 16),
          }}
        >
          <Button
            size="sm"
            className="min-w-0 flex-1 px-1"
            variant="outline"
            disabled={isBusy}
            onPress={() => void runExportAction(saveReceiptImage, t("orders.detail.receiptSaved"))}
          >
            <AppIcon icon={AppIcons.download} size={16} color={themeColorForeground} />
            {t("common.save")}
          </Button>
          <Button
            size="sm"
            className="min-w-0 flex-1 px-1"
            variant="outline"
            disabled={isBusy}
            onPress={() =>
              void runExportAction(
                (result) => shareReceiptImage(result, order.code),
                t("orders.detail.receiptShared")
              )
            }
          >
            <AppIcon icon={AppIcons.share} size={16} color={themeColorForeground} />
            {t("orders.detail.shareReceipt")}
          </Button>
          <Button
            size="sm"
            className="min-w-0 flex-1 px-1"
            variant="outline"
            disabled={isBusy}
            onPress={() => void handlePrint()}
          >
            <AppIcon icon={AppIcons.print} size={16} color={themeColorForeground} />
            {t("orders.detail.printReceipt")}
          </Button>
        </View>
      }
    >
      <ScrollView
        className="flex-1 bg-surface-secondary"
        contentContainerClassName="items-center px-4 pt-5 pb-17"
        showsVerticalScrollIndicator={false}
      >
        <ReceiptPaper
          ref={receiptRef}
          settings={receiptSettings}
          data={data}
          paperWidth={paperWidth}
          charactersPerLine={columns}
          logoWidthDots={printerSettings.logoWidthDots}
        />
      </ScrollView>
    </TrueSheet>
  );
}

function OrderNotFound({ iconColor, onBack }: { iconColor: string; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 justify-center bg-background">
      <EmptyState>
        <EmptyState.Header>
          <EmptyState.Media variant="icon">
            <AppIcon icon={AppIcons.receipt} size={20} color={iconColor} />
          </EmptyState.Media>
          <EmptyState.Title>{t("orders.detail.notFound")}</EmptyState.Title>
          <EmptyState.Description>{t("orders.detail.notFoundDescription")}</EmptyState.Description>
        </EmptyState.Header>
        <EmptyState.Content>
          <Button size="sm" variant="outline" onPress={onBack}>
            {t("common.goBack")}
          </Button>
        </EmptyState.Content>
      </EmptyState>
    </View>
  );
}

function OrderOverview({
  order,
  isCompact,
  foregroundColor,
  areaName,
  tableName,
  pickupTime,
  customerName,
}: {
  order: App.Data.Merchant.Order.OrderData;
  isCompact: boolean;
  foregroundColor: string;
  areaName: string | null;
  tableName: string | null;
  pickupTime: string | null;
  customerName: string | null;
}) {
  const { t } = useTranslation();
  const orderStatus = getOrderStatus(order.order_status);

  return (
    <>
      <Surface className="w-full p-5">
        <View className={cn("gap-4", !isCompact ? "flex-row items-start justify-between" : "")}>
          <View className="flex-1 gap-2">
            <View className="flex-row items-center gap-2 flex-wrap">
              <Typography type="h4" weight="bold" className="font-mono tabular-nums">
                {order.code}
              </Typography>
              <Chip variant={statusChipVariant(orderStatus.color)} size="sm">
                <Chip.Label>{t(`orders.status.${orderStatus.value}` as TranslationKey)}</Chip.Label>
              </Chip>
            </View>
            <Typography type="body-sm" muted>
              {formatDateTime(order.created_at)}
            </Typography>
            {order.cancellation_reason_code ? (
              <Typography type="body-xs" muted>
                {t("orders.detail.cancellationReason")}:{" "}
                {t(
                  `orders.cancellationReasons.${order.cancellation_reason_code}` as TranslationKey
                )}
              </Typography>
            ) : null}
          </View>
          <View className={cn("gap-1", isCompact ? "items-start" : "items-end")}>
            <Typography type="body-xs" muted>
              {t("common.total")}
            </Typography>
            <Typography type="h4" weight="bold" className="tabular-nums">
              {formatRupiah(order.total)}
            </Typography>
          </View>
        </View>
      </Surface>

      <View className="gap-2">
        <OrderTypePanel
          order={order}
          foregroundColor={foregroundColor}
          areaName={areaName}
          tableName={tableName}
          pickupTime={pickupTime}
          customerName={customerName}
        />
      </View>
    </>
  );
}

function OrderTypePanel({
  order,
  foregroundColor,
  areaName,
  tableName,
  pickupTime,
  customerName,
}: {
  order: App.Data.Merchant.Order.OrderData;
  foregroundColor: string;
  areaName: string | null;
  tableName: string | null;
  pickupTime: string | null;
  customerName: string | null;
}) {
  const { t } = useTranslation();
  const iconName =
    order.order_type === "dine-in"
      ? AppIcons.restaurant
      : order.order_type === "delivery"
        ? AppIcons.bicycle
        : AppIcons.bag;
  const orderTypeLabel =
    order.order_type === "dine-in"
      ? t("orders.dineIn")
      : order.order_type === "delivery"
        ? t("orders.delivery")
        : t("orders.takeaway");
  const orderTypeDescription =
    order.order_type === "dine-in"
      ? [areaName, tableName].filter(Boolean).join(" · ") || t("orders.detail.tableNotAssigned")
      : order.order_type === "delivery"
        ? (order.orderable?.address?.address ?? t("orders.detail.deliveryAddressNotSet"))
        : pickupTime
          ? t("orders.detail.pickupAt", { time: pickupTime })
          : t("orders.detail.pickupNotSpecified");

  return (
    <>
      <SectionTitle>{t("orders.detail.orderType")}</SectionTitle>
      <Surface className="w-full p-4 gap-3">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-secondary">
            <AppIcon icon={iconName} size={20} color={foregroundColor} />
          </View>
          <View className="flex-1 gap-0.5">
            <Typography type="body" weight="semibold">
              {orderTypeLabel}
            </Typography>
            <Typography type="body-xs" muted>
              {orderTypeDescription}
            </Typography>
          </View>
        </View>
        <DetailRow
          label={t("orders.detail.customer")}
          value={customerName ?? t("orders.detail.walkIn")}
        />
      </Surface>
    </>
  );
}

function DeliveryPanel({ orderable }: { orderable: App.Data.Merchant.Order.OrderOrderableData }) {
  const { t } = useTranslation();
  const tracking = orderable.tracking_status;
  const courier = orderable.courier;
  const address = orderable.address;
  const courierLabel = courier ? [courier.name, courier.service].filter(Boolean).join(" · ") : null;
  const addressLabel = address ? [address.address, address.city].filter(Boolean).join(", ") : null;

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-3">
        <SectionTitle>{t("orders.detail.delivery")}</SectionTitle>
        {tracking ? (
          <Chip variant={statusChipVariant(normalizeStatusColor(tracking))} size="sm">
            <Chip.Label>{tracking.label}</Chip.Label>
          </Chip>
        ) : null}
      </View>
      <Surface className="w-full p-4 gap-3">
        {courierLabel ? (
          <DetailRow label={t("orders.detail.courier")} value={courierLabel} />
        ) : null}
        {addressLabel ? (
          <DetailRow label={t("orders.detail.deliveryAddress")} value={addressLabel} />
        ) : null}
        {orderable.waybill_id ? (
          <DetailRow label={t("orders.detail.waybill")} value={orderable.waybill_id} />
        ) : null}
        {!tracking ? (
          <Typography type="body-xs" muted>
            {t("orders.detail.deliveryNotDispatched")}
          </Typography>
        ) : null}
      </Surface>
    </View>
  );
}

function OrderItemsPanel({
  order,
  isCompact,
}: {
  order: App.Data.Merchant.Order.OrderData;
  isCompact: boolean;
}) {
  const { t } = useTranslation();
  const items = extractOrderItems(order.products);

  return (
    <View className="flex-1 gap-4">
      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <SectionTitle>{t("orders.detail.orderItems")}</SectionTitle>
          <Typography type="body-xs" muted>
            {t(items.length === 1 ? "orders.itemOne" : "orders.itemOther", {
              count: items.length,
            })}
          </Typography>
        </View>
        <Surface className="w-full overflow-hidden">
          {items.map((item, index) => (
            <View
              key={`${order.products[index]?.product_id}-${item.name}-${item.subtotal}`}
              className={cn(
                "gap-2 px-4 py-3.5",
                index < items.length - 1 ? "border-b border-border" : ""
              )}
            >
              <View
                className={cn("gap-2", !isCompact ? "flex-row items-start justify-between" : "")}
              >
                <View className="flex-1 gap-0.5">
                  <Typography type="body-sm" weight="semibold">
                    {item.name}
                  </Typography>
                  <View className="flex-row items-center gap-1.5">
                    <Typography type="body-xs" muted className="tabular-nums">
                      {item.qty} x {formatRupiah(item.price)}
                    </Typography>
                    {item.originalPrice !== null ? (
                      <Typography type="body-xs" muted className="tabular-nums" strike>
                        {formatRupiah(item.originalPrice)}
                      </Typography>
                    ) : null}
                  </View>
                </View>
                <Typography type="body-sm" weight="semibold" className="tabular-nums">
                  {formatRupiah(item.subtotal)}
                </Typography>
              </View>
              {item.addOns.flatMap((addOn) =>
                addOn.options.map((option, optionIndex) => (
                  <View
                    key={`${addOn.name}-${option.name}-${optionIndex}`}
                    className="flex-row items-start justify-between gap-3 pl-2"
                  >
                    <Typography type="body-xs" muted className="flex-1">
                      + {addOn.name}: {option.name}
                    </Typography>
                    {option.price > 0 ? (
                      <Typography type="body-xs" muted className="tabular-nums">
                        {formatRupiah(option.price)}
                      </Typography>
                    ) : null}
                  </View>
                ))
              )}
              {order.products[index]?.notes ? (
                <Typography type="body-xs" muted italic>
                  {t("orders.detail.note", { note: order.products[index].notes ?? "" })}
                </Typography>
              ) : null}
            </View>
          ))}
        </Surface>
      </View>

      {order.notes ? (
        <View className="gap-2">
          <SectionTitle>{t("orders.detail.orderNotes")}</SectionTitle>
          <Surface className="w-full p-4">
            <Typography type="body-sm">{order.notes}</Typography>
          </Surface>
        </View>
      ) : null}
    </View>
  );
}

function OrderPaymentDetails({
  paymentStatus,
  paymentData,
  foregroundColor,
  onOpenQr,
  onPaymentExpire,
}: {
  paymentStatus: ReturnType<typeof usePaymentStatus>;
  paymentData: ReturnType<typeof getOrderPaymentColumnData>;
  foregroundColor: string;
  onOpenQr: () => void;
  onPaymentExpire: () => void;
}): React.JSX.Element {
  const { t } = useTranslation();
  const {
    paymentName,
    visiblePaymentDetailsRows,
    showQrUrl,
    paymentQrUrl,
    paymentLink,
    isPaymentPaid,
    isQrisPayment,
    hasQrImageUrl,
    canRefreshPayment,
    paymentExpiresAt,
    canShowQr,
    paymentExpired,
  } = paymentData;
  const target = countdownTimestamp(paymentExpiresAt);
  const countdownLabel = useCountdownLabel(target, t("orders.detail.expiresIn"));

  return (
    <Surface className="w-full p-4 gap-3">
      <DetailRow label={t("orders.detail.method")} value={paymentName} />
      {paymentExpired ? (
        <View className="rounded-lg bg-secondary p-3" accessibilityLiveRegion="polite">
          <Typography type="body-sm" weight="semibold" className="text-warning">
            {t("payment.expired")}
          </Typography>
        </View>
      ) : null}
      {canRefreshPayment && target !== null ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <Typography
            type="body-sm"
            weight="semibold"
            className="text-warning"
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {t("orders.detail.expiresIn")}
          </Typography>
          <Countdown
            to={target}
            variant="inline"
            size="sm"
            units={["hours", "minutes", "seconds"]}
            onComplete={onPaymentExpire}
            {...countdownLabel}
          />
        </View>
      ) : null}
      {visiblePaymentDetailsRows.length > 0 ? (
        <View className="gap-4 rounded-xl bg-secondary p-4">
          {visiblePaymentDetailsRows.map((row) => (
            <View key={row.label} className="gap-1.5">
              <Typography type="body-sm" muted>
                {row.label}
              </Typography>
              <Typography selectable type="body" weight="semibold">
                {row.value}
              </Typography>
            </View>
          ))}
        </View>
      ) : null}
      {showQrUrl ? (
        <Accordion hideSeparator className="rounded-lg bg-secondary px-3">
          <Accordion.Item value="qr-image-url">
            <Accordion.Trigger className="py-2.5">
              <Typography type="body-xs" weight="semibold" muted className="flex-1">
                {t("payment.qrImageUrl")}
              </Typography>
              <Accordion.Indicator />
            </Accordion.Trigger>
            <Accordion.Content className="pb-3">
              <Typography selectable type="body-xs">
                {paymentQrUrl ?? ""}
              </Typography>
            </Accordion.Content>
          </Accordion.Item>
        </Accordion>
      ) : null}
      <OrderPaymentQrPanel
        isVisible={!isPaymentPaid && !paymentExpired && isQrisPayment}
        paymentQrUrl={paymentQrUrl}
        paymentLink={paymentLink}
        hasQrImageUrl={hasQrImageUrl}
        foregroundColor={foregroundColor}
      />
      {canShowQr ? (
        <Button variant="primary" className="min-h-12" onPress={onOpenQr}>
          {t("orders.detail.showQris")}
        </Button>
      ) : null}
      <OrderPaymentRefresh
        isVisible={canRefreshPayment}
        isPending={paymentStatus.isPending}
        isError={paymentStatus.isError}
        error={paymentStatus.error}
        foregroundColor={foregroundColor}
        onRefresh={() => paymentStatus.mutate()}
      />
    </Surface>
  );
}

function OrderPaymentQrPanel({
  isVisible,
  paymentQrUrl,
  paymentLink,
  hasQrImageUrl,
  foregroundColor,
}: {
  isVisible: boolean;
  paymentQrUrl: string | null;
  paymentLink: string | null;
  hasQrImageUrl: boolean;
  foregroundColor: string;
}): React.JSX.Element | null {
  const { t } = useTranslation();
  if (!isVisible || (!paymentQrUrl && !paymentLink)) return null;

  return (
    <View className="gap-3 rounded-2xl bg-surface-secondary p-3">
      {paymentQrUrl && hasQrImageUrl ? (
        <View className="items-center gap-2">
          <Typography type="body-sm" weight="semibold" className="self-start">
            {t("orders.detail.qrisCode")}
          </Typography>
          <View className="rounded-xl bg-paper p-3">
            <Image
              source={{ uri: paymentQrUrl }}
              className="size-55"
              contentFit="contain"
              accessibilityLabel={t("orders.detail.qrisCode")}
            />
          </View>
        </View>
      ) : null}
      {paymentLink && /^https?:\/\//i.test(paymentLink) ? (
        <Button variant="outline" onPress={() => void Linking.openURL(paymentLink)}>
          <AppIcon icon={AppIcons.open} size={16} color={foregroundColor} />
          {t("orders.detail.openPaymentLink")}
        </Button>
      ) : null}
      {paymentLink && !hasQrImageUrl ? (
        <Accordion hideSeparator className="rounded-lg bg-secondary px-3">
          <Accordion.Item value="qr-image-url">
            <Accordion.Trigger className="py-2.5">
              <Typography type="body-xs" weight="semibold" muted className="flex-1">
                {t("payment.qrImageUrl")}
              </Typography>
              <Accordion.Indicator />
            </Accordion.Trigger>
            <Accordion.Content className="pb-3">
              <Typography selectable type="body-xs">
                {paymentLink}
              </Typography>
            </Accordion.Content>
          </Accordion.Item>
        </Accordion>
      ) : null}
    </View>
  );
}

function OrderPaymentRefresh({
  isVisible,
  isPending,
  isError,
  error,
  foregroundColor,
  onRefresh,
}: {
  isVisible: boolean;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  foregroundColor: string;
  onRefresh: () => void;
}): React.JSX.Element | null {
  const { t } = useTranslation();
  if (!isVisible)
    return isError ? (
      <Typography type="body-xs" className="text-destructive">
        {getErrorMessage(error)}
      </Typography>
    ) : null;

  return (
    <>
      <Button variant="ghost" onPress={onRefresh} disabled={isPending}>
        {isPending ? (
          <ActivityIndicator />
        ) : (
          <AppIcon icon={AppIcons.refresh} size={16} color={foregroundColor} />
        )}
        {t("orders.detail.refreshStatus")}
      </Button>
      {isError ? (
        <Typography type="body-xs" className="text-destructive">
          {getErrorMessage(error)}
        </Typography>
      ) : null}
    </>
  );
}

function OrderPaymentSummary({
  order,
  feeAmount,
}: {
  order: App.Data.Merchant.Order.OrderData;
  feeAmount: number;
}): React.JSX.Element {
  const { t } = useTranslation();

  return (
    <View className="gap-2">
      <SectionTitle>{t("orders.detail.summary")}</SectionTitle>
      <Surface className="w-full p-4 gap-3">
        <MoneyRow label={t("common.subtotal")} value={order.subtotal} />
        {order.tax && (order.tax.amount ?? 0) > 0 ? (
          <MoneyRow
            label={order.tax.name || t("orders.detail.tax")}
            value={order.tax.amount ?? 0}
          />
        ) : null}
        {order.payment_fee.charged_to_customer && feeAmount > 0 ? (
          <MoneyRow label={t("orders.detail.paymentFee")} value={feeAmount} />
        ) : null}
        <Separator />
        <MoneyRow label={t("common.total")} value={order.total} emphasized />
      </Surface>
    </View>
  );
}

function getOrderPaymentColumnData(
  order: App.Data.Merchant.Order.OrderData,
  expiredPaymentAt: string | null = null
) {
  const paymentName = extractPaymentName(order.payment);
  const paymentCode = order.payment.code?.toLowerCase() ?? "";
  const paymentGroup = order.payment.group_type?.toLowerCase() ?? "";
  const normalizedPaymentName = paymentName.toLowerCase();
  const isCashPayment =
    paymentCode.includes("cash") ||
    paymentGroup.includes("cash") ||
    normalizedPaymentName.includes("cash");
  const isQrisPayment =
    paymentCode.includes("qris") ||
    paymentGroup.includes("qris") ||
    normalizedPaymentName.includes("qris");
  const paymentDetailsRows = isCashPayment ? [] : extractPaymentDetailsRows(order.payment_details);
  const paymentExpiresAt = extractPaymentExpiry(order.payment_details);
  const paymentQrUrl = extractPaymentQrUrl({
    payment_details: order.payment_details,
    payment: order.payment,
  });
  const paymentLink =
    extractPaymentLink({ payment_details: order.payment_details, payment: order.payment }) ??
    paymentQrUrl;
  const isPaymentPaid = order.payment_status.is_successful;
  const effectivePaymentExpired = isPaymentExpired(
    order.payment_status,
    paymentExpiresAt,
    paymentExpiresAt !== null && paymentExpiresAt === expiredPaymentAt
  );
  const paymentStatusPresentation = getPaymentStatus(order.payment_status, {
    expiresAt: paymentExpiresAt,
    forceExpired: paymentExpiresAt !== null && paymentExpiresAt === expiredPaymentAt,
  });
  const buildVariant = Constants.expoConfig?.extra?.buildVariant;
  const hasQrImageUrl = !!paymentQrUrl && /^https?:\/\//i.test(paymentQrUrl);
  const showQrUrl =
    !isPaymentPaid &&
    !effectivePaymentExpired &&
    (buildVariant === "development" || buildVariant === "preview") &&
    hasQrImageUrl &&
    isQrisPayment;
  const visiblePaymentDetailsRows = paymentDetailsRows.filter(
    (row) => !hasQrImageUrl || row.value !== paymentQrUrl
  );
  const canShowQr = !isPaymentPaid && !!paymentQrUrl && !effectivePaymentExpired && isQrisPayment;
  const feeAmount = extractNumber(order.payment_fee);
  const canRefreshPayment =
    !isPaymentPaid && !isCashPayment && !!paymentExpiresAt && !effectivePaymentExpired;

  return {
    showPaymentFirst: !isPaymentPaid && !effectivePaymentExpired && !isCashPayment,
    paymentStatusPresentation,
    paymentName,
    paymentQrUrl,
    paymentLink,
    isPaymentPaid,
    isQrisPayment,
    hasQrImageUrl,
    showQrUrl,
    visiblePaymentDetailsRows,
    paymentExpiresAt,
    paymentExpired: effectivePaymentExpired,
    canShowQr,
    feeAmount,
    canRefreshPayment,
  };
}

function OrderPaymentColumn({
  order,
  isCompact,
  foregroundColor,
  isPrinting,
  onPrint,
}: {
  order: App.Data.Merchant.Order.OrderData;
  isCompact: boolean;
  foregroundColor: string;
  isPrinting: boolean;
  onPrint: () => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [expiredPaymentAt, setExpiredPaymentAt] = useState<string | null>(null);
  const paymentStatus = usePaymentStatus(order.id);
  const updateStatus = useUpdateOrderStatus();
  const activeMerchant = useAuth((state) => state.activeMerchant);
  const canCancel = hasMerchantFeature(activeMerchant?.features, "cancellation");
  const paymentData = getOrderPaymentColumnData(order, expiredPaymentAt);

  return (
    <>
      <View className="gap-5">
        {!paymentData.showPaymentFirst ? (
          <OrderItemsPanel order={order} isCompact={isCompact} />
        ) : null}
        <View className="gap-2">
          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <SectionTitle>
              {paymentData.showPaymentFirst
                ? t("orders.detail.paymentInstructions")
                : t("orders.detail.payment")}
            </SectionTitle>
            <Chip
              variant={statusChipVariant(paymentData.paymentStatusPresentation.color)}
              size="sm"
            >
              <Chip.Label>
                {t(
                  `orders.paymentStatus.${paymentData.paymentStatusPresentation.value}` as TranslationKey
                )}
              </Chip.Label>
            </Chip>
          </View>
          <OrderPaymentDetails
            paymentStatus={paymentStatus}
            paymentData={paymentData}
            foregroundColor={foregroundColor}
            onOpenQr={() => setIsQrOpen(true)}
            onPaymentExpire={() => {
              if (paymentData.paymentExpiresAt) setExpiredPaymentAt(paymentData.paymentExpiresAt);
            }}
          />
        </View>

        {paymentData.showPaymentFirst ? (
          <OrderItemsPanel order={order} isCompact={isCompact} />
        ) : null}

        {order.order_type === "delivery" && order.orderable ? (
          <DeliveryPanel orderable={order.orderable} />
        ) : null}

        <OrderPaymentSummary order={order} feeAmount={paymentData.feeAmount} />

        <View className="flex-row gap-3">
          <OrderCancelAction
            status={getOrderStatus(order.order_status).value}
            orderId={order.id}
            isPending={updateStatus.isPending}
            error={updateStatus.isError ? updateStatus.error : null}
            canCancel={canCancel}
            onUpdate={updateStatus.mutate}
          />
          <Button
            variant="outline"
            className="flex-1"
            disabled={isPrinting}
            onPress={() => void onPrint()}
          >
            {isPrinting ? (
              <ActivityIndicator />
            ) : (
              <AppIcon icon={AppIcons.print} size={18} color={foregroundColor} />
            )}
            {isPrinting ? t("orders.detail.printingReceipt") : t("orders.detail.printReceipt")}
          </Button>
        </View>
      </View>

      <PaymentQrDialog
        isOpen={isQrOpen && paymentData.canShowQr}
        onOpenChange={setIsQrOpen}
        code={order.code}
        qrUrl={paymentData.paymentQrUrl ?? ""}
        total={order.total}
        expiresAt={paymentData.paymentExpiresAt}
      />
    </>
  );
}

export default function OrderDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const themeColorMuted = useCSSVariable("--color-muted-foreground") as string;
  const { data: order, isLoading, isError, error, refetch } = useOrder(id);

  if (isLoading)
    return (
      <View className="flex-1 items-center justify-center gap-3 py-20">
        <Spinner />
        <Typography type="body-sm" muted>
          {t("orders.detail.loading")}
        </Typography>
      </View>
    );
  if (isError) return <RequestError error={error} onRetry={() => void refetch()} />;
  if (!order) {
    return <OrderNotFound iconColor={themeColorMuted} onBack={() => router.back()} />;
  }

  return <OrderDetailContent order={order} />;
}

function OrderDetailContent({ order }: { order: App.Data.Merchant.Order.OrderData }) {
  const { t } = useTranslation();
  const { isCompact } = useResponsiveLayout();
  const [isReceiptPreviewOpen, setIsReceiptPreviewOpen] = useState(false);
  const themeColorForeground = useCSSVariable("--color-foreground") as string;
  const { isPrinting, prompt, setPrompt, handlePromptAction, printReceipt } = useReceiptPrinter();

  const { data: tables } = useTables();
  const customerName = extractCustomerName(order.customer);
  const tableName = extractTableName(order.orderable);
  const orderAreaName =
    order.orderable && "area_name" in order.orderable
      ? String((order.orderable as unknown as Record<string, unknown>).area_name ?? "") || null
      : null;
  const matchedTable = tables?.find((table) => table.id === order.orderable?.table_id);
  const areaName = orderAreaName ?? matchedTable?.area_name ?? null;
  const pickupTime = formatPickupTime(order.orderable?.pickup_time);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              variant="ghost"
              onPress={() => setIsReceiptPreviewOpen(true)}
              accessibilityLabel={t("orders.detail.previewReceipt")}
            >
              <AppIcon icon={AppIcons.receipt} size={21} color={themeColorForeground} />
            </Button>
          ),
        }}
      />
      <View className="flex-1 bg-background">
        <ScrollView className="flex-1" contentContainerClassName="px-4 py-6 pb-10 md:px-6">
          <View className="w-full max-w-3xl self-center gap-5">
            <OrderOverview
              order={order}
              isCompact={isCompact}
              foregroundColor={themeColorForeground}
              areaName={areaName}
              tableName={tableName}
              pickupTime={pickupTime}
              customerName={customerName}
            />

            <View className="gap-5">
              <OrderPaymentColumn
                order={order}
                isCompact={isCompact}
                foregroundColor={themeColorForeground}
                isPrinting={isPrinting}
                onPrint={() => {
                  void printReceipt(order, "reprint");
                }}
              />
            </View>
          </View>
        </ScrollView>
        <ReceiptPreviewSheet
          order={order}
          isOpen={isReceiptPreviewOpen}
          onOpenChange={setIsReceiptPreviewOpen}
          onPrint={async () => {
            await printReceipt(order, "reprint");
          }}
        />
        <PrinterPromptDialog
          prompt={prompt}
          onClose={() => setPrompt(null)}
          onAction={handlePromptAction}
        />
      </View>
    </>
  );
}
