# Component standard (ServiceOps design system)

How every component in this Storybook is built and documented. Based on how mature public
design systems work (IBM Carbon, Uber Base Web, Adobe Spectrum: read 2026-12-10) and on the
mistakes found in this project. Check every new or changed component against this list.

## 1. Built in layers, only from our own library

| Layer | What it is | Examples |
|---|---|---|
| Tokens | Named values: colour, type, spacing, radius, shadow, motion | `--page-text-color`, `--neutral-regular`, text-sm, space-4 |
| Atoms | Smallest parts. Only atoms may use raw HTML controls (`<input>`, `<button>`) | Icon, Text/Heading, Button, Checkbox, Radio, Switch, TextField, Avatar, Badge, Divider, Spinner |
| Molecules | Made only of atoms + tokens | FormField, SearchField, Menu, Tooltip, Popover, Alert, Toast, EmptyState, Pagination |
| Organisms | Made of molecules + atoms | Card, Dialog, ConfirmDialog, Drawer, DataTable, FilterBar, PageHeader, AppShell |

Rules:
1. A molecule or organism never draws its own button, icon, field or text style. The close "×"
   is our Button (tertiary, icon-only, with aria-label); an icon is our Icon; a title is our
   Heading/Text; a field is FormField + TextField/Select/DatePicker.
2. No hard-coded colours, font sizes or spacing in a component: tokens only.
3. A confirm bubble or dialog is composed: Icon + Heading (the question) + Text (the detail)
   + Button (Cancel, secondary) + Button (confirm, primary or danger tone).
4. Examples and rules pages are built from the same parts. No hand-made boxes that imitate a field.
5. Product (M*/Floto*) components are never mixed into a suggested component.

## 2. A component page

In this order (Carbon, Base Web, Spectrum):
1. One-sentence definition, then "When to use" and "When not to use".
2. Playground: a small live preview with **only meaningful visual controls**. Every control in it
   must visibly change the preview. Full prop list stays in the props table with types and defaults.
3. One named example per variant/option, each with its rule ("use this when …").
4. Overlays (popover, tooltip, dropdown, confirm, drawer, modal): show the trigger and the overlay
   together; do not open by default. Placement and trigger behaviour each get their own example.
   The trigger sits in the middle with room on every side (`PLAYGROUND_STAGE`).
5. Examples show only this component. Where an overlay page must compose (dialog content),
   say so. Never borrow another component's use cases.
6. Removed options: a warning callout with old → new. Disallowed use: Do / Don't pairs.
   Controls a suggested rule fixes are disabled with the reason (switch/fixed-controls.js).
7. Behaviour and accessibility written out: keyboard, focus, ARIA.
8. Then the Rules (which variant for which use case), then All variants last.

## 3. Playground contract (tested, not assumed)

- Read args live (`computed`), never copy them once in `setup`.
- Product components that read props once (ConfirmBtn, Card, CardMeta, InputGroup, Layout Sider)
  are remounted with `:key` when a control changes.
- Mount-only props (`defaultValue`, `autoFocus`, `immediate` …) and technical props
  (`moduleName`, `overlayClassName`, API urls …) have no control: they stay in the props table.
- Check before calling a component done: change every control on a loaded page
  (`updateStoryArgs`), confirm the preview changes; for overlays, open them and measure that each
  placement opens on its side. Screenshots of an untouched page do not count as a check.

## 4. Floating panels (select lists, date panels, menus, popovers)
- A panel never opens inside its own box. It is drawn at the top level of the page
  (`useFloating` in `stories/_proposed/useFloating.js` + `<Teleport to="body">`) and placed next to
  its field, so no table cell, card, preview frame or Playground can cut it off or need resizing.
- It opens below the field and flips above when there is no room; it stays inside the screen and
  follows the field on scroll. Taller than the room: it shortens and scrolls inside.
- Only one panel is open at a time: opening another closes the one before (built into `useFloating`).
  A click outside or Esc closes it. Product (Ant) dropdowns already float at the page level.
- Check: open every list on the page with the field in the middle of the screen; the whole panel
  must be visible and nothing may cover it (`scratchpad` test `popups.mjs`: 291 panels, 0 cut off).

## 5. Examples behave like the real thing
- "From the server" examples use sample data that behaves like the server
  (`stories/_proposed/sample-server.js`): type → "Loading…" → matching results; an older answer
  never replaces a newer one. Never a spinner that does not stop, never an empty list.
  Our Select: `:load-options="(query) => options"`.
