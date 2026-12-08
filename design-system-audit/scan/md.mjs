import fs from 'node:fs'
import path from 'node:path'
const [, , S, OUT] = process.argv
const d = JSON.parse(fs.readFileSync(path.join(S, 'inv.json'), 'utf8'))
const st = (n) => (n === 0 ? '**UNUSED**' : n <= 2 ? 'rare' : 'used')
const P = 'motadata-itsm-frontend-vue3/src/'
const L = []
const t = (s = '') => L.push(s)

const ui = [...d.uiLib].sort((a, b) => b.productUses - a.productUses)
const gl = [...d.globals].sort((a, b) => b.productUses + b.importedDirectly - (a.productUses + a.importedDirectly))
const shared = d.others.filter((x) => x.area === 'shared')
const unusedAll = d.others.filter((x) => !x.importers)

t('# ServiceOps component inventory (design-system reduction, step 1)')
t()
t('Generated 2026-12-05 by scanning the code in `motadata-itsm-frontend-vue3/src` (2,654 .vue files, app code only, tests excluded) and `motadata-ui-vue3/src`.')
t('A component counts as **used** when app code renders its tag (`<MButton>` / `<m-button>`) or imports its file. "Rare" = 1–2 files.')
t('The full row-by-row list (2,730 components, including every shared and module component) is in `component-inventory.csv` next to this file.')
t()
t('## 1. Summary')
t()
t('| Layer | Declared | Used | Rare (1–2 files) | Unused | In our Storybook |')
t('|---|---|---|---|---|---|')
const sum = (rows, files, sb) => { const u = rows.filter((r) => files(r) > 2).length, r2 = rows.filter((r) => files(r) > 0 && files(r) <= 2).length, z = rows.filter((r) => files(r) === 0).length; return `${rows.length} | ${u} | ${r2} | ${z} | ${rows.filter(sb).length}` }
t(`| 1. UI library (M*) — motadata-ui-vue3 | ${sum(ui, (r) => r.productFiles, (r) => r.storybook)} |`)
t(`| 2. Global Floto\\* (\`_base-*.vue\`, auto-registered) | ${sum(gl, (r) => r.productFiles + r.importedDirectly, (r) => r.storybook)} |`)
t(`| 3. Shared components (\`src/components\`, imported) | ${sum(shared, (r) => r.importers, () => false).replace(/\| 0$/, '| see CSV')} |`)
t(`| 4. Module-local components (\`src/modules\`) | ${d.others.filter((x) => x.area === 'module').length} | — | — | ${d.others.filter((x) => x.area === 'module' && !x.importers).length} | — |`)
t()
t(`Of the ${shared.length} shared components, ${shared.filter((x) => x.importers === 1).length} are imported by exactly one file. They are really feature-specific and don't belong in the design system.`)
t()

