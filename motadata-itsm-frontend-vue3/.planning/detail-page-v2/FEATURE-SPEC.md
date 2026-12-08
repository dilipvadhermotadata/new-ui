---
status: planning
slug: detail-page-v2
goal: redesign_detail_pages_all_modules
source: product doc "New Features of Detail Page" (pasted by user 2026-07-09) + prototype https://ronak-patel-motadata.github.io/ServiceOps-Ticket-Detail-/
---

# Detail Page v2 — Feature Spec (source of truth)

This is the full feature list from the product doc. Keep this file as the reference to consult
until every module listed below has been migrated to the new detail page pattern
(`detail-v2.vue` + `sidebar-v2/`). Update the checkboxes as each module ships.

## Common to ALL detail pages
- [ ] Copy Ticket ID and Ticket Link from the detail page header (quick share/reference)
- [ ] New **Attachment** block — all attachments for the record shown in one place
- [ ] Search fields (sidebar properties panel) — **done** in `panel-properties.vue`
- [ ] Pin important fields to keep them at top — **done** in `panel-properties.vue` (`pinnedFields`, localStorage)
- [ ] Filter fields by: Empty Fields / Filled Fields / Required Fields — filter icon exists in
      `panel-properties.vue` (`pp-filter-btn`) but the dropdown/menu is **not implemented** yet

## Incident / Service Request Detail
- [ ] AI Suggested Actions inside AI Summary (next-best-action)
- [ ] Filter Technician Conversations (incl. internal notes)
- [ ] Hide old conversations by default; "Hidden Activities" button to reveal
- [ ] Switch Service Catalog item directly from Request Detail page

## Change / Release Detail
- [ ] Add Custom Group in Release Detail (group name, schedule time, description — like downtime config)
- [ ] Release Calendar view — click a date to see all release/change schedules for that day

## Hardware Asset Detail
- [ ] New Overview tab: health/risk/ownership/location/financial snapshot
- [ ] AI Summary + suggested actions in Overview
- [ ] Conditional KPI cards (shown only when attention required): Warranty Expiry, Missing
      Patches, Detected Baseline Variance, Unauthorized Software, Compliance Status, Open
      Related Records, Pending Approvals
- [ ] Hardware / OS / Software snapshot sections
- [ ] Recent Users section (+ View More → right-panel full list)
- [ ] Current Location section + location history
- [ ] Financial Snapshot + Contracts & Purchases section
- [ ] Software tab: card view for software details
- [ ] Financial tab: depreciation chart view

## Software Asset Detail
- [ ] Redesigned Overview: intelligence + compliance + usage + financial in one view
- [ ] AI Summary + Suggested Actions
- [ ] Conditional KPIs: License Status, License Expiry, Compliance Status, Missing Patches,
      Utilization, Consolidated Software Mapping, Open Related Records
- [ ] Software Details section in Overview
- [ ] Software Meter Cards + Installation Snapshot in Overview
- [ ] Contracts & Purchases section
- [ ] Meter tab: Software Usage Meter KPI grid (consumption/active/idle)

## Non-IT Asset Detail
- [ ] New Overview tab: status/risk/financial/governance
- [ ] AI Summary + Suggested Actions
- [ ] Conditional KPIs: Warranty Expiry, Pending Approvals, Open Related Records
- [ ] Financial Snapshot + Contracts & Purchases
- [ ] Financial tab: depreciation chart view

## Consumable Asset Detail
- [ ] Redesigned Overview: stock health/allocation/financial/operational readiness
- [ ] AI Summary + Suggested Actions (reorder / stock optimization)
- [ ] Conditional KPIs: Stock Status, Pending Approvals, Total Quantity, Available Stock,
      Allocated Quantity
- [ ] Financial Snapshot + Contracts & Purchases
- [ ] Financial tab: depreciation chart view

## Software License Detail
- [ ] Enhanced Overview: operational intelligence + usage + lifecycle
- [ ] AI Summary + Suggested Actions
- [ ] Conditional KPIs: Purchase Count, Available Licenses, Allocation Count, Installation
      Count, Pending Installations, Utilization Status
- [ ] Attachment Management Grid (license tab)
- [ ] Unified Attachment Upload Workflow (single popup for License Files, Invoices, POs)

