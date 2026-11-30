# POS Text-First Layout Plan

## Objective

Redesign the POS selling surface for faster cashier operation, denser product discovery, clearer
variant selection, and reliable handling of long carts.

The target experience is:

- A text-first product catalog with no product image area in the selling workflow.
- Immediate cart insertion for products that require no configuration.
- An in-place variant and add-on configurator for configurable products on wide screens.
- A cart that stays visible during product configuration on wide screens.
- Independent cart scrolling with totals and the primary checkout action always reachable.
- A focused, single-column workflow on compact and portrait screens.

This document is an implementation plan. It does not include code changes.

## Product Principles

1. **Optimize for repeat operation.** Names, prices, availability, selections, and quantities take
   priority over decorative media.
2. **Keep order context visible.** On wide layouts, product browsing or configuration must not hide
   the active cart.
3. **Use progressive disclosure.** A simple product adds immediately; configuration appears only
   when a product has required choices or optional add-ons.
4. **Preserve cashier position.** Returning from configuration restores the existing search,
   category, sort, and product-list scroll position.
5. **Keep the payment action stable.** Cart totals and the primary checkout action remain fixed
   while cart items scroll independently.
6. **Respond to available width.** Layout changes use the shared width breakpoints rather than
   device orientation alone.

## Responsive Layout Model

Continue using `useResponsiveLayout()` and its existing breakpoints:

| Layout  | Width       | POS presentation                                     |
| ------- | ----------- | ---------------------------------------------------- |
| Compact | `<= 599px`  | One full-screen task at a time                       |
| Medium  | `600–899px` | Product catalog plus routed or sheet-based detail    |
| Wide    | `> 899px`   | Main workspace and persistent cart in a split layout |

`isWide` is the correct structural signal. A `landscape:` class alone is insufficient because a
landscape phone can still be narrow, while an iPad split view can reduce available width without
changing physical orientation.

For wide layouts, keep the current clamped cart width:

```ts
Math.min(Math.max(Math.floor(viewportWidth * 0.34), 340), 460);
```

This gives the main workspace roughly 60–65% of the usable width and the cart roughly 35–40%,
without allowing the cart to become unusably narrow or unnecessarily large.

## Target Layout States

| Viewport         | Browsing state          | Configuring state                      | Cart presentation          |
| ---------------- | ----------------------- | -------------------------------------- | -------------------------- |
| Wide             | Text-first product grid | Configurator replaces the product grid | Persistent right panel     |
| Medium           | Full-width product grid | Full-width screen or large sheet       | Dedicated cart screen      |
| Compact/portrait | Full-width product grid | Full-screen route or bottom sheet      | Dedicated full-screen cart |

### Wide browsing

```text
┌───────────────────────────────────────┬──────────────────────┐
│ Search, categories, and sorting       │ Order controls       │
│                                       ├──────────────────────┤
│ Text-first product grid               │ Scrollable cart      │
│                                       │ items                │
│                                       ├──────────────────────┤
│                                       │ Discounts and totals │
│                                       │ Checkout             │
└───────────────────────────────────────┴──────────────────────┘
```

### Wide configuration

Selecting a configurable product replaces only the product-grid workspace. It does not open an
overlay over the cart and does not keep the catalog mounted invisibly behind the configurator.

```text
┌───────────────────────────────────────┬──────────────────────┐
│ Back to products · Product name       │ Order controls       │
│                                       ├──────────────────────┤
│ Required variants                     │ Scrollable cart      │
│ Optional add-ons                      │ items                │
│ Quantity and notes                    ├──────────────────────┤
│                                       │ Discounts and totals │
│ Sticky Add to cart action             │ Checkout             │
└───────────────────────────────────────┴──────────────────────┘
```

### Compact and portrait

- Product browsing remains the main POS screen.
- The existing floating cart action opens `/pos/cart` and reserves enough bottom list inset not to
  cover the final product row.
- Product configuration uses a full-screen route or a bottom sheet, chosen through the existing
  responsive overlay conventions.
- The cart is a full-screen task with a scrollable item list and a sticky totals/checkout footer.
- Rotation or resizing must not clear the cart or the draft product configuration.

## Product Catalog Design

### Text-first product card

Remove the square image region from `ProductCard` in the POS selling screen. Product-management
and catalog-maintenance screens may continue to show thumbnails because images are useful there.

Each POS product card should contain:

- Product name, limited to two lines.
- Effective selling price using tabular numerals.
- Original price with a strike-through when a product discount applies.
- Short category or configuration context when it helps distinguish similar products.
- A semantic unavailable or low-stock state when inventory information is enabled.
- A selected accent treatment and quantity badge when the product already exists in the cart.