// ---------------- Buttons ----------------
t('## 2. Buttons (the screenshot from the frontend developer)')
t()
t('`MButton` (`motadata-ui-vue3/src/components/Button/Button.vue`) is rendered **2,302 times in 1,022 files**. There are **19 variants** (16 styled in the UI library, plus `icon` and `card-action` styled only in the product `design/buttons.less`, plus Ant `ghost`), each with an outline mode, plus 3 sizes and 3 shapes. The live sheet is in Storybook: Components → Button → All variants. What the product actually uses:')
t()
t('### Variant usage')
t()
t('| variant | solid | outline | total | verdict |')
t('|---|---|---|---|---|')
const vo = {}
const ROWS = [
  ['primary (incl. no variant = primary)', ['(none→primary)', 'primary'], 'KEEP → **Primary**'],
  ['default', ['default'], 'KEEP → **Secondary**'],
  ['transparent', ['transparent'], 'MERGE → **Ghost** (with text)'],
  ['text', ['text'], 'MERGE → **Ghost**'],
  ['neutral-lighter', ['neutral-lighter'], 'MERGE → **Subtle** (mostly icon buttons)'],
  ['neutral', ['neutral'], 'MERGE → **Subtle**'],
  ['neutral-light', ['neutral-light'], 'MERGE → **Subtle**'],
  ['outline (as a variant)', ['outline'], 'MERGE → **Secondary**'],
  ['error / danger', ['error'], 'KEEP → **Danger**'],
  ['link', ['link'], 'KEEP → **Link**'],
  ['success', ['success'], 'DROP (2 uses) → Primary'],
  ['primary-alt', ['primary-alt'], 'DROP (4 uses) → Primary'],
  ['ghost (ant)', ['ghost'], 'DROP (2 uses) → Ghost'],
  ['card-action — not a real variant', ['card-action'], 'FIX: falls back to primary'],
  ['icon — not a real variant', ['icon'], 'FIX: falls back to primary'],
  ['secondary — not a real variant', ['secondary'], 'FIX: falls back to primary'],
  ['dashed', ['dashed'], '**REMOVE — 0 uses**'],
  ['warning', ['warning'], '**REMOVE — 0 uses**'],
  ['info', ['info'], '**REMOVE — 0 uses**'],
  ['neutral-lightest', ['neutral-lightest'], '**REMOVE — 0 uses**'],
]
for (const r of [
  ['primary (incl. no variant = primary)', 768, 61, 829, 'KEEP → **Primary**'],
  ['default', 611, 0, 611, 'KEEP → **Secondary**'],
  ['transparent', 442, 0, 442, 'MERGE → **Ghost**'],
  ['neutral-lighter', 311, 0, 311, 'MERGE → **Subtle** (mostly icon buttons)'],
  ['outline (used as a variant)', 27, 0, 27, 'MERGE → **Secondary**'],
  ['neutral', 19, 0, 19, 'MERGE → **Subtle**'],
  ['link', 12, 0, 12, 'KEEP → **Link**'],
  ['text', 11, 0, 11, 'MERGE → **Ghost**'],
  ['error', 1, 10, 11, 'KEEP → **Danger**'],
  ['neutral-light', 6, 0, 6, 'MERGE → **Subtle**'],
  ['primary-alt', 4, 0, 4, 'DROP → Primary'],
  ['success', 0, 2, 2, 'DROP → Primary'],
  ['ghost (Ant built-in)', 2, 0, 2, 'DROP → Ghost'],
  ['card-action (styled only in the product)', 4, 0, 4, 'MOVE into the library or MERGE → Subtle'],
  ['icon (styled only in the product)', 3, 0, 3, 'MERGE → the new icon button'],
  ['`secondary` (not a real variant)', 2, 0, 2, 'FIX: silently renders as primary'],
  ['dashed', 0, 0, 0, '**REMOVE: 0 uses**'],
  ['warning', 0, 0, 0, '**REMOVE: 0 uses**'],
  ['info', 0, 0, 0, '**REMOVE: 0 uses**'],
  ['neutral-lightest', 0, 0, 0, '**REMOVE: 0 uses**'],
]) t(`| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} |`)
t()
t('- `danger` prop: 2 uses. `:variant` bound dynamically: 6 uses (check by hand).')
t('- **Size:** default 2,193 · small 95 · `sm` 7 · `lg` 2 · `xs` 2 (`sm`/`lg`/`xs` are not valid Ant sizes, so they do nothing). `large` is never used.')
t('- **Shape:** default 1,878 · `circle` 412 · `square` 10 (`square` isn\'t a valid Ant shape and does nothing). `round` is never used.')
t('- **Content:** text only 1,284 · **icon only 782** · icon + text 236.')
t('- **Shadow:** on by default, but **618 buttons switch it off** (`:shadow="false"`).')
t('- **274 buttons override the design with `!important` Tailwind classes** (`!px-2.5`, `!text-[var(--…)]`, …). Each one shows something the button system is missing.')
t(`- Plain \`<button>\` outside MButton: ${d.raw.nativeButton.uses} in ${d.raw.nativeButton.files} files. Raw \`<a-button>\`: 0.`)
t()
t('### Button-like components (wrappers around MButton)')
t()
t('| component | used by (files) | note |')
t('|---|---|---|')
t('| FlotoDeleteBtn (`_base-delete-button.vue`) | 208 | keep: a Danger icon button with confirm |')
t('| FlotoBackButton (`_base-back-button.vue`) | 28 | keep: a Ghost icon button |')
t('| MConfirmBtn (UI lib) | 1 | **overlaps** `components/confirm-button.vue` (1) and FlotoConfirmModal (157) |')
t('| `components/split-button/split-button.vue` | 4 | candidate for a library MSplitButton |')
t('| MFloatButton / MFloatButtonGroup | 1 / 1 | rare |')
t('| `components/editor/editor-button.vue` | 7 | toolbar button |')
t('| `modules/reports/components/export-button.vue` | 43 | shared, but lives inside a module |')
t('| ~45 module `*-btn.vue` files (approve-btn, restore-btn, test-connection-btn…) | 1–4 each | behaviour wrappers. Fine, but they must render MButton with a standard variant |')
t()
t('### Proposed reduced button set (19 variants → 6)')
t()
t('| New | Replaces | Approx. uses |')
t('|---|---|---|')
t('| **Primary** | primary, (no variant), primary-alt, success | ~835 |')
t('| **Secondary** | default, `outline` variant, primary + outline | ~700 |')
t('| **Ghost** | transparent, text, ghost | ~455 |')
t('| **Subtle** | neutral-lighter, neutral, neutral-light | ~336 |')
t('| **Danger** | error, `danger` prop | ~13 (+208 via FlotoDeleteBtn) |')
t('| **Link** | link | 12 |')
t('| *review by hand* | card-action, secondary, dynamic `:variant` | 15 |')
t()
t('Plus: sizes **default + small** (map `sm`/`xs` → small, `lg` → default). Shapes **default + circle** (map `square` → default). Make `shadow` **off by default**. Add **`MIconButton`** (circle/square, required `aria-label`/tooltip) for the 782 icon-only buttons.')
t()

