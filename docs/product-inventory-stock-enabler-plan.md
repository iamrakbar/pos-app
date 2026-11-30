# Product Inventory Stock Enabler Plan

## Objective

Replace the product form's legacy stock toggle and editable stock fields with the inventory contract defined in [`merchant-expo-inventory-handover.md`](./merchant-expo-inventory-handover.md).

The product form must clearly distinguish between:

- inventory configuration;
- calculated stock balances;
- stock-changing operations;
- recipe configuration and ingredient consumption.

The implementation must use the explicit inventory modes:

- `unlimited` — no product stock tracking;
- `manual` — stock is maintained through product stock operations;
- `recipe` — product sales consume ingredient stock through a recipe.

## Priority order

### P0 — Contract and data correctness

These items are required before the new UI can be considered safe to use.

- [x] Confirm the current backend response and request shapes against the handover and Postman collection.
- [x] Add or update explicit Expo-facing types for:
  - [x] `InventoryMode`.
  - [x] Product inventory configuration.
  - [x] Product inventory response.
  - [x] Product recipe response.
  - [x] Inventory operation and movement responses used by product flows.
- [x] Add product inventory API functions:
  - [x] `GET /{merchant_id}/products/{product_id}/inventory`.
  - [x] `PUT /{merchant_id}/products/{product_id}/inventory`.
  - [x] `POST /{merchant_id}/products/{product_id}/opening-balance`.
  - [x] `POST /{merchant_id}/products/{product_id}/adjustments`.
- [x] Remove `stock_enabled`, `stock`, and `current_stock` from product inventory update payloads.
- [x] Ensure every stock-changing request includes a client-generated UUID `operation_id`.
- [x] Ensure the backend remains the source of truth for balances, costs, and movement results.
- [x] Add query invalidation/refetching for successful inventory changes:
  - [x] Product detail.
  - [x] Product inventory.
  - [x] Product recipe.
  - [x] Inventory movements.
  - [x] Inventory operations.
  - [x] Inventory overview.

### P1 — Product form inventory configuration

These items establish the mode-aware product form behavior.

- [x] Replace the `stock_enabled` toggle with an explicit inventory mode selector.
- [x] Present the modes with user-facing labels:
  - [x] “No stock tracking”.
  - [x] “Track product stock”.
  - [x] “Recipe-based stock”.
- [x] Default new products to `unlimited`.
- [x] Load product inventory configuration independently for existing products.
- [x] Hydrate the form with:
  - [x] `inventory_mode`.
  - [x] Product inventory `cost`.
  - [x] `stock_alert`.
  - [x] Read-only current stock.
  - [x] Estimated unit COGS where available.
- [x] Use the shared `NumberField` component for stock alert values.
- [x] Use the shared Rupiah field for product inventory cost.
- [x] Keep current stock read-only; do not render it as a normal editable form input.
- [x] Save product catalog fields separately from product inventory configuration where required by the API.
- [x] Preserve unsaved form values when inventory configuration fails validation.
- [x] Prevent duplicate saves while product or inventory mutations are pending.

### P1 — Mode-specific behavior

- [x] For `unlimited`:
  - [x] Hide stock alert configuration.
  - [x] Hide product stock actions.
  - [x] Hide inventory movements.
  - [x] Hide recipe navigation.
  - [x] Do not show an empty inventory section that cannot be used.
- [x] For `manual`:
  - [x] Show current stock as read-only.
  - [x] Show stock alert configuration.
  - [x] Show opening balance only when applicable.
  - [x] Show Adjust stock action.
  - [x] Show inventory movements.
  - [x] Keep product quantities as whole numbers.
- [x] For `recipe`:
  - [x] Show estimated unit COGS as read-only.
  - [x] Show recipe management.
  - [x] Show inventory movements.
  - [x] Hide product opening balance.
  - [x] Require at least one valid recipe line before activation.
- [x] Keep stored recipe lines when switching away from `recipe`.
- [x] Prevent mode changes while the product has an active/open order.
- [x] Display the server's mode-change validation error inline without discarding the draft.

### P1 — Stock action flows

Stock changes must not be submitted through the normal product save form.

- [x] Build a product opening-balance flow for eligible `manual` products.
- [x] Build a product Adjust stock flow using `target_balance`.
- [x] Use whole-number validation for product opening balances and adjustments.
- [x] Require a reason where the endpoint requires one.
- [x] Generate `operation_id` immediately before each submit.
- [x] Show the returned operation result after a successful mutation.
- [x] Refetch the affected product inventory and movement history after success.
- [x] Handle insufficient-stock and conflict responses with actionable messages.
- [x] Prevent nested sheets/overlays by dismissing the current sheet before opening another one.