Cards in the same row must have consistent height, padding, and alignment. The entire card is the
tap target, with a minimum comfortable touch area. Color should communicate selection,
availability, or discount state rather than decorate every card.

### Grid behavior

- Continue calculating column count from the measured catalog container, not global screen width.
- Tune `CARD_MIN_WIDTH` after testing product-name truncation in Indonesian and English.
- Keep `FlatList` virtualization, stable item keys, and the existing pull-to-refresh behavior.
- Preserve category, query, and sort state in `usePOSStore`.
- Preserve the visible scroll offset when navigating into and back from configuration.
- Do not render a fallback image placeholder after the text-first design is adopted.

## Product Selection and Configuration

### Selection rules

1. If a product has no variants or add-ons, add one unit to the cart immediately.
2. If configuration is required or available, open the configurator.
3. On wide layouts, replace the product grid with the configurator while keeping the cart mounted.
4. On compact and medium layouts, present configuration as a focused route or sheet.
5. Editing a cart item reopens the same configurator populated with its current selections,
   quantity, and notes.

### Configurator hierarchy

Render controls in decision order:

1. Product name, base price, and a clear back action.
2. Required single-choice variant groups.
3. Required multiple-choice groups.
4. Optional add-ons.
5. Quantity.
6. Notes.
7. Computed price and the primary add/update action.

Use full-row radio or checkbox controls so labels and prices are tappable. Each group displays its
constraint, such as “Choose 1”, “Choose 1–3”, or “Optional, up to 2”. Disable the primary action
until required selections are valid and show validation beside the relevant group.

Preselect a backend-defined default when one exists. Do not invent a default from array order for
a required business choice. If an option group contains roughly more than eight entries, add
search or progressive disclosure so the screen remains scannable.

The footer action should include quantity and the calculated result, for example:

```text
Add 2 to cart · Rp84.000
```

Keep draft selections local to the configurator until confirmation. Commit the completed item to
the cart in one action so partially configured products never appear in the order.

## Long Cart and Discount Design

The cart uses three vertical regions:

1. A fixed order header for service type, table or pickup time, parked orders, and clear-cart.
2. An independently scrollable item list that consumes the remaining height.
3. A fixed footer for discounts, totals, park-order, and checkout.

Replace the mapped `ScrollView` in `CartItems` with a virtualized `FlatList`. The list should show a
subtle scroll cue—such as a visible indicator or a partially visible following row—without hiding
content beneath the footer.

### Compact cart item row

Each item row should show:

- Product name.
- Selected variant and add-ons in concise muted text.
- Optional customer note.
- Item-level discount badge when applicable.
- Original price struck through and final price when discounted.
- Quantity stepper with a stable tap target.
- Final line total using tabular numerals.
- A compact overflow or edit action for secondary operations.

Avoid product thumbnails in the cart. A long order benefits more from readable line-item density
than from repeated imagery.

### Discount and totals footer

The summary must distinguish each financial concept instead of folding everything into one
subtotal:

```text
Subtotal                     Rp210.000
Item discounts              -Rp15.000
Order promotion             -Rp10.000
Tax                           Rp18.500
Total                        Rp203.500
```

Support visual treatment for:

- Product or item percentage discounts.
- Fixed item discounts.
- Bundle or automatic promotions.
- Order-level promotion codes.
- Removed or invalid promotions that need cashier attention.

Keep the total and checkout action visible. Secondary discount detail may collapse on short-height
screens, but the applied-discount amount and final total must remain visible. Exact calculations
must come from canonical cart and checkout data; the UI must not recreate backend pricing rules.

## State and Component Responsibilities

### `src/screens/pos/index.tsx`

- Own the wide-workspace mode: `catalog` or `configurator`.
- Route simple products directly to `addItem`.
- Select a configurable product without unmounting the wide cart.
- Restore the catalog view and its list position after add, update, or cancel.

### `src/screens/pos/components/product-grid.tsx`

- Keep filtering, sorting, container measurement, and virtualization.
- Expose or preserve list position for return navigation.
- Render the redesigned text-first cards.

### `src/screens/pos/components/product-card.tsx`

- Remove POS imagery and image placeholders.
- Add consistent text hierarchy, selection quantity, and availability states.
- Remain presentation-focused; price and stock rules stay in shared utilities or selectors.

### New shared configurator component

Extract the reusable form body from `src/screens/pos/add-ons/index.tsx` into a component such as:

```text
src/screens/pos/components/product-configurator.tsx
```

The wide inline view and compact route/sheet should render the same form component rather than
maintaining separate business logic.

### `src/screens/pos/components/cart-content.tsx`

