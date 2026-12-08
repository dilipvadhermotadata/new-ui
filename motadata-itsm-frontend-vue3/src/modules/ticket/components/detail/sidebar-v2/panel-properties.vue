<template>
  <FlotoScrollView class="sidebar-v2-panel-scroll panel-props" suppress-x>
    <!-- Search + filter header -->
    <!-- Flex, not the shared row's 10/2 MRow grid: the filter trigger is a
         fixed-width circle, so a 2/12 column reserved far more than it draws and
         stranded the leftover as blank space past the button. Keeps the shared
         .sidebar-v2-panel-search-row chrome (sticky, padding, background) and
         only overrides the axis below. -->
    <div class="sidebar-v2-panel-search-row flex items-center gap-2">
      <MInput
        v-model="searchQuery"
        :placeholder="`${t('search_fields')}...`"
        class="pp-search min-w-0 flex-1"
        allow-clear
      >
        <template #prefix>
          <MIcon name="lucide-search" size="md" class="sidebar-v2-panel-search-icon" />
        </template>
      </MInput>
      <FieldFilterDropdown
        :options="fieldFilterOptions"
        :model-value="fieldFilter"
        @change="handleFieldFilterChange"
      />
    </div>

    <!-- Accordion — real Ant Collapse (MCollapse/MCollapsePanel), multiple
         panels can stay open at once (accordion=false), each panel styled as
         its own rounded card via .sidebar-v2-panel-collapse. Expand arrow at
         the end; icon + title via the #header slot.
         NOTE: the `key` on each <MCollapsePanel> below (not `stable-key`,
         which is just a prop consumed inside MCollapsePanel for its own
         internal node) is what Ant's Collapse actually reads to match
         against active-key — it inspects the slot children's vnode.key
         directly, one level above MCollapsePanel's own template. A panel
         without a real `key` falls back to its position index and can never
         match a string like 'pinned'. Do NOT name that internal prop
         `panelKey` — Ant's Collapse.js already injects its OWN `panelKey`
         prop on each panel for click-identification, and a same-named prop
         here would shadow it via $attrs, breaking click-to-toggle entirely.
         Also using explicit :active-key + @change (not v-model) here,
         matching the proven working pattern already used in
         scim-provisioning-form.vue, rather than relying on v-model fallthrough
         through the MCollapse wrapper. -->
    <MCollapse
      :active-key="openSections"
      :accordion="false"
      :bordered="false"
      expand-icon-position="end"
      class="sidebar-v2-panel-collapse pp-collapse"
      @change="openSections = $event"
    >
      <MCollapsePanel
        v-if="pinnedTicketFieldKeys.length || activePinnedCustomKeys.length"
        key="pinned"
        stable-key="pinned"
      >
        <template #header>
          <span
            class="pp-panel-title flex min-w-0 flex-1 items-center justify-between gap-[9px] leading-none"
          >
            <span class="pp-panel-title-main flex min-w-0 items-center gap-[9px]">
              <MIcon
                name="lucide-pin"
                size="md"
                class="pp-panel-icon shrink-0 leading-none text-[var(--page-text-color)]"
              />
              {{ t('pinned_fields') }}
              <span
                class="pp-panel-count-badge text-caption text-neutral-regular bg-[var(--grid-header-hover-bg)] rounded px-1.5 py-px leading-[1.4]"
                >{{ pinnedTicketFieldKeys.length + activePinnedCustomKeys.length }}</span
              >
            </span>
          </span>
        </template>
        <!-- Status is pinned by default, so the Back to Planning callout has to
             follow it here too — otherwise it only appeared once the user
             unpinned Status. Rendered in whichever card Status currently lives
             in, never both. -->
        <template v-for="key in pinnedTicketFieldKeys" :key="key">
          <PinnableFieldRow
            variant="compact"
            :label="resolveLabel(key)"
            :component="resolveComponent(key)"
            :component-props="resolveProps(key)"
            :required="isFieldRequired(key)"
            pinned
            @toggle-pin="togglePin(key)"
          />
          <BackToPlanningCard
            v-if="key === 'status'"
            :resource="resource"
            :module-name="moduleName"
            :change-stage="changeStage"
            :disabled="disabled"
            @change="handleFieldChange"
          />
        </template>
        <CustomFieldPinProvider
          v-if="activePinnedCustomKeys.length"
          mode="pinned"
          :is-pinned="isPinned"
          :toggle-pin="togglePin"
        >
          <AdditionalFieldsSection
            :module-name="moduleName"
            disabled
            :change-stage="changeStage"
            :resource="resource"
            :is-form-rules-available="isFormRulesAvailable"
            :search-query="searchQuery"
            :field-filter="fieldFilter"
            :is-field-required-fn="isCustomFieldRequired"
            @update:model-value="emit('update:modelValue', $event)"
          />
        </CustomFieldPinProvider>
      </MCollapsePanel>

      <MCollapsePanel v-for="key in orderedSectionKeys" :key="key" :stable-key="key">
        <template #header>
          <span
            class="pp-panel-title flex min-w-0 flex-1 items-center justify-between gap-[9px] leading-none"
          >
            <span class="pp-panel-title-main flex min-w-0 items-center gap-[9px]">
              <MIcon
                :name="sectionIcon(key)"
                size="md"
                class="pp-panel-icon shrink-0 leading-none text-[var(--page-text-color)]"
              />
              {{ sectionTitle(key) }}
            </span>
            <!-- Opens the same edit popover as the header pencil. Hidden on a
                 closed ticket: it only edits, and the card already shows every field. -->
            <MTooltip v-if="key === 'additional' && !disabled" placement="top">
              <template #trigger>
                <MIcon
                  name="lucide-maximize2"
                  size="sm"
                  class="pp-panel-expand-icon"
                  @click.stop="emit('edit')"
                />
              </template>
              {{ t('open_full_form') }}
            </MTooltip>
          </span>
        </template>
        <template v-if="key === 'sla'">
          <!-- Rows are separated by spacing alone, as the reference does — the
               rules between them made four short rows read as a table. -->
          <!-- No empty state: Resolution always renders (with "---" when the
               module carries no due date), matching V1. A "No Data Found" card
               also hid the pencil, which is the only way to set that date. -->
          <div class="sla-rows flex flex-col gap-2">
            <div
              v-for="row in slaRows"
              :key="row.key"
              class="sla-row flex items-center justify-between gap-3"
            >
              <div class="sla-row-label flex min-w-0 items-center gap-1.5">
                <span class="sla-label-text truncate text-sm font-500 text-detail">{{
                  row.label
                }}</span>
                <span
                  v-if="row.statusLabel"
                  class="sla-label-status shrink-0 text-sm font-500 text-detail"
                  >{{ row.statusLabel }}</span
                >
                <!-- Only `dueBy` has a write path here, so only Resolution can
                     carry the pencil; the reference mocks one on every row. -->
                <span
                  v-if="row.editField && !disabled && isAllowedToEditDueBy"
                  class="sla-edit-wrap relative inline-flex shrink-0"
                >
                  <MTooltip placement="top">
                    <template #trigger>
                      <!-- Open only. Closing is the picker's own job (@hide);
                           a toggle here fights it — the outside-click that
                           closes the panel lands before this handler, which
                           would then immediately reopen it. -->
                      <MButton
                        variant="default"
                        :shadow="false"
                        class="sla-edit-btn"
                        @click.stop="editDueDateOpen = true"
                      >
                        <MIcon name="lucide-square-pen" />
                      </MButton>
                    </template>
                    {{ t('edit_due_date') }}
                  </MTooltip>
                  <!-- `default-open`, NOT `open`: the UI lib's useVisibility
                       snapshots `open` once at setup and then short-circuits
                       every visibleChange, so a bound `open` pinned the panel
                       open and click-outside could never close it. Uncontrolled
                       + @hide lets the picker close itself and tell us. -->
                  <!-- Hidden, not display:none: the popup is body-portalled and
                       anchors off this element's rect, so it still needs a real point. -->
                  <FlotoDatePicker
                    v-if="editDueDateOpen"
                    default-open
                    :model-value="resource.dueBy"
                    class="sla-due-date-picker absolute top-full left-0 z-50 h-0 w-0 overflow-hidden opacity-0 pointer-events-none"
                    @change="handleDueDateChange"
                    @hide="editDueDateOpen = false"
                  />
                </span>
              </div>

              <MTooltip placement="top">
                <template #trigger>
                  <span
                    class="sla-pill inline-flex shrink-0 items-center gap-1.5 rounded px-2 py-0.5 text-sm font-semibold"
                    :class="SLA_PILL_TONE_CLASSES[row.tone]"
                  >
                    <MIcon name="hourglass" class="sla-pill-icon text-caption" />
                    {{ row.text }}
                  </span>
                </template>
                {{ row.tooltip }}
              </MTooltip>
            </div>

            <!-- Who achieved each milestone; same gating the V1 sidebar used. -->
            <div
              v-for="row in achievedByRows"
              :key="row.key"
              class="sla-row flex items-center justify-between gap-3"
            >
              <div class="sla-row-label flex min-w-0 items-center gap-1.5">
                <span class="sla-label-text truncate text-sm font-500 text-detail">{{
                  row.label
                }}</span>
              </div>
              <FlotoUserDrawer v-if="row.userId" show-avatar :size="20" :user-id="row.userId" />
              <span v-else class="sla-label-status shrink-0 text-sm font-500 text-detail">---</span>
            </div>

            <div v-if="resource.slaPenalty" class="sla-row flex items-center justify-between gap-3">
              <div class="sla-row-label flex min-w-0 items-center gap-1.5">
                <span class="sla-label-text truncate text-sm font-500 text-detail">{{
                  t('penalty')
                }}</span>
              </div>
              <span
                class="sla-pill inline-flex shrink-0 items-center gap-1.5 rounded px-2 py-0.5 text-sm font-semibold"
                :class="SLA_PILL_TONE_CLASSES.error"
                >${{ resource.slaPenalty }}</span
              >
            </div>
          </div>
          <MButton
            v-if="showSlaHistory"
            variant="card-action"
            :shadow="false"
            class="sla-history-btn mt-2.5"
            @click="slaDrawerOpen = true"
          >
            <MIcon name="lucide-clock" />
            {{ t('sla_history') }}
          </MButton>
        </template>

        <template v-else-if="key === 'fields'">
          <template v-for="fKey in unpinnedPrimaryKeys" :key="fKey">
            <PinnableFieldRow
              v-show="isVisible(fKey)"
              variant="compact"
              :label="fieldLabel(fKey)"
              :component="fieldComponent(fKey)"
              :component-props="fieldProps(fKey)"
              :required="isFieldRequired(fKey)"
              @toggle-pin="togglePin(fKey)"
            />
            <!-- Change/Release: rejecting a stage status parks the record, and
                 the only way forward is back to Planning. Sits directly under
                 Status, where the reference puts it — the status picker itself
                 is read-only while that is true. -->
            <BackToPlanningCard
              v-if="fKey === 'status'"
              :resource="resource"
              :module-name="moduleName"
              :change-stage="changeStage"
              :disabled="disabled"
              @change="handleFieldChange"
            />
          </template>
          <template v-if="fieldsExpanded">
            <PinnableFieldRow
              v-for="fKey in unpinnedSecondaryKeys"
              v-show="isVisible(fKey)"
              :key="fKey"
              :required="isFieldRequired(fKey)"
              variant="compact"
              :label="fieldLabel(fKey)"
              :component="fieldComponent(fKey)"
              :component-props="fieldProps(fKey)"
              @toggle-pin="togglePin(fKey)"
            />
          </template>
          <ViewMoreToggle :expanded="fieldsExpanded" @toggle="showMore = !showMore" />
        </template>

        <!-- Read-only audit metadata. Its own card in the reference, not a
             sub-heading inside Key Information — and no "View more" here: the
             collapse itself is the reveal, so expanding shows every field. -->
        <template v-else-if="key === 'system'">
          <PinnableFieldRow
            v-for="sKey in unpinnedSystemKeys"
            v-show="isFieldVisible(sKey)"
            :key="sKey"
            variant="compact"
            :label="systemFieldLabel(sKey)"
            :component="systemFieldComponent(sKey)"
            :component-props="systemFieldProps(sKey)"
            @toggle-pin="togglePin(sKey)"
          />
        </template>

        <template v-else-if="key === 'calendar'">
          <ChangeCalendar :events="calendarEvents" />
        </template>

        <template v-else-if="key === 'requester'">
          <ContactInfoCard :user-id="resource.requesterId" />
        </template>

        <template v-else-if="key === 'additional'">
          <!-- Read-only here by design: the sidebar shows the values, and the
               expand control in the header opens the edit popover. `disabled` is hardcoded rather than bound to the ticket's
               own disabled state — this pane never edits, regardless. -->
          <CustomFieldPinProvider mode="unpinned" :is-pinned="isPinned" :toggle-pin="togglePin">
            <AdditionalFieldsSection
              :module-name="moduleName"
              disabled
              :change-stage="changeStage"
              :resource="resource"
              :is-form-rules-available="isFormRulesAvailable"
              :search-query="searchQuery"
              :field-filter="fieldFilter"
              :is-field-required-fn="isCustomFieldRequired"
              @update:model-value="emit('update:modelValue', $event)"
            />
          </CustomFieldPinProvider>
        </template>
      </MCollapsePanel>
    </MCollapse>

    <!-- SLA History Drawer -->
    <!-- scrolled-content off: SlaHistoryTab's FlotoCrudContainer already renders
         its own FlotoScrollView, so the drawer's would nest a second one. -->
    <FlotoDrawer
      v-model:open="slaDrawerOpen"
      :title="t('sla_history')"
      :subtitle="t('sla_history_subtitle', { module: tc(moduleName) })"
      placement="right"
      :width="680"
      :scrolled-content="false"
    >
      <SlaHistoryTab v-if="slaDrawerOpen" :resource-id="resource.id" :module-name="moduleName" />
    </FlotoDrawer>

    <PanelLayoutFooter
      :order="sectionOrder"
      :sections="SECTIONS"
      :hints="PANEL_HINTS"
      :visible-count="orderedSectionKeys.length"
      @save="setSectionOrder"
    />
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import { useCustomizableLayout } from '@/composables/useCustomizableLayout'
import { usePinnedFields } from '@/composables/usePinnedFields'
import { sidebarCustomFieldSplit, filterLeafFields } from '@data/form'
import { fieldFilterOptions as buildFieldFilterOptions } from '@/composables/useFieldFilter'
import { useMspConfigComputed } from '@/state/msp-config'
import { useFormComputed } from '@/state/form'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { selectCustomFields } from '@/components/additional-information/select-custom-fields'
import SlaHistoryTab from '@/components/sla-history/sla-history-tab.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import ChangeCalendar from './change-calendar.vue'
import { useChangeCalendarEvents } from '@/modules/ticket/composables/useChangeCalendarEvents'
import ContactInfoCard from '@/components/contact-info-card.vue'
import AdditionalFieldsSection from './additional-fields-section.vue'
import CustomFieldPinProvider from '@/components/sidebar-v2/custom-field-pin-provider.vue'
import BackToPlanningCard from './back-to-planning-card.vue'
import { useTicketFields } from '@/modules/ticket/composables/useTicketFields'
import ViewMoreToggle from '@/components/sidebar-v2/view-more-toggle.vue'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'