## Contract Detail
- [ ] Redesigned Overview: contract intelligence + renewal signals + dependencies
- [ ] AI Summary + Suggested Actions (renew / renegotiate / escalate)
- [ ] Conditional KPIs: Contract Type, Total Cost, Vendor Information, Contract Expiry Status,
      Open Related Records, Child Contracts

## Purchase Detail
- [ ] Redesigned Overview: procurement health + financial + vendor + progress
- [ ] AI Summary + Suggested Actions (settlement/reconciliation/follow-up)
- [ ] Conditional KPIs: Purchased Items, Total Cost, Invoiced Amount, Paid Amount, Outstanding
      Amount, Vendor Information, Open Related Records, Approval Status
- [ ] Settlements tab: Total Cost / Invoiced / Paid / Outstanding KPIs

## Current build status (ticket module)
`src/modules/ticket/components/detail/detail-v2.vue` + `sidebar-v2/` is the in-progress
replacement for `detail.vue` + `sidebar.vue`, already wired in as the live renderer
(`detail.vue` renders `<DetailV2>`). Sidebar accordion (SLA Status / Ticket Fields / Requester
Information / Additional Fields) is built, with the Additional Fields section split into
Form Fields (real custom fields via the form-fields API) and System Fields (the legacy
built-in fields) sub-tabs, a working field filter, a Pinned Fields card, and a Customize
Layout drawer (show/hide + reorder sections).

## Reusable building blocks (use these for every future module, don't re-roll them)

When porting Asset / Purchase / Contract / License detail pages to this same sidebar
pattern, reuse rather than recreate:

- **Use `MCollapse`/`MCollapsePanel` (Ant Collapse) directly for accordion sections** — don't
  hand-roll a custom accordion component. `panel-properties.vue` renders one `<MCollapse
  :active-key="openSections" :accordion="false" :bordered="false" expand-icon-position="end"
  @change="openSections = $event">` (explicit prop+event, NOT `v-model` — see the in-file
  comment on why) with `MCollapsePanel`s looped over the visible/ordered section keys;
  per-panel rounded-card styling is done via scoped `:deep()` CSS on `.ant-collapse-item` /
  `.ant-collapse-header` / `.ant-collapse-content-box` (see `.pp-collapse` in that file). Icon +
  title headers use the `#header` slot with an explicit `stable-key` prop (both added to the
  shared `motadata-ui-vue3` `CollapsePanel.vue`, plus relaxing its `header` prop type from
  `String` to `null`/any, since Ant's Collapse re-injects extracted slot content as that same
  prop). **Do not name that prop `panel-key`/`panelKey`** — Ant's own `Collapse.js` injects its
  OWN internal `panelKey` prop on every panel for click-identification; a same-named prop on
  the wrapper shadows it via `$attrs` and silently breaks click-to-toggle (this cost real
  debugging time — see the in-file comment). All of this is additive/backward-compatible;
  existing callers using plain `header` text are unaffected.
- **`resolve.dedupe: ['vue', 'ant-design-vue']` in `vite.config.js` AND `vitest.config.js`** —
  required for ANY stateful `motadata-ui-vue3` component reached through the `ui`/`@ui`/
  `@motadata/ui` symlink. That package has its own separate `node_modules` copies of `vue` and
  `ant-design-vue`; without deduping, components pulled through the symlink silently load a
  second Vue instance, and cross-instance reactivity breaks (props read fine as plain values,
  but internal `watch()`s never re-fire). If a future module's component "looks wired up but
  doesn't react," check this first.
- **Reuse `MTag` for colored status badges** (not bespoke `.badge--*` CSS variants) — variant
  maps to color: `success`/`error`/`warning`/`neutral-lighter`. Pass `:closable="false"
  :confirmable="false"` for a plain display-only badge (see the SLA status rows).
- **Reuse `MTab`/`MTabPane`** for any 2+-way toggle (e.g. Form Fields / System Fields) instead
  of hand-rolled pill buttons — `v-model:activeKey` + `<MTabPane key="...">> <template
  #tab>...</template></MTabPane>`.
