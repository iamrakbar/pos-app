# Expo Device and Phone Orientation Migration Plan

## Objective

Lock physical phones to portrait while preserving portrait and landscape support on tablets, then
replace viewport-size checks that are actually trying to identify a phone.

This migration must keep two concepts separate:

- **Device class** answers “is this hardware a phone or a tablet?”
- **Viewport capacity** answers “how much space does this window currently have?”

`expo-device` should own the first decision. `useWindowDimensions` and
`useResponsiveLayout()` must continue to own the second.

## Why the Current Width Check Is Not Enough

The current responsive foundation classifies layouts from the available width:

```ts
isCompact = width <= 599;
isMedium = width > 599 && width <= 899;
isWide = width > 899;
```

That is correct for layout decisions, but it is not a reliable device classifier:

- A tablet in split view can have a compact viewport.
- A foldable or desktop window can change width without changing device class.
- A large phone and a small tablet can cross the same width threshold.
- Rotating a device changes width and height but does not turn a phone into a tablet.

The current earnings implementation demonstrates the ambiguity:

```ts
Math.min(width, height) <= COMPACT_LAYOUT_MAX_WIDTH;
```

This is trying to answer “is this a phone?” from viewport dimensions. It should use a physical
device classification instead.

## Target Behavior

| Device/runtime             | Orientation policy      | Presentation identity | Layout sizing                            |
| -------------------------- | ----------------------- | --------------------- | ---------------------------------------- |
| iPhone                     | Portrait up             | Phone                 | Current viewport                         |
| Android phone              | Portrait up             | Phone                 | Current viewport                         |
| iPad                       | Unlocked/default        | Tablet                | Current viewport, including Split View   |
| Android tablet             | Unlocked/default        | Tablet                | Current viewport, including multi-window |
| Foldable reported as phone | Portrait up initially   | Phone                 | Current viewport                         |
| Unknown native device      | Unlocked/default        | Viewport fallback     | Current viewport                         |
| Web                        | No enforced native lock | Viewport fallback     | Browser viewport                         |

Use `PORTRAIT_UP`, not the broader `PORTRAIT`, so phones do not rotate upside down.

## Dependencies

Install Expo-compatible versions:

```bash
npx expo install expo-device expo-screen-orientation
```

Keep this app-config value:

```js
orientation: "default";
```

Do not change it to `"portrait"`. The static Expo setting would lock tablets as well as phones.

Do not set `ios.requireFullScreen: true` for this migration. The app should retain iPad Split View,
and runtime locking is only applied to phones.

Adding the native packages requires new development, preview, and production binaries. It cannot
be delivered to existing binaries only through an EAS Update.

## Shared Device-Class Foundation

### Device provider

Add a small provider near `src/app/_layout.tsx` that resolves the device type once with:

```ts
Device.getDeviceTypeAsync();
```

Expose a stable contract:

```ts
type AppDeviceClass = {
  deviceType: Device.DeviceType | null;
  isPhone: boolean;
  isTablet: boolean;
  isDeviceClassReady: boolean;
};
```

Recommended rules:

- `PHONE` sets `isPhone`.
- `TABLET` sets `isTablet`.
- `UNKNOWN`, `DESKTOP`, `TV`, `null`, and errors set neither flag.
- Do not infer tablet from `!isPhone`.
- Resolve once per app process; device class does not change during rotation.
- Keep the provider independent from viewport dimensions.
- Report lookup failures through the existing error/observability path without blocking startup.

The hook should be named for physical identity, for example `useAppDeviceClass()`. Do not add
`isPhone` to `useResponsiveLayout()`, because that would mix hardware identity with layout
capacity again.

### Orientation controller

Add a root-level controller inside the device provider:

```ts
if (isPhone) {
  await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
} else {
  await ScreenOrientation.unlockAsync();
}
```

Implementation requirements:

- Run only on iOS and Android.
- Wait until device classification is ready.
- Do not issue repeated lock calls on ordinary React renders.
- Catch rejected orientation requests so startup cannot crash.
- Keep unknown devices unlocked.
- Apply the policy before hiding the splash screen if testing shows a visible rotation flash.
- Verify Fast Refresh does not leave a tablet locked after code reload.

## What Device Class Should Replace

### 1. Earnings phone-only widget layout

Current:

```ts
const isPhone = Math.min(width, height) <= COMPACT_LAYOUT_MAX_WIDTH;
```

Replace with `isPhone` from `useAppDeviceClass()`.

