# Dashboard Redesign — Analysis & Delivery Plan

**Branch:** `new-dashbaord-ui` · **Status:** decisions locked, awaiting go-ahead · **Date:** 2026-08-14

## Decisions locked (2026-08-14)

| # | Decision | Outcome |
|---|---|---|
| D1 | Chart library | **Keep Highcharts 12.** Port visual language only. Phase 0 parity spike still runs. |
| D2 | Design system | Rebuild in `M*` / `Floto*` globals per project `CLAUDE.md`. No prototype CSS copied. |
| D3 | Grid engine | One `GridLayout` per group + one for ungrouped. Do not replace `vue-grid-layout-v3`. |
| D5 | AI assistant | **Out of scope — milestone 2.** |
| — | Dark theme | **Out of scope.** Product-wide concern, not dashboard-only. |
| — | Rollout | **No feature flag.** Build directly on `new-dashbaord-ui` so changes are reviewable as a diff. |

---

## 1. Sources analysed

| Source | What it gave us |
|---|---|
| `https://zenichakalasiya.github.io/ServiceOps_Dashboard/` | Live prototype, browsed |
| `github.com/zenichakalasiya/ServiceOps_Dashboard` (public) | **Full source, ~11k LOC** — cloned and read |
| `src/modules/dashboard/**` + `src/components/chart/**` | Current product implementation, ~6.5k LOC |

**Note on the link you shared:** `#/dashboard/d-248` returns *"Dashboard not found."* Prototype IDs are
generated per session (`uid('d')`) with no persistence, so `d-248` was a board created in your browser
session and does not exist in a fresh load. The seeded boards are `d-188` (Helpdesk Overview),
Executive Summary, Asset & Patch Health, Network NOC Wall. Analysis below is against those.

## 2. What the prototype actually is

Not a Figma export — a **runnable Vue 3 + Vite app**. This is the single most important fact for
planning, because it means behaviour, state shape and edge cases are all readable rather than guessed.

| | Prototype | Our product |
|---|---|---|
| Framework | Vue 3 `<script setup>` + Vite | Same ✅ |
| State | one `reactive()` store, mock data, no persistence | Pinia + real REST (`/analytics/**`) |
| Charts | **ECharts** (`vue-echarts`) | **Highcharts 12** + `chart-series-builder` |
| Tables | TanStack Table (headless) | Ant Design v4 / Floto wrappers |
| Styling | plain CSS tokens, light **+ dark** | Less variables + Tailwind 4 + AntD v4 |
| Grid | raw CSS grid, hand-rolled drag/resize | `vue-grid-layout-v3`, 6-col, rowHeight 110 |
| Routing | hash mode, `/dashboard/:id` `/dashboards` `/archive` | `dashboard-routes.js` |

The prototype's own `CLAUDE.md` documents its architecture, locking rules and known gotchas. That
document is an asset — several of its rules (chart-type freeze rules, truncation-denominator
correctness, teleported popovers) are product logic we should carry over, not just visuals.

## 3. Prototype UI inventory — surface by surface

### 3.1 App shell
- Icon **module rail** (far left, collapsible, labels toggle).
- Persistent **Dashboards listing sidebar**: search box; tabs `All / Created by me / Shared with me /
  Predefined`; a Home/default row; **My Favourite** (count badge); **Recently used** (count badge);
  then **category folders** (Assets, Leadership, NOC, Other, Patch Management, Service Desk) each with
  a count and collapse chevron; footer link **Manage all dashboards**. Whole sidebar collapsible from
  the board header.
- Topbar: **Ask AI** pill, `+` create, calendar, notifications, history, settings, theme toggle
  (light/dark), flag, avatar.