defineOptions({
  name: 'PanelProperties',
})

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  changeStage: { type: String, default: undefined },
  isTicketClosed: { type: Boolean, default: false },
  isTicketResolve: { type: Boolean, default: false },
  resource: { type: Object, required: true },
  hiddenFields: { type: Array, default: () => [] },
  // Requester-visible allow-list (paramNames). When set, only business fields
  // whose value-key is in it are shown — the portal's field-access control.
  // undefined = show everything (technician detail).
  allowedFields: { type: Array, default: undefined },
  isRequiredFn: { type: Function, default: () => false },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  isFormRulesAvailable: { type: Boolean, default: false },
  isAllowedToEditDueBy: { type: Boolean, default: true },
  // Off on the approval screen for approvers the record's SLA History tab is not shown to.
  showSlaHistory: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'edit'])
const { t, tc } = useI18n()
const { isPortalLogin, user } = useAuthComputed()
const formComputed = useFormComputed()

// AI/rule "suggested category" — surfaced on the Category picker exactly like
// the legacy sidebar.vue did (keyed by this resource's id).
const suggestedFieldValuesContext = inject('suggestedFieldValuesContext', {})
const suggestedCategoryId = computed(
  () =>
    (
      (suggestedFieldValuesContext.suggestedFieldValues || []).find(
        (i) => i.refId === props.resource.id
      ) || {}
    ).suggestedCategoryId
)

