# Kitchen Display System and Orders Display Modes Plan

## Recommendation

Implement two related features with shared order-domain code but separate product surfaces:

1. Keep **Orders** as the transaction-management screen and add a persisted **List / Cards** display
   switch. List remains the default and current behavior.
2. Add **Kitchen Display** as a dedicated `/kds` route and drawer destination. KDS is an operational
   workflow, not a third visual style for Orders.

This separation is recommended because the screens answer different questions:

| Surface | Primary question | Important content | Primary action |
| --- | --- | --- | --- |
| Orders List | What transactions exist? | Payment, total, customer, status | Open detail |
| Orders Cards | What transactions exist at a glance? | Same summary in a scan-friendly grid | Open detail |
| KDS | What must the kitchen prepare now? | Items, quantities, modifiers, notes, elapsed time | Advance status |

Making KDS another Orders display mode would mix a paid/role-restricted workflow into a general
view preference, complicate navigation and authorization, and force one screen to carry conflicting
payment and preparation priorities. A separate route also allows KDS to evolve toward full-screen
tablet operation, audible new-order alerts, keep-awake behavior, station filtering, and richer
real-time delivery without destabilizing normal order management.

The features should still share API functions, query keys, mappers, status mutations, formatting,
and reusable order presentation components.

## Current Application Findings

### Orders UI

`src/screens/orders/index.tsx` currently provides:

- Status filters for All, New, Processing, and Completed.
- A paginated React Native `FlatList` with pull-to-refresh and infinite pagination.
- A summary row with code, order status, service context, customer, total, time, payment status, and
  item count.
- Navigation to `/orders/[id]` for full detail.

`src/screens/orders/detail/index.tsx` already provides the full preparation data and the status
transition action:

- Product quantities, per-product notes, add-ons, and options.
- Order-level notes.
- Dine-in table or takeaway pickup context.
- `new -> process -> completed` transitions through the existing status mutation.

### Existing API fit

The existing merchant API already supplies the required operations:

| Need | Existing operation | Fit |
| --- | --- | --- |
| Orders List and Cards | `GET /orders` | Good; summary payload is sufficient |
| KDS active queues | `GET /orders?filter[order_status]=...` | Good; query New and Processing separately |
| KDS item contents | `GET /orders/{id}` | Functionally sufficient; requires detail hydration |
| Accept/start preparation | `PATCH /orders/{id}/status` with `process` | Good |
| Finish preparation | `PATCH /orders/{id}/status` with `completed` | Good |
| Paid/order status presentation | Existing order mappers | Good |

The generated `OrderListData` contains only `products_count`; it does not contain product lines or
notes. The generated `OrderData` does contain `products`, add-ons, line notes, and order notes.
Therefore:

- Do not pretend a summary card is a kitchen ticket.
- Do not render KDS from `OrderListData` alone.
- Do not make an uncached detail request on every render or polling tick.

### Existing future-gating data

The current API model already exposes two useful inputs:

- `MerchantUserProfileData.role` and `role_label` from `/me`.
- `MerchantProfileData.features: string[]` from the merchant profile endpoint.

These are good seams for future role permissions and pricing-plan entitlements. They are not yet a
complete authorization model, and client-side hiding must never replace backend authorization.

## Orders List / Cards Experience

### Display switch

Place a compact List / Cards control in the Orders toolbar:

- On medium and wide layouts, align it at the trailing end of the filter toolbar.
- On compact layouts, place it on its own compact row so status filters retain horizontal space.
- Keep active status filters visible when changing display mode.
- Use `ToggleButtonGroup` and `ToggleButton` from the installed `heroui-native-pro` package with
  `selectionMode="single"`, `disallowEmptySelection`, and `isDetached`.
- Use short labels and meaningful list/grid icons. Each option needs an accessibility label and a
  selected state announcement.
- Keep both options the same size to avoid toolbar layout shift.

The installed Pro package exposes the required toggle-group API. Do not hand-roll a segmented
control from unrelated Pressables.

### Preference behavior

Persist the selection locally because it is a device/user preference, not server order data:

```ts
type OrdersDisplayMode = "list" | "cards";
```

Store it in a small versioned Zustand/MMKV preference store. Scope the stored value by merchant ID
and, once the authenticated user ID is available in app state, by user ID. Until then, merchant
scope is the minimum safe boundary. Default to `list` for existing users.

Do not put KDS in this preference type. KDS is a route and capability, not a display preference.

### Cards layout

Cards must remain transactional summaries and must use only `OrderListData`:

