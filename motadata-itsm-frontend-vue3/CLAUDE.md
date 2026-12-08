# CLAUDE.md - Quick Reference for AI Assistants

## Component Import Rules - NO EXCEPTIONS

| Prefix      | Source                  | Import?                     | Example                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------- | ----------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Floto`     | Global base components  | **NO**                      | `<FlotoButton />`, `<FlotoModal />`, `<FlotoScrollView />`, `<FlotoForm />`, `<FlotoFormItem />`, `<FlotoSearchBar />`, `<FlotoDeleteBtn />`, `<FlotoLink />`, `<FlotoPageHeader />`, `<FlotoFixedView />`, `<FlotoContentLoader />`, `<FlotoNoData />`, `<FlotoDot />`, `<FlotoUserDrawer />`, `<FlotoFormItemReadOnly />`                                                                                                |
| `M`         | UI library              | **NO**                      | `<MButton />`, `<MIcon />`, `<MTooltip />`, `<MRow />`, `<MCol />`, `<MModal />`, `<MDrawer />`, `<MTab />`, `<MTabPane />`, `<MTag />`, `<MSelect />`, `<MInput />`, `<MCheckbox />`, `<MSwitch />`, `<MRadioGroup />`, `<MRadio />`, `<MCollapse />`, `<MCollapsePanel />`, `<MSteps />`, `<MStep />`, `<MDropdown />`, `<MMenu />`, `<MPopover />`, `<MDivider />`, `<MAvatar />`, `<MTimeline />`, `<MTimelineItem />` |
| `a-`        | Ant Design Vue          | **NO**                      | Use M-prefix for everything — no `a-` direct usage                                                                                                                                                                                                                                                                                                                                                                         |
| `AdminPage` | Global admin wrapper    | **NO**                      | `<AdminPage />`                                                                                                                                                                                                                                                                                                                                                                                                            |
| None        | Local/module components | **YES** (.vue ext required) | `import MyComponent from './my-component.vue'`                                                                                                                                                                                                                                                                                                                                                                             |

## Use the Existing Components - NO EXCEPTIONS

Never hand-roll a control that already exists as a `Floto*` or `M*` component, and never
reach for a raw HTML form element or a new dependency in its place. If you think none fits,
search `src/components/` and `ui/components/` first, then ask — do not invent one.

| Never write                              | Use instead                                   |
| ---------------------------------------- | --------------------------------------------- |
| `<input>` / `<textarea>`                 | `<MInput />`                                  |
| `<input type="date">` / `datetime-local` | `<FlotoDatePicker />`                         |
| `<input type="number">`                  | `<MInputNumber />`                            |
| `<select>` / `<option>`                  | `<MSelect />` or `<FlotoDropdownPicker />`    |
| `<button>`                               | `<MButton />`                                 |
| `<input type="checkbox">` / `radio`      | `<MCheckbox />` / `<MRadioGroup />`           |
| `<table>` for a list page                | `<FlotoCrudContainer as-table />`             |
| a page or list scroll region             | `<FlotoScrollView />`                         |
| `title="..."` for a hint                 | `<MTooltip />` (except on a dropdown trigger) |
| a new date/select/modal npm package      | the `Floto*` / `M*` equivalent above          |

Plain elements are fine only as layout and text: `div`, `span`, `p`, headings, `label`, `ul`/`li`.

A popup rendered inside an `MDropdown`/`MModal`/`MDrawer` must be given
`:get-popup-container` pointing at that overlay — appended to `body` it reads as an outside
click and closes its own host.

## v-model & Prop Rules Per Component

| Component                      | Correct                                             | WRONG                             |
| ------------------------------ | --------------------------------------------------- | --------------------------------- |
| `MInput`                       | `v-model="x"`                                       | `v-model:value="x"`               |
| `MSelect`                      | `v-model:value="x"`                                 | `v-model="x"`                     |
| `MTab`                         | `v-model:activeKey="x"`                             | `v-model="x"`                     |
| `MCheckbox`                    | `:checked="x"` + `@change="handler"`                | `v-model="x"`                     |
| `MSwitch`                      | `:checked="x"` + `@change="handler"`                | `v-model="x"`                     |
| `MRadioGroup`                  | `v-model:value="x"`                                 | `v-model="x"`                     |
| `MModal` / `MDrawer`           | `:open="x"`                                         | `:visible="x"`                    |
| `MCol`                         | `:size="N"` (1-12)                                  | `:span="N"`                       |
| `FlotoSearchBar`               | `@change="handleSearchChange($event, refreshList)"` | `v-model="searchTerm"`            |
| `FlotoFormItem` + custom child | `v-model` on FlotoFormItem **AND** on child         | Only on child (validation breaks) |

## Page Structure

| Page Type        | Wrapper                                                           | NOT            |
| ---------------- | ----------------------------------------------------------------- | -------------- |
| List (table)     | `AdminPage :remove-scroll="true"` + `FlotoCrudContainer as-table` | FlotoFixedView |
| Detail (view)    | `FlotoFixedView` + `FlotoPageHeader`                              | AdminPage      |
| Create/Edit form | `FlotoFixedView` + `FlotoPageHeader`                              | AdminPage      |
| Wizard/stepper   | `FlotoFixedView` + `MSteps`                                       | AdminPage      |

**FlotoCrudContainer `as-table`**: Uses per-column named slots (`#columnKey="{ item, remove }"` → `<td>`). Do NOT use `#list-items` with `as-table`.