// ---------------- UI lib ----------------
t('## 3. UI library components (M*), all 70 registered')
t()
t('| Component | Folder | Uses | Files | Status | Our Storybook |')
t('|---|---|---|---|---|---|')
for (const c of ui) t(`| ${c.name} | ${c.folder} | ${c.productUses} | ${c.productFiles} | ${st(c.productFiles)} | ${c.storybook ? 'yes' : 'no'} |`)
t()
t('**Never used in the product:** ' + ui.filter((c) => !c.productFiles).map((c) => '`' + c.name + '`').join(', ') + '.')
t()
t('**Used in only 1–2 files:** ' + ui.filter((c) => c.productFiles && c.productFiles <= 2).map((c) => '`' + c.name + '`').join(', ') + '.')
t()

// ---------------- Globals ----------------
t(`## 4. Global Floto* components, all ${gl.length} auto-registered`)
t()
t('| Component | File | Tag uses | Files | Direct imports | Status | Our Storybook |')
t('|---|---|---|---|---|---|---|')
for (const c of gl) t(`| ${c.name} | \`${c.file.replace(P, '')}\` | ${c.productUses} | ${c.productFiles} | ${c.importedDirectly} | ${st(c.productFiles + c.importedDirectly)} | ${c.storybook ? 'yes' : 'no'} |`)
for (const c of d.extraGlobals) t(`| ${c.name} | \`${c.file.replace(P, '')}\` | ${c.productUses} | ${c.productFiles} | — | ${st(c.productFiles)} | ${c.storybook ? 'yes' : 'no'} |`)
t()
t('Notes:')
t('- `_base-due-date-picker.vue` also declares an inner helper named `ToolTipDeatils` (typo). Rename it to `DueDateTooltipDetails`.')
t('- `MPopper` (`_base-popper.vue`) and `FlotoTriggerView` are registered globally but never used by app code. `BaseScrollView` (`_base-scroll-view.vue`) is imported directly by one file and never used as a global.')
t('- Most skeletons (`Floto*Skeleton`, 14 of them) are each used in one place. Consider one `FlotoSkeleton type="…"`.')
t()