Reason: the requirement is explicitly “single column on phone.” A narrow iPad Split View should
still use viewport-aware wrapping, but it should not be mislabeled as physical phone hardware.

Recommended behavior:

- Phone: force one summary widget per row.
- Tablet/window: retain the responsive wrapping rules.
- Unknown device: fall back to `isCompact` until classification is available.

### 2. Overlay phone presentation

Current `useOverlayPresentation()` derives:

```ts
isPhonePortrait = isCompact && isPortrait;
```

After phones are portrait-locked, replace this device guess with a device-aware presentation flag:

```ts
usesPhonePresentation = isPhone || (!isDeviceClassReady && isCompact && isPortrait);
```

Then:

- Physical phones use bottom sheets.
- Physical tablets use popovers/dialogs in both orientations.
- Unknown or unresolved devices temporarily use the current safe viewport fallback.

Rename `isPhonePortrait` to `usesPhonePresentation` or `isPhonePresentation`. The old name becomes
misleading once orientation is enforced separately.

Before shipping this replacement, test popovers in narrow iPad Split View. If a specific popover
cannot remain usable, fix that overlay's available-width behavior rather than globally treating the
tablet as a phone.

### 3. Any future phone-only product rule

Use device class for requirements phrased as:

- “Only on phones.”
- “Tablet should keep the dialog.”
- “Phone should use a bottom sheet.”
- “Phone must stay portrait.”

Do not create new short-edge or diagonal guesses in screen components.

## What Must Continue Using Viewport Dimensions

The following current decisions describe available space, not physical hardware, and must continue
using `useResponsiveLayout()` or `useWindowDimensions()`:

| Area                              | Current decision                         | Why viewport remains correct                |
| --------------------------------- | ---------------------------------------- | ------------------------------------------- |
| POS shell                         | `isWide` cart panel versus floating cart | A split-screen tablet may not fit two panes |
| POS payment route                 | card versus form sheet from `isWide`     | Presentation depends on usable window size  |
| Product/table/area grids          | column count                             | Columns depend on actual container width    |
| App drawer                        | drawer width                             | It must fit the current window              |
| Dashboard and detail screens      | stacking, chart size, padding            | These are content-fit decisions             |
| Payment content                   | wide QR/details layout                   | It depends on available width               |
| Forms and dialogs                 | stacked actions and field arrangement    | Controls must reflow in narrow windows      |
| Page padding                      | compact versus medium padding            | Padding is a viewport concern               |
| Receipt setup                     | one or two panes                         | A tablet in Split View may need one pane    |
| Checkout/add-on keyboard handling | `windowWidth > windowHeight`             | Footer behavior depends on current geometry |

Do not replace `isCompact`, `isMedium`, or `isWide` with `isPhone` in these sites. Doing so would
break tablet split-screen and Android multi-window.

## Uniwind Responsive-Class Strategy

This project uses Uniwind with Tailwind CSS v4. Prefer responsive `className` variants over
JavaScript conditionals when the difference is styling only.

Examples:

```tsx
<View className="flex-col gap-3 medium:flex-row wide:gap-4" />
<View className="px-4 medium:px-6" />
<View className="portrait:items-stretch landscape:items-center" />
```

This keeps ordinary reflow in the native styling layer and avoids React rerenders whose only
purpose is swapping layout classes.

### Supported responsibilities

Use Uniwind variants for:

- Flex direction, wrapping, alignment, and gaps.
- Padding and margin.
- Width, maximum width, and basis.
- Visibility when the hidden branch has no hooks, effects, queries, or state.
- Typography and control sizing.
- Portrait/landscape visual adjustments.
- Platform styling through `ios:`, `android:`, `native:`, and `web:`.

Use JavaScript hooks or conditional rendering for:

- Expo Router presentation options.
- Mounting one of two stateful component trees.
- Starting or stopping queries, subscriptions, and effects.
- `FlatList` column counts and other non-style component props.
- Numeric measurements used by keyboard, sheet, QR, or grid calculations.
- Native screen-orientation locking.
- Physical phone/tablet product policy from `expo-device`.

### Breakpoint vocabulary

Uniwind currently provides the standard mobile-first breakpoints:

| Variant         | Default minimum width |
| --------------- | --------------------: |
| Base, no prefix |                   0px |
| `sm:`           |                 640px |
| `md:`           |                 768px |
| `lg:`           |                1024px |
| `xl:`           |                1280px |

The JavaScript responsive model currently changes at 600px and 900px. Do not silently assume that
the existing `md:` class means the same thing as `isMedium`; it currently begins at 768px.

