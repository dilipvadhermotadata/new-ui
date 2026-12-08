# Motadata ITSM Frontend — Figma Design System Rules

> For page structure patterns, v-model rules, validation checklists, and code templates,
> see `.claude/skills/figma-to-vue/SKILL.md` — that is the single source of truth.
> This file contains ONLY design token references and the full component registry.

---

## 1. Framework Stack

| Aspect | Value |
|---|---|
| Framework | Vue 3.5 (Composition API, `<script setup>`) |
| UI Library | Ant Design Vue 4.2.6 (CSS-in-JS) |
| State | Pinia 3.0 (use helper composables, NOT storeToRefs) |
| Styling | Tailwind CSS 4.0 + CSS Variables + LESS overrides |
| Icons | FontAwesome 6 via `<MIcon>` |

---

## 2. Component Registry

### M-Prefixed (UI Library — globally registered, NEVER import)

| Component | Key Props |
|---|---|
| `<MButton>` | `variant="primary\|default\|danger\|neutral-lighter"` `shape="circle"` `size` `shadow` |
| `<MInput>` | `v-model` (NOT v-model:value). `type="textarea"` for multiline |
| `<MInputNumber>` | `v-model` `min` `max` `step` |
| `<MSelect>` | `v-model:value` (NOT v-model) `mode="multiple\|tags"` `allowClear` |
| `<MSelectOption>` | `value` `label` |
| `<MCheckbox>` | `:checked` + `@change` (NOT v-model) |
| `<MCheckboxGroup>` | `v-model` `options` |
| `<MRadioGroup>` / `<MRadio>` | `v-model:value` (NOT v-model) |
| `<MSwitch>` | `:checked` + `@change` (NOT v-model) |
| `<MModal>` | `:open` (NOT :visible) `centered` `width` `@cancel` |
| `<MDrawer>` | `:open` (NOT :visible) `placement` `width` `@hide` |
| `<MTab>` + `<MTabPane>` | `v-model:activeKey` (NOT v-model). Name is MTab NOT MTabs |
| `<MTag>` | `color` `closable` |
| `<MBadge>` | `count` `status` `color` |
| `<MTooltip>` | `#trigger` slot (required) + default slot for content |
| `<MAvatar>` | `size` `src` `shape` |
| `<MCard>` | `title` `bordered` |
| `<MSteps>` + `<MStep>` | `current` `title` `description` |
| `<MProgress>` | `percent` `status` `type="line\|circle"` |
| `<MAlert>` | `type="success\|info\|warning\|error"` `message` |
| `<MCollapse>` + `<MCollapsePanel>` | `v-model:activeKey`. Use `:header="text"` prop |
| `<MDivider>` | `type="horizontal\|vertical"` |
| `<MTimeline>` + `<MTimelineItem>` | `color` |
| `<MPopover>` | `#trigger` + `#content` named slots (required) |
| `<MDropdown>` | `#trigger` + `#menu` slots. `<MMenu>` inside `<template #menu>` |
| `<MMenu>` + `<MMenuItem>` | `v-model:selectedKeys` `mode` |
| `<MIcon>` | `type="fal\|far\|fas"` `name` `size="xs\|sm\|md\|lg\|xl\|2x"` `spin` |
| `<MRow>` | `gutter` `justify` `align` |
| `<MCol>` | `size` (NOT span, 1-12 scale) `xs` `sm` `md` `lg` `autoSize` |
| `<MConfirmBtn>` | `title` `@confirm` |
| `<MPagination>` | `total` `pageSize` `v-model:current` |
| `<MList>` + `<MListItem>` | `dataSource` |
| `<MUpload>` | `action` `fileList` |
| `<MRate>` | `v-model` |
| `<MSlider>` | `v-model` `min` `max` |
| `<MDatePicker>` | `v-model` |
| `<MAutoComplete>` | `v-model` `options` |
| `<MTreeSelect>` | `v-model` `treeData` |

**Also**: MInputSearch, MForm, MFormItem, MNoData, MDataError, MPlaceholder, MLayout/MLayoutHeader/MLayoutSider/MLayoutContent

Use `<a-table>` directly — no MTable wrapper exists.

### Floto-Prefixed (Global Base — NEVER import)

**Layout**: FlotoFixedView, FlotoScrollView, FlotoPageHeader, FlotoModule, FlotoModuleTabs
**Forms**: FlotoForm, FlotoFormItem, FlotoFormItemReadOnly, FlotoDrawerForm
**Lists**: FlotoCrudContainer, FlotoCrud, FlotoPaginatedList
**Actions**: FlotoButton, FlotoLink, FlotoDeleteBtn, FlotoConfirmModal, FlotoBorderedActions, FlotoActionMenuWrapper
**Display**: FlotoContentLoader, FlotoNoData, FlotoLoadError, FlotoReadMore, FlotoExpandableView, FlotoExpand, FlotoDot, FlotoDotSeparator
**User**: FlotoUserDrawer, FlotoUserAvatar, FlotoAvatarName
**Pickers**: FlotoSearchBar, FlotoSearchSelector, FlotoTreePicker, FlotoDropdownPicker, FlotoValueInput, FlotoFilePicker, FlotoDatePicker, FlotoTimePicker
**Other**: FlotoShortcutHandler, FlotoLicenseChecker, FlotoAppLink, FlotoDownloadLink, AdminPage