// Release surfaces its own calendar too — its schedule and rollout windows are
// the same shape as Change's, and useChangeCalendarEvents already titles and
// groups them per module. (The list's calendar VIEW stays Change-only; that is a
// separate feed, not this card.)
// Declared before the composable below, which reads it synchronously.
const showCalendarSection =
  props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE

// Resolves to an empty event list, and skips its work fetch, on every module
// that does not surface the card.
const { events: calendarEvents, title: calendarTitle } = useChangeCalendarEvents(
  computed(() => props.resource),
  props.moduleName,
  { enabled: () => showCalendarSection }
)

const searchQuery = ref('')
const showMore = ref(false)
const editDueDateOpen = ref(false)
const slaDrawerOpen = ref(false)
const openSections = ref(['pinned', 'sla', 'fields', 'calendar'])

// The custom-form card is named after the record in the reference ("Request
// Information"), so it carries the module's own noun. The editable-fields card
// above it does not — "Key Information" already reads correctly on every
// module, which is why it has no map of its own.
const CUSTOM_FIELDS_SECTION_MODULE = {
  [constants.CHANGE]: 'change',
  [constants.PROBLEM]: 'problem',
  [constants.RELEASE]: 'release',
}
const customFieldsSectionLabel = t('module_information', {
  module: tc(CUSTOM_FIELDS_SECTION_MODULE[props.moduleName] || 'request'),
})

