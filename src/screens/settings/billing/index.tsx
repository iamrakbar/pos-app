import type { Translate } from "@/locales";
import type { Dispatch, SetStateAction, JSX } from "react";
import type { EdgeInsets } from "react-native-safe-area-context";
import { getErrorMessage } from "@/api/api-error";
import {
  getSubscriptionPayments,
  getSubscriptionPaymentStatus,
  type SubscriptionPayment,
} from "@/api/endpoints/subscription";
import { AppIcons } from "@/components/common/app-icons";
import { LOADING_PLACEHOLDER_KEYS } from "@/components/common/loading-placeholder-keys";
import NavigationFrameRow from "@/components/common/navigation-frame-row";
import RequestError from "@/components/common/request-error";
import { useAccountProfile } from "@/hooks/db/use-account-profile";
import {
  subscriptionHistoryKey,
  subscriptionKey,
  useSubscriptionBilling,
  useSubscriptionHistory,
} from "@/hooks/db/use-subscription-billing";
import { startSubscriptionCheckout } from "@/services/subscription-checkout";
import { en } from "@/locales/en";
import { getLocaleTag } from "@/locales";
import { openSubscriptionSnap } from "@/services/subscription-snap";
import { useAuth } from "@/stores/use-auth";
import { useTranslation } from "@/stores/use-locale";
import {
  canManageSubscription,
  getSubscriptionPaymentAction,
  requiresPlanChangeConfirmation,
} from "@/utils/subscription-billing";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "expo-router";
import {
  Accordion,
  Alert,
  Badge,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  Frame,
  Item,
  RadioGroup,
  Skeleton,
  Typography,
  useToast,
} from "panelui-native";
import { useEffect, useRef, useState } from "react";
import { AppState, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

type BillingAction =
  | { kind: "checkout"; planKey: string; confirmedPaymentId?: string }
  | { kind: "resume" | "refresh"; paymentId: string };

type CheckoutConfirmation = {
  planKey: string;
  pending: SubscriptionPayment;
};

export default function BillingScreen() {
  const merchantId = useAuth((state) => state.merchantId);
  const { t } = useTranslation();

  if (!merchantId) {
    return (
      <EmptyState>
        <EmptyState.Title>{t("billing.noMerchant")}</EmptyState.Title>
      </EmptyState>
    );
  }

  return <MerchantBilling key={merchantId} merchantId={merchantId} />;
}

function MerchantBilling({ merchantId }: { merchantId: string }) {
  const { locale, t } = useTranslation();
  const { toast } = useToast();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const account = useAccountProfile();
  const canCheckout = canManageSubscription(account.data?.role) && !account.isError;
  const merchantName = useAuth((state) => state.activeMerchant?.name);
  const iconColor = useCSSVariable("--color-muted-foreground") as string;
  const [historyOpen, setHistoryOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [historyPaymentId, setHistoryPaymentId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const { summary, plans } = useSubscriptionBilling(merchantId);
  const history = useSubscriptionHistory(merchantId, page, historyOpen);
  const current = summary.data;
  const [planKey, setPlanKey] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [confirmation, setConfirmation] = useState<CheckoutConfirmation | null>(null);
  const [payment, setPayment] = useState<SubscriptionPayment | null>(null);
  const [needsFreshPlan, setNeedsFreshPlan] = useState(false);
  const [browserBlocked, setBrowserBlocked] = useState(false);
  const returningPaymentId = useRef<string | null>(null);
  const requestInProgress = useRef(false);

  const formatAmount = (amount: number, currency?: string) =>
    new Intl.NumberFormat(
      getLocaleTag(locale),
      currency
        ? { style: "currency", currency, maximumFractionDigits: currency === "IDR" ? 0 : undefined }
        : undefined
    ).format(amount);
  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString(getLocaleTag(locale), { dateStyle: "medium" });
  const formatPaymentDate = (value: string) =>
    new Date(value).toLocaleString(getLocaleTag(locale), {
      dateStyle: "medium",
      timeStyle: "short",
    });
  const paymentLabel = (status: string) =>
    Object.hasOwn(en.billing.paymentStatus, status)
      ? t(`billing.paymentStatus.${status as keyof typeof en.billing.paymentStatus}`)
      : status;

  const onMerchantScreen = () =>
    useAuth.getState().merchantId === merchantId && navigation.isFocused();

  const openSnap = async (record: SubscriptionPayment) => {
    if (!record.snap_token || !onMerchantScreen()) return;
    returningPaymentId.current = record.id;
    const showBrowserAction = () => {
      if (!historyOpen) setPlansOpen(true);
    };
    try {
      const opened = await openSubscriptionSnap(record.snap_token);
      setBrowserBlocked(!opened);
      if (opened) setPlansOpen(false);
      if (!opened) {
        returningPaymentId.current = null;
        showBrowserAction();
      }
    } catch (error) {
      returningPaymentId.current = null;
      setBrowserBlocked(true);
      showBrowserAction();
      throw error;
    }
  };

  const { mutate, isPending } = useMutation({
    scope: { id: `billing:${merchantId}` },
    retry: false,
    mutationFn: async (action: BillingAction) => {
      setBrowserBlocked(false);
      let record: SubscriptionPayment;
      if (action.kind === "checkout") {
        const selected = plans.data?.find((plan) => plan.key === action.planKey && plan.enabled);
        if (!canCheckout || !account.data || !selected || current === undefined) return;
        if (current && !accepted) return;

        // The server keeps at most one pending checkout and puts it on the newest page.
        const latest = await getSubscriptionPayments(merchantId);
        const pending = latest.data.find((item) => item.payment_status === "pending");
        if (!onMerchantScreen()) return;
        if (
          pending &&
          requiresPlanChangeConfirmation(pending, action.planKey, action.confirmedPaymentId)
        ) {
          setConfirmation({ planKey: action.planKey, pending });
          return;
        }

        record = await startSubscriptionCheckout(merchantId, account.data.id, action.planKey);
        setAccepted(false);
        setPage(1);
      } else {
        if (action.kind === "resume" && !canCheckout) return;
        record = await getSubscriptionPaymentStatus(merchantId, action.paymentId);
      }

      if (useAuth.getState().merchantId !== merchantId) return;
      setPayment(record);
      setNeedsFreshPlan(false);
      queryClient.setQueriesData<Awaited<ReturnType<typeof getSubscriptionPayments>>>(
        { queryKey: subscriptionHistoryKey(merchantId) },
        (previous) =>
          previous && {
            ...previous,
            data: previous.data.map((item) => (item.id === record.id ? record : item)),
          }
      );
      void queryClient.invalidateQueries({ queryKey: subscriptionKey(merchantId) });
      if (record.payment_status === "settlement") {
        returningPaymentId.current = null;
        void queryClient.invalidateQueries({ queryKey: ["merchant-profile", merchantId] });
      }

      const next = getSubscriptionPaymentAction(record);
      if (next === "open" && action.kind !== "refresh") {
        await openSnap(record);
      } else if (next === "choose-plan") {
        setNeedsFreshPlan(true);
        setHistoryOpen(false);
        setPlanKey(record.plan_key);
        setAccepted(false);
        setPlansOpen(true);
      }
    },
    onError: (error, action) => {
      if (!onMerchantScreen()) return;
      toast.show({ variant: "destructive", label: getErrorMessage(error) });
      if (action.kind === "checkout") {
        void queryClient.invalidateQueries({ queryKey: subscriptionKey(merchantId) });
      }
    },
    onSettled: () => {
      requestInProgress.current = false;
    },
  });

  function run(action: BillingAction) {
    if (requestInProgress.current || isPending) return;
    requestInProgress.current = true;
    mutate(action);
  }

  useEffect(() => {
    function refreshAfterReturn() {
      const paymentId = returningPaymentId.current;
      if (!paymentId) return;
      returningPaymentId.current = null;
      mutate({ kind: "refresh", paymentId });
    }

    if (Platform.OS === "web") {
      window.addEventListener("focus", refreshAfterReturn);
      return () => window.removeEventListener("focus", refreshAfterReturn);
    }

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshAfterReturn();
    });
    return () => subscription.remove();
  }, [mutate]);

  const selectedPlan = plans.data?.find((plan) => plan.key === planKey && plan.enabled);
  const showCheckoutActions = canCheckout && plans.data?.some((plan) => plan.enabled);
  const meta = history.data?.meta;
  const accessFlags = current
    ? ([
        [t("billing.acceptOrders"), current.can_accept_orders],
        [t("billing.manageOrders"), current.can_manage_existing_orders],
        [t("billing.viewFinancials"), current.can_access_financials],
        [t("billing.recoverAccess"), current.can_recover],
      ] as const)
    : [];

  const paymentFeedback = (
    <BillingPaymentFeedback
      {...{
        payment,
        browserBlocked,
        t,
        isPending,
        run,
        canCheckout,
        needsFreshPlan,
        paymentLabel,
        formatDate,
        openSnap,
        toast,
      }}
    />
  );

  return (
    <>
      <BillingSummary
        insets={insets}
        t={t}
        summary={summary}
        current={current}
        merchantName={merchantName}
        formatDate={formatDate}
        accessFlags={accessFlags}
        iconColor={iconColor}
        setPage={setPage}
        setHistoryOpen={setHistoryOpen}
        historyOpen={historyOpen}
        plansOpen={plansOpen}
        paymentFeedback={paymentFeedback}
        canCheckout={canCheckout}
        setPlansOpen={setPlansOpen}
      />
      <BillingPlans
        planKey={planKey}
        plansOpen={plansOpen}
        setPlansOpen={setPlansOpen}
        t={t}
        account={account}
        canCheckout={canCheckout}
        paymentFeedback={paymentFeedback}
        plans={plans}
        selectedPlan={selectedPlan}
        setPlanKey={setPlanKey}
        isPending={isPending}
        formatAmount={formatAmount}
        showCheckoutActions={showCheckoutActions}
        current={current}
        accepted={accepted}
        setAccepted={setAccepted}
        confirmation={confirmation}
        run={run}
      />
      <BillingHistory
        historyOpen={historyOpen}
        setHistoryOpen={setHistoryOpen}
        setHistoryPaymentId={setHistoryPaymentId}
        insets={insets}
        t={t}
        historyPaymentId={historyPaymentId}
        payment={payment}
        paymentFeedback={paymentFeedback}
        meta={meta}
        page={page}
        history={history}
        formatPaymentDate={formatPaymentDate}
        canCheckout={canCheckout}
        isPending={isPending}
        run={run}
        formatAmount={formatAmount}
        paymentLabel={paymentLabel}
        setPage={setPage}
      />
      <PlanChangeDialog
        confirmation={confirmation}
        dismiss={() => setConfirmation(null)}
        disabled={isPending || !canCheckout}
        formatAmount={formatAmount}
        onContinue={(confirmed) =>
          run({
            kind: "checkout",
            planKey: confirmed.planKey,
            confirmedPaymentId: confirmed.pending.id,
          })
        }
      />
    </>
  );
}

function BillingSummary({
  insets,
  t,
  summary,
  current,
  merchantName,
  formatDate,
  accessFlags,
  iconColor,
  setPage,
  setHistoryOpen,
  historyOpen,
  plansOpen,
  paymentFeedback,
  canCheckout,
  setPlansOpen,
}: {
  insets: EdgeInsets;
  t: Translate;
  summary: ReturnType<typeof useSubscriptionBilling>["summary"];
  current: ReturnType<typeof useSubscriptionBilling>["summary"]["data"];
  merchantName: string | undefined;
  formatDate: (value: string) => string;
  accessFlags:
    | never[]
    | readonly [
        readonly [string, boolean],
        readonly [string, boolean],
        readonly [string, boolean],
        readonly [string, boolean],
      ];
  iconColor: string;
  setPage: Dispatch<SetStateAction<number>>;
  setHistoryOpen: Dispatch<SetStateAction<boolean>>;
  historyOpen: boolean;
  plansOpen: boolean;
  paymentFeedback: JSX.Element | null;
  canCheckout: boolean;
  setPlansOpen: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <>
      <View
        className="flex-1 bg-background"
        style={{
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        <ScrollView className="flex-1" contentContainerClassName="flex-grow">
          <View className="mx-auto w-full max-w-3xl grow gap-6 px-4 py-4 md:px-6">
            <View className="gap-3">
              <Typography type="h4" accessibilityRole="header">
                {t("billing.currentSubscription")}
              </Typography>
              {summary.isPending && (
                <Card>
                  <Card.Header className="gap-2 pb-4">
                    <View className="flex-row items-center justify-between">
                      <Skeleton className="h-5 w-2/5" label={t("billing.loadingSubscription")} />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </View>
                    <Skeleton className="h-4 w-1/3" />
                  </Card.Header>
                  <Card.Content className="flex-row gap-6">
                    <View className="gap-2">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-6 w-28" />
                    </View>
                    <View className="gap-2">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-6 w-10" />
                    </View>
                  </Card.Content>
                </Card>
              )}
              {summary.isError && (
                <RequestError error={summary.error} onRetry={() => void summary.refetch()} />
              )}
              {current === null && (
                <EmptyState variant="card" size="sm">
                  <EmptyState.Header>
                    <EmptyState.Title>{t("billing.noSubscription")}</EmptyState.Title>
                    {merchantName && (
                      <EmptyState.Description>{merchantName}</EmptyState.Description>
                    )}
                  </EmptyState.Header>
                </EmptyState>
              )}
              <SubscriptionDetails
                current={current}
                merchantName={merchantName}
                t={t}
                formatDate={formatDate}
                accessFlags={accessFlags}
              />
            </View>

            <Frame variant="plain">
              <Frame.Panel>
                <NavigationFrameRow
                  icon={AppIcons.receipt}
                  color={iconColor}
                  label={t("billing.history")}
                  description={t("billing.historyDescription")}
                  onPress={() => {
                    setPage(1);
                    setHistoryOpen(true);
                  }}
                />
              </Frame.Panel>
            </Frame>

            {!historyOpen && !plansOpen && paymentFeedback}
            <Button
              variant={canCheckout ? "primary" : "outline"}
              onPress={() => setPlansOpen(true)}
            >
              {canCheckout && current ? t("billing.renew") : t("billing.plans")}
            </Button>
          </View>
        </ScrollView>
      </View>
    </>
  );
}
function BillingPlans({
  planKey,
  plansOpen,
  setPlansOpen,
  t,
  account,
  canCheckout,
  paymentFeedback,
  plans,
  selectedPlan,
  setPlanKey,
  isPending,
  formatAmount,
  showCheckoutActions,
  current,
  accepted,
  setAccepted,
  confirmation,
  run,
}: {
  planKey: string;
  plansOpen: boolean;
  setPlansOpen: Dispatch<SetStateAction<boolean>>;
  t: Translate;
  account: ReturnType<typeof useAccountProfile>;
  canCheckout: boolean;
  paymentFeedback: JSX.Element | null;
  plans: ReturnType<typeof useSubscriptionBilling>["plans"];
  selectedPlan:
    NonNullable<ReturnType<typeof useSubscriptionBilling>["plans"]["data"]>[number] | undefined;
  setPlanKey: Dispatch<SetStateAction<string>>;
  isPending: boolean;
  formatAmount: (amount: number, currency?: string) => string;
  showCheckoutActions: boolean | undefined;
  current: ReturnType<typeof useSubscriptionBilling>["summary"]["data"];
  accepted: boolean;
  setAccepted: Dispatch<SetStateAction<boolean>>;
  confirmation: CheckoutConfirmation | null;
  run: (action: BillingAction) => void;
}) {
  const planCards = plans.data?.map((plan) => {
    const details = (
      <View className="gap-2">
        <View>
          <Typography weight="semibold">{plan.name}</Typography>
          {plan.period_label && (
            <Typography type="body-sm" muted>
              {plan.period_label}
            </Typography>
          )}
        </View>
        {plan.description && (
          <Typography type="body-sm" muted>
            {plan.description}
          </Typography>
        )}
        <View>
          <Typography type="h4">{formatAmount(plan.gross_amount, plan.currency)}</Typography>
          <Typography type="body-sm" muted>
            {t("billing.taxIncluded", { amount: formatAmount(plan.tax_amount, plan.currency) })}
          </Typography>
        </View>
        {!plan.enabled && (
          <Badge className="self-start" size="sm" variant="secondary">
            {t("billing.unavailable")}
          </Badge>
        )}
      </View>
    );

    return canCheckout ? (
      <RadioGroup.Item key={plan.key} value={plan.key} disabled={!plan.enabled}>
        {details}
      </RadioGroup.Item>
    ) : (
      <Card key={plan.key}>
        <Card.Header>{details}</Card.Header>
      </Card>
    );
  });

  return (
    <>
      <BottomSheet open={plansOpen} onOpenChange={setPlansOpen}>
        <BottomSheet.Content size="full" className="mx-auto w-full max-w-3xl">
          <BottomSheet.Header title={t("billing.plans")} />
          <BottomSheet.Body contentContainerClassName="gap-3" showsVerticalScrollIndicator>
            {account.isError && (
              <RequestError error={account.error} onRetry={() => void account.refetch()} />
            )}
            {account.data && !canCheckout && !account.isError && (
              <Typography type="body-sm" muted>
                {t("billing.readOnly")}
              </Typography>
            )}
            {paymentFeedback}
            {plans.isPending &&
              LOADING_PLACEHOLDER_KEYS.slice(0, 2).map((slot, index) => (
                <Card key={slot}>
                  <Card.Header className="gap-2 p-4">
                    <Skeleton
                      className="h-5 w-1/3"
                      label={index === 0 ? t("billing.loadingPlans") : undefined}
                    />
                    <Skeleton className="h-4 w-3/5" />
                    <Skeleton className="mt-2 h-6 w-28" />
                    <Skeleton className="h-3 w-24" />
                  </Card.Header>
                </Card>
              ))}
            {plans.isError && (
              <RequestError error={plans.error} onRetry={() => void plans.refetch()} />
            )}
            {plans.data?.length === 0 && <Typography muted>{t("billing.noPlans")}</Typography>}
            {canCheckout && !!plans.data?.length && (
              <RadioGroup
                variant="card"
                value={selectedPlan?.key ?? ""}
                onValueChange={setPlanKey}
                disabled={isPending}
              >
                {planCards}
              </RadioGroup>
            )}
            {!canCheckout && planCards}
          </BottomSheet.Body>
          <BillingCheckoutActions
            planKey={planKey}
            showCheckoutActions={showCheckoutActions}
            current={current}
            accepted={accepted}
            setAccepted={setAccepted}
            isPending={isPending}
            t={t}
            selectedPlan={selectedPlan}
            confirmation={confirmation}
            run={run}
          />
        </BottomSheet.Content>
      </BottomSheet>
    </>
  );
}
function BillingHistory({
  historyOpen,
  setHistoryOpen,
  setHistoryPaymentId,
  insets,
  t,
  historyPaymentId,
  payment,
  paymentFeedback,
  meta,
  page,
  history,
  formatPaymentDate,
  canCheckout,
  isPending,
  run,
  formatAmount,
  paymentLabel,
  setPage,
}: {
  historyOpen: boolean;
  setHistoryOpen: Dispatch<SetStateAction<boolean>>;
  setHistoryPaymentId: Dispatch<SetStateAction<string | null>>;
  insets: EdgeInsets;
  t: Translate;
  historyPaymentId: string | null;
  payment: App.Data.Merchant.Subscription.SubscriptionPaymentData | null;
  paymentFeedback: JSX.Element | null;
  meta: { current_page: number; last_page: number; per_page: number; total: number } | undefined;
  page: number;
  history: ReturnType<typeof useSubscriptionHistory>;
  formatPaymentDate: (value: string) => string;
  canCheckout: boolean;
  isPending: boolean;
  run: (action: BillingAction) => void;
  formatAmount: (amount: number, currency?: string) => string;
  paymentLabel: (status: string) => string;
  setPage: Dispatch<SetStateAction<number>>;
}) {
  return (
    <>
      <BottomSheet
        open={historyOpen}
        onOpenChange={(open) => {
          setHistoryOpen(open);
          if (!open) setHistoryPaymentId(null);
        }}
      >
        <BottomSheet.Content
          size="full"
          style={{
            paddingLeft: Math.max(20, insets.left + 8),
            paddingRight: Math.max(20, insets.right + 8),
          }}
        >
          <BottomSheet.Header title={t("billing.history")} />
          {historyPaymentId && payment?.id === historyPaymentId && (
            <View className="mb-3">{paymentFeedback}</View>
          )}
          <BottomSheet.Body key={meta?.current_page ?? page} showsVerticalScrollIndicator>
            {history.isPending && (
              <Item.Group>
                {LOADING_PLACEHOLDER_KEYS.slice(0, 4).map((slot, index) => (
                  <Item key={slot}>
                    <Item.Content className="gap-2">
                      <Skeleton
                        className="h-4 w-3/5"
                        label={index === 0 ? t("billing.loadingHistory") : undefined}
                      />
                      <Skeleton className="h-3 w-2/5" />
                    </Item.Content>
                    <Item.Actions className="flex-col items-end gap-2">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-12 rounded-full" />
                    </Item.Actions>
                  </Item>
                ))}
              </Item.Group>
            )}
            {history.isError && (
              <RequestError error={history.error} onRetry={() => void history.refetch()} />
            )}
            {history.data?.data.length === 0 && (
              <EmptyState variant="card" size="sm">
                <EmptyState.Header>
                  <EmptyState.Title>{t("billing.noPayments")}</EmptyState.Title>
                </EmptyState.Header>
              </EmptyState>
            )}
            {history.data && (
              <Item.Group>
                {history.data.data.map((entry, index) => (
                  <View key={entry.id}>
                    {index > 0 && <Item.Separator />}
                    <Item>
                      <Item.Content>
                        <Item.Title>{entry.plan_name ?? entry.plan_key}</Item.Title>
                        <Item.Description>{formatPaymentDate(entry.created_at)}</Item.Description>
                        {canCheckout && entry.payment_status === "pending" && (
                          <Button
                            className="mt-2 self-start"
                            variant="outline"
                            size="sm"
                            loading={isPending && historyPaymentId === entry.id}
                            disabled={isPending || history.isPlaceholderData}
                            onPress={() => {
                              setHistoryPaymentId(entry.id);
                              run({ kind: "resume", paymentId: entry.id });
                            }}
                          >
                            {t("billing.payNow")}
                          </Button>
                        )}
                      </Item.Content>
                      <Item.Actions className="flex-col items-end gap-2">
                        <Typography type="body-sm" weight="semibold">
                          {formatAmount(entry.amount)}
                        </Typography>
                        <Badge
                          size="sm"
                          variant={
                            entry.payment_status === "settlement"
                              ? "success"
                              : entry.payment_status === "pending"
                                ? "warning"
                                : "secondary"
                          }
                        >
                          {paymentLabel(entry.payment_status)}
                        </Badge>
                      </Item.Actions>
                    </Item>
                  </View>
                ))}
              </Item.Group>
            )}
          </BottomSheet.Body>
          <BillingHistoryPagination
            meta={meta}

            history={history}
            page={page}

            isPending={isPending}
            setPage={setPage}
            t={t}
          />
        </BottomSheet.Content>
      </BottomSheet>
    </>
  );
}

function SubscriptionDetails({
  current,
  merchantName,
  t,
  formatDate,
  accessFlags,
}: {
  current: ReturnType<typeof useSubscriptionBilling>["summary"]["data"];
  merchantName: string | undefined;
  t: Translate;
  formatDate: (value: string) => string;
  accessFlags:
    | never[]
    | readonly [
        readonly [string, boolean],
        readonly [string, boolean],
        readonly [string, boolean],
        readonly [string, boolean],
      ];
}) {
  return (
    <>
      {current && (
        <Card>
          <Card.Header className="pb-4">
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Card.Title>{current.plan_name ?? current.plan_key}</Card.Title>
              <Badge variant={current.is_active ? "success" : "secondary"}>
                {current.status.label}
              </Badge>
            </View>
            {merchantName && <Card.Description>{merchantName}</Card.Description>}
          </Card.Header>
          <Card.Content className="gap-3">
            <View className="flex-row flex-wrap gap-x-6 gap-y-2">
              <View>
                <Typography type="body-sm" muted>
                  {t("billing.endsAt")}
                </Typography>
                <Typography type="h4">
                  {current.ends_at ? formatDate(current.ends_at) : "—"}
                </Typography>
              </View>
              <View>
                <Typography type="body-sm" muted>
                  {t("billing.daysRemaining")}
                </Typography>
                <Typography type="h4">{current.days_remaining}</Typography>
              </View>
            </View>
          </Card.Content>
          <Card.Footer variant="panel" className="flex-col items-stretch py-1">
            <Accordion variant="ghost">
              <Accordion.Item value="access">
                <Accordion.Trigger className="px-0">
                  <Accordion.Title>
                    {t("billing.access", {
                      state:
                        current.access_state === "active"
                          ? t("common.active")
                          : current.access_state === "inactive"
                            ? t("common.inactive")
                            : current.access_state === "grace"
                              ? t("billing.grace")
                              : current.access_state === "suspended"
                                ? t("billing.suspended")
                                : current.access_state,
                    })}
                  </Accordion.Title>
                  <Accordion.Indicator />
                </Accordion.Trigger>
                <Accordion.Content className="gap-2 px-0">
                  {accessFlags.map(([label, allowed]) => (
                    <View
                      key={label}
                      className="flex-row flex-wrap items-center justify-between gap-2"
                    >
                      <Typography type="body-sm">{label}</Typography>
                      <Badge size="sm" variant={allowed ? "success" : "secondary"}>
                        {allowed ? t("billing.allowed") : t("billing.unavailable")}
                      </Badge>
                    </View>
                  ))}
                </Accordion.Content>
              </Accordion.Item>
            </Accordion>
          </Card.Footer>
        </Card>
      )}
    </>
  );
}
function BillingCheckoutActions({
  planKey,
  showCheckoutActions,
  current,
  accepted,
  setAccepted,
  isPending,
  t,
  selectedPlan,
  confirmation,
  run,
}: {
  planKey: string;
  showCheckoutActions: boolean | undefined;
  current: ReturnType<typeof useSubscriptionBilling>["summary"]["data"];
  accepted: boolean;
  setAccepted: Dispatch<SetStateAction<boolean>>;
  isPending: boolean;
  t: Translate;
  selectedPlan:
    NonNullable<ReturnType<typeof useSubscriptionBilling>["plans"]["data"]>[number] | undefined;
  confirmation: CheckoutConfirmation | null;
  run: (action: BillingAction) => void;
}) {
  return (
    <>
      <BottomSheet.Footer>
        {showCheckoutActions && (
          <View className="w-full gap-3">
            {current && (
              <Checkbox
                checked={accepted}
                onCheckedChange={setAccepted}
                disabled={isPending}
                label={t("billing.agreeTerms")}
              />
            )}
            <Button
              loading={isPending}
              disabled={
                !selectedPlan || current === undefined || (!!current && !accepted) || !!confirmation
              }
              onPress={() => run({ kind: "checkout", planKey })}
            >
              {current ? t("billing.renew") : t("billing.continueToPayment")}
            </Button>
          </View>
        )}
      </BottomSheet.Footer>
    </>
  );
}
function BillingHistoryPagination({
  meta,

  history,
  page,

  isPending,
  setPage,
  t,
}: {
  meta: { current_page: number; last_page: number; per_page: number; total: number } | undefined;

  history: ReturnType<typeof useSubscriptionHistory>;
  page: number;

  isPending: boolean;
  setPage: Dispatch<SetStateAction<number>>;
  t: Translate;
}) {
  return (
    <>
      {meta && meta.last_page > 1 && (
        <BottomSheet.Footer className="pb-2">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={history.isPlaceholderData && page < meta.current_page}
              disabled={meta.current_page <= 1 || isPending || history.isPlaceholderData}
              onPress={() => setPage(meta.current_page - 1)}
            >
              {t("billing.previous")}
            </Button>
            <Typography type="body-sm" muted>
              {t("billing.page", { page: meta.current_page, total: meta.last_page })}
            </Typography>
            <Button
              variant="outline"
              size="sm"
              loading={history.isPlaceholderData && page > meta.current_page}
              disabled={
                meta.current_page >= meta.last_page || isPending || history.isPlaceholderData
              }
              onPress={() => setPage(meta.current_page + 1)}
            >
              {t("billing.next")}
            </Button>
          </View>
        </BottomSheet.Footer>
      )}
    </>
  );
}
function BillingPaymentFeedback({
  needsFreshPlan,
  paymentLabel,
  formatDate,
  openSnap,
  toast,
  payment,
  browserBlocked,
  t,
  isPending,
  run,
  canCheckout,
}: {
  needsFreshPlan: boolean;
  paymentLabel: (status: string) => string;
  formatDate: (value: string) => string;
  openSnap: (payment: SubscriptionPayment) => Promise<void>;
  toast: ReturnType<typeof useToast>["toast"];
  payment: SubscriptionPayment | null;
  browserBlocked: boolean;
  t: Translate;
  isPending: boolean;
  run: (action: BillingAction) => void;
  canCheckout: boolean;
}) {
  return (
    payment && (
      <Alert
        accessibilityLiveRegion="polite"
        variant={
          payment.payment_status === "settlement" ? "success" : needsFreshPlan ? "warning" : "info"
        }
      >
        <Alert.Indicator />
        <Alert.Content className="gap-2">
          <Alert.Title>
            {t("billing.paymentUpdate", { status: paymentLabel(payment.payment_status) })}
          </Alert.Title>
          {needsFreshPlan && <Alert.Description>{t("billing.freshCheckout")}</Alert.Description>}
          {!needsFreshPlan &&
            payment.new_ends_at &&
            ["pending", "settlement"].includes(payment.payment_status) && (
              <Alert.Description>
                {t("billing.newEndsAt", { date: formatDate(payment.new_ends_at) })}
              </Alert.Description>
            )}
          {browserBlocked && getSubscriptionPaymentAction(payment) === "open" && canCheckout && (
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onPress={() => {
                void openSnap(payment).catch((error) =>
                  toast.show({ variant: "destructive", label: getErrorMessage(error) })
                );
              }}
            >
              {t("billing.openSnap")}
            </Button>
          )}
          {payment.payment_status === "pending" && !needsFreshPlan && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isPending}
              onPress={() => run({ kind: "refresh", paymentId: payment.id })}
            >
              {t("billing.refreshStatus")}
            </Button>
          )}
        </Alert.Content>
      </Alert>
    )
  );
}

function PlanChangeDialog({
  confirmation,
  dismiss,
  disabled,
  formatAmount,
  onContinue,
}: {
  confirmation: CheckoutConfirmation | null;
  dismiss: () => void;
  disabled: boolean;
  formatAmount: (amount: number) => string;
  onContinue: (confirmation: CheckoutConfirmation) => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={!!confirmation}
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
    >
      <Dialog.Content>
        <Dialog.Title>{t("billing.changePlan")}</Dialog.Title>
        <Dialog.Description>
          {confirmation &&
            t("billing.replacePending", {
              plan: confirmation.pending.plan_name ?? confirmation.pending.plan_key,
              amount: formatAmount(confirmation.pending.amount),
            })}
        </Dialog.Description>
        <Dialog.Footer>
          <Dialog.Close>
            <Button variant="ghost" size="sm">
              {t("common.cancel")}
            </Button>
          </Dialog.Close>
          <Button
            size="sm"
            disabled={disabled}
            onPress={() => {
              if (!confirmation) return;
              dismiss();
              onContinue(confirmation);
            }}
          >
            {t("billing.continue")}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
