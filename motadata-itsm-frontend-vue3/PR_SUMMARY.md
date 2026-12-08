# New Detail UI — Change / Problem / Conversation fixes + shared-primitive refactor

41 files changed · +1219 / −696

## Detail header & meta bar

- **Issue:** Change/Release **Type** renders a label and a dot but no value — **FIX:** the change/release-type APIs emit picker-shaped options (`key/value/text/label`) and drop `name`; the meta bar read `name`. Now falls back `text → label → name`. Fixes Release too, since both share the entry.
- **Issue:** **Status** missing from the meta bar on Problem / Change / Release — **FIX:** status ids are per-module, but every module was matched against the *request* status list, so the lookup never hit. Now resolves against the module's own list.
- **Issue:** Problem's "Affected" count gives no breakdown — **FIX:** hover tooltip with per-module counts, and the entry gets its accent dot.
- **Issue:** Change/Release stage strip renders below the description instead of directly under the meta bar — **FIX:** moved to the top of the column, per the prototype's reading order.
- **Issue:** "Read more" toggle looks identical expanded and collapsed — **FIX:** `is-expanded` state class on `FlotoReadMore`; expanded state renders the outlined button with a chevron.
- **Issue:** tab-bar icons don't match the design — **FIX:** `getTabIcon` prop chain removed end to end (detail.vue, detail-v2, both support-portal views).

## Planning tab (Change / Release)

- **Issue:** Planning tab is not pixel-perfect against the prototype — **FIX:** every value re-measured off the running prototype: pane padding, section header rhythm (8px icon gap / 4px title→subtitle / 12px subtitle→content), 24px field grid, 18px label + 6px gap, Impact moved into the left column of the two-column grid, 32px section dividers.
- **Issue:** work cards (Impact / Rollout Plan / Backout Plan) are taller than the design, and the edit icon is too small inside a grey chip — **FIX:** `p-4` body, 41px header bar, bare 15px glyph; and the read-only rich editor's leftover editing chrome (empty toolbar row + container/content padding) trimmed — it was adding 37px of dead space to every empty card.

## Down Time

- **Issue:** the section doesn't match the prototype in any of its three states — **FIX:** rebuilt empty / adding / populated — title + remove-all + subtitle, per-entry rows with hairline separators, outlined→link add trigger.
- **Issue:** entries were keyed on `schedule.startDate`, a field that does not exist (it is `startTime`), so every entry rendered with key `undefined` — **FIX:** keyed by generated `guid`.
- **Issue:** a down-time end date could be set *before* its start date — **FIX:** `min_date` is now the chosen start, not the rollout-window start; the commit action stays disabled until both ends are set.
- **Issue:** the entry number rendered as a bare digit, and dates were locked behind a pencil — **FIX:** "Down Time N" label, live pickers that commit on change, description as an inline-editable card.
- **Issue:** description edit mode showed a separate Save/Cancel button row with padding around the textarea — **FIX:** ✓ / ✕ in the card header, textarea flush edge to edge.
- **Issue:** row action buttons render as cramped grey chips with glyphs too small to read — **FIX:** bare glyph in a 24px hit area, 16px icons (`small-icon-button`'s filled background was the chip; MIcon's `size` is em-based and was tracking a 12px font).

## Conversation (V2)

- **Issue:** the Technician / Requester sub-tabs filter on `isPrivate`, so every public technician reply appeared under "Requester" and "Technician" showed internal notes only — **FIX:** filter on conversation type.
- **Issue:** Diagnosis and Solution render both in the conversation thread and in their own tabs (same content twice) — **FIX:** dropped from the thread; the compose path stays, and the empty-state check now mirrors what actually renders.
- **Issue:** scrolling the work tab leaves the activity / Load More pill mispositioned — **FIX:** `flex: 1 0 auto` → `1 1 auto` so the used height comes from the bounded tab body; the pill moved inside the sticky filter wrap and a new bottom dock; `overscroll-behavior` back to `auto` so the column takes over at the thread's end.
- **Issue:** the conversation type badge is flat grey and invisible in dark theme — **FIX:** tinted with its own colour at 8%; hueless types borrow the detail accent.

## Problem module

- **Issue:** Problem detail lands on the conversation instead of the analysis work the module exists for — **FIX:** Analysis & Resolution is now its own tab and the default landing tab; the work tab becomes Conversation; the `solution` command routes to the analysis tab.
- **Issue:** AI Summary unavailable on Problem — **FIX:** added to the summariser allow-list.

## Buttons & dropdowns

- **Issue:** Create And Relate / Add Relation are hand-rolled `div`s with a 42-line custom CSS block (`two-icon-dropdown-button`), a `role="button"` keydown shim, and a duplicated `id="all-btn"` on both triggers — **FIX:** plain `MButton`; CSS block, refs and keydown handler deleted.
- **Issue:** Create Approval / Add Task use `button-primary` + `variant="neutral"` instead of the standard button — **FIX:** standard `variant="default"`.