- Show only what the product shows. Before writing a sample, check the product's own component
  for that data (e.g. `data-picker/_base-requester-picker.vue`: one line, avatar + name) and match it.
  People in lists: one line, our Avatar (xs) + name; no department or city unless the product shows it.
- Options with a second line (description) get room for it (`ds-menu__item--two-line`).

## 6. Names follow what a component does (as mature systems name it)
- A component is named by its job, the way Carbon, Polaris, Atlassian, Base Web and Material name it,
  even when the product calls it something else. The product name stays in "Replaces" and migration.
- Skeleton = animated grey shapes while data loads (product `MPlaceholder`, `FlotoContentLoader`,
  `Floto*Skeleton`). Empty state = nothing to show (product `FlotoNoData`). File upload dropzone =
  a place to add a file. There is no separate "Placeholder" component: a static dashed slot is one
  of those two, or a design-tool slot, not a product component.
- A component the developers' site has no page for gets DEV SUGGESTED without a DEV mirror
  (`dev: null` in `dev-library-map.js`).

## 7. Colours are solid — no opacity (hard rule, 2026-12-10)
- Never use an opacity-based colour anywhere in the library: no `color-mix(… transparent)`, `rgba()`/`hsla()` with
  alpha, 8-digit hex, `rgb(… / .x)`, or `opacity` to make something look lighter or disabled.
- Every colour is a solid token from `_proposed/tokens.css`. A lighter shade is the tone mixed with the page
  background (`--ds-<tone>-tint` 12%, `--ds-<tone>-border` 25%), so it is opaque, one value per theme, works in dark.
- Product theme variables that are see-through are NOT used directly: `--primary-faded-bg`, `--dropdown-active-bg`
  → `--ds-brand-tint`; `--primary-button-hover-bg` → `--ds-brand-hover`; `--button-disabled-*` → `--ds-disabled-*`,
  `--ds-text-disabled`; `--input-placeholder-color` → `--ds-text-placeholder`; `--tooltip-background-color` →
  `--ds-tooltip-bg`; `--shadow-card` and rgba shadows → `--ds-shadow-sm` / `--ds-shadow-lg` (solid colour + blur).
- Disabled = solid disabled colours, never `opacity`.
- Allowed (not a colour): `opacity: 0` to hide a native input that our control draws over, and the tooltip fade.
  The only see-through surface is the dialog/drawer backdrop (`--modal-backdrop-dim`): it must show the page behind.
- Check before calling work done: the alpha scan (every `ds-*` element on all Suggested pages, light + dark) = 0.

## 8. One set of state colours (hard rule, 2026-12-11)
Every interactive state uses the same colour in every component, so the design language reads as one system.
Defined once in `_proposed/tokens.css` (block "STATE COLOURS"); solid mixes of our ink (`--primary`) with the page
colour, so they follow light and dark themes.

| State | Token | Light theme | Used for |
|---|---|---|---|
| Hover / keyboard highlight | `--ds-state-hover` | ink 6% ≈ #f0f1f2 | table rows, menu & select items, tabs, accordion headers, tertiary & secondary buttons, chips, pagination, close/clear buttons, calendar days, quick ranges, nav items |
| Selected (light) | `--ds-state-selected` | ink 10% ≈ #e6e7e9 | current menu/select item, selected table row, active nav item, vertical tab, subtle segmented choice, date range band |
| Selected (strong) | `--ds-selected` + `--ds-selected-text` | ink #07101f, white text | pressed button, chosen calendar day, current page, solid segmented choice |

- Never use `--neutral-lightest`, `--ds-brand-tint`, `--dropdown-hover-bg`, `--nav-hover-bg`,
  `--default-button-hover-bg` or a one-off grey for these states. `--neutral-lightest` stays a BORDER/divider colour.
- Hover on something already in the light selected shade (e.g. a day inside the range band) = a 1px ink outline,
  not a third grey.
- Form fields (text field, select field, date field) show hover with the border colour, not a fill.
- Strong selected is one per group (the chosen day, the pressed preset); everything around it stays quiet.
- Older names point at these and must not be used in new code: `--ds-selected-hover` → `--ds-state-hover`,
  `--ds-selected-tint` / `--ds-row-hover` → state tokens.
- Check before calling work done: hover the main item of DataTable, Menu, Tabs, Accordion, Button (tertiary +
  secondary) and DatePicker — the computed background must equal `--ds-state-hover`; re-run the state audit
  (hover/selected/active/current backgrounds in `_proposed/**`) — 0 left on old colours.