// ── "Customize Layout": section visibility + order ──
// Re-measured live against the prototype: the card-header icons all render
// in the SAME neutral tone — not the per-section rainbow (orange/blue/purple/
// green) this used before, which was never verified against the prototype.
// The colour is NOT carried per section: it comes from --page-text-color on
// the icon, the same token DetailCardHeader paints its own icon with, so the
// Ticket Properties cards and the Activity / AI Suggestions cards agree.
// (This used to be `var(--primary)`, which only *looked* neutral because the
// light theme's primary is near-black — it turned orange in dark mode.)
const SECTIONS = [
  { key: 'sla', view: 'sla_information', label: t('sla_status'), icon: 'lucide-clock' },
  {
    key: 'fields',
    view: 'key_information',
    label: t('key_information'),
    icon: 'lucide-file-text',
  },
  // Change/Release only: a month view of this ticket's own schedule and rollout
  // windows. Stays directly under the fields card, as in the reference.
  ...(showCalendarSection
    ? [
        {
          key: 'calendar',
          view: 'calendar_information',
          label: calendarTitle.value,
          icon: 'lucide-calendar',
        },
      ]
    : []),
  {
    key: 'additional',
    view: 'custom_information',
    label: customFieldsSectionLabel,
    icon: 'lucide-tag',
  },
  {
    key: 'requester',
    view: 'requester_information',
    label: t('requester_information'),
    icon: 'lucide-user',
  },
  {
    key: 'system',
    view: 'system_information',
    label: t('system_information'),
    // The prototype's info-circle; the lucide set registered in
    // assets/icons/custom.js has no `info`, and this FA glyph is the same mark.
    icon: 'info-circle',
  },
]
const { order: sectionOrder, setOrder: setSectionOrder } = useCustomizableLayout(
  props.moduleName,
  SECTIONS
)