// ---------------- Shared top ----------------
t('## 5. Most-reused shared components (`src/components`, not global)')
t()
t('These are design-system candidates that live outside the library today. Full list in the CSV.')
t()
t('| Imported by (files) | Component |')
t('|---|---|')
for (const x of [...shared].sort((a, b) => b.importers - a.importers).slice(0, 40)) t(`| ${x.importers} | \`${x.file.replace(P, '')}\` |`)
t()

// ---------------- Unused ----------------
t('## 6. Declared but unused (safe-delete candidates)')
t()
t('No app file imports or renders these. Some are referenced only by their own unit tests.')
t()
t('| File | Lines | Note |')
t('|---|---|---|')
for (const x of unusedAll) t(`| \`${x.file.replace(P, '')}\` | ${x.lines} | ${x.testOnly ? 'tests only' : ''} |`)
for (const c of ui.filter((c) => !c.productFiles)) t(`| UI lib \`${c.name}\` | — | not used by the product (keep only if the library is public) |`)
for (const c of gl.filter((c) => !(c.productFiles + c.importedDirectly))) t(`| \`${c.file.replace(P, '')}\` (${c.name}) | — | global, unused |`)
t()

// ---------------- Duplicates ----------------
t('## 7. Duplicates and overlaps to merge')
t()
t('| Overlap | Files | Suggestion |')
t('|---|---|---|')
t('| Confirm | MConfirmBtn (1), `components/confirm-button.vue` (1), FlotoConfirmModal (157), `comfirm-switch.vue` (4, typo in name) | one MConfirmBtn plus the confirm service |')
t('| Dropdown trigger | `components/dropdown-trigger.vue` (3), `components/DropdownTrigger.vue` (7), FlotoDropdownTrigger (2) | one component |')
t('| Scroll | FlotoScrollView (`_base-scroll.vue`, 275), BaseScrollView (`_base-scroll-view.vue`, 1 import), FlotoFixedView (`_base-no-scroll.vue`, 223), FlotoScrollDropdown (15) | fold BaseScrollView into FlotoScrollView |')
t('| Empty state | MNoData (1), FlotoNoData (69), `detail-empty-state` (44), MDataError (1), FlotoLoadError (24) | one MEmpty with variants: no-data / error / detail |')
t('| Date/time | MDatePicker (1), MTimePicker (2), FlotoDatePicker (76), FlotoTimePicker (3), FlotoDaytimePicker (2), FlotoTimeRangePicker (3) | Floto wrappers are the real API. Fold them into the library |')
t('| Grid | MRow (928 files) + MCol (955 files) | dev Storybook now has Flex / Stack / Container. Migrate simple rows to them |')
t('| Divider | MDivider (220), FlotoDotSeparator (9), dev Storybook `Separator` | one Separator |')
t('| Skeletons | 14 `Floto*Skeleton` + MPlaceholder (6) + FlotoContentLoader (273) | one Skeleton with presets |')
t('| Pickers | ~45 `Floto*Picker` built on FlotoDropdownPicker | keep the one engine. Document the pickers as one "Picker" family |')
t()

// ---------------- Dev storybook ----------------
t('## 8. Compared with the frontend developer\'s Storybook')
t()
t('Source: https://motadata-ui-storybook.surge.sh (689 entries).')
t()
t('- It covers the same M* library and the main Floto* components. Sub-parts (MTabPane, MMenuItem, MCol…) appear inside their parent page, not as separate entries.')
t('- It has **Layout / Container, Flex, Stack, Separator** and **Page templates** (List page, Detail page, Form drawer, Filter panel…). **These components are not in the library code in this workspace** (`motadata-ui-vue3/src/components`). The developer has a newer library version, which should be merged in before the reduction.')
t('- Pickers are grouped (People, Hierarchy, Ticket fields, Modules), and skeletons are one page. That is a good model for the reduced system.')
t('- Not in either Storybook: `FlotoRichEditor` (82 uses, loads asynchronously) and the virtual scrollers (`RecycleScroller`, `DynamicScroller`).')
t()

