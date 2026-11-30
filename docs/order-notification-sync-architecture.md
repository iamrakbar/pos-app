# Order Notification and Cache Synchronization Architecture

## Objective

Use backend events to notify the POS app about customer order creation, order status changes, and payment status changes while keeping TanStack Query caches responsive and correct.

Push notifications should be treated as a cache-refresh signal, not as the authoritative source of order state. Push delivery can be delayed, duplicated, reordered, collapsed, or missed, and background JavaScript execution is not guaranteed by the operating system.

An update received from the backend is also not an optimistic update. The server mutation has already happened. In this document, the immediate UI change is called an **event-driven cache patch**, followed by reconciliation with the API.

## Recommended Delivery Model

Use a hybrid delivery model:

```text
Backend transaction
  → durable domain event
  → foreground real-time transport, when available
  → push notification for background alerts
  → immediate cache patch, when safe
  → query invalidation and API reconciliation
  → canonical server state wins
```

The transports serve different purposes:

- WebSocket or SSE provides reliable low-latency updates while the app is active.
- Push notifications alert the user while the app is backgrounded and act as a refresh hint.
- App-resume synchronization recovers events that were missed by either transport.
- Optional active polling can be used as a fallback when a real-time connection is unavailable.

For the first implementation, push notifications plus query invalidation are sufficient. WebSocket or SSE can be added later without changing the event-processing contract.

## Event Contract

Backend events should use a versioned, idempotent payload:

```ts
type OrderEvent = {
  eventId: string;
  eventVersion: 1;
  aggregateVersion: number;
  type: "order.created" | "order.status_updated" | "payment.status_updated";
  merchantId: string;
  orderId: string;
  occurredAt: string;
  data?: {
    order?: App.Data.Merchant.Order.OrderListData;
    orderStatus?: App.Data.Merchant.Order.OrderStatusDetailData;
    paymentStatus?: App.Data.Merchant.Order.OrderPaymentStatusDetailData;
  };
};
```

Field responsibilities:

- `eventId` supports duplicate detection.
- `eventVersion` allows the payload schema to evolve.
- `aggregateVersion` establishes ordering for events affecting the same order.
- `merchantId` prevents an event from being applied to the wrong active merchant.
- `orderId` identifies the affected detail and list entries.
- `data` may contain canonical server values for an immediate cache patch.

Do not include customer PII, card information, access tokens, or other sensitive values in the push payload. The API remains responsible for authorization and complete data retrieval.

## Client Event Processing

All transports should call one central event processor rather than editing TanStack Query caches independently:

```ts
async function processOrderEvent(queryClient: QueryClient, event: OrderEvent) {
  // 1. Validate the event schema and supported version.
  // 2. Confirm event.merchantId matches the active merchant.
  // 3. Ignore a previously processed eventId.
  // 4. Ignore an aggregateVersion older than the cached version.
  // 5. Apply a safe canonical cache patch when sufficient data is present.
  // 6. Invalidate affected queries to reconcile with the API.
  // 7. Persist the event cursor/version after successful processing.
}
```

The processor must be idempotent because the same event may arrive through both a foreground connection and a push notification.

## TanStack Query Strategy

### Order detail

When the event includes a complete canonical status value, patch the cached order immediately:

```ts
queryClient.setQueryData(["order", event.orderId], (current) =>
  current
    ? {
        ...current,
        order_status: event.data?.orderStatus ?? current.order_status,
        payment_status: event.data?.paymentStatus ?? current.payment_status,
      }
    : current
);
```

Then reconcile the visible detail:

```ts
queryClient.invalidateQueries({
  queryKey: ["order", event.orderId],
  refetchType: "active",
});
```

### Order lists

Status and payment changes may be patched into cached `['orders', filter]` infinite-query pages when the event contains the full canonical status object.

The patch must respect each list filter:

- Remove an order when its new status no longer matches the cached list filter.
- Update it in place when it still matches.
- Do not insert it into another filtered list unless the complete list-row data is available.

Invalidate all order lists afterward:

```ts
queryClient.invalidateQueries({
  queryKey: ["orders"],
  refetchType: "active",
});
```

Active queries refetch immediately. Inactive query variants are marked stale and reconcile when mounted.

### New orders

New orders are harder to patch safely because order lists are filtered, sorted, paginated, and represented as infinite queries.

For `order.created`:

1. Invalidate all `['orders']` queries.
2. Optionally prepend the new order only when the event contains complete `OrderListData`.
3. Only prepend it to list variants whose filters match the new order.
4. Avoid inserting duplicates when the event is delivered more than once.
5. Reconcile with the API to correct ordering, pagination metadata, and totals.

