# Settings Menu Touch Reliability Fix Plan

## Objective

Make every settings menu row respond consistently to a deliberate tap while preserving vertical
scrolling, drawer navigation, accessibility, responsive layout, and the existing HeroUI visual
design.

The fix should address gesture ownership rather than adding duplicate navigation calls or larger
hit areas that only mask the underlying conflict.

## Current Behavior and Evidence

The settings screen currently combines three touch systems:

- `src/screens/settings/index.tsx` imports `ScrollView` from `react-native`.
- Each `ListGroup.Item` is implemented by HeroUI Native as a React Native `Pressable`.
- The parent Expo Router drawer has `swipeEnabled: true` and uses React Native Gesture Handler for
  its pan gesture.

The route callback itself is present and direct:

```tsx
onPress={() => router.push(item.href as never)}
```

This makes a missing handler or invalid menu definition unlikely. The intermittent failure is more
consistent with the press being cancelled when the scroll view or drawer recognizes movement.
Typical triggers are a small finger drift, tapping while scroll momentum is settling, or tapping
near the drawer's swipe edge.

There is also a separate overlap case: `AppUpdateManager` renders an absolute update banner at the
bottom of the root layout. When visible, it can legitimately receive touches in the area it covers.
That case must be tested independently from the gesture conflict.

## Scope

Primary files:

- `src/screens/settings/index.tsx`
- `src/components/common/app-update-manager.tsx`, only if overlap testing confirms it blocks content
- Settings interaction tests or a new focused test file, depending on the existing test setup

Do not change route names, settings information architecture, drawer navigation behavior across the
whole app, or the visual hierarchy of the settings groups unless testing demonstrates that one of
those changes is required.

## Phase 1: Reproduce and Isolate

Establish a repeatable baseline on both iOS and Android before changing components.

Test each settings row in these states:

1. From a fully stationary screen.
2. Immediately after a vertical scroll ends.
3. While scroll momentum is still decelerating.
4. With a slight vertical finger drift during the tap.
5. Near the left edge where the drawer gesture begins.
6. Immediately after navigating to Settings through the drawer.
7. With and without a pending-update banner.
8. At compact phone width and tablet width.

Temporarily record `onPressIn`, `onPressOut`, and `onPress` for one row during local diagnosis if the
failure cannot be reproduced reliably. Remove this instrumentation before finishing. A sequence
with `onPressIn`/`onPressOut` but no `onPress` confirms gesture cancellation; no `onPressIn` points
to an overlay or another view owning the hit target.

## Phase 2: Use One Gesture System for the Scrollable Menu

Use React Native Gesture Handler consistently for the settings scroll container and its tappable
rows:

```tsx
import { RectButton, ScrollView } from "react-native-gesture-handler";
```

Implementation requirements:

- Replace the settings screen's React Native `ScrollView` with the RNGH `ScrollView`.
- Replace the interactive `ListGroup.Item` wrapper with an RNGH `RectButton`-based row.
- Preserve the existing `ListGroup.ItemPrefix`, `ItemContent`, title, description, suffix, separator,
  spacing, colors, rounded clipping, pressed feedback, and maximum content width.
- Keep `router.push` on the button's ordinary JS `onPress`; do not introduce a custom gesture
  callback or call navigation from a UI-thread worklet.
- Preserve `accessibilityRole="button"`, add an accessibility label based on the visible item label,
  and keep each row at least 44 points high.
- Keep stable keys based on `item.id`.
- Do not add debounce or a navigation lock unless testing proves that duplicate activations are a
  separate issue.

If `RectButton` cannot reproduce the ListGroup shape cleanly, introduce a small local
`SettingsLinkRow` surface that owns clipping and styling. Do not patch `node_modules` or globally
replace HeroUI's `ListGroup.Item`, because other ListGroup usages include controls rather than
navigation links.

The app already has a root `GestureHandlerRootView`, so no additional or nested root wrapper is
needed.

## Phase 3: Resolve Drawer Edge Competition Only If It Remains

Retest taps in the drawer activation region after Phase 2. If only left-edge taps still fail:

- First tune the drawer's edge activation width so the drawer owns only the intended bezel area.
- Keep swipe-to-open enabled unless product requirements explicitly allow disabling it.
- Avoid a screen-wide manual tap gesture or `PanResponder`.
- Verify that normal horizontal finger drift elsewhere in the settings list does not open the
  drawer or cancel a row press.

This phase is conditional. Do not change global drawer gesture behavior if the consistent RNGH
scroll/button hierarchy already resolves the issue.

## Phase 4: Prevent Update Banner Overlap

With a pending update forced locally, determine whether the visible banner covers a settings row or
the logout button.

If it does, prefer one of these approaches in order:

1. Feed the banner's measured height into the active screen's bottom inset or root content padding.
2. Render the banner in normal root layout flow if that does not cause unacceptable navigation
   resizing.
3. Keep it absolute but ensure only the banner's actual bounds receive touches and add equivalent
   bottom content clearance.

Do not set `pointerEvents="none"` on the banner because its Later and Restart actions must remain
interactive. Verify safe-area behavior and keyboard presentation after any root-level adjustment.

## Automated Verification

Add focused tests where the current test infrastructure supports them:

- Every settings item invokes navigation with its configured route exactly once.
- A row exposes the button role and an accessible label.
- The logout button still opens its confirmation dialog rather than navigating.
- A visible update banner remains interactive.
- Any extracted settings-row component forwards disabled, press, and accessibility props correctly.

Gesture arbitration and scroll momentum are native behaviors, so unit tests alone are not
sufficient. If the project has no native interaction-test harness, document the manual matrix below
as required release verification rather than adding brittle timer-based tests.

## Manual Verification Matrix

Run a release-like development build on:

| Platform | Form factor | Required checks |
| --- | --- | --- |
| iOS | Phone | Stationary taps, momentum taps, slight drift, drawer edge, update banner |
| Android | Phone | Stationary taps, momentum taps, slight drift, drawer edge, update banner |
| iOS | Tablet | All rows, scrolling, responsive width, drawer open/close |
| Android | Tablet | All rows, scrolling, responsive width, drawer open/close |

For every device:

- Open Account, Categories, Areas, Printers, Receipt, and Preferences repeatedly.
- Confirm a deliberate tap activates on the first attempt after scrolling.
- Confirm vertical drags scroll without accidental navigation.
- Confirm drawer swipes still work from the intended edge.
- Confirm pressing Back returns to Settings with rows still responsive.
- Confirm screen-reader focus announces each row as a button with the correct label.
- Confirm the logout dialog, update banner actions, light/dark themes, and both locales still work.

## Quality Gates

Before considering the fix complete, run:

```bash
npm run typecheck
npm run lint
npm run format:check
npm run doctor
```

Acceptance criteria:

- All menu destinations open on the first deliberate tap when the screen is stationary or has just
  finished scrolling.
- Slight movement does not create unexplained dead taps, while intentional drags still scroll.
- Drawer gestures do not cancel taps outside the configured edge region.
- No settings content is hidden beneath an interactive update banner.
- Accessibility and pressed-state feedback remain intact.
- No application-wide HeroUI or dependency patch is introduced.

## Rollback Strategy

Keep the change localized to the settings row and scroll container. If the RNGH row introduces a
platform regression, revert that component substitution while retaining any independently verified
update-banner spacing fix. Do not roll back unrelated settings organization or route changes.