// Mirrors useFieldRule, which is what actually decides whether a field renders:
// `markAsHidden` hides one outright, and a form rule hides a custom field keyed
// by its `id` (system fields go by paramName, but none reach this card).
const isCustomFieldHidden = (field) =>
  !!field.markAsHidden ||
  (props.isFormRulesAvailable && !!props.singleFieldRulesStateFn(field.id)?.hide)
// Custom fields: the form's asterisk, or a form rule (keyed by id) making it mandatory.
const isCustomFieldRequired = (field) =>
  !!field.required ||
  (props.isFormRulesAvailable && !!props.singleFieldRulesStateFn(field.id)?.mandatory)

// Same getter AdditionalFieldsSection reads, so header and body cannot
// disagree. Only fields that would render count: not hidden (form config or a
// form rule), not pinned away to the Pinned card, and matching the search.
// The pinned side of the split feeds the Pinned card; request/change/problem
// share one storage key, so a foreign field's key must not count either.
const customFieldSplit = computed(() => {
  const fieldsGetter = formComputed[`${props.moduleName}Fields`]
  if (!fieldsGetter) return { pinnedKeys: [], unpinnedCount: 0 }
  // The same selection AdditionalInfo renders (portal-only fields, requester access,
  // no API fields), so the card cannot open on a form that has nothing to show.
  const visible = filterLeafFields(
    selectCustomFields({
      moduleName: props.moduleName,
      fieldsGetter,
      isPortal: isPortalLogin.value,
      user: user.value,
      allStages: true,
      resource: props.resource,
    }),
    (field) => !isCustomFieldHidden(field)
  )
  return sidebarCustomFieldSplit(visible, {
    searchQuery: searchQuery.value,
    pinnedKeys: pinnedCustomFieldKeys.value,
    isPinned,
    fieldFilter: fieldFilter.value,
    resource: props.resource,
    isFieldRequired: isCustomFieldRequired,
  })
})
const hasAdditionalFields = computed(() => customFieldSplit.value.unpinnedCount > 0)
const activePinnedCustomKeys = computed(() => customFieldSplit.value.pinnedKeys)