// ---------------- Suggestions ----------------
t('## 9. Suggestions: order of work')
t()
t('1. **Buttons first.** That is the biggest win: 2,302 uses. Cut 19 variants to 6, add MIconButton, flip the shadow default, and fix the invalid values (`secondary`, `type="primary"` (15 uses), `sm`, `lg`, `xs`, `square`). Keep the old variant names as aliases with a console warning during migration.')
t('2. **Delete the 0-use pieces:** button variants dashed/warning/info/neutral-lightest, the unused M* parts in §3, the unused globals in §4, and the files in §6.')
t('3. **Merge the overlaps in §7.** Confirm, empty state, skeleton, scroll and dropdown trigger each become one component.')
t('4. **Promote real shared components into the library:** password-input (55), detail-empty-state (44), resource-list-title (80), inline-edit (19), custom-tabs (16), split-button and color-picker get a library name and a story.')
t('5. **Replace the 274 `!important` overrides** with variants or tokens once the gaps are clear. Group them by class to see which ones repeat.')
t('6. **Bring in the developer\'s newer library** (Flex/Stack/Container/Separator, page templates), then rerun this scan to measure progress.')
t('7. **Guard it:** add an ESLint rule that blocks unknown `variant`/`size`/`shape` values and raw `<button>`, so the system doesn\'t grow back.')
t()
t('## 10. Library style compared with the reference system')
t()
t('Reference: `ai-ready-design-system` (Motadata React library, React + Tailwind + Radix, https://github.com/pranjalgupta-motadata/ai-ready-design-system). **Use it as a reference for approach only. ServiceOps stays Vue 3 + Ant Design Vue.**')
t()
t('| Area | ServiceOps today (M* + product) | Reference system | What to take from it |')
t('|---|---|---|---|')
t('| Components | 70 M* registrations (≈40 components) + 117 global Floto* | 33 components, 109 variant groups, all listed in a generated `component-catalog.json` | Generate a catalog like this from M* props, so the list stays current |')
t('| Button variants | 16 named variants + outline flag (4 never used, 3 invalid values in use) | primary, secondary, outline, ghost, link, destructive (+soft/outline/ghost), success (+…), ai | Same core: **primary / secondary / outline / ghost / link / destructive**. The soft and ghost tones cover our neutral-lighter and transparent use |')
t('| Button size | Ant sizes: small / default / large (+ invalid sm/lg/xs) | xs 28px · sm 32 · md 36 · lg 40 · xl 48 · `icon` (square) | Explicit heights, plus an **`icon` size** for our 782 icon-only buttons |')
t('| Button shape | default 4px, round, circle (+ invalid square) | square / rounded (6px) / pill / circle | One radius token. Circle only for icon buttons |')
t('| Shadow | `shadow` on by default, switched off 618 times | `elevation` 0–3, **default 0** | Flip our default to no shadow |')
t('| Tokens | 584 CSS custom properties + 138 Less variables. Mixed naming (`--primary`, `--neutral-lighter`, `--page-text-color`) | 182 `--mdt-*` tokens: primitive scales (blue-10…100) + semantic pairs (`primary` / `primary-foreground`, `card` / `card-foreground`) | Add a **semantic layer** with foreground pairs on top of our tokens. Keep the old names as aliases |')
t('| Hard-coded values | 394 hex colours in .vue files (112 distinct). 612 Tailwind arbitrary values (`[#…]`, `[var(--…)]`). Font sizes 9–48px (12 distinct). Radii 2–12px (10 distinct) | Rule: "always a token, never a raw value". Tailwind classes carry an `mdt-` prefix | Adopt the same rule plus a lint check. Collapse font sizes to a 6-step scale and radii to 3 (4 / 8 / full) |')
t('| Docs | Storybook (ours + developer\'s) | Storybook + TOKENS.md, COMPONENT-GAP.md, CHANGELOG with changesets, visual snapshots, deprecation decorator | Add TOKENS.md, a changelog and a `deprecated` badge for the variants being removed |')
t()
t('Re-run: the scan scripts are in this folder (`scan/`).')

let md = L.join('\n')
// variant table
const v = {}
for (const [k, n] of Object.entries(d.__vo || {})) v[k] = n
fs.writeFileSync(OUT, md)
