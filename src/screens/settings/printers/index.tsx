import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, EmptyState, Frame, Typography, Skeleton, Fab, PlusIcon } from "panelui-native";
import { useCSSVariable } from "uniwind";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useRouter } from "expo-router";
import type { JSX } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { usePrinterStore, type SavedPrinter } from "@/stores/use-printer-store";
import { useTranslation } from "@/stores/use-locale";
import type { Translate } from "@/locales";

function getPrinterTarget(printer: SavedPrinter, t: Translate) {
  if (printer.connection === "bluetooth")
    return (
      printer.macAddress || printer.selectedDeviceId || t("printerManagement.noBluetoothAddress")
    );
  return `${printer.ipAddress || t("printerManagement.noIpAddress")}:${printer.port || "9100"}`;
}

export default function PrintersScreen(): JSX.Element {
  const fabInsets = useSafeAreaInsets();
  const { t } = useTranslation();
  const router = useRouter();
  const printers = usePrinterStore((s) => s.printers);
  const selectedPrinterId = usePrinterStore((s) => s.selectedPrinterId);
  const hasHydrated = usePrinterStore((s) => s.hasHydrated);
  const selectPrinter = usePrinterStore((s) => s.selectPrinter);
  const [mutedColor, primaryColor] = useCSSVariable([
    "--color-muted-foreground",
    "--color-primary",
  ]) as [string, string];
  const addPrinter = () => router.push("/settings/printers/new");
  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-4 py-6 pb-24 md:px-6">
        <View className="mx-auto w-full max-w-3xl">
          {!hasHydrated ? (
            <Frame variant="plain">
              <Frame.Panel>
                {[0, 1, 2].map((index) => (
                  <Frame.Row key={index}>
                    <Frame.Media>
                      <Skeleton
                        className="size-6 rounded-md"
                        label={index === 0 ? t("printerManagement.loading") : undefined}
                      />
                    </Frame.Media>
                    <Frame.Content>
                      <View className="gap-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-3 w-2/3" />
                      </View>
                    </Frame.Content>
                    <Frame.Actions>
                      <Skeleton className="size-6 rounded-full" />
                    </Frame.Actions>
                  </Frame.Row>
                ))}
              </Frame.Panel>
            </Frame>
          ) : printers.length === 0 ? (
            <EmptyState variant="card">
              <EmptyState.Header>
                <EmptyState.Media variant="icon">
                  <AppIcon icon={AppIcons.print} size={24} color={mutedColor} />
                </EmptyState.Media>
                <EmptyState.Title>{t("printerManagement.empty")}</EmptyState.Title>
                <EmptyState.Description>
                  {t("printerManagement.emptyDescription")}
                </EmptyState.Description>
              </EmptyState.Header>
            </EmptyState>
          ) : (
            <Frame variant="plain">
              <Frame.Panel>
                {printers.map((printer, index) => (
                  <PrinterListItem
                    key={printer.id}
                    divided={index > 0}
                    printer={printer}
                    selected={printer.id === selectedPrinterId}
                    mutedColor={mutedColor}
                    primaryColor={primaryColor}
                    onSelect={() => selectPrinter(printer.id)}
                    onOpen={() => router.push(`/settings/printers/${printer.id}`)}
                  />
                ))}
              </Frame.Panel>
            </Frame>
          )}
        </View>
      </ScrollView>
      <Fab
        icon={<PlusIcon size={22} />}
        placement="bottom-right"
        style={{ bottom: Math.max(fabInsets.bottom, 24), right: 24, zIndex: 50 }}
        accessibilityLabel={t("printerManagement.addAccessibility")}
        onPress={addPrinter}
      />
    </View>
  );
}

function PrinterListItem({
  printer,
  divided,
  selected,
  mutedColor,
  primaryColor,
  onSelect,
  onOpen,
}: {
  printer: SavedPrinter;
  divided: boolean;
  selected: boolean;
  mutedColor: string;
  primaryColor: string;
  onSelect: () => void;
  onOpen: () => void;
}): JSX.Element {
  const { t } = useTranslation();
  const name = printer.name || t("printerManagement.unnamed");
  return (
    <Frame.Row divided={divided}>
      <Frame.Content>
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={t("printerManagement.openAccessibility", { printer: name })}
          className="min-h-16 flex-row items-start gap-3 py-1"
        >
          <AppIcon icon={AppIcons.print} size={22} color={mutedColor} />
          <View className="flex-1 gap-1">
            <Typography weight="semibold">{name}</Typography>
            <Typography type="body-sm" muted>
              {printer.connection === "bluetooth"
                ? t("printerManagement.bluetooth")
                : t("printerManagement.network")}{" "}
              · {printer.paperWidth}
            </Typography>
            <Typography type="body-sm" muted>
              {getPrinterTarget(printer, t)}
            </Typography>
          </View>
        </Pressable>
      </Frame.Content>
      <Frame.Actions>
        <Button
          variant="ghost"
          size="icon"
          className="min-h-12 min-w-12"
          accessibilityRole="radio"
          accessibilityState={{ checked: selected }}
          accessibilityLabel={t("printerManagement.selectAccessibility", { printer: name })}
          onPress={onSelect}
        >
          <AppIcon
            icon={selected ? AppIcons.checkmarkCircle : AppIcons.radioOff}
            size={24}
            color={selected ? primaryColor : mutedColor}
          />
        </Button>
      </Frame.Actions>
    </Frame.Row>
  );
}