Do not construct a partial order from the notification title or body and insert it into the cache.

### Dashboard and derived data

Order creation, completion, rejection, and successful payment can affect dashboard counters and revenue aggregates. Mark dashboard queries stale after those events:

```ts
queryClient.invalidateQueries({ queryKey: ["dashboard"] });
```

Other derived queries should be invalidated only when the event can affect them.

## Reusing Existing Cache Logic

The project already patches order status in `src/hooks/db/use-orders.ts` and payment status in `src/hooks/db/use-payment-status.ts`.

Extract the reusable cache operations into non-hook functions, for example:

```text
src/lib/orders/order-cache.ts
  applyOrderCreatedEvent(queryClient, event)
  applyOrderStatusEvent(queryClient, event)
  applyPaymentStatusEvent(queryClient, event)
  invalidateOrderEventQueries(queryClient, event)
```

Both local mutations and incoming backend events should use these functions. This prevents the notification path from developing different list-filtering or status-mapping behavior.

## Foreground, Background, and Cold Start

### Foreground

When the app is active:

- Prefer WebSocket or SSE for immediate delivery when available.
- Process foreground push notifications through the same event processor.
- Patch safe canonical fields for immediate feedback.
- Reconcile active queries with the API.

### Background

Do not rely on JavaScript executing in the background to keep the React Query cache current. The operating system may display the notification without starting the application code.

The notification should alert the user. Correctness is restored when the app resumes or the user opens the notification.

### Notification tap and cold start

When a notification is opened:

1. Validate its event metadata.
2. Navigate to `/orders/{orderId}` when the user is authorized for its merchant.
3. Fetch the canonical order detail.
4. Process any recoverable event metadata through the central event processor.

Handle both the live response listener and the last notification response used to launch the app.

## Missed-Event Recovery

At minimum, invalidate relevant data whenever the app returns to the foreground:

```ts
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }
});
```

The preferred long-term design is a cursor-based event synchronization endpoint:

```http
GET /order-events?after=<lastEventCursor>
```

The server returns every authorized event after the cursor and the next cursor. The client persists the latest successfully applied cursor. On startup, reconnection, and foreground resume, it requests and processes missed events before considering itself synchronized.

This provides correctness without requiring push notifications to be reliable or forcing every resume to reload all historical order data.

## Backend Reliability

Create notification events with a transactional outbox:

```text
Database transaction:
  create or update order/payment
  insert outbox event
Commit

Outbox worker:
  publish real-time event
  send push notification
  mark delivery attempt
```

The outbox prevents a successful order/payment transaction from losing its notification event when a separate queue or push operation fails.

Delivery workers must be retryable and idempotent. Delivery success does not mean the client processed the event, so the API and cursor-based synchronization remain authoritative.

## Device Token Lifecycle

Register push tokens by installation rather than storing one token directly on a user record. A suggested server model includes:

- Installation ID
- Expo/device push token
- User ID
- Merchant IDs or current merchant association
- Platform and app version
- Last-seen timestamp
- Active/revoked state

The client should:

1. Request notification permission only after user interaction.
2. Obtain and register a push token after permission is granted.
3. Listen for token rotation and update the backend registration.
4. Associate the installation with the authenticated user and authorized merchants.
5. Deactivate the registration on logout.
6. Let the backend deactivate tokens reported as invalid by the push provider.

## Proposed Rollout

### Phase 1: Push as a refresh signal

- Add installation/token registration endpoints.
- Send versioned order and payment event metadata.
- Process foreground notification events.
- Patch canonical status data when present.
- Invalidate order detail, order lists, and relevant dashboard queries.
- Reconcile all order data on app resume.
- Navigate to the order detail when a notification is opened.

### Phase 2: Reliable foreground real time

- Add authenticated WebSocket or SSE delivery.
- Route real-time and push events through the same processor.
- Add connection health and active polling fallback.
- Deduplicate events received from multiple transports.

### Phase 3: Incremental recovery

- Add the cursor-based event synchronization endpoint.
- Persist the last processed cursor and per-order version.
- Recover missed events on startup, reconnect, and resume.
- Add observability for delivery latency, missed-event recovery, invalid tokens, and event-processing failures.

## Recommendation

Use push-triggered cache patching and invalidation for the first version, but never make push delivery responsible for data correctness.

The target design is:

```text
canonical API state
  + durable backend events
  + idempotent client event processing
  + foreground real-time transport
  + background push alerts
  + resume/cursor reconciliation
```

This gives the POS interface immediate feedback while remaining correct when notifications arrive late, out of order, more than once, or not at all.
