# Ticket Detail V2 — Prototype Alignment Fixes

Reference prototype: <https://ronak-patel-motadata.github.io/ServiceOps-Ticket-Detail-/>
Branch: `new-detail-ui-kenil`, continued on `new-detail-ui-vivek` (§16) · Base: `bcbef68cf7`

105 fixes across 41 files. Every entry below is one fix, with the actual root
cause rather than the symptom.

**How each batch was verified** — they differ, and it matters when reading the
claims below:

- **§1–8 (fixes 1–43):** against the prototype in a live browser, measured
  DOM/CSS rather than eyeballed.
- **§9–12 (fixes 44–85):** against the prototype's **source bundle** — its JSX
  and Tailwind classes extracted from `assets/index-*.js` — plus build, lint and
  the test suite. Not yet confirmed in a live browser; see _Outstanding_ at the
  end.
- **§13–15 (fixes 86–98):** reported from our own build, fixed against the
  measured box model (§13) and against the behaviour of the surface being
  replaced or matched (§14–15). Not re-checked in a live browser.
- **§16 (fixes 99–105):** against `CLAUDE.md` for the standards sweep, against
  the **compiled CSS in `dist/`** for the cascade work, and against the Ant /
  UI-package sources for every claim about which rule wins. Build, lint and the
  test suite pass. Not browser-verified — no session was available to the agent.

---

## 1. Detail page layout — single scroll

The prototype scrolls the whole left column as one container, with the tab bar
docking at the top. Ours had **two** scrollers plus a virtualiser.

| #   | Fix                                                                                                                                  | File                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| 1   | Left column scrolls as one container — `.dv2-left` was a bounded flex box splitting description and tab body into separate scrollers | `detail/detail-v2.vue`                           |
| 2   | Tab bar docks to the top of that scroller via **`MAffix`**, not custom CSS                                                           | `detail/detail-v2.vue`                           |
| 3   | Conversation sub-filter docks directly under the tab bar via a shared `--dv2-tabbar-h` offset                                        | `detail-v2.vue`, `conversation-container-v2.vue` |
| 4   | Reply footer is `sticky bottom-0` inside the scroller instead of a flex sibling                                                      | `conversation/v2/conversation-container-v2.vue`  |
| 5   | Removed `DynamicScroller` — a virtualiser needs its own bounded box, which is exactly what produced the second scrollbar             | `conversation-container-v2.vue`                  |
| 6   | Removed Ant's 16px `.ant-tabs-nav` bottom margin so the rendered bar height matches the sub-filter's affix offset                    | `detail/detail-v2.vue`                           |
| 7   | Support-portal `#tab-content` slot stretches, so V1 `ConversationContainer` still gets a definite height                             | `detail/detail-v2.vue`                           |

**Verified:** one scroller in the column on all five tabs; tab bar docks at the
scrollport top; description scrolls fully away; footer flush to the bottom edge.

### On the tab bar (#2)

Uses the library component, `MAffix`, rather than `position: sticky`:

```vue
<MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
  <MTab … />
</MAffix>
```

`getAffixContainer` is required — Affix defaults its scroll target to the
**window**, and here the scroller is `.dv2-left-scroll`.

Two things to know if this is touched again:

- The background belongs on `.dv2-tab-bar`, **not** `.dv2-tabs-wrap`. Affix pins
  an inner element and leaves the wrapper in the flow, so a background on the
  wrapper stays behind and content shows through the docked bar.
- Affix switches to `position: fixed` with a **measured pixel width** and leaves
  a placeholder for the layout. The pane is resizable, so width is re-measured
  rather than fluid — verified correct at 1127px with the sub-filter landing
  flush at the bar's bottom edge (gap 0, no overlap).

**Trade-off:** dropping virtualisation means very long threads render every row.
Acceptable at current thread sizes; revisit if tickets reach hundreds of entries.

---

## 2. Detail header

| #   | Fix                                                                                                                                                                          | File                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 8   | Description attachment chip no longer reads as disabled — `FlotoAttachment`'s `disabled` prop stamps `opacity: 0.5` inline (it is only wanted for hiding the upload control) | `detail/detail-v2.vue` |
| 9   | Paperclip count sized to the reference: icon 8.6px → 12px, label 11.5px → 12px (`MIcon size="xs"` resolves to 0.75em)                                                        | `detail/detail-v2.vue` |

---

## 3. Tabs

| #   | Fix                                                                                                                                                                                              | File                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 10  | Resolution rows run full width — `.rt-list` had `max-width: 900px; margin: 0 auto` indenting them                                                                                                | `detail/resolution-tab.vue`                |
| 11  | Solution bubble green, diagnosis amber. **Amber is the privacy signal, not a per-type colour** — the reference's diagnosis is amber because it is Internal, its solution green because it is not | `conversation/v2/conversation-item-v2.vue` |
| 12  | Type colours with no hue (`--primary`/`--neutral-darker` ≈ `#07101f`) fall back to amber instead of painting the bubble near-black                                                               | `conversation-item-v2.vue`                 |
| 13  | Task rows show one border — the wrapper `div.border` duplicated `Task`'s own bordered `DetailCard` (two concentric rules per row)                                                                | `task/task-crud.vue`                       |
| 14  | Divider between task rows kept only for the staged variant, where it is still needed                                                                                                             | `task/task-crud.vue`                       |
| 15  | Task edit / view / delete grouped at the right edge — `.task-subject` had an inline `max-width: calc(100vw - 650px)` measured against the **window**, stranding them 94px apart inside the pane  | `task/task.vue`                            |
| 16  | Approval comment button opens the drawer without also toggling the row — `@click` was missing `.stop` (the button above it already had it)                                                       | `approval/components/approval-header.vue`  |
| 17  | Collapsible card's hover border recolours on all four sides — the resting `border-bottom-color` is `!important`, which beats a plain declaration regardless of specificity                       | `detail-card/detail-card.vue`              |

---

## 4. Action menu

| #   | Fix                                                                                                                                                     | File                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 18  | Grouped into **ACTIONS / COLLABORATION / WORKFLOW / RECORD** with 10px uppercase headings                                                               | `ticket/components/action-menu.vue`      |
| 19  | Each item's `v-if` lifted to a named flag, so a heading renders only when ≥1 item under it does (prevents orphaned labels on a permission-trimmed menu) | `action-menu.vue`                        |
| 20  | 1px separator between groups, never above the first _rendered_ group                                                                                    | `action-menu.vue`, `design/general.less` |

**Deviations from the prototype** (different underlying items, not bugs):
no HELP group (we have no "In-App User Guide"); no "Merge"; our extra items fold
into the nearest group — Request Signature → ACTIONS, Unwatch → COLLABORATION,
Status/Assignment Transition → WORKFLOW, Change Service → RECORD.