Add semantic breakpoints to `src/global.css` without redefining the standard values:

```css
@theme {
  --breakpoint-medium: 600px;
  --breakpoint-wide: 900px;
}
```

Then new layout code can match `useResponsiveLayout()` exactly:

```tsx
<View className="flex-col medium:flex-row wide:gap-6" />
```

Keep existing `sm:`, `md:`, and `lg:` classes working during migration. Audit and migrate them
individually when exact alignment with the shared 600px/900px model is beneficial; do not globally
redefine their values in one pass.

### Orientation variants

Use `portrait:` and `landscape:` for visual styling that genuinely depends on current orientation:

```tsx
<View className="portrait:flex-col landscape:flex-row" />
```

They remain useful on tablets. On phones, `landscape:` should normally become inactive after the
portrait lock, but retaining correct landscape styles provides a safe startup, development, and
unknown-device fallback.

Do not replace keyboard geometry such as `windowWidth > windowHeight` with a styling variant.
Whether a TrueSheet footer is mounted is behavioral state, not styling.

### Meaning of `phone:`

`phone:` is not a standard Uniwind variant in the current project. A custom Tailwind breakpoint
named `phone` would still describe viewport width, not `expo-device` hardware identity. It would
therefore recreate the ambiguity this migration is intended to remove.

For physical-phone styling:

- Prefer a base mobile-first style when the same result is correct for every narrow viewport.
- Use `isPhone` from `useAppDeviceClass()` only when the design explicitly differs by physical
  device class.
- Select between complete static class strings; do not construct class names dynamically.

Example:

```tsx
const widgetClassName = isPhone ? "w-full" : "grow shrink basis-2/5 landscape:basis-1/5";
```

Do not add a misleading global `phone:` breakpoint unless Uniwind later supports a true runtime
device-class variant and it is verified against the installed version.

### Conditional mounting rule

Responsive classes may hide simple visual content:

```tsx
<View className="flex wide:hidden" />
```

Do not use `hidden` to keep an inactive stateful branch mounted:

```tsx
// Avoid: both branches still execute hooks and queries.
<>
  <CartPanel className="hidden wide:flex" />
  <FloatingCartButton className="flex wide:hidden" />
</>
```

Keep JavaScript conditional composition for those cases:

```tsx
{
  isWide ? <CartPanel /> : <FloatingCartButton />;
}
```

This preserves the existing rule that hidden responsive variants must not duplicate subscriptions,
queries, gestures, or form state.

## Responsive Hook Cleanup

Keep `useResponsiveLayout()` focused on viewport state:

```ts
{
  width,
  height,
  isCompact,
  isMedium,
  isWide,
  isPortrait,
  horizontalPagePadding,
}
```

Optional cleanup after the device migration:

- Remove `COMPACT_LAYOUT_MAX_WIDTH` imports from screens that only used it to guess device class.
- Keep breakpoint constants exported for pure layout helpers and tests.
- Add documentation comments distinguishing `isCompact` from `isPhone`.
- Prefer container measurement over window width when a component occupies only part of a split
  layout.

## Implementation Phases

### Phase 1: Install and configure

- Install `expo-device` and `expo-screen-orientation`.
- Keep `orientation: "default"` in `app.config.js`.
- Confirm both packages appear in the resolved Expo config and native autolinking output.
- Do not change iPad full-screen or multitasking support.

### Phase 2: Device provider

- Add the device-class provider and `useAppDeviceClass()`.
- Handle unresolved and unknown device types explicitly.
- Add unit tests for phone, tablet, unknown, and lookup failure.
- Mount the provider once in the root layout.

### Phase 3: Orientation policy

- Add the root orientation controller.
- Lock only physical phones to `PORTRAIT_UP`.
- Unlock tablets and unknown devices.
- Coordinate initial locking with splash dismissal if needed.
- Test app foreground/background transitions and Fast Refresh.

### Phase 4: Replace semantic phone guesses

- Migrate the earnings single-column decision.
- Migrate `useOverlayPresentation()`.
- Search for `Math.min(width, height)`, short-edge checks, `isCompact && isPortrait`, and variables
  named `isPhone`.
- Classify every finding as device identity or viewport capacity before changing it.
- Leave viewport-capacity decisions unchanged.

### Phase 5: API naming and fallback cleanup

- Rename misleading `isPhonePortrait` consumers.
- Centralize the unresolved-device fallback.
- Avoid local device detection in screens.
- Remove unused breakpoint imports.