// Rows use v-show per key, so a card only empties out if we drop it here.
const hasVisibleKeyFields = computed(
  () => unpinnedPrimaryKeys.value.some(isVisible) || unpinnedSecondaryKeys.value.some(isVisible)
)
const hasVisibleSystemFields = computed(() => unpinnedSystemKeys.value.some(isFieldVisible))

// Request keys the requester field as `requester`; problem/change use `requesterId`.
const isRequesterHidden = computed(
  () => props.hiddenFields.includes('requester') || props.hiddenFields.includes('requesterId')
)

// DOM order of MCollapsePanel v-for drives visual order directly — no CSS
// order hack needed, unlike the earlier AccordionCard-based version.
const orderedSectionKeys = computed(() =>
  sectionOrder.value
    .map((s) => s.key)
    .filter((key) => {
      // Both cards are entirely data-driven — drop the card rather than render
      // an empty one when the module/ticket yields nothing for it.
      if (key === 'additional') return hasAdditionalFields.value
      if (key === 'system') return hasVisibleSystemFields.value
      if (key === 'fields') return hasVisibleKeyFields.value
      if (key === 'requester') return !isRequesterHidden.value
      return true
    })
)

function sectionTitle(key) {
  return key === 'sla' ? t('sla_status') : SECTIONS.find((s) => s.key === key)?.label
}

function sectionIcon(key) {
  return SECTIONS.find((s) => s.key === key)?.icon
}

// ── Pinned fields ──
const {
  pinned: pinnedFields,
  pinnedCustomFieldKeys,
  isPinned,
  togglePin,
} = usePinnedFields(props.moduleName)

const PANEL_HINTS = computed(() => [
  { icon: 'lucide-pin', term: t('pin'), text: t('pin_hint') },
  { icon: 'lucide-search', term: t('search'), text: t('search_field_hint') },
  { icon: 'lucide-filter', term: tc('filter'), text: t('filter_field_hint') },
])