- Header: order code, status `Chip`, and creation time.
- Body: dine-in area/table or takeaway pickup, customer when present, and item count.
- Footer: total and payment state, with the whole card opening order detail.
- Use `Card`, `Card.Header`, `Card.Body`, and `Card.Footer` from `heroui-native`.
- Use semantic `Chip` colors from the existing status mapper; do not introduce arbitrary status
  colors.
- Apply `tabular-nums` to code-adjacent timers, totals, and counts.
- Keep descriptions to two lines and make sibling cards use consistent padding and content
  alignment.
- Do not nest another `Surface` inside each Card or add a second shadow.

Use a virtualized grid rather than a wrapping `ScrollView`:

| Viewport | Columns | Page padding |
| --- | --- | --- |
| Compact | 1 | 16 |
| Medium | 2 | 24 |
| Wide | 3, subject to a sensible card minimum width | 24 |

When `numColumns` changes, remount the `FlatList` with a layout-specific key as required by React
Native. Keep pagination, pull-to-refresh, empty state, loading state, and error state identical
between List and Cards. Extract a shared orders-collection controller so switching presentation
does not start a second query or lose the current status filter.

## Dedicated KDS Experience

### Navigation

Add `/kds` as a sibling drawer route under the authenticated app:

```text
src/app/(app)/kds/
  _layout.tsx
  index.tsx
src/screens/kds/
  index.tsx
  components/
```

Add the drawer item only when the capability resolver says KDS is visible. The route must also
enforce the same decision so a deep link cannot bypass the drawer. Render the gate outside the KDS
screen component so denied users never mount its polling queries.

### Board structure

KDS initially has two active lanes:

- **New**: waiting to be accepted or started.
- **Preparing**: currently in process.

Completed orders leave the board after the successful mutation. Normal Orders remains the place to
review history, payment, cancellations, and completed transactions.

Responsive behavior:

- Wide tablet/desktop: New and Preparing are side-by-side sibling columns with independent
  virtualized lists.
- Compact phone: show one lane at a time using `Tabs` from `heroui-native`, with counts in the labels
  if the component anatomy supports them cleanly.
- Medium portrait tablet: start with one lane at a time if card width would become cramped; verify
  with actual kitchen hardware before choosing two columns.

Do not use the Pro `SplitView` for the board. Its draggable top/bottom sections describe resizable
panels, not parallel status lanes, and add gesture complexity without improving the kitchen task.

### KDS ticket design

Each kitchen ticket should contain only preparation-relevant information:

1. Header: code, service context/table, status, and elapsed time.
2. Body: quantity-first product lines, modifiers/add-ons directly beneath each item, then line notes.
3. Order note: visually distinct but neutral unless it represents an actual warning.
4. Footer: one full-width primary action—Start for New, Complete for Preparing.

Use HeroUI `Card` and `Chip` with semantic surface and status tokens. Keep cards structurally
consistent even when an order has no notes or modifiers. Avoid totals, payment method, QR status,
customer email/phone, and decorative imagery; they distract from preparation. Customer name may be
shown only if operations confirm the kitchen uses it to identify handoff.

Elapsed time should be derived locally from `created_at`, displayed with tabular numerals, and
updated at minute precision. Do not refetch an order just to update a timer. If urgency thresholds
are added, define them as configuration and use warning/danger only for genuine operational
thresholds—not merely to make older cards colorful.

Status mutations must:

- Disable only the affected ticket action while pending.
- Optimistically move New to Preparing and remove completed tickets.
- Roll back both lanes on error.
- Announce success or failure accessibly without requiring a modal.
- Prevent repeated presses from sending duplicate transitions.
- Reconcile all `orders` list caches and the individual `order` cache.

## Existing-API Data Strategy

### MVP approach: no new endpoint

Use the existing API in two layers:

1. Query `new` and `process` order lists separately, sorted oldest-first for kitchen priority.
2. Merge their IDs into a stable active-order set.
3. Hydrate full detail with TanStack Query `useQueries`, keyed as the existing `["order", id]` cache.
4. Fetch details only for IDs that are new, missing, invalidated, or stale. Cached detail must not be
   requested again on every list polling interval.
5. Render a ticket only when its detail is available; render a stable per-ticket skeleton while it
   hydrates so the board does not jump.

Polling policy:

- Poll active list queries approximately every 5 seconds for the first release; make the interval a
  named constant, not inline magic.