**FlotoSearchBar**: Requires real backend API. For mock-data modules, use `MInput` with `// TODO: Replace with FlotoSearchBar when backend API is ready`.

## Store Access — Helpers Only

```javascript
// WRONG — never use store + storeToRefs in components
import { useFormStore } from '@/state/form/formStore'
// CORRECT — always use helpers
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
```

## i18n & Navigation

```javascript
import { useI18n } from '@/composables/useI18n'
const { t, tc } = useI18n()

import { useModulesStore } from '@/state/modulesStore'
const modulesStore = useModulesStore()
const backRoute = computed(() => modulesStore.getModuleRoute('module-name', 'route-name'))
```

Cancel: `<FlotoLink :to="backRoute" as-button variant="default">`. NEVER `router.back()`.

## Common UI Patterns

| Design        | Code                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| ID pill       | `<span class="resource-name-pill">{{ item.displayId }}</span>` (NOT MTag)                |
| User avatar   | `<FlotoUserDrawer show-avatar :user-id="userId" :disabled="true" />`                     |
| Delete button | `<FlotoDeleteBtn only-icon size="lg" message="Confirm?" @confirm="remove" />`            |
| Toolbar icon  | `<MButton shape="circle" variant="neutral-lighter" :shadow="false">` inside `<MTooltip>` |

## Styling — Tailwind First, NO EXCEPTIONS

Tailwind utilities are the **first and default** way to write CSS. A `<style scoped>` block is
a fallback, never a starting point — reach for it only for what Tailwind genuinely cannot
express, and keep only those rules in it.

Use arbitrary values for design tokens: `text-[var(--neutral-light)]`,
`border-[var(--border-color)]`.

| Tailwind can't do it (scoped CSS is OK) | Still use Tailwind |
| --------------------------------------- | ------------------ |
| `:deep()` overrides of Ant/`M*` internals | anything on your own markup |
| keyframes / complex animations           | transitions, transforms |
| `@{ant-prefix}` / Less-variable selectors | spacing, color, typography, flex, grid |

When editing a file that already has a `<style scoped>` block, move anything Tailwind
covers into classes and leave the block holding only the true exceptions; delete it if
nothing is left.

### Spacing & line-height

| Never write                                            | Use instead                                               |
| ------------------------------------------------------ | --------------------------------------------------------- |
| `gap-[6px]`, `py-[2px]`, `mt-[10px]`, `px-[1px]`       | the scale class: `gap-1.5`, `py-0.5`, `mt-2.5`, `px-px`   |
| `leading-[19.5px]` / `leading-[18px]` / `!leading-[…]` | nothing — that is the default 1.5 line-height spelled out |