const fieldFilterOptions = computed(() => buildFieldFilterOptions(t))
const fieldFilter = ref('all')

function handleFieldFilterChange(option) {
  fieldFilter.value = option.key
}

function handleFieldChange(patch) {
  emit('update:modelValue', patch)
}

// ── Ticket Fields — business + system/audit field dispatch, see useTicketFields ──
const {
  isFieldRequired,
  currentStageLabel,
  PRIMARY_FIELD_KEYS,
  SECONDARY_FIELD_KEYS,
  fieldValueKeyMap,
  isFieldAllowed,
  pinnedTicketFieldKeys,
  unpinnedPrimaryKeys,
  unpinnedSecondaryKeys,
  unpinnedSystemKeys,
  systemFieldKeys,
  resolveLabel,
  resolveComponent,
  resolveProps,
  fieldLabel,
  fieldComponent,
  fieldProps,
  systemFieldLabel,
  systemFieldComponent,
  systemFieldProps,
  isFieldVisible,
  isVisible,
} = useTicketFields(props, {
  emit,
  searchQuery,
  fieldFilter,
  isPinned,
  suggestedCategoryId,
})

// "View more" also auto-expands while searching/filtering, so those tools
// can actually reach fields tucked behind the collapsed state.
const fieldsExpanded = computed(
  () => showMore.value || !!searchQuery.value || fieldFilter.value !== 'all'
)

function handleDueDateChange(value) {
  handleFieldChange({ dueBy: value })
  editDueDateOpen.value = false
}

// ── SLA helpers ──
const SLA_PILL_TONE_CLASSES = {
  success: 'text-secondary-green bg-secondary-green/12',
  error: 'text-secondary-red bg-secondary-red/12',
  warning: 'text-secondary-orange bg-secondary-orange/12',
}

function fmtDiff(ms) {
  const abs = Math.abs(ms)
  const w = Math.floor(abs / 604800000)
  const d = Math.floor((abs % 604800000) / 86400000)
  const h = Math.floor((abs % 86400000) / 3600000)
  const m = Math.floor((abs % 3600000) / 60000)
  if (w && d) return `${w}w ${d}d`
  if (w) return `${w}w`
  if (d && h) return `${d}d ${h}h`
  if (d) return `${d}d`
  if (h && m) return `${h}h ${m}m`
  if (h) return `${h}h`
  return `${m}m`
}

function slaRow({ key, label, dueTs, achievedTs, achievedVerb, editField, alwaysShow }) {
  // V1 renders Resolution unconditionally and lets `duration(0)` print "---",
  // so a module with no due date (Release) still shows the row — and with it
  // the pencil that sets one. Response and OLA keep V1's gating on their value.
  const hasDue = Boolean(dueTs)
  if (!hasDue && !alwaysShow) return null

  // A negative due timestamp is this app's own established convention for
  // "counter stopped" (see sla-status.vue's `isCounterStopped = dueDate < 0`)
  // — it does NOT mean overdue-by-a-huge-negative-amount. Without this check,
  // every resolved/paused ticket's due date (already negative) computed a
  // massive negative diff and showed as falsely breached (red).
  const counterStopped = hasDue && dueTs < 0
  // Guard the arithmetic too: `undefined - Date.now()` is NaN, which compares
  // false everywhere and would silently land on the pending branch.
  const diff = !hasDue || counterStopped ? 0 : dueTs - Date.now()
  const achieved = achievedTs > 0
  const overdue = hasDue && !achieved && !counterStopped && diff < 0

  // The reference states the outcome next to the label once it is known, and
  // otherwise folds the pending state into the label ("OLA due in").
  let tone = 'success'
  let statusLabel = ''
  let rowLabel = label
  if (counterStopped) {
    // Orange for a stopped counter, matching sla-status.vue's own convention.
    tone = 'warning'
  } else if (achieved) {
    statusLabel = 'Met'
  } else if (overdue) {
    tone = 'error'
    statusLabel = tc('breached')
  } else {
    rowLabel = t('prefix_due_in', { prefix: label })
  }

  return {
    key,
    label: rowLabel,
    statusLabel,
    tone,
    text: hasDue ? fmtDiff(counterStopped ? 0 : diff) : '---',
    tooltip: !hasDue
      ? 'No due date set'
      : achieved
        ? `${achievedVerb} ${datetime(achievedTs)}`
        : `Due by ${datetime(Math.abs(dueTs))}`,
    editField,
  }
}