- Keep header, list, and footer as siblings in a fixed-flex-fixed structure.
- Convert cart items to `FlatList`.
- Expand the footer to display canonical discount, tax, and total rows when those fields are
  available.

### Stores

- Keep committed order data in `useCartStore`.
- Keep catalog filters in `usePOSStore`.
- Keep transient configuration state inside the configurator unless navigation persistence
  requires a narrowly scoped draft store.
- Add or update a cart item atomically instead of removing the old item before a successful edit.

## Performance Plan

Replacing the grid with the variant view should not materially hurt performance. It can reduce
active rendering because the catalog and configurator do not need to exist in the tree at the same
time.

Required safeguards:

- Unmount the grid while the wide configurator is active; do not hide two fully rendered trees.
- Use `FlatList` for products, long carts, and unusually large option groups.
- Use stable keys and memoized row components where profiling shows meaningful rerenders.
- Index selected option prices by identifier instead of repeatedly scanning the full catalog.
- Reuse cached product and option data; do not refetch merely because a product was tapped.
- Calculate only display totals locally. Server-confirmed checkout remains authoritative.
- Avoid heavy whole-screen entrance animations on high-frequency cashier interactions.
- Test lower-powered Android tablets with representative data, not only simulators.

Typical catalogs and option groups should make the layout switch effectively instantaneous. If
performance degrades, profile render count and JS-frame time before introducing additional state
or memoization.

## Accessibility and Localization

- Make every product card, option row, quantity control, and cart action accessible by role and
  label.
- Announce whether an option is selected, disabled, required, or out of stock.
- Keep interactive targets at least 44–48 logical pixels.
- Do not use color as the only selected, discounted, or unavailable indicator.
- Apply tabular numerals to prices, quantities, and totals.
- Validate long Indonesian and English product, variant, and promotion names.
- Keep primary actions reachable with the keyboard open and at larger text sizes.
- Preserve focus sensibly when switching between catalog and configurator.

## Delivery Phases

### Phase 1 — Text-first catalog

- Remove the image region from POS cards.
- Retune card minimum width and row height.
- Add cart quantity and availability treatment.
- Validate filtering, loading, error, and empty states.

### Phase 2 — Shared configurator

- Extract the current add-on form into a reusable component.
- Add wide in-place presentation.
- Retain compact route or sheet presentation.
- Preserve catalog state and support editing existing cart items atomically.

### Phase 3 — Long-cart structure

- Convert the item region to `FlatList`.
- Keep the header and checkout footer fixed.
- Compact the item row and validate 20–50 line-item orders.

### Phase 4 — Discount variations

- Align cart types with canonical item, order, promotion, tax, and total fields.
- Add item and summary discount presentation.
- Define invalid or removed-promotion recovery states.
- Verify displayed totals against checkout responses.

### Phase 5 — Device validation and polish

- Test phone portrait, phone landscape, tablet portrait, tablet landscape, split view, and runtime
  resizing.
- Profile product selection, configuration, cart scrolling, and quantity updates.
- Complete accessibility, localization, loading, and error-state review.
- Run typecheck, lint, React Doctor, and regression tests before committing.

## Acceptance Criteria

- A simple product is added with one tap.
- A configurable product opens the correct presentation for the current width.
- The cart remains visible while configuring a product on wide layouts.
- Back or cancel restores the same search, category, sort, and approximate scroll position.
- Required selections prevent submission and identify the group that needs attention.
- Editing an item preserves its selections, notes, and quantity until the update is confirmed.
- A 50-line-item cart scrolls smoothly without moving the header, total, or checkout action.
- Item-level and order-level discounts are visually distinguishable and totals match canonical
  checkout data.
- The product grid, configurator, and cart remain usable on compact portrait screens and wide
  tablet landscape screens.
- Product and cart rows remain understandable without images.
- Rotation or window resizing does not lose committed cart contents.

## Non-Goals

- Removing images from product-management or catalog-maintenance screens.
- Reimplementing promotion, tax, or price calculation rules in presentation components.
- Changing backend variant or discount contracts before their canonical fields are confirmed.
- Redesigning checkout and payment flows beyond the cart-to-checkout handoff.
- Loading the product grid and configurator concurrently solely to animate between them.

## Open Decisions

- Confirm whether backend product variants are represented separately from the current add-on
  groups or should use the same selection model.
- Confirm the canonical discount breakdown returned for item, bundle, order, tax, and total rows.
- Choose full-screen route versus bottom sheet for compact configuration after device testing.
- Decide whether the cart summary is always expanded or collapses automatically on short-height
  wide screens.
- Define whether unavailable products remain visible and disabled or are filtered from the POS
  catalog.
