# ServiceOps component inventory (design-system reduction, step 1)

Generated 2026-12-05 by scanning the code in `motadata-itsm-frontend-vue3/src` (2,654 .vue files, app code only, tests excluded) and `motadata-ui-vue3/src`.
A component counts as **used** when app code renders its tag (`<MButton>` / `<m-button>`) or imports its file. "Rare" = 1–2 files.
The full row-by-row list (2,730 components, including every shared and module component) is in `component-inventory.csv` next to this file.

## 1. Summary

| Layer | Declared | Used | Rare (1–2 files) | Unused | In our Storybook |
|---|---|---|---|---|---|
| 1. UI library (M*) — motadata-ui-vue3 | 70 | 45 | 15 | 10 | 70 |
| 2. Global Floto\* (`_base-*.vue`, auto-registered) | 117 | 75 | 40 | 2 | 117 |
| 3. Shared components (`src/components`, imported) | 713 | 221 | 481 | 11 | see CSV |
| 4. Module-local components (`src/modules`) | 1791 | — | — | 2 | — |

Of the 713 shared components, 373 are imported by exactly one file. They are really feature-specific and don't belong in the design system.

## 2. Buttons (the screenshot from the frontend developer)

`MButton` (`motadata-ui-vue3/src/components/Button/Button.vue`) is rendered **2,302 times in 1,022 files**. There are **19 variants** (16 styled in the UI library, plus `icon` and `card-action` styled only in the product `design/buttons.less`, plus Ant `ghost`), each with an outline mode, plus 3 sizes and 3 shapes. The live sheet is in Storybook: Components → Button → All variants. What the product actually uses:

### Variant usage

| variant | solid | outline | total | verdict |
|---|---|---|---|---|
| primary (incl. no variant = primary) | 768 | 61 | 829 | KEEP → **Primary** |
| default | 611 | 0 | 611 | KEEP → **Secondary** |
| transparent | 442 | 0 | 442 | MERGE → **Ghost** |
| neutral-lighter | 311 | 0 | 311 | MERGE → **Subtle** (mostly icon buttons) |
| outline (used as a variant) | 27 | 0 | 27 | MERGE → **Secondary** |
| neutral | 19 | 0 | 19 | MERGE → **Subtle** |
| link | 12 | 0 | 12 | KEEP → **Link** |
| text | 11 | 0 | 11 | MERGE → **Ghost** |
| error | 1 | 10 | 11 | KEEP → **Danger** |
| neutral-light | 6 | 0 | 6 | MERGE → **Subtle** |
| primary-alt | 4 | 0 | 4 | DROP → Primary |
| success | 0 | 2 | 2 | DROP → Primary |
| ghost (Ant built-in) | 2 | 0 | 2 | DROP → Ghost |
| card-action (styled only in the product) | 4 | 0 | 4 | MOVE into the library or MERGE → Subtle |
| icon (styled only in the product) | 3 | 0 | 3 | MERGE → the new icon button |
| `secondary` (not a real variant) | 2 | 0 | 2 | FIX: silently renders as primary |
| dashed | 0 | 0 | 0 | **REMOVE: 0 uses** |
| warning | 0 | 0 | 0 | **REMOVE: 0 uses** |
| info | 0 | 0 | 0 | **REMOVE: 0 uses** |
| neutral-lightest | 0 | 0 | 0 | **REMOVE: 0 uses** |