---

## 5. Work Tracker (sidebar Activity panel)

| #   | Fix                                                                                                                                                 | File                            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| 21  | "Add timer" button removed — the play control is the only route into a timer, as in the reference                                                   | `sidebar-v2/panel-activity.vue` |
| 22  | Header `+` opens a 680px right drawer ("Add Work Log") instead of a 560px centred modal                                                             | `panel-activity.vue`            |
| 23  | Play opens a 400px centred popup — Technician + Description + full-width "Start Timer", no dates                                                    | `panel-activity.vue`            |
| 24  | Manual and timer paths can no longer cross over — `hideTimeToggle` pins each surface to its mode                                                    | `worklog/worklog-form.vue`      |
| 25  | Technician picker full width in the popup only; the drawer keeps it at half                                                                         | `worklog/worklog-form.vue`      |
| 26  | Drawer footer buttons right-aligned (`flex justify-end`) per house convention                                                                       | `panel-activity.vue`            |
| 27  | Start/End date validation actually fires — the footer called the handler directly, skipping `FlotoForm.submit()`, which is what validates           | `panel-activity.vue`            |
| 28  | Timer popup closes on outside click — `MModal` hardcodes `maskClosable: false` with no `$attrs` passthrough, so the mask test is reproduced locally | `panel-activity.vue`            |
| 29  | Timer popup matches the reference: 400px, 16px padding, 10px radius, no footer rule, full-width action                                              | `design/general.less`           |

---

## 6. Ticket Properties (sidebar)

| #   | Fix                                                                                                               | File                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 30  | "Additional Fields" section hidden when the module defines no non-system fields (was a header over nothing)       | `sidebar-v2/panel-properties.vue`                                    |
| 31  | Sidebar Additional Fields is **view-only**; editing happens in the expanded modal                                 | `panel-properties.vue`                                               |
| 32  | Form Fields modal 600 → 720px, matching `max-w-[720px]`                                                           | `panel-properties.vue`                                               |
| 33  | Update + Cancel moved into the real footer, outside the scroller, driven by `AdditionalInfo`'s exposed `submit()` | `panel-properties.vue`, `additional-information/additional-info.vue` |
| 34  | Modal bounded at 82vh so only the body scrolls — Ant let the dialog grow and the page scroll                      | `design/general.less`                                                |
| 35  | Modal closes after a successful Update                                                                            | `panel-properties.vue`                                               |

**Note on #30:** the section is filtered at render, not removed from `SECTIONS` —
that list also feeds `useCustomizableLayout`, so removing the entry would corrupt
saved section ordering.

---

## 7. Compose editor — fullscreen

| #   | Fix                                                                                                                                                                                                  | File                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| 36  | Expand fullscreens the **whole compose card** (title + expand/close + action bar), not just the inner editor                                                                                         | `conversation-container-v2.vue` |
| 37  | Card and editor stretch to fill — ~20 nested auto-height wrappers had to be flexed, including an **unnamed vee-validate `<form>`** that collapsed to 123px around a 684px row                        | `conversation-container-v2.vue` |
| 38  | `align-items: stretch` added — forcing `flex-direction: column` makes `align-items` govern _width_, and Tailwind `items-end` / Ant `center` shrink-wrapped the editor to 1042px inside a 1644px card | `conversation-container-v2.vue` |
| 39  | Duplicate fullscreen button hidden in the editor's bottom toolbar (header already has one)                                                                                                           | `conversation-container-v2.vue` |
| 40  | No black flash on close/send — the card **is** the fullscreen element, so it now exits fullscreen _before_ unmounting                                                                                | `conversation-container-v2.vue` |
| 41  | Re-expand works after close — `document.fullscreenElement === editorEl.value` was `null === null` → `true` once unmounted, latching the flag on                                                      | `conversation-container-v2.vue` |

**Verified event order on close:** `fullscreenExited (card still in DOM)` →
`cardRemovedFromDom (no longer fullscreen)`.

**Note on #39:** hidden by the stable `.fullscreen-button` class, deliberately not
the `disallowedExtensions` prop — that prop's key derives from the _translated_
tooltip, so it stops matching in any non-English locale.

---

## 8. Split view

| #   | Fix                                                                                                                        | File                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 42  | Detail opens **maximized** from the list (97% of viewport, beside the nav rail); split view is the opt-in via Restore      | `ticket/composables/useSplitPane.js` |
| 43  | `reset()` restores that default when the last panel closes — otherwise only the first ticket of a session opened maximized | `useSplitPane.js`                    |