### P1 — Contextual relationship navigation

- [x] Keep relationship actions outside the core product form fields.
- [x] Show a Recipe action only when `inventory_mode === "recipe"`.
- [x] Show Movement history for `manual` and `recipe` products.
- [x] Use TrueSheet for recipe and movement history presentation.
- [x] Use fixed sheet headers and footers where actions must remain visible.
- [x] Keep movement history read-only and append-only.
- [x] Do not show relationship sections for unsupported modes.

### P2 — Recipe editor

- [x] Load recipe data only when the recipe sheet is opened or when recipe mode requires it.
- [x] Add and remove recipe ingredients.
- [x] Prevent duplicate ingredient IDs in the draft.
- [x] Validate quantity greater than zero.
- [x] Validate unit compatibility with the selected ingredient base unit.
- [x] Show ingredient, quantity, unit, and cost contribution.
- [x] Show estimated unit COGS from the server response.
- [x] Replace the complete recipe atomically through `PUT /recipe`.
- [x] Preserve the draft when recipe validation fails.
- [x] Refetch recipe and product inventory data after a successful save.

### P2 — UX, localization, and accessibility

- [x] Add English and Indonesian labels for all inventory modes and state descriptions.
- [x] Explain that “No stock tracking” does not reserve or deduct tracked stock.
- [x] Explain that recipe products consume ingredient stock when sold.
- [x] Add loading, empty, and error states for inventory configuration.
- [x] Add mode-specific empty states with one clear next action.
- [x] Add accessibility labels for mode selection and stock actions.
- [x] Keep action labels mutation-specific, such as “Adjust stock” and “Add ingredient”.
- [x] Verify NumberField and Rupiah field formatting matches the ingredient and supplier forms.
- [x] Verify long product names and action labels remain usable on narrow screens.

### P2 — Verification and cleanup

- [x] Add focused product inventory contract tests for all three inventory modes.
- [x] Test creating a product with `unlimited` mode.
- [x] Test creating a product with `manual` mode and an opening-balance request.
- [x] Test inventory-mode payloads and capability transitions between `unlimited`, `manual`, and `recipe`.
- [x] Test inventory configuration failures preserve the product draft for retry.
- [x] Test recipe validation with zero, invalid, duplicate, and valid lines.
- [x] Test operation IDs are passed through stock requests.
- [x] Test movement and recipe actions are hidden when unsupported.
- [x] Test client handling of server validation errors without losing the draft.
- [ ] Test live insufficient-stock error responses against the merchant backend.
- [x] Run TypeScript validation.
- [x] Run targeted ESLint validation.
- [x] Run `npx react-doctor@latest --verbose` and resolve only relevant findings.
- [ ] Run the product inventory flow on the supported platforms.
- [x] Review the final Postman requests and responses against the implementation.

## Acceptance criteria

- [x] The product form no longer uses `stock_enabled` as the inventory feature switch.
- [x] No normal product update request sends `stock`, `current_stock`, `quantity`, or `target_balance`.
- [x] Inventory mode is explicit and controls the visible fields and actions.
- [x] Stock balances can only be changed through dedicated inventory operation endpoints.
- [x] Recipe editing is available only for recipe-mode products.
- [x] Movement history is available only for supported product modes and has no edit/delete controls.
- [x] All successful stock mutations refetch server-calculated inventory data.
- [x] Open-order, validation, insufficient-stock, feature-gate, and idempotency errors are surfaced without losing the user's draft.
- [x] TypeScript, ESLint, and React Doctor pass.
- [ ] UI integration, live backend, and supported-platform inventory tests pass.

> Verification note: TypeScript, ESLint, localization, formatting, React Doctor, and 11 focused Bun contract/save/error tests pass locally. Metro was also reached during an Expo web export, but the export is blocked because `react-native-web` is not installed. Live insufficient-stock tests, UI integration tests, and a supported native-platform runtime pass still need to be run against the merchant backend.

## Implementation notes

- The product form now uses explicit `inventory_mode`, `inventory_cost`, and `stock_alert` configuration fields; legacy stock fields remain only in generated compatibility types.
- Product creation uses a two-step flow: create the product first, then configure inventory once the product ID exists. If configuration fails, the form transitions in place to the created product so the draft can be corrected without creating a duplicate.
- Do not optimistically calculate stock balances on the client. The backend calculates `balance_after`, recipe deductions, costs, and reversals transactionally.
- Keep the product catalog form focused on product configuration. Stock operations and relationship data should be presented through contextual detail sections or TrueSheets.