### 3.2 Board header
Star/favourite · title · description info tooltip carrying **Predefined** and **Default** tags ·
restricted-access popover (technician + group chips, "Manage access & sharing") ·
**Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`) · **Time filter** preset dropdown ("Last 30 days") ·
manual refresh · **Auto-refresh** dropdown ("Off") · **Share** popover · **Download** dialog ·
AI insight chip · `⋯` dashboard menu · sidebar collapse toggle.
Also reachable: **Present mode**, **History** dialog, **Schedule** dialog.

### 3.3 Board canvas
- Skeleton on load, then **staggered reveal** animation.
- 12-column CSS grid; per-tile **drag handle** (6-dot) and **resize handle**.
- **Widget groups** (Grafana-style): named, collapsible, per-group *Add widget* / *Rearrange* /
  *Ungroup*, empty-group placeholder, pinned tiles float to top.
- Four ways to group: marquee-drag select · Shift-click select · a persistent **New Group** bar at
  the board's end · **Empty group** from the Add-Widget panel.
- **Auto-rearrange**: resets every tile to its default footprint and repacks gap-free, banded by
  height so no dead cells remain. Undoable.
- **Layout lock** — a per-dashboard freeze on position *and* size, enforced in logic not just UI.
- Per-dashboard layout vars: header font size, horizontal gap, vertical gap, row height.
- FAB → **Generate with AI · Create Dashboard · Create Widget**.

### 3.4 Widget card
Hover toolbar · `⋯` menu with **chart-type switch** governed by freeze rules · **AI insight card**
(exactly two CTAs: *Deep dive*, *What needs attention*) · legend with a **rank pill**
(Top N / Bottom N / Custom range / Coverage % / All) and click-to-disable series ·
truncation disclosure (*"Top 10 of 63"*) with percentages computed on the **pre-truncation
denominator** · drill-in record flyout · duplicate · edit · remove (guarded by provenance).

### 3.5 Widget builder (`WidgetBuilderModal`, 954 LOC)
Full-screen, **live preview left / config right**. Tabs: **Widget · KPI · Shortcut · Free Text**.
Chart-type grid of **12 kinds** — Line, Bar, Column, Pie/Donut, Stacked, Multi-line, Combo,
Histogram, Funnel, Heatmap, Gauge, Map Bubble. `Manual | Query` mode toggle. Axes (X-axis,
Y-axis function, Y-axis column). Measure conditions editor (`field is value`, ANDed). Series manager.
Visibility: **Public / Private / Restricted**. Actions: Reset · Create & Add to Dashboard · Create · Cancel.

### 3.6 Add-widget panel (`AddWidgetModal`, 528 LOC)
Right drawer. Tabs: **Create Widget · All · Predefined · Created by me · Shared with me · Archive**.
Gallery cards, module + type filters, **usage badge** ("used on N dashboards"), bulk add (cap 8),
soft-delete to Trash with restore.

### 3.7 Manage dashboards (`ManageDashboards`, 403 LOC)
Data grid — Dashboard / Category / Technician access / **Status toggle** (Published/Unpublished) /
Updated / Actions (clone, edit, archive, history, delete). Tabs `All · Created by me · Shared with me
· Archive`. Field-aware search bar. Bulk select → publish/unpublish, move to category, archive.
Drag-reorder handle.

### 3.8 Create dashboard (`CreateDashboardPanel`, 432 LOC)
**Template gallery** — Helpdesk · SLA & Performance · Asset Health · Executive · Start from scratch —
each seeding a real tile set. Access (public/private/restricted), category (creatable), folder,
description, make-default, layout settings, layout lock.

### 3.9 AI assistant (`AiAssistant`, 2 633 LOC + `aiEngine` 1 222 + `aiAssistant` 438)
Side panel. **Deterministic, no LLM** — every number computed (z-score anomalies, breach counts,
deltas). Command palette (`/` or `+`) → chips; thinking-then-streaming answers honouring
`prefers-reduced-motion`; intent-led creation that *builds before it administrates*; one message can
build many widgets; board-level and tile-level insight cards.

### 3.10 Cross-cutting
Light **and dark** themes via CSS tokens · tokenised AI gradient (3 variants, strict usage rules) ·
Material Symbols icons · popovers teleported to `<body>` to escape card clipping · toast for every
action · guided tour.

## 4. Current product — what we already have

| Area | File | State |
|---|---|---|
| Board view | `views/dashboard.vue` (429) | header actions, announcements, license banners, PDF download/export |
| Grid | `components/view/dashboard-view.vue` (456) | `vue-grid-layout-v3`, 6-col, drag/resize, auto-refresh timer, lazy visibility |
| Tiles | `view/widget-view.vue` (308) · `kpi-view.vue` (258) · `shortcut-view.vue` (531) | render + edit + remove |
| Builder | `components/widget-form.vue` (941) + `kpi-selector` · `shortcut-form` · `widget-selector` | full config, no live-preview layout |
| Manage | `views/manage-dashboard.vue` (424) | search, bulk move, schedule, history, duplicate, enable toggle, delete |
| Create | `views/create-dashboard-drawer.vue` (147) | name/access/category — **no templates** |
| API | `dashboard-api.js` (777), 43 exported calls | dashboards, KPIs, widgets, shortcuts, previews, schedules, history, clone, preference |
| Charts | `components/chart/*` | Highcharts 12, **24 widget types** already defined (incl. Heatmap, Gauge, SolidGauge, Sankey, Stacked×4) |

**Confirmed absent** (grepped): undo/redo · widget groups · layout lock · favourites · present mode ·
starter templates · AI panel · dark theme for the board.

## 5. Gap matrix

Legend — **A** = already have, restyle only · **B** = build UI, API exists · **C** = build UI **and**
needs new backend · **D** = out of scope for v1.

| # | Feature | Cat | Note |
|---|---|---|---|
| 1 | Dashboards listing sidebar (search, tabs, favourites, recents, categories) | **C** | favourites + recents need persistence |
| 2 | Board header restyle (title, tags, access popover, time filter, auto-refresh) | **A** | all data present today |
| 3 | Undo / Redo | **B** | client-side history over the layout; save on commit |
| 4 | Skeleton + staggered reveal | **A** | `FlotoChartSkeleton` exists |
| 5 | Widget groups (named, collapsible, pin, per-group actions) | **C** | new field on dashboard payload |
| 6 | 4 grouping interactions (marquee, shift-click, bar, empty group) | **C** | depends on #5 |
| 7 | Auto-rearrange packing | **B** | pure layout algorithm, port from `store/index.js` |
| 8 | Layout lock | **C** | new boolean on dashboard |
| 9 | Per-dashboard layout vars (gaps, row height, header font) | **C** | new fields |
| 10 | Widget card restyle + hover toolbar + `⋯` menu | **A** | |
| 11 | Chart-type switch with freeze rules | **B** | port `chartTypes.js` rules verbatim |
| 12 | Legend rank pill (Top N / Bottom N / Custom / Coverage % / All) + click-to-disable | **B** | + pre-truncation denominator fix |
| 13 | Drill-in record flyout | **B** | shortcut preview API exists |
| 14 | Widget builder restyle (live preview left / config right) | **A** | `widget-form.vue` has the logic |
| 15 | 12 chart kinds | **A/C** | 10 map to existing Highcharts types; **Combo**, **Histogram**, **Map Bubble** need checking |
| 16 | Free Text tile | **C** | new tile type end-to-end |
| 17 | Add-widget drawer restyle + usage badge + Trash tab | **B/C** | usage badge needs a count endpoint |
| 18 | Manage dashboards restyle | **A** | feature-complete already |
| 19 | Create-dashboard template gallery | **C** | template seed sets must live server-side |
| 20 | Present mode | **B** | |
| 21 | Dark theme | **C** | product-wide decision, not dashboard-only |
| 22 | AI assistant panel | **D** | ~4 300 LOC — own milestone |

## 6. Decisions to lock before any code

> These five change the shape of the work. Each has a recommendation.

**D1 — Chart library.** The prototype uses ECharts; we ship Highcharts 12 with a mature
`chart-series-builder` and 24 registered widget types. The prototype's `CLAUDE.md` argues ECharts on
**on-prem OEM-licensing grounds**, which is a real commercial question, not a technical one.
→ **Recommend: keep Highcharts.** Port the *visual language* (colours, legend, spacing, animation),
not the library. Re-open only if Legal says our Highcharts licence doesn't cover on-prem redistribution.

**D2 — Design system.** The prototype is framework-free CSS. Our `CLAUDE.md` mandates `M*` / `Floto*`
globals and forbids raw AntD.
→ **Recommend: rebuild in `M*`/`Floto*`**, extending the Less token layer where the prototype's
spacing/colour differs. Do **not** copy prototype CSS wholesale — it would fork the design system.

**D3 — Grid engine.** Groups mean nested grids. `vue-grid-layout-v3` does not nest cleanly.
→ **Recommend: one `GridLayout` per group** plus one for ungrouped tiles, with drag-between-groups
handled at the board level. Cheaper and lower-risk than replacing the grid engine.

**D4 — Backend contract.** Category **C** rows are blocked on API changes: groups, layout lock,
layout vars, favourites, recents, templates, Free Text tiles, usage counts.
→ **Recommend: this is the critical path.** Phase 0 produces one API-change document; Phases 3+
cannot start until it is agreed with backend.

**D5 — AI panel scope.** ~4 300 LOC and a deterministic analytics engine.
→ **Recommend: out of scope for this redesign.** Ship the visual redesign first; AI as milestone 2.

## 7. Phased delivery plan

Each phase ends shippable and independently reviewable.

### Phase 0 — Foundation *(no UI)*
1. Design-token diff: prototype `tokens.css` → our Less/Tailwind layer. Produce the mapping table.
2. Chart visual parity spike: one Highcharts donut + one bar styled to match the prototype exactly.
3. Chart-kind resolution: confirm Combo / Histogram / Map Bubble against the existing 24 types.
4. **API change document** covering every category-**C** field. Hand to backend.

**Exit:** token map merged · parity spike renders · API doc handed over.

> **Category-C handling.** Since there is no feature flag and the work must stay reviewable as a
> diff, category-**C** features are built UI-first against a **client-side model** shaped exactly like
> the proposed API payload, isolated behind the dashboard store helpers. When the backend lands, only
> the helper layer changes. Every such spot carries a `// TODO(api):` marker so the diff shows
> precisely what is still mocked.

### Phase 1 — Shell & navigation
Dashboards listing sidebar (search, 4 tabs, category folders with counts, collapse) + board-header
restyle + route wiring. Favourites/recents render from whatever the API offers; stubbed if Phase 0
lands them late.

**Exit:** you can navigate every dashboard from the sidebar; header matches the prototype.

### Phase 2 — Board canvas & widget cards
Grid restyle · skeleton + staggered reveal · widget-card restyle · hover toolbar · `⋯` menu ·
chart-type switch with freeze rules · legend rank pill · truncation-denominator fix ·
undo/redo · auto-rearrange · present mode.

**Exit:** a dashboard *looks* like the prototype and every per-tile interaction works.

### Phase 3 — Widget groups *(needs Phase 0 API)*
Group model · collapsible named groups · pin · per-group Add/Rearrange/Ungroup · all four grouping
interactions · drag between groups · layout lock · per-dashboard layout vars.

**Exit:** groups persist across reload and survive a page refresh mid-drag.

### Phase 4 — Creation flows
Widget builder restyle (live preview left / config right, tabbed Widget·KPI·Shortcut·Free Text) ·
Add-widget drawer restyle with usage badge and Trash tab · create-dashboard template gallery ·
Free Text tile end-to-end.

**Exit:** every tile type can be created, edited, cloned and placed from the new UI.

### Phase 5 — Manage, polish, hardening
Manage-dashboards restyle · share/schedule/download/history dialog restyle · accessibility pass ·
i18n key sweep · unit + E2E coverage · perf check against the known large-payload pie regression.

**Exit:** all `TODO(api)` markers either resolved or listed as known backend dependencies.

### Milestone 2 (separate) — AI assistant
Only after Phase 5 ships.

## 8. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Backend cannot deliver the category-**C** fields in time | Phases 3–4 ship UI against a client-side model | payload-shaped mock behind store helpers; `TODO(api)` markers make the remaining work visible in the diff |
| No feature flag → `new-dashbaord-ui` diverges from `master` for the whole project | painful merge at the end | rebase on `master` at every phase boundary; keep each phase a self-contained commit set |
| Highcharts cannot match the prototype's chart aesthetic | Rework or a library swap late | Phase 0 parity spike settles it before any commitment |
| Groups + `vue-grid-layout-v3` interaction bugs | Phase 3 overruns | one grid per group; drag-between handled at board level; spike it first in Phase 3 |
| Prototype behaviour drifts (it is still being developed) | Moving target | pin the analysed commit; re-diff at each phase start |
| Dashboard perf regressions | Freeze on large boards | reuse the existing lazy-visibility machinery; keep the known ~1100-slice pie case in the test set |

## 9. Still open

1. **Backend capacity and timeline** for the category-**C** fields. Until answered, those features
   ship against the client-side model described in Phase 0.
2. **Highcharts on-prem licensing** — worth a Legal confirmation, but not blocking; the parity spike
   in Phase 0 settles the technical half either way.