// Ported from the V1 sidebar (PR 17677): First Response / Resolved / Closed By.
const achievedByRows = computed(() =>
  [
    props.moduleName === constants.REQUEST &&
      props.resource.firstResponseTime > 0 &&
      (!props.allowedFields || props.allowedFields.includes('firstResponseTime')) && {
        key: 'firstResponseBy',
        label: tc('first_response_by'),
        userId: props.resource.firstResponseBy,
      },
    props.resource.resolvedAt > 0 &&
      !isPortalLogin.value &&
      [constants.REQUEST, constants.PROBLEM].includes(props.moduleName) && {
        key: 'resolvedBy',
        label: tc('resolved_by'),
        userId: props.resource.resolvedBy,
      },
    props.resource.closedAt > 0 &&
      (!isPortalLogin.value || props.moduleName === constants.CHANGE) && {
        key: 'closedBy',
        label: tc('closed_by'),
        userId: props.resource.closedBy,
      },
  ].filter(Boolean)
)

const slaRows = computed(() =>
  [
    slaRow({
      key: 'response',
      label: t('first_response'),
      dueTs: props.resource.responseDue,
      achievedTs: props.resource.firstResponseTime,
      achievedVerb: 'Responded',
    }),
    slaRow({
      key: 'resolution',
      label: t('resolution'),
      dueTs: props.resource.dueBy,
      achievedTs: 0,
      achievedVerb: 'Resolved',
      editField: 'dueBy',
      alwaysShow: true,
    }),
    slaRow({
      key: 'ola',
      label: 'OLA',
      dueTs: props.resource.olaDueBy,
      achievedTs: 0,
      achievedVerb: 'Met',
    }),
  ].filter(Boolean)
)
</script>

<style scoped>
/* Card radius, spacing, search-row padding and header colour all come from the
   shared .sidebar-v2-panel-* rules now, so every module's sidebar moves
   together. .pp-panel-title and its siblings below stay local — ticket's header
   row (expand-icon-on-the-right, a pinned-count badge) is a richer structure
   than the shared card-title, not a drop-in match for it. */

/* Ant's Collapse gives the header row's own flex item a fixed basis that
   otherwise clips this span's `justify-content: space-between` down to its
   content width; `flex-1 min-w-0` in the template is what lets it fill the
   header and push the expand icon to the far right. */
.pp-panel-expand-icon {
  flex-shrink: 0;
  color: var(--neutral-regular);
  transition: color 0.12s;
}
/* 14px, matching the prototype's maximize glyph. MIcon's `size="sm"` maps to
   FA's fa-sm (0.875em of the 13px header), which measured 11.4px — a size
   prop alone can't land on an exact pixel here. */
.pp-panel-expand-icon :deep(svg) {
  font-size: var(--text-base);
}
.pp-panel-expand-icon:hover {
  color: var(--primary);
}

/* Reveal on row hover, as the reference does — a pencil pinned at full opacity
   competes with the pill for attention on every row. */
/* Same fall-through onto .ant-btn as .sla-history-btn; see the note there for
   why the overrides need !important. */
.sla-edit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: auto !important;
  min-width: 0;
  height: auto !important;
  padding: 2px !important;
  font-size: var(--text-sm) !important;
  color: var(--detail-text-secondary);
  cursor: pointer;
  background: none !important;
  border: 0 !important;
  border-radius: 4px;
  box-shadow: none !important;
  opacity: 0;
  transition:
    opacity 0.12s,
    background 0.12s;
}
.sla-row:hover .sla-edit-btn,
.sla-edit-btn:focus-visible {
  opacity: 1;
}
.sla-edit-btn:hover {
  color: var(--detail-text-secondary);
  background: var(--neutral-lightest) !important;
}
</style>