- `danger` prop: 2 uses. `:variant` bound dynamically: 6 uses (check by hand).
- **Size:** default 2,193 · small 95 · `sm` 7 · `lg` 2 · `xs` 2 (`sm`/`lg`/`xs` are not valid Ant sizes, so they do nothing). `large` is never used.
- **Shape:** default 1,878 · `circle` 412 · `square` 10 (`square` isn't a valid Ant shape and does nothing). `round` is never used.
- **Content:** text only 1,284 · **icon only 782** · icon + text 236.
- **Shadow:** on by default, but **618 buttons switch it off** (`:shadow="false"`).
- **274 buttons override the design with `!important` Tailwind classes** (`!px-2.5`, `!text-[var(--…)]`, …). Each one shows something the button system is missing.
- Plain `<button>` outside MButton: 33 in 18 files. Raw `<a-button>`: 0.

### Button-like components (wrappers around MButton)

| component | used by (files) | note |
|---|---|---|
| FlotoDeleteBtn (`_base-delete-button.vue`) | 208 | keep: a Danger icon button with confirm |
| FlotoBackButton (`_base-back-button.vue`) | 28 | keep: a Ghost icon button |
| MConfirmBtn (UI lib) | 1 | **overlaps** `components/confirm-button.vue` (1) and FlotoConfirmModal (157) |
| `components/split-button/split-button.vue` | 4 | candidate for a library MSplitButton |
| MFloatButton / MFloatButtonGroup | 1 / 1 | rare |
| `components/editor/editor-button.vue` | 7 | toolbar button |
| `modules/reports/components/export-button.vue` | 43 | shared, but lives inside a module |
| ~45 module `*-btn.vue` files (approve-btn, restore-btn, test-connection-btn…) | 1–4 each | behaviour wrappers. Fine, but they must render MButton with a standard variant |

### Proposed reduced button set (19 variants → 6)

| New | Replaces | Approx. uses |
|---|---|---|
| **Primary** | primary, (no variant), primary-alt, success | ~835 |
| **Secondary** | default, `outline` variant, primary + outline | ~700 |
| **Ghost** | transparent, text, ghost | ~455 |
| **Subtle** | neutral-lighter, neutral, neutral-light | ~336 |
| **Danger** | error, `danger` prop | ~13 (+208 via FlotoDeleteBtn) |
| **Link** | link | 12 |
| *review by hand* | card-action, secondary, dynamic `:variant` | 15 |

Plus: sizes **default + small** (map `sm`/`xs` → small, `lg` → default). Shapes **default + circle** (map `square` → default). Make `shadow` **off by default**. Add **`MIconButton`** (circle/square, required `aria-label`/tooltip) for the 782 icon-only buttons.

## 3. UI library components (M*), all 70 registered

| Component | Folder | Uses | Files | Status | Our Storybook |
|---|---|---|---|---|---|
| MCol | Grid | 3914 | 955 | used | yes |
| MIcon | Icon | 2712 | 1207 | used | yes |
| MButton | Button | 2316 | 1022 | used | yes |
| MRow | Grid | 2299 | 928 | used | yes |
| MTooltip | Tooltip | 1061 | 622 | used | yes |
| MSwitch | Switch | 345 | 194 | used | yes |
| MDivider | Divider | 329 | 220 | used | yes |
| MTabPane | Tabs | 294 | 107 | used | yes |
| MInput | Input | 235 | 199 | used | yes |
| MMenuItem | Menu | 203 | 68 | used | yes |
| MCheckbox | Checkbox | 192 | 121 | used | yes |
| MRadioGroup | Radio | 159 | 110 | used | yes |
| MTab | Tabs | 109 | 107 | used | yes |
| MTag | Tags | 97 | 69 | used | yes |
| MPopover | Popover | 91 | 87 | used | yes |
| MCollapsePanel | Collapse | 80 | 49 | used | yes |
| MInputNumber | Input | 75 | 49 | used | yes |
| MAlert | Alert | 74 | 59 | used | yes |
| MMenu | Menu | 69 | 68 | used | yes |
| MDropdown | Dropdown | 60 | 60 | used | yes |
| MCollapse | Collapse | 51 | 49 | used | yes |
| MCard | Card | 45 | 25 | used | yes |
| MInputGroup | Input | 45 | 33 | used | yes |
| MAffix | Affix | 38 | 38 | used | yes |
| MModal | Modal | 27 | 27 | used | yes |
| MRadio | Radio | 15 | 10 | used | yes |
| MCheckboxGroup | Checkbox | 14 | 14 | used | yes |
| MSelect | Select | 12 | 9 | used | yes |
| MBadge | Badge | 10 | 9 | used | yes |
| MStep | Steps | 10 | 5 | used | yes |
| MSubMenu | Menu | 9 | 5 | used | yes |
| MDrawer | Drawer | 8 | 8 | used | yes |
| MLayout | Layout | 7 | 3 | used | yes |
| MTimeline | Timeline | 6 | 6 | used | yes |
| MFormItem | Form | 6 | 5 | used | yes |
| MPlaceholder | Placeholder | 6 | 6 | used | yes |
| MAutoComplete | AutoComplete | 5 | 5 | used | yes |
| MMenuDivider | Menu | 5 | 2 | rare | yes |
| MSelectOption | Select | 5 | 5 | used | yes |
| MSteps | Steps | 5 | 5 | used | yes |
| MSlider | Slider | 4 | 4 | used | yes |
| MComment | Comment | 3 | 3 | used | yes |
| MTimelineItem | Timeline | 3 | 3 | used | yes |
| MLayoutContent | Layout | 3 | 3 | used | yes |
| MPagination | Pagination | 3 | 3 | used | yes |
| MCheckableTag | Tags | 3 | 3 | used | yes |
| MAvatar | Avatar | 2 | 1 | rare | yes |
| MTimePicker | Datepicker | 2 | 2 | rare | yes |
| MFloatButton | FloatButton | 2 | 1 | rare | yes |
| MConfirmBtn | ConfirmBtn | 1 | 1 | rare | yes |
| MNoData | Data | 1 | 1 | rare | yes |
| MDataError | Data | 1 | 1 | rare | yes |
| MDatePicker | Datepicker | 1 | 1 | rare | yes |
| MFloatButtonGroup | FloatButton | 1 | 1 | rare | yes |
| MProgress | Progress | 1 | 1 | rare | yes |
| MUpload | Upload | 1 | 1 | rare | yes |
| MForm | Form | 1 | 1 | rare | yes |
| MLayoutHeader | Layout | 1 | 1 | rare | yes |
| MLayoutSider | Layout | 1 | 1 | rare | yes |
| MList | List | 1 | 1 | rare | yes |
| MCardGrid | Card | 0 | 0 | **UNUSED** | yes |
| MCardMeta | Card | 0 | 0 | **UNUSED** | yes |
| MMenuItemGroup | Menu | 0 | 0 | **UNUSED** | yes |
| MSelectOptGroup | Select | 0 | 0 | **UNUSED** | yes |
| MTreeSelect | TreeSelect | 0 | 0 | **UNUSED** | yes |
| MInputSearch | Input | 0 | 0 | **UNUSED** | yes |
| MLayoutFooter | Layout | 0 | 0 | **UNUSED** | yes |
| MListItem | List | 0 | 0 | **UNUSED** | yes |
| MListItemMeta | List | 0 | 0 | **UNUSED** | yes |
| MRate | Rate | 0 | 0 | **UNUSED** | yes |

**Never used in the product:** `MCardGrid`, `MCardMeta`, `MMenuItemGroup`, `MSelectOptGroup`, `MTreeSelect`, `MInputSearch`, `MLayoutFooter`, `MListItem`, `MListItemMeta`, `MRate`.

**Used in only 1–2 files:** `MMenuDivider`, `MAvatar`, `MTimePicker`, `MFloatButton`, `MConfirmBtn`, `MNoData`, `MDataError`, `MDatePicker`, `MFloatButtonGroup`, `MProgress`, `MUpload`, `MForm`, `MLayoutHeader`, `MLayoutSider`, `MList`.

## 4. Global Floto* components, all 117 auto-registered

| Component | File | Tag uses | Files | Direct imports | Status | Our Storybook |
|---|---|---|---|---|---|---|
| FlotoFormItem | `components/_base-form-item.vue` | 2677 | 617 | 0 | used | yes |
| FlotoDropdownPicker | `components/layouts/dropdown/_base-dropdown_picker.vue` | 493 | 354 | 3 | used | yes |
| FlotoAnchorLink | `components/_base-anchor-link.vue` | 362 | 304 | 0 | used | yes |
| FlotoLink | `components/_base-app-link.vue` | 340 | 236 | 0 | used | yes |
| FlotoScrollView | `components/_base-scroll.vue` | 334 | 275 | 0 | used | yes |
| FlotoCrudContainer | `components/crud/_base-crud-container.vue` | 308 | 306 | 0 | used | yes |
| FlotoContentLoader | `components/_base-content-loader.vue` | 282 | 273 | 0 | used | yes |
| FlotoForm | `components/_base-form.vue` | 243 | 238 | 0 | used | yes |
| FlotoFixedView | `components/_base-no-scroll.vue` | 229 | 223 | 0 | used | yes |
| FlotoDeleteBtn | `components/_base-delete-button.vue` | 221 | 208 | 0 | used | yes |
| FlotoDrawer | `components/_base-drawer.vue` | 163 | 159 | 0 | used | yes |
| FlotoConfirmModal | `components/_base-confirm-modal.vue` | 160 | 157 | 0 | used | yes |
| FlotoPageHeader | `components/_base-page-header.vue` | 140 | 140 | 0 | used | yes |
| FlotoDatePicker | `components/data-picker/_base-date-picker.vue` | 133 | 76 | 0 | used | yes |
| FlotoFormItemReadOnly | `components/_base-form-item-read-only.vue` | 131 | 31 | 0 | used | yes |
| FlotoTechnicianPicker | `components/data-picker/_base-technician-picker.vue` | 124 | 106 | 0 | used | yes |
| FlotoUserDrawer | `components/user-drawer/_base-user-drawer.vue` | 113 | 90 | 0 | used | yes |
| AdminPage | `components/_base-admin-page.vue` | 105 | 105 | 1 | used | yes |
| FlotoDrawerForm | `components/crud/_base-drawer-form.vue` | 104 | 104 | 0 | used | yes |
| FlotoAttachment | `components/_base-file-picker.vue` | 93 | 73 | 0 | used | yes |
| FlotoSearchBar | `components/search/_base-search-bar.vue` | 74 | 74 | 0 | used | yes |
| FlotoNoData | `components/_base-no-data.vue` | 73 | 69 | 0 | used | yes |
| FlotoStatusPicker | `components/data-picker/_base-status-picker.vue` | 72 | 42 | 0 | used | yes |
| FlotoModule | `components/_base-module.vue` | 72 | 72 | 0 | used | yes |
| FlotoDot | `components/_base-dot.vue` | 68 | 49 | 2 | used | yes |
| FlotoTechnicianGroupPicker | `components/data-picker/_base-technician-group-picker.vue` | 55 | 54 | 0 | used | yes |
| FlotoTagsPicker | `components/data-picker/_base-tags-picker.vue` | 51 | 46 | 0 | used | yes |
| FlotoUserAvatar | `components/_base-user-avatar.vue` | 47 | 39 | 0 | used | yes |
| FlotoDepartmentPicker | `components/data-picker/_base-department-picker.vue` | 42 | 37 | 0 | used | yes |
| FlotoLocationPicker | `components/data-picker/_base-location-picker.vue` | 42 | 36 | 0 | used | yes |
| FlotoEstimatedTimePicker | `components/data-picker/_base-estimated-time-picker.vue` | 39 | 30 | 0 | used | yes |
| FlotoRequesterPicker | `components/data-picker/_base-requester-picker.vue` | 36 | 33 | 0 | used | yes |
| FlotoAssetTypePicker | `components/data-picker/_base-asset-type-picker.vue` | 34 | 34 | 0 | used | yes |
| FlotoBackButton | `components/_base-back-button.vue` | 28 | 28 | 0 | used | yes |
| FlotoPriorityPicker | `components/data-picker/_base-priority-picker.vue` | 24 | 24 | 0 | used | yes |
| FlotoLoadError | `components/_base-loading-error.vue` | 24 | 24 | 0 | used | yes |
| FlotoReadMore | `components/_base-read-more.vue` | 24 | 24 | 0 | used | yes |
| FlotoSearchSelector | `components/search/_base-search-selector.vue` | 23 | 23 | 0 | used | yes |
| FlotoActionMenuWrapper | `components/_base-action-menu-wrapper.vue` | 23 | 23 | 0 | used | yes |
| FlotoCITypePicker | `components/data-picker/_base-ci-type-picker.vue` | 22 | 22 | 0 | used | yes |
| FlotoDownloadLink | `components/_base-download-link.vue` | 21 | 18 | 0 | used | yes |
| FlotoValueInput | `components/_base-value-input.vue` | 21 | 14 | 0 | used | yes |
| FlotoExpand | `components/_base-expand.vue` | 20 | 19 | 0 | used | yes |
| FlotoModuleSelector | `components/_base-module-selector.vue` | 18 | 15 | 0 | used | yes |
| FlotoCategoryPicker | `components/data-picker/_base-category-picker.vue` | 17 | 12 | 0 | used | yes |
| FlotoScrollDropdown | `components/_base-scrollable-dropdown.vue` | 15 | 15 | 0 | used | yes |
| FlotoTableSkeleton | `components/_base-table-skeleton.vue` | 15 | 14 | 0 | used | yes |
| FlotoRequesterGroupPicker | `components/data-picker/_base-requester-group-picker.vue` | 14 | 14 | 0 | used | yes |
| FlotoModuleTabs | `components/_base-module-tabs.vue` | 14 | 14 | 0 | used | yes |
| FlotoTaskDrawer | `components/task/_base-task-drawer.vue` | 13 | 13 | 0 | used | yes |
| FlotoImpactPicker | `components/data-picker/_base-impact-picker.vue` | 11 | 11 | 0 | used | yes |
| FlotoCardSkeleton | `components/_base-card-skeleton.vue` | 11 | 9 | 0 | used | yes |
| FlotoDotSeparator | `components/_base-dot-separator.vue` | 11 | 9 | 0 | used | yes |
| FlotoTaskTypePicker | `components/data-picker/_base-task-type-picker.vue` | 10 | 10 | 0 | used | yes |
| FlotoTimeZonePicker | `components/data-picker/_base-time-zone-picker.vue` | 10 | 10 | 0 | used | yes |
| FlotoDueDatePicker | `components/data-picker/_base-due-date-picker.vue` | 8 | 6 | 0 | used | yes |
| FlotoTreePicker | `components/tree-picker/_base-tree-picker.vue` | 4 | 4 | 4 | used | yes |
| FlotoOverviewSkeleton | `components/_base-overview-skeleton.vue` | 8 | 8 | 0 | used | yes |
| FlotoBusinessHourPicker | `components/data-picker/_base-business-hours-picker.vue` | 6 | 5 | 0 | used | yes |
| FlotoBusinessServicePicker | `components/data-picker/_base-business-service-picker.vue` | 6 | 4 | 0 | used | yes |
| FlotoTimePicker | `components/data-picker/_base-time-picker.vue` | 6 | 3 | 0 | used | yes |
| FlotoSupportLevelPicker | `components/data-picker/_base-support-level-picker.vue` | 5 | 5 | 0 | used | yes |
| FlotoTagsInput | `components/data-picker/_base-tags-input.vue` | 5 | 5 | 0 | used | yes |
| FlotoDropdownTrigger | `components/data-picker/picker-triggers/_base-picker-trigger.vue` | 4 | 2 | 0 | rare | yes |
| FlotoAvatarName | `components/data-picker/_base-avatar-name.vue` | 4 | 4 | 0 | used | yes |
| FlotoChangeTypePicker | `components/data-picker/_base-change-type-picker.vue` | 4 | 4 | 0 | used | yes |
| FlotoProjectTypePicker | `components/data-picker/_base-project-type-picker.vue` | 4 | 4 | 0 | used | yes |
| FlotoRolePicker | `components/data-picker/_base-role-picker.vue` | 4 | 4 | 0 | used | yes |
| FlotoSourcePicker | `components/data-picker/_base-source-picker.vue` | 4 | 4 | 0 | used | yes |
| FlotoUrgencyPicker | `components/data-picker/_base-urgency-picker.vue` | 4 | 4 | 0 | used | yes |
| FlotoComputerList | `components/_base-computer-list.vue` | 4 | 3 | 0 | used | yes |
| FlotoApprovalStatusPicker | `components/data-picker/_base-approval-status-picker.vue` | 3 | 3 | 0 | used | yes |
| FlotoDaytimePicker | `components/data-picker/_base-daytime-picker.vue` | 3 | 2 | 0 | rare | yes |
| FlotoRequesterEmail | `components/data-picker/_base-requester-email.vue` | 3 | 3 | 0 | used | yes |
| FlotoRiskTypePicker | `components/data-picker/_base-risk-type-picker.vue` | 3 | 3 | 0 | used | yes |
| FlotoThemeComponent | `components/_base-theme-component.vue` | 3 | 3 | 0 | used | yes |
| FlotoTimeRangePicker | `components/_base-time-range-picker.vue` | 3 | 3 | 0 | used | yes |
| FlotoEmailPicker | `components/data-picker/_base-email-picker.vue` | 2 | 1 | 0 | rare | yes |
| FlotoReasonTypePicker | `components/data-picker/_base-reason-type-picker.vue` | 2 | 2 | 0 | rare | yes |
| FlotoServiceCategoryPicker | `components/data-picker/_base-service-category-picker.vue` | 2 | 2 | 0 | rare | yes |
| FlotoUserGroupPicker | `components/data-picker/_base-user-group-picker.vue` | 2 | 2 | 0 | rare | yes |
| FlotoPill | `components/pill/_base-pill.vue` | 2 | 2 | 0 | rare | yes |
| FlotoCardList | `components/_base-card-list.vue` | 2 | 2 | 0 | rare | yes |
| FlotoDefaultSkeleton | `components/_base-default-skeleton.vue` | 2 | 2 | 0 | rare | yes |
| FlotoDetailV2Skeleton | `components/_base-detail-v2-skeleton.vue` | 2 | 2 | 0 | rare | yes |
| FlotoFontFamilySelector | `components/_base-font-family-selector.vue` | 2 | 2 | 0 | rare | yes |
| FlotoGraphSkeleton | `components/_base-graph-skeleton.vue` | 2 | 2 | 0 | rare | yes |
| FlotoKpiSkeleton | `components/_base-kpi-skeleton.vue` | 2 | 2 | 0 | rare | yes |
| FlotoLanguageSelector | `components/_base-language-selector.vue` | 2 | 2 | 0 | rare | yes |
| FlotoLicenseChecker | `components/_base-license-checker.vue` | 2 | 2 | 0 | rare | yes |
| FlotoShortcutHandler | `components/_base-shortcut-handler.vue` | 2 | 2 | 0 | rare | yes |
| FlotoChartWireframe | `components/chart/_base-chart-wireframe.vue` | 1 | 1 | 0 | rare | yes |
| FlotoCrud | `components/crud/_base-crud.vue` | 1 | 1 | 0 | rare | yes |
| FlotoAnnouncementPicker | `components/data-picker/_base-announcement-picker.vue` | 1 | 1 | 0 | rare | yes |
| FlotoTargetEnvironmentPicker | `components/data-picker/_base-target-environment-picker.vue` | 1 | 1 | 0 | rare | yes |
| FlotoTemplatePicker | `components/data-picker/_base-template-picker.vue` | 1 | 1 | 0 | rare | yes |
| FlotoTransitionModelPicker | `components/data-picker/_base-transition-model-picker.vue` | 1 | 1 | 0 | rare | yes |
| FlotoUCEscalationLevelPicker | `components/data-picker/_base-uc-escalation-level-picker.vue` | 1 | 1 | 0 | rare | yes |
| FlotoUCResponseEscalationLevelPicker | `components/data-picker/_base-uc-response-escalation-level-picker.vue` | 1 | 1 | 0 | rare | yes |
| FlotoAdminShellSkeleton | `components/_base-admin-shell-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoAiSkeleton | `components/_base-ai-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoAuditSkeleton | `components/_base-audit-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoBorderedActions | `components/_base-bordered-actions.vue` | 1 | 1 | 0 | rare | yes |
| FlotoChartSkeleton | `components/_base-chart-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoColorSelect | `components/_base-color-select.vue` | 1 | 1 | 0 | rare | yes |
| FlotoDetailSkeleton | `components/_base-detail-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoExpandableView | `components/_base-expandable-view.vue` | 1 | 1 | 0 | rare | yes |
| FlotoExportPopover | `components/_base-export-popover.vue` | 1 | 1 | 0 | rare | yes |
| FlotoFormSkeleton | `components/_base-form-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoListSkeleton | `components/_base-list-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoNavList | `components/_base-nav-list.vue` | 1 | 1 | 0 | rare | yes |
| FlotoPaginatedList | `components/_base-paginated-list.vue` | 1 | 1 | 0 | rare | yes |
| FlotoProfileFormSkeleton | `components/_base-profile-form-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| BaseScrollView | `components/_base-scroll-view.vue` | 0 | 0 | 1 | rare | yes |
| FlotoWorkflowSkeleton | `components/_base-workflow-skeleton.vue` | 1 | 1 | 0 | rare | yes |
| FlotoTriggerView | `components/data-picker/picker-triggers/_base-trigger-view.vue` | 0 | 0 | 0 | **UNUSED** | yes |
| MPopper | `components/_base-popper.vue` | 0 | 0 | 0 | **UNUSED** | yes |
| FlotoRichEditor | `editor/rich-editor.vue` | 82 | 71 | — | used | no |
| VForm | `src/plugins.js (3rd-party)` | 1 | 1 | — | rare | yes |
| VField | `src/plugins.js (3rd-party)` | 2 | 2 | — | rare | yes |
| VErrorMessage | `src/plugins.js (3rd-party)` | 0 | 0 | — | **UNUSED** | no |
| RecycleScroller | `src/plugins.js (3rd-party)` | 2 | 2 | — | rare | no |
| DynamicScroller | `src/plugins.js (3rd-party)` | 3 | 3 | — | used | no |
| DynamicScrollerItem | `src/plugins.js (3rd-party)` | 3 | 3 | — | used | no |

Notes:
- `_base-due-date-picker.vue` also declares an inner helper named `ToolTipDeatils` (typo). Rename it to `DueDateTooltipDetails`.
- `MPopper` (`_base-popper.vue`) and `FlotoTriggerView` are registered globally but never used by app code. `BaseScrollView` (`_base-scroll-view.vue`) is imported directly by one file and never used as a global.
- Most skeletons (`Floto*Skeleton`, 14 of them) are each used in one place. Consider one `FlotoSkeleton type="…"`.

## 5. Most-reused shared components (`src/components`, not global)

These are design-system candidates that live outside the library today. Full list in the CSV.

| Imported by (files) | Component |
|---|---|
| 80 | `components/resource/resource-list-title.vue` |
| 55 | `components/password-input.vue` |
| 44 | `components/detail-empty-state/detail-empty-state.vue` |
| 41 | `components/data-picker/company-picker.vue` |
| 36 | `components/multiple-form-item.vue` |
| 34 | `components/form-consumer.vue` |
| 33 | `components/email-keywords/keyword-selector.vue` |
| 31 | `components/data-picker/vendor-picker.vue` |
| 27 | `components/bulk-action-menu.vue` |
| 27 | `components/providers/form-rules-provider/form-rules-provider.vue` |
| 26 | `components/export/export-drawer.vue` |
| 26 | `components/item-selection-list/asset-list.vue` |
| 26 | `components/note-rules/note-rules.vue` |
| 26 | `components/sortable/sortable-list-item.vue` |
| 26 | `components/table/resizable-table.vue` |
| 25 | `components/data-picker/proxy-server-picker.vue` |
| 24 | `components/qualification/qualification-list.vue` |
| 22 | `components/table/list-table.vue` |
| 22 | `components/workflow/nodes/reference-field-selector.vue` |
| 21 | `components/crud/column-selector.vue` |
| 21 | `components/data-picker/currency-picker.vue` |
| 21 | `components/workflow/nodes/selector-combo.vue` |
| 20 | `components/sortable/sortable-list.vue` |
| 19 | `components/inline-edit/inline-edit.vue` |
| 18 | `components/audit/audit-container.vue` |
| 18 | `components/detail-card/detail-header-v2.vue` |
| 18 | `components/detail-card/detail-meta-row.vue` |
| 18 | `components/detail-field-row/readonly-field-value.vue` |
| 18 | `components/schedule/monthly-input.vue` |
| 18 | `components/schedule/once-input.vue` |
| 17 | `components/data-picker/service-catalog-picker.vue` |
| 16 | `components/custom-tabs/custom-tabs.vue` |
| 16 | `components/schedule/daily-input.vue` |
| 15 | `components/data-picker/manufacturer-picker.vue` |
| 15 | `components/detail-card/detail-card.vue` |
| 15 | `components/schedule/weekly-input.vue` |
| 14 | `components/table/list-table-custom-field-value.vue` |
| 13 | `components/conversation/v2/conversation-container-v2.vue` |
| 13 | `components/custom-icon/custom-icon.vue` |
| 13 | `components/data-picker/poller-config-picker.vue` |

## 6. Declared but unused (safe-delete candidates)

No app file imports or renders these. Some are referenced only by their own unit tests.

| File | Lines | Note |
|---|---|---|
| `components/workflow/new-ui/WfAddNodeButton.vue` | 43 | tests only |
| `components/workflow/new-ui/WfPort.vue` | 59 | tests only |
| `components/workflow/new-ui/WfPublishedSummary.vue` | 106 | tests only |
| `components/workflow/nodes/action/api-action/api-field-details/api-output-mapping.vue` | 130 | tests only |
| `components/workflow/nodes/action/conversation-action/conversation-action-node.vue` | 89 | tests only |
| `components/workflow/nodes/action/cross-module-action/cross-module-action-node.vue` | 94 | tests only |
| `components/workflow/nodes/action/note-action/note-action-node.vue` | 79 | tests only |
| `components/workflow/nodes/action/plugin-action/plugin-mapping/output-mapping.vue` | 111 | tests only |
| `components/workflow/nodes/action/ticket-work-action/ticket-work-action-node.vue` | 77 | tests only |
| `components/workflow/nodes/action/watcher-action/watcher-action-node.vue` | 58 | tests only |
| `components/workflow/WorkflowNodesContainer.vue` | 299 | tests only |
| `modules/advanced-workflow/components/execution-log/list.vue` | 235 | tests only |
| `modules/advanced-workflow/components/execution-log/view.vue` | 214 | tests only |
| UI lib `MCardGrid` | — | not used by the product (keep only if the library is public) |
| UI lib `MCardMeta` | — | not used by the product (keep only if the library is public) |
| UI lib `MMenuItemGroup` | — | not used by the product (keep only if the library is public) |
| UI lib `MSelectOptGroup` | — | not used by the product (keep only if the library is public) |
| UI lib `MTreeSelect` | — | not used by the product (keep only if the library is public) |
| UI lib `MInputSearch` | — | not used by the product (keep only if the library is public) |
| UI lib `MLayoutFooter` | — | not used by the product (keep only if the library is public) |
| UI lib `MListItem` | — | not used by the product (keep only if the library is public) |
| UI lib `MListItemMeta` | — | not used by the product (keep only if the library is public) |
| UI lib `MRate` | — | not used by the product (keep only if the library is public) |
| `components/data-picker/picker-triggers/_base-trigger-view.vue` (FlotoTriggerView) | — | global, unused |
| `components/_base-popper.vue` (MPopper) | — | global, unused |

## 7. Duplicates and overlaps to merge

| Overlap | Files | Suggestion |
|---|---|---|
| Confirm | MConfirmBtn (1), `components/confirm-button.vue` (1), FlotoConfirmModal (157), `comfirm-switch.vue` (4, typo in name) | one MConfirmBtn plus the confirm service |
| Dropdown trigger | `components/dropdown-trigger.vue` (3), `components/DropdownTrigger.vue` (7), FlotoDropdownTrigger (2) | one component |
| Scroll | FlotoScrollView (`_base-scroll.vue`, 275), BaseScrollView (`_base-scroll-view.vue`, 1 import), FlotoFixedView (`_base-no-scroll.vue`, 223), FlotoScrollDropdown (15) | fold BaseScrollView into FlotoScrollView |
| Empty state | MNoData (1), FlotoNoData (69), `detail-empty-state` (44), MDataError (1), FlotoLoadError (24) | one MEmpty with variants: no-data / error / detail |
| Date/time | MDatePicker (1), MTimePicker (2), FlotoDatePicker (76), FlotoTimePicker (3), FlotoDaytimePicker (2), FlotoTimeRangePicker (3) | Floto wrappers are the real API. Fold them into the library |
| Grid | MRow (928 files) + MCol (955 files) | dev Storybook now has Flex / Stack / Container. Migrate simple rows to them |
| Divider | MDivider (220), FlotoDotSeparator (9), dev Storybook `Separator` | one Separator |
| Skeletons | 14 `Floto*Skeleton` + MPlaceholder (6) + FlotoContentLoader (273) | one Skeleton with presets |
| Pickers | ~45 `Floto*Picker` built on FlotoDropdownPicker | keep the one engine. Document the pickers as one "Picker" family |

## 8. Compared with the frontend developer's Storybook

Source: https://motadata-ui-storybook.surge.sh (689 entries).

- It covers the same M* library and the main Floto* components. Sub-parts (MTabPane, MMenuItem, MCol…) appear inside their parent page, not as separate entries.
- It has **Layout / Container, Flex, Stack, Separator** and **Page templates** (List page, Detail page, Form drawer, Filter panel…). **These components are not in the library code in this workspace** (`motadata-ui-vue3/src/components`). The developer has a newer library version, which should be merged in before the reduction.
- Pickers are grouped (People, Hierarchy, Ticket fields, Modules), and skeletons are one page. That is a good model for the reduced system.
- Not in either Storybook: `FlotoRichEditor` (82 uses, loads asynchronously) and the virtual scrollers (`RecycleScroller`, `DynamicScroller`).

## 9. Suggestions: order of work

1. **Buttons first.** That is the biggest win: 2,302 uses. Cut 19 variants to 6, add MIconButton, flip the shadow default, and fix the invalid values (`secondary`, `type="primary"` (15 uses), `sm`, `lg`, `xs`, `square`). Keep the old variant names as aliases with a console warning during migration.
2. **Delete the 0-use pieces:** button variants dashed/warning/info/neutral-lightest, the unused M* parts in §3, the unused globals in §4, and the files in §6.
3. **Merge the overlaps in §7.** Confirm, empty state, skeleton, scroll and dropdown trigger each become one component.
4. **Promote real shared components into the library:** password-input (55), detail-empty-state (44), resource-list-title (80), inline-edit (19), custom-tabs (16), split-button and color-picker get a library name and a story.
5. **Replace the 274 `!important` overrides** with variants or tokens once the gaps are clear. Group them by class to see which ones repeat.
6. **Bring in the developer's newer library** (Flex/Stack/Container/Separator, page templates), then rerun this scan to measure progress.
7. **Guard it:** add an ESLint rule that blocks unknown `variant`/`size`/`shape` values and raw `<button>`, so the system doesn't grow back.

## 10. Library style compared with the reference system

Reference: `ai-ready-design-system` (Motadata React library, React + Tailwind + Radix, https://github.com/pranjalgupta-motadata/ai-ready-design-system). **Use it as a reference for approach only. ServiceOps stays Vue 3 + Ant Design Vue.**

| Area | ServiceOps today (M* + product) | Reference system | What to take from it |
|---|---|---|---|
| Components | 70 M* registrations (≈40 components) + 117 global Floto* | 33 components, 109 variant groups, all listed in a generated `component-catalog.json` | Generate a catalog like this from M* props, so the list stays current |
| Button variants | 16 named variants + outline flag (4 never used, 3 invalid values in use) | primary, secondary, outline, ghost, link, destructive (+soft/outline/ghost), success (+…), ai | Same core: **primary / secondary / outline / ghost / link / destructive**. The soft and ghost tones cover our neutral-lighter and transparent use |
| Button size | Ant sizes: small / default / large (+ invalid sm/lg/xs) | xs 28px · sm 32 · md 36 · lg 40 · xl 48 · `icon` (square) | Explicit heights, plus an **`icon` size** for our 782 icon-only buttons |
| Button shape | default 4px, round, circle (+ invalid square) | square / rounded (6px) / pill / circle | One radius token. Circle only for icon buttons |
| Shadow | `shadow` on by default, switched off 618 times | `elevation` 0–3, **default 0** | Flip our default to no shadow |
| Tokens | 584 CSS custom properties + 138 Less variables. Mixed naming (`--primary`, `--neutral-lighter`, `--page-text-color`) | 182 `--mdt-*` tokens: primitive scales (blue-10…100) + semantic pairs (`primary` / `primary-foreground`, `card` / `card-foreground`) | Add a **semantic layer** with foreground pairs on top of our tokens. Keep the old names as aliases |
| Hard-coded values | 394 hex colours in .vue files (112 distinct). 612 Tailwind arbitrary values (`[#…]`, `[var(--…)]`). Font sizes 9–48px (12 distinct). Radii 2–12px (10 distinct) | Rule: "always a token, never a raw value". Tailwind classes carry an `mdt-` prefix | Adopt the same rule plus a lint check. Collapse font sizes to a 6-step scale and radii to 3 (4 / 8 / full) |
| Docs | Storybook (ours + developer's) | Storybook + TOKENS.md, COMPONENT-GAP.md, CHANGELOG with changesets, visual snapshots, deprecation decorator | Add TOKENS.md, a changelog and a `deprecated` badge for the variants being removed |

Re-run: the scan scripts are in this folder (`scan/`).