## Change Calendar (sidebar)

- **Issue:** the previous / next month arrows do not appear — **FIX:** the buttons were always rendered and working, but asked for `angle-left` / `angle-right`, which are registered in no icon set (`faAngle*` appears nowhere in `src/assets/icons/`), so FontAwesome emitted an empty `<i>`. Swapped to the `chevron-*` icons `custom.js` supplies and the rest of the app already uses. Same bug, same fix, on the "show more schedules" toggle (`angle-up` / `angle-down`) — those four were the only uses of `angle-*` in the codebase.
- **Issue:** down times never appear on the calendar — **FIX:** `useChangeCalendarEvents` emitted only the schedule and rollout windows. It now emits two events per down-time entry (`Downtime start` / `Downtime end`, red), as the reference does, so a window that spans days marks both ends. Reads `resource.downTimeSchedule`, which is already on the ticket — no extra fetch.
- **Issue:** the `Actual Rollout` group could never render — **FIX:** it read `actualRollOutDateStartTime` / `…EndTime`, which exist nowhere in the codebase or API (`ticket.js` maps neither, and the Planning tab has no inputs for them). Dead branches removed; they return with the Actual Rollout feature.
- **Issue:** the calendar accents with the reference's blue rather than the app's brand colour — **FIX:** the cell chrome (today, has-events pill, selected day) now uses `--primary` / `--primary-faded-bg`. Per-event colours stay per-group (blue schedule / green rollout / red down time) — they are what distinguishes one marker from another.

## Pagination

- **Issue:** the pagination bar renders even when a list can never span more than one page — **FIX:** shared `shouldShowPagination` util, applied in the crud container, the chunk preview drawer and list-with-preview.

## Tasks tab (V2)

- **Issue:** the task empty state cannot centre itself — **FIX:** the wrapper now carries the container's height down to the list.
- **Issue:** the stage group header is off-design, and the progress ring restates the count already shown in the chip — **FIX:** 14/600 title with a leading icon, ring hidden in V2, band and tab styling, list inset.

## Sidebar

- **Issue:** the properties search row wastes horizontal space — the filter trigger is a fixed-width circle sitting in a 2/12 grid column — **FIX:** flex row; the input takes what the button leaves.

## Refactor (no behaviour change)

- **Issue:** card, field-grid and icon-button CSS was copy-pasted across five components — **FIX:** extracted to shared primitives. `detail-layout.less` gains `.detail-field-grid` / `.detail-field-block` (two-column grid + the Ant form-item normalisation that had been copied four times) and `.detail-field-card*` (grey-header card, copied twice); `buttons.less` gains `.detail-icon-button` (+ `--danger` / `--confirm`), replacing three copies.
- **Issue:** the down-time section and form each re-implemented `DetailSection`'s header — **FIX:** both use the component. `.detail-title` (already in `detail-layout.less`) is reused instead of redeclared.
- **Issue:** the `FlotoDeleteBtn` + tooltip + button trigger was duplicated verbatim — **FIX:** new `detail-icon-delete-btn.vue`.
- **Issue:** pure layout CSS written as custom classes — **FIX:** converted to Tailwind utilities (`mt-4`, `mt-5`, `mr-1.5`) where the values aren't theme tokens.
- **Issue:** commented-out dead code staged in four files — **FIX:** removed (add-relation-action, sidebar-v2/index, panel-properties, task-crud), along with the now-unused `isLastItem` slot binding.

Net for the refactor alone: **−280 lines** across 12 files.

### Notes for reviewers

- `.detail-card` is already owned by `components/detail-card/detail-card.vue`. The new card primitive is deliberately named `.detail-field-card*` — a global `.detail-card` rule would have painted a border on every `<DetailCard :bordered="false">` (my-tasks, support portal).
- Every `.detail-icon-button` declaration is `!important`. MButton's `transparent` variant sets its own colour, background, height and padding at equal-or-higher specificity; without the flag the confirm glyph silently renders neutral.
- Scoped `:deep()` cannot target a `Floto*` component's fallthrough class (it carries no scope attribute) — hence the Ant form-item normalisation lives in the global primitive rather than per component.

### Verification

- 2641 unit tests pass. One pre-existing failure, unrelated to this branch: `PanelProperties — module-specific sections › leaves the release sidebar without a calendar`.
- ESLint and Prettier clean; LESS compiles and `:extend` merges as intended.
- Planning tab, Down Time and the work cards were measured in the running app against the prototype's computed styles. The final on-screen pass after the `.detail-card` → `.detail-field-card` rename was not possible (browser session ended); the rename is a string swap across the LESS and three templates, but worth a look before merge.