- Poll only while the KDS route is focused, the app is active, and network state is online.
- Pause background polling and refetch immediately when focus/connectivity returns.
- Keep manual refresh available and show a subtle last-updated/live state in the toolbar.
- Do not poll every detail query. Order contents are effectively a snapshot after checkout unless
  the backend introduces editing.
- Preserve cached data during transient failures and show a non-blocking stale/offline indicator.

The current `useUpdateOrderStatus` removes an order from a cache whose filter no longer matches,
but it does not insert it into an already-cached destination lane and only invalidates order detail
on settlement. Extend its cache reconciliation or invalidate the active order-list queries so a New
ticket appears in Preparing immediately and is then confirmed by the server.

### Scale boundary and preferred API optimization

The existing-API approach is acceptable for an MVP with a moderate active queue because TanStack
Query deduplicates and retains hydrated order detail. It still creates one detail request per newly
observed order and two recurring list requests.

Before high-volume rollout, prefer a backward-compatible enhancement to the existing list endpoint,
not a separate duplicate KDS API:

```http
GET /orders?filter[order_status]=new&include=products
```

or another backend-approved sparse/include convention. The richer representation should add only
the immutable fields KDS needs: product lines, add-ons, line notes, and order notes. Do not silently
assume this parameter exists; the current Postman contract does not document it.

Real-time push/SSE/WebSocket support is not present in the existing app API. Polling is therefore
the correct first transport. Encapsulate refresh policy behind the KDS query hook so a future
real-time transport can invalidate the same query keys without rewriting UI components.

## Roles, Feature Locks, and Pricing Readiness

Introduce a capability layer now, even if the first rollout grants access broadly:

```ts
type AppCapability =
  | "orders.view"
  | "orders.change_display"
  | "kds.view"
  | "kds.update_status";

type CapabilityDecision = {
  allowed: boolean;
  reason?: "role" | "feature" | "loading" | "unavailable";
};
```

The resolver should combine:

- User role data from the existing account-profile query.
- Merchant feature keys from `MerchantProfileData.features`.
- A temporary rollout policy while backend role/feature contracts are being finalized.

Recommended commercial boundary:

- List / Cards switch: base Orders capability initially, because it is a presentation preference.
- KDS route and status actions: separate `kds` entitlement suitable for a paid plan.
- If pricing later separates read-only KDS from kitchen operations, keep `kds.view` and
  `kds.update_status` distinct.

Implementation rules:

- Centralize feature-key strings and role mapping in one capability module; never scatter
  `features.includes("kds")` or role-name comparisons through screens and drawer components.
- Treat a backend 401/403 as authoritative even if the client gate allowed access.
- Distinguish a paid-feature denial from a role denial so future UI can show Upgrade versus Ask an
  administrator without changing the KDS screen.
- Do not hardcode guessed role names. Confirm the backend role vocabulary and permissions first.
- Keep locked routes from mounting data queries.
- Clear capability-related query data on logout and merchant changes through the existing query
  cache lifecycle.
- Feature visibility is not security; status-transition authorization must remain on the server.

Suggested locations:

```text
src/features/access/capabilities.ts
src/features/access/use-capability.ts
src/components/common/capability-gate.tsx
```

The gate should support hidden navigation and a dedicated denied state, but should not contain
pricing copy. Upgrade messaging can be added later when plan metadata and purchase flows are
defined.

## Shared Domain Refactor

Before adding the new surfaces, split `src/screens/orders/index.tsx` so querying and presentation do
not remain in one large file:

```text
src/screens/orders/
  index.tsx
  components/order-list.tsx
  components/order-row.tsx
  components/order-summary-card.tsx
  components/orders-toolbar.tsx
  order-presenter.ts
src/screens/kds/
  index.tsx
  components/kds-board.tsx
  components/kds-lane.tsx
  components/kds-ticket.tsx
  hooks/use-kds-orders.ts
src/stores/use-orders-view-store.ts
```

Share normalized presentation data rather than making KDS import components from the Orders screen.
A domain presenter can derive code, status, service context, customer, formatted pickup time, and
elapsed time. KDS and Orders should then select only the fields appropriate to their workflows.

Keep API ownership in the existing endpoint and query layers:

- Extend `src/api/endpoints/orders.ts` only for supported query parameters.
- Reuse `src/hooks/db/use-orders.ts` query keys and status mutation.
- Extend `src/api/mappers/order.ts` for normalized KDS line data rather than parsing loose API values
  inside ticket components.

## Implementation Phases

### Phase 1: Orders presentation foundation