### Phase 6: Uniwind responsive styling

- Add `medium:` and `wide:` breakpoints matching 600px and 900px.
- Convert style-only `isCompact` ternaries to mobile-first responsive classes.
- Convert orientation-only class ternaries to `portrait:` and `landscape:`.
- Keep behavioral branches and non-style props in JavaScript.
- Audit existing `md:` and `landscape:` usage without changing unrelated behavior.
- Do not introduce a width-based `phone:` alias.

Suggested first candidates:

- Page padding such as `px-4 md:px-6`.
- Form action rows that only switch `flex-col`/`flex-row`.
- Header alignment and gaps.
- Widget wrapping and basis.
- Static maximum-width and typography adjustments.

Exclude from this phase:

- POS cart panel mounting.
- Route card/form-sheet presentation.
- Grid `numColumns`.
- Keyboard footer mounting.
- Device orientation policy.

### Phase 7: Native builds and device validation

- Create fresh iOS and Android development clients.
- Validate physical phones and tablets before preview builds.
- Produce new preview binaries.
- Ship JavaScript refinements through EAS Update only after the native dependencies are present in
  the production runtime.

## Validation Matrix

### Orientation

- Launch a phone while physically held in landscape; the app settles in portrait.
- Rotate a phone left and right; the app remains portrait up.
- Background and foreground a phone while held in landscape.
- Launch and rotate an iPad in both directions.
- Launch and rotate an Android tablet in both directions.
- Verify iPad Split View remains available.
- Verify Android multi-window remains available.
- Confirm unknown-device handling does not lock orientation.

### Responsive behavior

- Phone checkout, add-ons, category, area, and table overlays retain their phone presentations.
- Tablet overlays retain dialog/popover presentation in portrait and landscape.
- Narrow tablet Split View does not overflow even though it remains classified as tablet.
- POS switches between split and single-pane layouts based on available width.
- Earnings is always one column on physical phones.
- Grids recalculate from viewport/container width after tablet rotation and window resizing.
- Keyboard footer rules still react to actual width and height.
- `medium:` and `wide:` utility behavior matches the JavaScript 600px/900px breakpoints.
- `portrait:` and `landscape:` changes update without stale styling after tablet rotation.
- Style-only responsive changes do not introduce duplicate mounted component trees.

### Regression checks

Run:

```bash
npm run typecheck
npm run lint
npx react-doctor@latest --verbose --scope changed
npx expo-doctor
npx expo config --type public
```

Then verify development builds on:

- Small iPhone.
- Large iPhone.
- Small Android phone.
- Large Android phone.
- iPad portrait, landscape, and Split View.
- Android tablet portrait, landscape, and multi-window.
- At least one foldable emulator or device if it is in the supported hardware scope.

## Risks and Mitigations

### Android device classification

Expo classifies many Android devices from physical screen characteristics, so unusual foldables or
borderline devices may be reported unexpectedly.

Mitigation:

- Keep unknown devices unlocked.
- Log the resolved device type in development/observability metadata.
- Test supported foldables explicitly.
- Add a narrowly scoped model override only if a real supported device is misclassified; do not
  return to global viewport guessing.

### Initial orientation flash

Runtime locking occurs after JavaScript starts, so a phone launched in landscape may briefly render
landscape.

Mitigation:

- Resolve and apply the policy before splash dismissal.
- Validate cold starts on both platforms.
- If the flash cannot be eliminated acceptably, add a small custom config plugin that writes
  phone-specific native supported orientations while preserving iPad orientations. Treat that as a
  follow-up only after proving runtime locking is insufficient.

### Tablet split-screen pressure

Replacing every compact check with device class would make narrow tablet windows unusable.

Mitigation:

- Preserve viewport breakpoints for layout.
- Use device class only for product/presentation policy.
- Test iPad Split View and Android multi-window as release gates.

## Acceptance Criteria

- Phones are portrait-up only.
- Tablets remain rotatable and retain multitasking support.
- No screen infers physical phone identity from viewport dimensions after migration.
- Layouts still adapt to the actual viewport on every device class.
- Style-only reflow uses Uniwind responsive/orientation variants where supported.
- Behavioral responsive decisions remain explicit JavaScript branches.
- Earnings uses a single column on physical phones.
- Phone overlays use phone presentation without misclassifying portrait or split-screen tablets.
- Unknown device types fail safely without blocking startup.
- The app launches without an orientation crash or persistent flash.
- New native development and preview builds pass the full device matrix.