#### Domain-Specific Pickers (all globally registered)

FlotoPriorityPicker, FlotoStatusPicker, FlotoUrgencyPicker, FlotoImpactPicker, FlotoCategoryPicker, FlotoDepartmentPicker, FlotoLocationPicker, FlotoTechnicianPicker, FlotoTechnicianGroupPicker, FlotoRequesterPicker, FlotoRequesterGroupPicker, FlotoRolePicker, FlotoSourcePicker, FlotoTemplatePicker, FlotoAssetTypePicker, FlotoCiTypePicker, FlotoBusinessServicePicker, FlotoServiceCategoryPicker, FlotoChangeTypePicker, FlotoRiskTypePicker, FlotoReasonTypePicker, FlotoTaskTypePicker, FlotoProjectTypePicker, FlotoApprovalStatusPicker, FlotoSupportLevelPicker, FlotoBusinessHoursPicker, FlotoTagsPicker, FlotoEmailPicker, FlotoTimeZonePicker, FlotoDueDatePicker, FlotoEstimatedTimePicker, FlotoDaytimePicker, FlotoTargetEnvironmentPicker, FlotoModuleSelector, FlotoLanguageSelector, FlotoRequesterEmail, FlotoUserGroupPicker, FlotoTransitionModelPicker

### Ant Design Vue (auto-imported, `a-` prefix)

Use only when no M* or Floto* alternative exists. `<a-table>` is the main one.

---

## 3. Color Token Reference

NEVER use hardcoded hex. Use CSS utility classes or `var(--token)`.

### Figma Color → Class Quick Reference

| Figma Color (approx) | Text Class | Background Class | Border Class |
|---|---|---|---|
| Blue `~#099dd9` | `text-primary` | `bg-primary` | `border-primary` |
| Darker blue `~#3279be` | `text-primary-alt` | — | — |
| Green `~#89c540` | `text-success` | `bg-secondary-green` | — |
| Orange `~#f58518` | `text-secondary-orange` | — | — |
| Red `~#f04e3e` | `text-error` | `bg-secondary-red` | — |
| Yellow `~#f5bc18` | `text-warning` | — | — |
| Dark text `~#14212d` | `text-neutral` | `bg-neutral-darker` | — |
| Body text `~#364658` | `text-regular` | — | — |
| Gray text `~#7b8fa5` | `text-neutral-darker` | — | — |
| Light gray `~#a5bad0` | `text-neutral-light` | — | — |
| Border `~#dee5ed` | — | `bg-neutral-lighter` | `bordered` |
| Muted bg `~#eef2f6` | — | `bg-neutral-lightest` | — |
| White/page bg | — | `bg-page` (NOT bg-white) | — |

### Additional Background Classes

`bg-primary-faded` (12% primary), `bg-error-lightest`, `bg-gradient`, `bg-neutral-lightest-fade` (40% opacity)

### Additional Border Classes

`bordered` (full), `border-bot`, `border-top`, `border-right`, `border-left`, `border-neutral-lighter` (Tailwind)

### Typography

| Token | Value |
|---|---|
| Font | `'Poppins', sans-serif` |
| Base size | `0.75rem` (12px) |
| Regular | `1rem` (16px) |
| Large | `1.125rem` (18px) |

### Spacing

| Token | Value | Usage |
|---|---|---|
| Border Radius | `8px` | Buttons, cards, inputs |
| Border Radius SM | `4px` | Checkboxes, tooltips |
| Control Height | `32px` default, `24px` sm, `40px` lg |
| Form Item Margin | `12px` |

---

## 4. Theme-Safety Rules

- Page background: `bg-page` (NOT `bg-white`)
- Body text: `text-regular` (NOT `text-black`)
- Secondary text: `text-neutral-darker`
- Disabled text: `text-neutral-light`
- Muted background: `bg-neutral-lightest`
- Borders: `bordered` or `border border-neutral-lighter`
- Buttons: `<MButton variant="...">` handles theming internally
- Only use `:style="{ prop: 'var(--xxx)' }"` if no class exists

---

## 5. Ant Design v4 Breaking Changes

| Old | New |
|---|---|
| `:visible` | `:open` (modals, drawers, tooltips, popovers) |
| Less variables | CSS-in-JS tokens |
| Float grid | Flexbox grid (MRow + MCol) |
| `xxxl` breakpoint | Removed — use `xxl` max |
| `a-icon type="..."` | `<MIcon name="..." />` |