**Not changed** (behaviour matches, only labels/size differ): tooltip wording
("Minimize" vs "Minimize panel", "Maximize/Restore" vs "Switch to small/full
view") and the minimized rail (ours 145px horizontal, reference 28px vertical).

---

## 9. Attachments — sidebar panel & description

Both surfaces were skinning Ant's `ant-upload-list` markup with `:deep()`
overrides. That markup is a single-line `info > name > card-actions` structure,
so the reference's two-line row (filename over `size • Uploaded by`) was not
reachable by CSS at all — it needed purpose-built markup.

New: `detail/attachments/` — `attachment-row.vue`, `attachment-chip.vue`,
`attachment-preview-modal.vue`, `useAttachmentActions.js`.

| #   | Fix                                                                                                                                                                                            | File                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 44  | Sidebar row is two lines — paperclip + filename, then `size • Uploaded by <name>` indented under it                                                                                            | `attachments/attachment-row.vue`           |
| 45  | Three row actions per the reference: preview, **blue** download (spinner while in flight), hover-revealed red delete                                                                           | `attachment-row.vue`                       |
| 46  | `+` moved from the card body into the **header**, right of the count — 24px filled primary square, visible only while the card is open                                                         | `sidebar-v2/panel-activity.vue`            |
| 47  | Conversation and work-entry attachments now pass through `transformAttachment` — they were merged in **raw**, so `downloadApi`/`previewUrl` were `undefined` and those rows' actions were dead | `panel-activity.vue`                       |
| 48  | Rows carry a `sourceField`, which is what makes delete possible — remove writes the shortened list back through the existing `update:modelValue` path                                          | `panel-activity.vue`                       |
| 49  | Section-wide highlight on `#attachments-section`, self-clearing after 2s                                                                                                                       | `panel-activity.vue`, `attachment-row.vue` |
| 50  | Preview opens an in-app modal instead of a raw browser tab                                                                                                                                     | `attachments/attachment-preview-modal.vue` |
| 51  | Description chips render **with** the description — they were gated behind a click on the paperclip count                                                                                      | `detail/detail-v2.vue`                     |
| 52  | Chip is two lines (name over size) with a blue paperclip, per the reference                                                                                                                    | `attachments/attachment-chip.vue`          |
| 53  | Chips gained hover-revealed download + delete; they were fully read-only                                                                                                                       | `attachment-chip.vue`                      |
| 54  | The paperclip count now has a job — it jumps to and flashes the sidebar's full list, rather than toggling chips                                                                                | `detail-v2.vue`, `panel-activity.vue`      |
| 55  | `transformAttachment` passes through `size` (`size` ‖ `fileSize`) and `uploadedBy` (`uploadedBy` ‖ `createdBy`)                                                                                | `data/attachment.js`                       |
| 56  | `formatAttachmentSize` — "674 KB", "2.4 MB". `bytesToSize` always pads to two decimals ("2.40 MB")                                                                                             | `data/attachment.js`                       |

**Token append (#47 fallout).** `useAttachmentActions` completes `previewUrl` /
`url`, which `transformAttachment` leaves ending in a bare `mid=`. Without the
access token those links 401 — the old preview anchor was already broken this way.

**Server contract unchanged.** `transformAttachmentForServer` still sends only
`refFileName` / `realName`.

---

## 10. Attachment preview modal

| #   | Fix                                                                                                                                                    | File                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| 57  | Dialog bounded at 85vh so only its body scrolls, and flex-centred instead of Ant's fixed `top: 100px` — which pushed a tall dialog off the bottom edge | `design/general.less`                                 |
| 58  | No Ok / Cancel — an empty `#footer` slot keeps them out of the DOM, and the leftover empty footer box is hidden                                        | `attachment-preview-modal.vue`, `design/general.less` |

**Why the first cap failed.** `max-height: 85vh` sat on the inner content div,
nested inside `.ant-modal-content` → `.ant-modal-body`, neither of which had any
height constraint. The dialog grew to fit and the **page** scrolled. Bounding
`.ant-modal-content` with `min-height: 0` on the flex children is what works —
same shape as `.pp-af-modal` (#34).

Media sizing was part of the same bug: `max-height: 60vh` on the image and a
fixed `height: 60vh` iframe are independent of the dialog's cap, so header +
padding + 60vh could still exceed it. Both now take the space the dialog gives
them (`max-height: 100%` + `object-fit: contain`; `flex: 1 1 auto`).

**`:footer="null"` does nothing on `MModal`** — it is not a declared prop and is
not forwarded, and since MModal's root is a `<span>` it falls through onto that
wrapper. The empty-slot form is the one that works. Worth knowing generally.

> **The body of this modal did not work at all.** Only images rendered; every
> PDF and document showed "No preview available". See §16 (#105) — the viewer
> was pointed at a third-party service that cannot reach this app.

---

## 11. SLA Status (sidebar)

| #   | Fix                                                                                                                                                                                                     | File                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 59  | Rules between rows removed — four short rows with borders read as a table; the reference separates them with an 8px gap                                                                                 | `sidebar-v2/panel-properties.vue` |
| 60  | Label is `--detail-text` weight 500; it was the muted `--neutral-regular`, which read as disabled beside the pills                                                                                      | `panel-properties.vue`            |
| 61  | Outcome word beside the label — "First response **Met**", "Resolution **Breached**". Absent entirely before                                                                                             | `panel-properties.vue`            |
| 62  | Pending folds into the label ("OLA **due in**"), as the reference does                                                                                                                                  | `panel-properties.vue`            |
| 63  | Pencil moved to the **label** side and revealed on row hover; it sat after the pill at full opacity                                                                                                     | `panel-properties.vue`            |
| 64  | Soft-tint pills replace `MTag`. **Met rendered gray** (`neutral-lighter`) where the reference is green, and there was no "due soon" state at all                                                        | `panel-properties.vue`            |
| 65  | Penalty is a red pill, not bare red text                                                                                                                                                                | `panel-properties.vue`            |
| 66  | SLA History is a white bordered button with a **blue** label and clock icon — `MButton variant="default"` gives dark text                                                                               | `panel-properties.vue`            |
| 67  | Rows are flex `justify-between` (label truncates, pill `shrink-0`) instead of a fixed `MRow`/`MCol` 7/5 grid — the grid is what made the section look cramped                                           | `panel-properties.vue`            |
| 68  | Tooltip on each pill, showing the due / achieved date                                                                                                                                                   | `panel-properties.vue`            |
| 72  | **Resolution renders with "---" instead of a "No Data Found" card** on modules carrying no due date (Release), restoring V1 behaviour — and with it the pencil, which was the only way to set that date | `panel-properties.vue`            |

The four near-identical rows are now one `slaRow()` descriptor and a `v-for`,
not four hand-written `MRow` blocks.

**Colour approach.** Pill tints are mixed from the same token as their text —
`color-mix(in srgb, var(--secondary-green) 12%, transparent)`, the pattern
already in `buttons.less` — rather than the prototype's literal hex. Hardcoding
`#E8F5E9` / `#FFEBEE` / `#FFF3E0` would leave pale mint and pink blocks in dark
theme. Orange marks a **stopped counter**, matching `sla-status.vue`'s own
convention; the reference has no threshold logic to copy (its values are mocked).

### Due-date picker (#63 fallout)

Opening the picker surfaced three defects:

| #   | Fix                                                                                    | File                   |
| --- | -------------------------------------------------------------------------------------- | ---------------------- |
| 69  | Click-outside closes it. It could **never** close before — see below                   | `panel-properties.vue` |
| 70  | Time selection restored — `:show-time="false"` gates the footer's "Select Time" button | `panel-properties.vue` |
| 71  | The picker's own input no longer paints into the card as a stray calendar field        | `panel-properties.vue` |

**On #69 — a real trap in the UI library.** `useVisibility` snapshots
`props.open` once at setup into `openRef` and never watches it, then
short-circuits every `visibleChange` while it is defined:

```js
const openRef = ref(props.open ?? undefined)   // captured once
const visibleChange = (value) => {
  if (disabledRef.value || openRef.value !== undefined || …) return  // bails
  emit(value ? 'show' : 'hide')
}
```

Mounting with `v-if="editDueDateOpen"` _and_ binding `:open="editDueDateOpen"`
captured `true` permanently, so the panel was pinned open and could not emit
`hide`. Click-outside, Esc and OK were all dead. Now uncontrolled: `default-open`
to open, `@hide` to unmount. **Do not bind `:open` on these pickers.**

The pencil sets `editDueDateOpen = true` rather than toggling — the outside-click
that closes the panel lands before the handler, which would immediately reopen it.

**On #71.** `MDatePicker` sets `style="width: 100%"` on itself. The input is
hidden with `width/height: 0; opacity: 0`, deliberately **not** `display: none` —
`append-to-body` is on, so the popup portals into `<body>` and positions from
this element's rect. Removing it from layout misplaces the panel.

### On #72 — empty SLA rows

V1's `sla-status.vue` renders the Resolution block with **no `v-if` at all**;
only Response (`responseDueDate && moduleName === REQUEST`) and OLA
(`olaDueDate`) are gated. With a falsy due date `duration(0)` returns the literal
`'---'`, so V1 still shows "Resolution / Due In ---".

V2 dropped it twice — `hasSla` fell through to a `FlotoNoData` card, and
`slaRow()` returned `null` on `!dueTs` — so on Release the section read "No Data
Found". Both guards **pre-dated** this branch's SLA work (#59–68) and were
carried through the rewrite unchanged; the rewrite made the result more visible,
it did not cause it.

Now: Resolution takes `alwaysShow`, Response and OLA keep V1's gating on their
own value. The `hasSla` computed and the `FlotoNoData` branch are gone —
`slaRows` can no longer be empty.

The arithmetic needed guarding as well: `undefined - Date.now()` is `NaN`, which
compares false against every branch and would have landed silently on "pending".

**Not carried over from V1:** its Response row is additionally gated on
`moduleName === REQUEST`. V2 shows Response whenever `responseDue` exists, on any
module. Left as-is — it is the wider behaviour and nothing reported a problem
with it.

**Behaviour change to be aware of:** dropping `:end-of-day="true"` alongside #70.
`_base-date-picker.vue` branches on `showTime` first, so `endOfDay` was already
unreachable once time was enabled. The due date was being forced to
23:59:59.999; it now saves the time the user picks (seconds zeroed).

---

## 12. AI panel — Similar Requests & Suggested Knowledge

The row went through `ResourceListTitle`, whose root is
`flex justify-between items-center flex-no-wrap` — so the id pill and subject sat
on **one line**, where the reference stacks them. Its owner block is additionally
nested under `v-if="createdAt"`, which we never pass, so `owner-id` was accepted
and silently ignored and the author line could not render at all. Neither is
reachable by CSS, and that component is shared across list views.

New: `sidebar-v2/suggestion-row.vue` (+ tests) — see the note under Similar
Requests on why it is not named for knowledge.

| #   | Fix                                                                                                                                 | File                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 73  | Id pill sits **above** the subject, each on its own line                                                                            | `sidebar-v2/suggestion-row.vue`      |
| 74  | Author line renders — 20px square avatar + name, from the article's `owner`                                                         | `suggestion-row.vue`                 |
| 75  | Status is a tinted `rounded-full` pill; `MTag` with only an inline `color` gave coloured text on no background                      | `suggestion-row.vue`                 |
| 76  | Whole row is hover-highlighted and activates the article, per the reference                                                         | `suggestion-row.vue`                 |
| 77  | **"View all Knowledge"** added — it did not exist; opens the old detail's View Knowledge drawer (`insert-knowledge.vue`, read-only) | `sidebar-v2/panel-ai.vue`            |
| 78  | Count badge shows `0` instead of vanishing (`length \|\| undefined`)                                                                | `panel-ai.vue`                       |
| 79  | Row rules use the card's own hairline; the external-link glyph, which the reference has no equivalent for, is gone                  | `panel-ai.vue`, `suggestion-row.vue` |

**Assumptions made** (neither was confirmed before building):

- **Author = the article's `owner`**, which the previous markup already passed.
  Rendered through `FlotoUserDrawer :disabled` — that is display-only, and its
  click handler returns early, so it cannot open a profile from inside a row
  that is itself activatable.
- **"View all Knowledge" opens the old detail's own View Knowledge drawer.**
  First built as a link to the Knowledge list, then as a bespoke `FlotoDrawer`
  around `knowledge-list.vue` — both wrong. The real answer was to reuse
  `conversation/insert-knowledge.vue` with the exact props the support-portal
  header already uses (`disabled` + `:title="t('view_knowledge')"`), which makes
  it read-only ("Done" instead of Insert, no selection) and brings its
  Suggested/All picker, search bar and pagination for free.

### Similar Requests (#80–85)

`SimilarityContainer` is the full-page tab UI — `CustomTabs` over a selectable,
searchable table with its own pagination and checkboxes — dropped whole into a
394px card. The reference's card is a different shape entirely, so this is a new
compact card built on the same `getSimilaritiesApi`, not a restyling.

| #   | Fix                                                                                                      | File                                                    |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 80  | Filter chips (All + one per licensed module, each with its own count) replace the tab bar                | `sidebar-v2/similar-tickets-card.vue`                   |
| 81  | Rows use the shared three-line anatomy instead of a table with checkboxes, search and pagination         | `similar-tickets-card.vue`                              |
| 82  | Hover-revealed "link this request" action, writing through `bulkAddRelationApi`                          | `similar-tickets-card.vue`                              |
| 83  | List capped at 400px and scrolls, rather than growing the card                                           | `similar-tickets-card.vue`                              |
| 84  | Modules are merged behind one set of chips — one call per licensed module, each failing independently    | `similar-tickets-card.vue`                              |
| 85  | Linking refreshes the Relations tab count via a `relation-added` chain into detail-v2's existing handler | `panel-ai.vue`, `sidebar-v2/index.vue`, `detail-v2.vue` |

**`knowledge-row.vue` became `suggestion-row.vue`.** The reference draws both
cards with the same row, and building a second near-identical component would
have been the duplication worth flagging in review. The shared row adds an
`actions` slot (for #82) and a `meta` suffix, and emits `activate` rather than
owning navigation.

**No match percentage.** The reference's `• 85% match` has no backing field.
`similarityScore` does exist in this codebase, but it is the AI **config
threshold** (0.7 default, governance settings) — the minimum similarity for a
result to be returned — not a per-result score. Two caveats worth knowing: the
server may return one on `objectList` that `transformTicketForList` silently
drops, since it whitelists fields; and `suggestion-row.vue` already renders it
through `meta` the moment either is confirmed.

**Author is the assignee, falling back to the requester.** The reference shows
the assignee, but most tickets sit Unassigned — keying only on `technicianId`
made the whole author line disappear, since it is gated on
`v-if="authorId || meta"`.

**Avatars are the generic person glyph, not coloured initials.** The reference
draws a coloured square with the user's initials. `FlotoUserAvatar` falls back to
`<UserOutlined />` when a user has no uploaded image, and no initials helper
exists in this codebase. `FlotoUserAvatar` does already render `shape="square"`,
so only the initials and per-user colour are missing. Closing it means changing
`FlotoUserAvatar` / `FlotoUserDrawer`, which every avatar in the app goes
through — deliberately not done unilaterally; see _Outstanding_ #8.

**Status colours come from the status store** (`useStatusComputed`), not the
reference's hardcoded green/amber pair, so every configured status renders in its
own colour.

---

## 13. Empty states — vertical centering

Conversation, Resolution and the Notifications panel all rendered their empty
state near the top of the body instead of the middle. Same shape of bug in three
places, and only one of the three is really about the empty state itself: a
height chain that stops one link short.

| #   | Fix                                                                                                       | File                                        |
| --- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 86  | `DetailEmptyState` fills the height it is given (`flex: 1 0 auto` + `justify-content: center`) — all tabs | `detail-empty-state/detail-empty-state.vue` |
| 87  | Its subtitle's 24px bottom margin now applies only when the `actions` slot is filled                      | `detail-empty-state/detail-empty-state.vue` |
| 92  | `.resolution-tab` is a flex column that stretches, instead of a plain padded block                        | `detail/resolution-tab.vue`                 |
| 93  | Notifications empty state centres instead of sitting at a hardcoded `margin-top: 80px`                    | `sidebar-v2/panel-notifications.vue`        |
| 94  | `.ps-container` given a height in that panel — nothing styles PerfectScrollbar's own element              | `sidebar-v2/panel-notifications.vue`        |

**#86 — the block was never told to fill.** `DetailEmptyState` centres itself on
the cross axis (`items-center` + `mx-auto`), so horizontal centring was always
right. Vertically it is a `flex-direction: column` child of
`FlotoContentLoader`'s root, which is itself `flex flex-col` — with no `flex`
grow the child takes its content height and lands at the top of the free space.
`flex: 1 0 auto` makes it claim the leftover height, at which point
`justify-content: center` centres the content within it. It lives in the shared
component rather than at each call site: an empty state has no reason not to
centre, and in a plain block parent both declarations are simply ignored.

**#87 — a trailing margin is not neutral when you centre.** The subtitle carried
an unconditional `margin-bottom: 24px`, spacing it from the action buttons. With
no actions rendered — most call sites on this screen — that margin still counts
toward the flex box's content height, pushing the visible text and icon ~12px
above true centre. Now conditional on `$slots.actions`.

**#92 — one plain block breaks the whole chain.** `.dv2-tab-content > *` already
grows and `FlotoContentLoader`'s root is `flex flex-col flex-1`, but
`.resolution-tab` between them was `padding: 16px 24px` and nothing else: a block
box at content height. Everything below it then had no height to centre in, so
#86 alone would not have fixed this tab. Now a stretching flex column, which is
what `.cv2-root` / `.cv2-thread` were already doing on the Conversation side.

**#93–94 — the Notifications panel was never centring at all.** `.pn-empty` had
`margin: 80px auto 0`, a fixed offset measured off the prototype at one panel
height. That is not centring; it puts the block 80px from the top of whatever
height the panel happens to have, so it drifts on every other height. It now
fills and centres, with symmetric 80px padding so the old spacing survives if the
chain above ever breaks again.

It would have had nothing to fill, though: `FlotoScrollView` renders
`<div class="base-scroll-view-container"><PerfectScrollbar class="ps-container">`,
and **nothing in the codebase gives `.ps` a height** — `scrollbar.less` styles its
behaviour only. The panel's own `h-full` lands on the outer div, and every
`h-full` / `min-h-full` below it (`FlotoFixedView`, the crud container's MRow /
MCol, the flex column holding the `no-data` slot) resolved against `auto` from
there down. The height rule is scoped to this panel rather than added globally —
it is also what a scroller needs to bound itself against, so it is worth checking
whether other `FlotoScrollView` users have the same latent problem.

**Not browser-verified.** #92–94 are reasoned from the box model and the DOM
these components render; the running Chrome instance was not attachable during
this pass. #94 in particular changes a scroll container's height, so give the
Notifications panel a scroll test with a long list.

---

## 14. Similar Tickets card — module tabs, one call per tab

The Similarity **tab** is commented out of `detail.vue` (`// ...similarityTab()`)
because the sidebar card replaces it. The card's first cut merged all three
modules behind an `All` chip and fetched them together, which is not what the tab
did — it has one tab per module and calls the endpoint for the selected one only.

| #   | Fix                                                                                                         | File                       |
| --- | ----------------------------------------------------------------------------------------------------------- | -------------------------- |
| 88  | `All` chip removed — Request / Problem / Change only, defaulting to Request, matching `SimilarityContainer` | `similar-tickets-card.vue` |
| 89  | One call per selected tab, on selection, instead of three `Promise.all` calls on mount                      | `similar-tickets-card.vue` |
| 90  | Tabs render outside the loader and the empty check — a module with no matches could not be switched away    | `similar-tickets-card.vue` |
| 91  | Card gated on the tab's full condition: not `release`, and not a service-catalog request                    | `sidebar-v2/panel-ai.vue`  |

**#88–89 — the endpoint is per target module.** `getSimilaritiesApi` posts to
`/{source}/{target}/similarity/{id}`, so "all modules" is not a request the
backend serves; it was three requests fired on mount and concatenated. The tab
never did that — `SimilarityContainer` renders `SimilarityContent` for
`currentTab` alone and bumps `renderCount` on every switch to force a refetch.
The card now follows the same contract, with the results cached per module so
returning to a tab does not re-hit the endpoint (the tab refetches; the card is a
passive panel and a stale-free `refresh()` is exposed for the caller). Counts on
each chip come from the response's `totalCount` and appear only for modules that
have actually been fetched — a `0` on an unopened tab would be a claim the card
has not verified.

**Race handling.** Switching tabs mid-flight is normal here, so `fetchTab` holds
a token and only the newest call clears `loading` — otherwise a slow Problem
response landing after the user moved to Change would drop the spinner on the
wrong tab, or leave it spinning over rows already on screen.

**#91 — the gate travelled with the tab, not the feature.** `detail.vue` showed
the similarity tab only when `isSimilarityEnabled && !ticket.serviceCatalogId &&
moduleName !== 'release'`. Only the first of the three reached the sidebar, so
service-catalog requests and releases — which have no similarity source — would
have called the endpoint from the panel. All three now gate the card.

**Still merged behind one card:** the tab's search, bulk-select and pagination
have no equivalent here (see §12 on why the full table does not fit a 394px
column). The card shows the first 25 per module.

---

## 15. Resolution composer — expand/collapse

Add Diagnosis / Add Solution open the same `AddBox` the conversation composer
uses, with the same `EditorHeader` on top — but the expand button behind it was a
different, much thinner implementation. It flipped a local boolean and applied
`position: fixed`; the conversation composer drives the real Fullscreen API.

| #   | Fix                                                                                                       | File                                              |
| --- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 95  | Expand uses the Fullscreen API with the state mirrored from `fullscreenchange`, not a self-driven boolean | `detail/resolution-tab.vue`                       |
| 96  | Expanded card actually grows the editor — the auto-height chain below it now stretches                    | `detail/resolution-tab.vue`                       |
| 97  | The editor's own duplicate fullscreen button hidden, as in the conversation composer                      | `detail/resolution-tab.vue`                       |
| 98  | Fullscreen exited before the editor unmounts, on both submit and cancel                                   | `detail/resolution-tab.vue`                       |
| —   | One implementation for both composers, extracted with tests                                               | `composables/useEditorFullscreen.js` (+ its test) |

**#95 — a boolean is not the fullscreen state.** `fullscreen = !fullscreen`
never entered fullscreen at all; the card was `position: fixed` inside the page,
so Esc did nothing, and the browser's own state and the header icon could not
agree because nothing was reading the browser's state. It now calls
`makeFullScreen` / `exitFullScreen` and mirrors the flag off `fullscreenchange`,
which is what makes Esc collapse the card and leave the icon correct.

**#96 — this is _Recurring root causes_ #2 again.** Only `.box-container` was
told to fill, so the box went fullscreen while the editor inside kept its
`rich-box-rows` height — the visible symptom of "expand doesn't work". The
Conversation tab needed a twenty-selector chain through Ant's comment markup and
the form-item controls to defeat this; Resolution needs the same chain, and it is
duplicated in that component's scoped block. Scoped styles cannot be shared, and
lifting them to a global class drops the specificity these rules need to beat
Ant's own — noted in a comment at both sites.

**#98 — order matters on close.** The card _is_ the fullscreen element, so
clearing `editing` first unmounts it and leaves the browser fullscreen with
nothing to paint. Both close paths now await the exit first. Same bug the
conversation composer's `resetConversationState` had already been fixed for.

**Shared, not copied.** The toggle, the mirror, the listener and the
exit-before-unmount are now `useEditorFullscreen`, used by both composers —
`conversation-container-v2.vue` was switched over to it, unchanged in behaviour.
The composable has 6 unit tests covering the mirror (including the `null === null`
latch that would open the next compose already expanded) and the listener
teardown.

**Not browser-verified.** Production build clean, lint and Prettier clean, and
295 tests pass across `src/components/conversation` and
`src/modules/ticket/components/detail` — but the Fullscreen API cannot be
exercised in jsdom beyond the mocks, so expand/collapse itself still needs a
click-through on both tabs.

---

## 16. Standards sweep, tab palette & attachment preview

Branch `new-detail-ui-vivek`. Three of these close items this document had
already flagged as outstanding (see _Housekeeping_ and _Standards compliance_,
both updated below); the last is a functional bug reported from the running app.

| #   | Fix                                                                                                                          | File                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 99  | 15 raw `<button>` → `MButton variant="default" :shadow="false"`, keeping each scoped class for the chrome                    | 9 files — `split-button`, `sla-history-card`, `detail-split-view/index`, `attachment-{row,chip,preview-modal}`, `panel-{ai,properties}`, `similar-tickets-card` |
| 100 | Work History, Add Work Log and SLA History drawers → `FlotoDrawer`                                                           | `panel-activity.vue`, `panel-properties.vue`                                                                                                                    |
| 101 | Tab accents repainted from Ant's `colorPrimary` to `--page-text-color`; hover made inert                                     | `design/tabs.less`                                                                                                                                              |
| 102 | Removed the scoped `--primary` tab overrides that outranked #101                                                             | `detail-v2.vue`                                                                                                                                                 |
| 103 | Removed an **unscoped** `.affixed-tab` block that leaked app-wide and tied with #101 on specificity                          | `ticket/components/detail.vue`                                                                                                                                  |
| 104 | Extracted `.detail-card-action-btn` — SLA History, View all Knowledge and View more details were three byte-identical copies | `design/buttons.less` + the three consumers                                                                                                                     |
| 105 | Attachment preview: PDFs and documents rendered "No preview available"                                                       | `attachment-preview-modal.vue`                                                                                                                                  |

### #100 — `FlotoDrawer` is not a drop-in rename

Three things had to move with it, and the first is silent:

- **`#footer` → `#actions`.** Vue does not forward slots. `FlotoDrawer` renders
  its own `#actions` bar and never passes `#footer` through, so a straight rename
  would have **dropped the Add/Cancel buttons with no error**.
- **Scroll ownership.** `FlotoDrawer`'s content wrapper is `overflow-hidden`,
  where a bare `MDrawer` let `.ant-drawer-body` scroll. Work History and SLA
  History both pass `:scrolled-content="false"` and let their list own the
  scroll — Work History needed `scrollable` on `WorkLogContainer` to do so, or
  the table would have been clipped outright with no scrollbar. Add Work Log
  keeps the default scroller; it is a plain form.
- **`#trigger` dropped** — `FlotoDrawer` already defaults it to `<span />`, which
  is what all three were hand-writing.

`title` still works as a prop: `getPropsSlot` resolves `props.title ?? slots.title()`,
so it wins over `FlotoDrawer`'s own `<h5>` slot. `subtitle` on all three is and
always was **dead** — `a-drawer` has no such prop, so it lands as a DOM
attribute. Left alone as out of scope; the two-line `#title` slot in
`add-article-drawer.vue` is the pattern that actually renders one.

### #101–103 — where the blue came from

`App.vue`'s theme block overrides only the `colorText` family, leaving
`colorPrimary` at Ant's default. Three separate rules read from it: the active
label, the ink bar, and hover. Hover needed no rule of its own beyond pinning it
to the same token — Ant's resting tab colour is `colorText`, which `App.vue`
already maps to `--page-text-color`, so once hover resolves there too nothing
moves.

**The active colour is declared on the inner `-btn`.** A rule on
`.ant-tabs-tab-active` is shadowed by the child's own declaration however it is
weighted — an element's own rule always beats a colour inherited from its parent.
This is why a first attempt at #101 changed nothing on screen.

Left tabs are excluded via `:not(.ant-tabs-left)`. The UI package fills their
selected tab with the brand colour and puts white text on it; recolouring only
the label would have left dark text on a dark fill.

**Upstream conflict, not fixed here.** `ui/style/override/tabs.less` ships the
identical `.ant-tabs-top .ant-tabs-tab-active` selector with a hardcoded
`background-color: white` plus a brand `:hover`. `ui/` symlinks to
`motadata-ui-vue3`, a **separate repo**, so #101 carries `!important` to win
deterministically instead. Its hardcoded white is wrong on the dark theme
regardless — worth fixing at source.

### #105 — the preview modal never fetched the file

It handed the URL to **Google's document viewer**
(`docs.google.com/viewer?embedded=true&url=…`), which fetches server-side from
Google's infrastructure. That cannot work here, for three compounding reasons:

1. Google cannot reach `localhost` — breaks every dev environment.
2. The URL carries the access token (`&mid=`), so it leaks a session credential
   to a third party.
3. It needs the app publicly reachable by Google — false for on-prem installs.

Images worked only because they bypassed it via a plain `<img>`.

**The old detail never did this.** The app-wide pattern is to open the
same-origin `previewUrl` directly — `_base-file-picker.vue:380`
(`window.open`) and `file-list.vue:55` (`<a target="_blank">`). The browser
fetches it with the token and renders PDFs in its own viewer. The modal now
points its iframe at that same URL; `isViewOnly=true` makes the server serve
inline. The code comment claiming this matched "the shared `AttachmentViewer`"
was doubly wrong: that component is **commented out at both call sites**, so the
Google path had never actually run in the product.

**Inline framing is restricted to PDF, deliberately** — not "everything that is
not an image". These are user uploads served from our own origin, so framing an
arbitrary one would run an uploaded `.html` against our session storage. A PDF
goes through the browser's own sandboxed viewer instead.

Office documents and archives now get `DetailEmptyState` plus Open-in-new-tab
and Download. **No browser can render `.docx`/`.xlsx` inline** — the old new-tab
flow did not preview them either, it just downloaded them. This is parity, not a
reduction; genuine Office preview needs a bundled renderer or a server-side
conversion endpoint, and is tracked as _Outstanding_ #10.

---

## Recurring root causes

Patterns worth knowing before touching this surface again:

1. **CSS cascade against Ant.** `modal.less` imports _after_ `general.less` at
   equal specificity, and ant-design-vue v4 injects CSS-in-JS at runtime — both
   land later, so plain declarations lose. Hence `!important` throughout. One
   rule (`.ant-modal-root .ant-modal-footer`) is itself `!important` at 0,2,0 and
   needed a 0,3,0 selector to beat.
2. **Deep auto-height nesting.** `AddBox` buries the compose card six levels
   inside Ant comment markup and the editor ten more through the form-item
   control chain. `height: 100%` silently resolves to nothing against an auto
   parent — every link has to stretch.
3. **`align-items` flips meaning** when you impose `flex-direction: column`; it
   starts controlling width.
4. **Null-equality latches.** Comparing a possibly-null DOM ref against
   `document.fullscreenElement` reads as a match once both are null.
5. **Locale-derived keys.** Some toolbar/filter keys derive from translated
   strings; prefer stable class names for targeting.
6. **`MModal` / `MDatePicker` do not forward what Ant would.** `:footer="null"`
   is not a declared prop and lands on MModal's wrapper `<span>`; `:open` on a
   picker is snapshotted once by `useVisibility` and then blocks its own close.
   Check the wrapper's props before assuming an underlying-library prop reaches
   it — several silently do nothing.
7. **Styling a rendered component caps what is achievable.** Three of this
   branch's surfaces (attachment lists, SLA rows, knowledge rows) hit a ceiling
   where no amount of `:deep()` could produce the reference's structure — Ant's
   upload-list row and `ResourceListTitle` are both single-line by construction.
   Purpose-built markup was smaller _and_ correct each time.
8. **Merged lists need the same transform.** Attachments gathered from several
   sources were half-transformed, so half the rows had dead actions — a class of
   bug that renders fine and only fails on click.
9. **Look for the existing surface before building one.** "View all Knowledge"
   went through a route link and a bespoke drawer before landing on
   `insert-knowledge.vue`, which already _was_ the drawer being asked for. The
   same applies one level down: `FlotoDrawer` wraps `MDrawer` and supplies the
   `h-full` body chrome, deferred mount and focus restoration that are otherwise
   hand-rolled — prefer the `Floto*` wrapper over the raw `M*` component.

---

## Outstanding — §9–16

Open items, in rough priority order. None block the branch; the first is the one
that decides whether #44 is visible at all. Items 10–13 come from §16.

1. **The attachment meta line needs backend fields.** `_base-file-picker.vue`
   persists only `{realName, refFileName, id}`, so `size` and `uploadedBy` must
   arrive from the server on read. If the ticket's `fileAttachments` payload
   omits them, the meta line renders as nothing — the components degrade cleanly
   rather than printing "undefined", but the row stays one line. **Confirm
   against a real ticket response**; if absent it is a backend ask.
2. **Not yet checked in a live browser.** §9–12 were built from the prototype's
   source bundle and verified by build/lint/tests. The Chrome DevTools MCP was
   blocked by an already-running Chrome for this session's duration.
3. **SLA pencil is on Resolution only.** The reference mocks one on all three
   rows, but only `dueBy` has a write path — `responseDue` and `olaDueBy` are not
   updatable through `handleDueDateChange`.
4. **SLA tooltip is one line, not three.** The reference shows _Due by / Total
   time / SLA Name_. "Total time" has no backing field. "SLA Name" is reachable
   via `SlaName` from `resource.slaId`, but it is an async per-id fetch — three
   tooltips means three API calls on render.
5. **"Met" is hardcoded English.** `breached` and `due_in` are real keys; there
   is no `met` key, and translations load from the backend, so inventing one
   renders the literal `met`. Consistent with the rest of the V2 work ("Work
   History", "Add Attachment") but it needs a backend key to localize.
6. **Sidebar delete covers resource-level attachments only.** Conversation and
   work-entry files have no writable handle on this screen; the reference's mock
   data does not model the distinction.
7. **No similarity match percentage.** The reference shows `• 85% match` per
   row; no per-result field backs it (`similarityScore` is a config threshold,
   not a score). Confirm whether the similarity endpoint returns one —
   `transformTicketForList` whitelists fields and would drop it. The row renders
   it through `meta` as soon as it is available.
8. **Avatars show a generic glyph where the reference shows coloured initials.**
   `FlotoUserAvatar` falls back to `<UserOutlined />` and there is no initials
   helper. Fixing it touches `FlotoUserAvatar` / `FlotoUserDrawer`, which every
   avatar in the app renders through — worth doing once, app-wide, rather than
   locally in this card.
9. **Tasks and Approvals empty states unconfirmed (§13).** `DetailEmptyState`
   now fills whatever height it is given (#86), but that only centres it where
   the host actually stretches — Conversation and Resolution were checked and
   fixed, Tasks and Approvals were not. Each needs its own container walked for
   a `.resolution-tab`-style break (#92).
10. **No inline preview for Office documents (§16 #105).** No browser renders
    `.docx`/`.xlsx` inline, so the modal offers Open-in-new-tab and Download
    instead. Matching the old behaviour, which also only downloaded them. Real
    preview needs a bundled renderer (e.g. a PDF.js-style viewer per format) or
    a server-side convert-to-PDF endpoint — a product decision, not a bug fix.
11. **`ui/style/override/tabs.less` fights §16 #101.** Same selector, hardcoded
    `background-color: white`, plus a brand `:hover` the neutral palette has to
    override. It lives in `motadata-ui-vue3`, a separate repo. Ours wins via
    `!important`, but the white is wrong on the dark theme and should be fixed
    upstream. `.ant-tabs-left`'s brand fill is also why left tabs are excluded.
12. **`subtitle` on the three detail drawers is a dead attribute.** `a-drawer`
    has no such prop, so it renders nothing and always has. Either drop it or
    render it through a two-line `#title` slot, as `add-article-drawer.vue`
    does. Left alone in §16 to keep that sweep behaviour-neutral.
13. **`attachment-viewer.vue` carries the same bug as §16 #105.** It is dead
    code — commented out at both call sites — so it was left alone, but anyone
    re-enabling it inherits the Google-viewer failure. Delete it or point it at
    the same-origin `previewUrl`.

## Housekeeping before commit

- **`src/editor/rich-editor.vue` has no functional change** — the only staged
  diff is Prettier collapsing a multi-line import. Safe to drop for a tighter
  diff.
- ~~**Work History and SLA History drawers still use `MDrawer` directly.**~~
  **Done in §16 (#100)**, along with Add Work Log. Note the sweep was not a
  rename: `#footer` had to become `#actions` or the buttons would have silently
  disappeared, and scroll ownership had to move to the list.
- **`detail-card.vue` collapsible hover uses `var(--primary)`**, which is
  `#07101f` (near-black) in this theme, where the reference uses `#3d8bd0`
  (`--detail-accent`). The stale comment claiming otherwise has been corrected,
  so code and comment now agree — but confirm the near-black is deliberate.

## Standards compliance

Checked against `CLAUDE.md`:

| Rule                                           | Result                                                      |
| ---------------------------------------------- | ----------------------------------------------------------- |
| No importing global `Floto*` / `M*` components | clean                                                       |
| `useI18n` (`t`/`tc`), never `$t` / `$tc`       | clean                                                       |
| Store via helpers, never `storeToRefs`         | clean (`useFormComputed`)                                   |
| `:open` not `:visible` on MModal / MDrawer     | clean                                                       |
| `:size` not `:span` on MCol                    | clean                                                       |
| New user-facing strings translated             | **partial** — see below                                     |
| Comment style — WHY not WHAT, max ~2 lines     | clean                                                       |
| Library components over hand-rolled CSS        | `MAffix` for the tab bar; three deliberate exceptions below |

**Translation gap.** `t('uploaded_by')`, `t('download')`, `t('view_knowledge')`,
`tc('breached')` and `t('due_in')` are existing keys. Eight strings are hardcoded
English — "Met" and "No due date set" (§11), "View all Knowledge" (§12),
"Add Attachment" and the "Suggested Knowledge" card title (§9, §12), plus
"No preview available", its `.EXT` subtitle and "Open in new tab" (§16 #105).
Translations load from the backend, so a new key renders as its own literal until
it is added server-side — `no_preview_available`, `open_in_new_tab` and
`download_to_view_this_file` were all checked and exist in neither the Vue 2 nor
Vue 3 tree, so `t()` would have printed the key names. Consistent with the rest
of the V2 work, and tracked as _Outstanding_ #5.

**Hand-rolled over library — revised in §16.** The claim below was right about
_structure_ and wrong about _buttons_, and §16 (#99) separates the two.

Where the blocker is genuinely structural, the markup stays hand-rolled:
attachment rows/chips (§9), the knowledge row (§12), and the preview modal's
header (§10). Ant's upload-list row and `ResourceListTitle` are both single-line
where the reference stacks, and `MTag` variants pair a fill with their own text
colour with no "due soon" state.

**Buttons were a different case and have been converted.** "Every `MButton`
variant fixes text colour to its fill" is true only of the _tinted_ variants —
`variant="default"` maps to Ant's native type and adds no `button-*` class, so a
scoped class owns the whole look. All 15 raw `<button>` elements now use it.
Raw `<button>` is genuinely rare in this codebase (24 of 2,505 `.vue` files
before this sweep), so those 9 files were a real outlier, not house style.

**Reused rather than rebuilt**, where the structure did fit: the View Knowledge
drawer (`insert-knowledge.vue`), `FlotoUserDrawer` for every author/uploader
name, `FlotoDeleteBtn` for confirm-delete, and `SlaHistoryTab` /
`AdditionalFieldsSection` in their drawers.

## Verification

**§16 (fixes 99–105):** clean `rm -rf dist && npm run build`, 0 errors; ESLint
clean on all 15 touched files. Tests: **16,971 across 1,153 files** for the
standards sweep (`src/components` + `src/modules/ticket`), **1,211 across 93**
after the tab work, **3,010 across 196** after the shared button class — 0
failures throughout.

The CSS claims were checked against **compiled output, not intent**:

- Every rule in `dist/assets/*.css` that colours a selected tab, ink bar or
  hover was enumerated, to confirm the neutral palette wins outright and no
  equal-specificity tie remains. That audit is what surfaced #103 and the
  UI-package conflict; a source-only reading would have missed both.
- `.detail-card-action-btn` was diffed against the old `.sla-history-btn` rule
  declaration by declaration — identical, including hover and specificity
  (`0,2,0` either way) — so #104 provably changes only "View more details",
  which is what was asked.

Not browser-verified: no logged-in session was available. #105 in particular
wants a click-through on a PDF and a `.docx`.

**§13 (fixes 86–87):** ESLint and Prettier clean on both files;
`src/components/conversation` + `src/modules/ticket/components/detail` —
**295 tests, 0 failures**. No test asserts on `DetailEmptyState`, so #87's
conditional margin is covered by nothing; the fix is CSS-only and was verified by
reading the box model, not re-shot in the browser.

**§9–12 (fixes 44–85):** production build clean; ESLint and Prettier clean on
every touched file; `src/modules/ticket` **1,417 tests, 0 failures**. New
component tests for `attachment-row`, `attachment-chip` and `suggestion-row`,
plus `formatAttachmentSize` coverage in `src/data/__tests__/attachment.test.js`
— **42 tests** across those four files. Not browser-verified (see _Outstanding_
#2).

**§1–8 (fixes 1–43):** lint, Prettier and the test suite pass across every
touched area:
`src/components/conversation`, `src/components/approval`, `src/components/task`,
`src/components/worklog`, `src/components/detail-card`, `src/components/relation`,
`src/components/additional-information`, `src/modules/ticket`,
`src/modules/support-portal` — ~2,995 tests, 0 failures.

ESLint is clean on every file this branch touches. Four **pre-existing**
problems live in files it does not touch, and are unrelated: `no-undef` on
Vitest globals in `additional-info.test.js`, `conversation-view-drawer.test.js`
and `ticket-module.test.js`, plus an unused eslint-disable in
`action-menu-items/conversion/change-service-split-view.vue`.