- Arbitrary `[Npx]` is allowed only when no Tailwind class exists for that value
  (`gap-[9px]`, `w-[190px]`); never for a value on the scale (2/4/6/8/10/12/14/16/20/24…).
- Set `leading-*` only when the line-height must differ from the default, and then use a
  named class (`leading-tight`, `leading-none`).

## Icons — size by prop, never by CSS

- `MIcon` sizes are fixed: `xs` 12px, `sm` 14px, `md` 16px (the default). Pass `size`;
  never write `width`/`height` on an `.anticon`/`svg`, in `<style>` or as `w-4 h-4`.
- A name that still renders Font Awesome gets no CSS pin — alias it to a Lucide glyph in
  `src/assets/icons/lucide.js` (see the "Legacy Font Awesome" block).
- Rotate/flip with the props (`:rotate="open ? '90' : undefined"`), not a transform rule.
- Sized-by-CSS is acceptable only for SVGs that are not `MIcon` (`CustomIcon`, editor
  toolbar, Ant's tag close icon) — say why in a one-line comment.

## Buttons — variant, never custom CSS

- Every look comes from `<MButton variant="…">` (`primary`, `default`, `neutral-lighter`,
  `transparent`, `outline`, `error`, `text`, `link`, …) plus `shape="circle"` for icon-only.
  Never restyle `.ant-btn` in a `<style>` block or with `!`-prefixed utilities.
- If no variant fits, extend `src/design/buttons.less` with a new `.button-<name>` that
  every screen can use — not a one-off class on the page.
- Icon-only buttons take their footprint from `shape="circle"`; do not add fixed
  `width`/`height` or a variant whose only job is a box.

## Figma-to-Code

Use `/figma-to-vue` skill. Rules in `.claude/skills/figma-to-vue/SKILL.md`.
Figma MCP params: `clientFrameworks: "vue"`, `clientLanguages: "javascript,html,css"`

<!-- gitnexus:start -->

# GitNexus — Code Intelligence

This project is indexed by GitNexus as **motadata-itsm-frontend-vue3** (20596 symbols, 54421 relationships, 300 execution flows). Use the GitNexus MCP tools to understand code, assess impact, and navigate safely.

> If any GitNexus tool warns the index is stale, run `npx gitnexus analyze` in terminal first.

## Always Do

- **MUST run `gitnexus_impact`** before editing any function/class/method
- **MUST run `gitnexus_detect_changes()`** before committing
- **MUST warn user** if risk is HIGH or CRITICAL
- Use `gitnexus_query` instead of grepping for code exploration
- Use `gitnexus_context` for full 360-degree view of a symbol

## Never Do

- NEVER edit without running `gitnexus_impact` first
- NEVER ignore HIGH/CRITICAL risk warnings
- NEVER rename with find-and-replace — use `gitnexus_rename`

## Tools Quick Reference

| Tool             | When                 | Example                                                                 |
| ---------------- | -------------------- | ----------------------------------------------------------------------- |
| `query`          | Find code by concept | `gitnexus_query({query: "auth validation"})`                            |
| `context`        | 360-view of symbol   | `gitnexus_context({name: "validateUser"})`                              |
| `impact`         | Blast radius         | `gitnexus_impact({target: "X", direction: "upstream"})`                 |
| `detect_changes` | Pre-commit check     | `gitnexus_detect_changes({scope: "staged"})`                            |
| `rename`         | Safe rename          | `gitnexus_rename({symbol_name: "old", new_name: "new", dry_run: true})` |

<!-- gitnexus:end -->

## Comment Style

- Comment WHY, not WHAT — never restate what the code says. Delete narration.
- No comment when code is self-evident. Max ~2 lines; no banners or multi-paragraph blocks.
- Docstrings/JSDoc only on public/exported API, and only for non-obvious behavior.
- Prefer a clearer name or extracted variable over a comment explaining bad code.
- Keep TODO/FIXME/HACK.