- **`src/components/contact-info-card.vue`** (new, generic) — avatar + name + email + phone,
  via `props: userId/name/email/phone`. Built for Requester Information here; reuse for any
  future "contact" display (vendor, asset owner, manager, etc.) instead of re-rolling
  `FlotoUserDrawer` + custom text spans.
- `src/composables/useCustomizableLayout.js` — section show/hide + drag-order state,
  localStorage-persisted. Pass a unique `storageKey` per page and a `[{key, label}]` section
  list. Reconciles saved state against the CURRENT section list on every call (drops stale
  keys, defaults new ones to visible) and guards against corrupted/foreign localStorage
  values, so a product change to the section list degrades gracefully instead of hiding
  sections or crashing.
- `src/composables/usePinnedFields.js` — "pin to top" state for any field list, localStorage-
  persisted, same `storageKey` contract and corrupted-storage guard.
- `src/components/sortable/sortable-list.vue` (existing, pre-dates this work) — vuedraggable
  wrapper used by the Customize Layout drawer for drag-to-reorder.
- Field-row pattern (label + pin toggle + widget), currently in
  `src/modules/ticket/components/detail/sidebar-v2/pinnable-field-row.vue`, is ticket-field
  specific (hardcodes FlotoStatusPicker etc.) — copy the *shape*, not the file, when a module's
  fields differ.

Keep new shared, domain-agnostic pieces in `src/components/` / `src/composables/`; keep
anything tied to a module's specific fields/pickers local to that module's own
`detail/sidebar-v2/` folder, mirroring the ticket module's layout.

## Build-infra fix: motadata-ui-vue3 duplicate Vue/ant-design-vue instance

Found while debugging "MCollapse click doesn't expand": `motadata-ui-vue3` (consumed via the
`ui`/`@ui`/`@motadata/ui` filesystem symlink) has its own separate `node_modules/vue` (3.5.13)
and `node_modules/ant-design-vue` (4.2.6), distinct from this app's copies (vue 3.5.32,
ant-design-vue 4.2.6). Without deduping, Vite resolves imports inside symlinked files against
*their* node_modules, silently loading a second Vue instance. Two Vue instances can't share
reactivity — props read correctly as plain values, but internal library `watch()`s (e.g. Ant's
Collapse tracking `activeKey`) never re-fire, so state updates but nothing visually reacts.

Fixed by adding `resolve.dedupe: ['vue', 'ant-design-vue']` to both `vite.config.js` and
`vitest.config.js`. This is app-wide infra, not ticket-specific — it likely fixes (or would have
prevented) similar silent-non-reactivity bugs in *any* stateful `motadata-ui-vue3` component
used anywhere in the app, not just `MCollapse`. If a future module's port of this sidebar
pattern hits a component that "looks wired up but doesn't react," check this first before
assuming a template/prop bug.

## Lesson: verify CSS variable names against variable.less before using them

Every new file in this sidebar work (`panel-properties.vue`, `pinnable-field-row.vue`,
`panel-activity.vue`, `sidebar-v2/index.vue`, `detail-v2.vue`, `contact-info-card.vue`) was
built using plausible-looking but **nonexistent** CSS variables — `--text-color`, `--text-light`,
`--hover-bg`, `--primary-light-bg`, `--danger-color`, `--primary-alt-color` — none of which are
defined anywhere in `src/design/*.less`. They silently did nothing (no fallback given), so text
rendered with whatever color happened to be inherited rather than the app's actual muted/primary
text tokens. Caught only when the user asked for the text color to match theming properly.

**Before writing `color: var(--whatever)` in a new component, grep
`src/design/variable.less` for the exact name first** (or check an existing, already-shipped
component in the same area for the token it uses). The real tokens for the common cases used
in this sidebar:
- Primary/emphasized text → `--page-text-color` (not `--text-color`)
- Secondary/muted/label text → `--neutral-regular` (not `--text-light`)
- Row/item hover background → `--neutral-lighter` (not `--hover-bg`)
- Primary-tinted active/selected background → `--primary-faded-bg` (not `--primary-light-bg`)
- Error/danger text → `--secondary-red` (not `--danger-color`); success → `--secondary-green`;
  warning → `--secondary-orange`
- `--border-color`, `--page-background-color`, `--primary`, `--primary-alt`,
  `--widget-background` are all real, already correct where used.