- Extract current row, toolbar, and shared order-summary presenter without changing behavior.
- Add the merchant-scoped List / Cards preference store.
- Add the Pro detached single-select toggle group.
- Implement the virtualized summary-card grid.
- Preserve filters, refresh, pagination, empty/error/loading states, and detail navigation.
- Add English and Indonesian strings and accessibility labels.

This phase is independently shippable and does not require KDS entitlement work.

### Phase 2: Capability boundary

- Add the capability vocabulary, resolver, hook, and route gate.
- Wire existing `/me` role and merchant `features` inputs without guessing final role mappings.
- Decide the temporary rollout rule and the future server feature key with backend/product owners.
- Add drawer visibility and direct-route denial behavior.
- Add explicit handling for backend feature/permission 403 responses.

### Phase 3: KDS MVP on existing APIs

- Add the dedicated KDS route and drawer destination.
- Query New and Processing lanes separately.
- Hydrate active details through existing `order` query keys.
- Implement focus/app/network-aware polling and manual refresh.
- Build responsive lanes and preparation-focused KDS tickets.
- Reconcile optimistic status changes across both lane caches.
- Add stale/offline state and last-updated feedback.
- Localize all visible and accessibility text.

### Phase 4: Operational hardening

- Test with realistic active-order volume and poor connectivity.
- Add a configurable audible new-order alert only after product approval; respect device silent mode
  and provide a mute control.
- Evaluate `expo-keep-awake` for dedicated kitchen tablets. This is a client dependency, not an API
  requirement, and should be opt-in while KDS is visible.
- Add station/category filtering only when the backend exposes reliable preparation routing data.
- Add observability for poll failures, detail-hydration latency, status-transition failure rate, and
  active-ticket count without logging customer details or notes.

### Phase 5: API optimization if volume requires it

- Measure requests per new order and board hydration time.
- Add an optional richer representation to the existing list API if thresholds are exceeded.
- Preserve the summary response as the default for Orders.
- Replace detail fan-out behind `useKdsOrders` without changing ticket components.
- Consider real-time invalidation only after the backend defines an authenticated event contract.

## Validation Plan

### Orders List / Cards

- Display mode persists after app restart and is isolated by merchant.
- Switching modes does not refetch, reset the selected status, duplicate orders, or lose pagination.
- One, two, and three-column layouts use stable card widths and consistent alignment.
- Pull-to-refresh and end pagination work in both modes.
- Every row/card opens the same order detail route.
- VoiceOver/TalkBack announces mode controls, selected state, order identity, and card action.
- English, Indonesian, light, and dark themes remain readable.

### KDS

- New orders appear within the polling target while the screen is focused.
- No polling continues after leaving KDS or backgrounding the app.
- Reconnect triggers one immediate reconciliation without a request storm.
- Each new active order detail is fetched once and reused from cache.
- Start moves a ticket from New to Preparing immediately and rolls back on failure.
- Complete removes the ticket immediately and rolls back on failure.
- Repeated taps cannot submit duplicate status mutations.
- Modifiers, quantities, line notes, and order notes match order detail exactly.
- Long tickets remain scrollable and do not expand sibling columns unpredictably.
- Offline/stale data remains visible and clearly identified.
- Role-denied and feature-denied users do not mount KDS queries.
- Direct navigation cannot bypass the client gate, and backend 403 remains correctly handled.

### Quality gates

Run:

```bash
npm run localization:check
npm run typecheck
npm run lint
npm run format:check
npm run doctor
```

Manual testing must include iOS and Android phones plus the tablet sizes expected in kitchens.

## Decisions Required Before Implementation

1. Confirm whether the first KDS release is view-only or can transition order status.
2. Confirm whether only paid merchants see KDS, and the exact backend feature key.
3. Confirm backend role names and which roles may view KDS versus update status.
4. Confirm whether unpaid New orders should enter the kitchen queue or whether only successful/cash
   payments are eligible.
5. Confirm kitchen ordering: oldest-first is recommended; pickup time may need precedence for
   scheduled takeaway orders.
6. Confirm expected maximum simultaneous active orders and target refresh latency.
7. Confirm whether customer name is operationally useful on kitchen tickets.
8. Confirm whether newly created orders can be edited after checkout; this determines KDS detail
   stale time.
9. Confirm whether card display mode is included for all Orders users or is also commercially gated.

Until these decisions are answered, implement List / Cards first, establish the capability seam,
and keep KDS behind a development rollout decision. Do not invent backend permission or entitlement
semantics in the client.
