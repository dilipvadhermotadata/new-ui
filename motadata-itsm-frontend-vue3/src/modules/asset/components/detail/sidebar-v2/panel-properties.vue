<template>
  <!-- .pages-inner-right-slide-panel strips the borders off the field pickers
       so they read as inline values (side-bar.less); the legacy layout got it
       from the wrapping column, which no longer exists in V2. -->
  <FlotoScrollView class="sidebar-v2-panel-scroll pages-inner-right-slide-panel" suppress-x>
    <!-- Flex, not the shared row's MRow grid — same reason as ticket: the filter
         trigger is a fixed-width circle, so a 2/12 column stranded blank space. -->
    <div class="sidebar-v2-panel-search-row flex items-center gap-2">
      <MInput
        v-model="searchQuery"
        :placeholder="`${t('search_fields')}...`"
        class="min-w-0 flex-1"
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

    <!-- Replaces the former Agent Information tab; hides itself on assets that
         tab did not apply to. -->
    <AgentInfoCard
      :resource="resource"
      :module-name="moduleName"
      :disabled="disabled"
      :update-api="updateApi"
    />

    <MCollapse
      :active-key="openSections"
      :accordion="false"
      :bordered="false"
      expand-icon-position="end"
      class="sidebar-v2-panel-collapse"
      @change="openSections = $event"
    >
      <MCollapsePanel
        v-if="pinnedFieldKeys.length || activePinnedCustomKeys.length"
        key="pinned"
        stable-key="pinned"
      >
        <template #header>
          <span class="sidebar-v2-panel-card-title min-w-0 flex-1">
            <MIcon name="lucide-pin" size="md" class="sidebar-v2-panel-card-icon" />
            {{ t('pinned_fields') }}
            <span class="detail-v2-tab-count !ml-0">
              {{ pinnedFieldKeys.length + activePinnedCustomKeys.length }}
            </span>
          </span>
        </template>
        <PinnableFieldRow
          v-for="key in pinnedFieldKeys"
          :key="key"
          variant="compact"
          :label="fieldLabel(key)"
          :component="fieldComponent(key)"
          :component-props="fieldProps(key)"
          pinned
          @toggle-pin="togglePin(key)"
        />
        <CustomFieldPinProvider
          v-if="activePinnedCustomKeys.length"
          mode="pinned"
          :is-pinned="isPinned"
          :toggle-pin="togglePin"
        >
          <FieldValuePreviewProvider>
            <div class="sidebar-form-fields sidebar-form-fields--flat">
              <CustomFieldsSection
                :resource="resource"
                :module-name="moduleName"
                disabled
                :search-query="searchQuery"
                :field-filter="fieldFilter"
                :with-actions="false"
                :is-approval="isApproval"
                :update-api="updateApi"
                :bordered="false"
              />
            </div>
          </FieldValuePreviewProvider>
        </CustomFieldPinProvider>
      </MCollapsePanel>

      <MCollapsePanel
        v-for="section in visibleSections"
        :key="section.key"
        :stable-key="section.key"
      >
        <template #header>
          <span class="sidebar-v2-panel-card-title min-w-0 flex-1 justify-between">
            <span class="flex min-w-0 items-center gap-[9px]">
              <MIcon :name="section.icon" size="md" class="sidebar-v2-panel-card-icon" />
              {{ section.label }}
            </span>
            <!-- Ant does not stop click propagation on the header, so this needs
                 its own @click.stop or opening the modal would also toggle the card.
                 Hidden on an archived asset: the modal only edits, and the card
                 below already shows every field. -->
            <MTooltip v-if="section.key === 'assetInfo' && !disabled" placement="top">
              <template #trigger>
                <MIcon
                  name="lucide-maximize2"
                  size="sm"
                  class="apv2-expand-icon shrink-0 transition-colors"
                  @click.stop="emit('edit')"
                />
              </template>
              {{ t('open_full_form') }}
            </MTooltip>
          </span>
        </template>

        <template v-if="section.key === 'key'">
          <PinnableFieldRow
            v-for="key in keyFieldKeys"
            :key="key"
            variant="compact"
            :label="fieldLabel(key)"
            :component="fieldComponent(key)"
            :component-props="fieldProps(key)"
            @toggle-pin="togglePin(key)"
          />
          <!-- The rest of the fields (host name, IP/MAC, location, vendor, …)
               live behind "View more" in the same card, as the reference does. -->
          <template v-if="fieldsExpanded">
            <PinnableFieldRow
              v-for="key in moreFieldKeys"
              :key="key"
              variant="compact"
              :label="fieldLabel(key)"
              :component="fieldComponent(key)"
              :component-props="fieldProps(key)"
              @toggle-pin="togglePin(key)"
            />
          </template>
          <ViewMoreToggle
            v-if="moreFieldKeys.length"
            :expanded="fieldsExpanded"
            @toggle="showMore = !showMore"
          />
        </template>

        <template v-else-if="section.key === 'assetInfo'">
          <!-- Compact only for these inline rows: a long value would otherwise
               swallow the panel. The expand modal below renders the same fields
               outside this provider, so it still shows them in full. -->
          <CustomFieldPinProvider mode="unpinned" :is-pinned="isPinned" :toggle-pin="togglePin">
            <FieldValuePreviewProvider>
              <!-- Read-only here by design, as ticket's Request Information is:
                 the sidebar shows the values and the header's expand control
                 opens the full-form modal to edit them. `disabled` is hardcoded
                 rather than bound — this pane never edits, regardless.
                 .sidebar-form-fields (detail-v2-sidebar-panel.less) re-lays the
                 form as one label:value row per field; `--flat` strips the
                 controls back to the panel's borderless look. -->
              <div class="sidebar-form-fields sidebar-form-fields--flat">
                <CustomFieldsSection
                  :resource="resource"
                  :module-name="moduleName"
                  disabled
                  :search-query="searchQuery"
                  :field-filter="fieldFilter"
                  :with-actions="false"
                  :is-approval="isApproval"
                  :update-api="updateApi"
                  :bordered="false"
                  @edit-property-tab="emit('edit-property-tab')"
                />
              </div>
            </FieldValuePreviewProvider>
          </CustomFieldPinProvider>
        </template>

        <template v-else>
          <PinnableFieldRow
            v-for="key in systemFieldKeys"
            :key="key"
            variant="compact"
            :label="fieldLabel(key)"
            :component="fieldComponent(key)"
            :component-props="fieldProps(key)"
            @toggle-pin="togglePin(key)"
          />
        </template>
      </MCollapsePanel>
    </MCollapse>

    <PanelLayoutFooter
      :order="sectionOrder"
      :sections="SECTIONS"
      :hints="PANEL_HINTS"
      :visible-count="visibleSections.length"
      @save="setSectionOrder"
    />
  </FlotoScrollView>
</template>

<script setup>
import { computed, ref, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePinnedFields } from '@/composables/usePinnedFields'
import { useCustomizableLayout } from '@/composables/useCustomizableLayout'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'
import FieldValuePreviewProvider from '@/components/field-value-preview-provider.vue'
import AgentInfoCard from './agent-info-card.vue'
import CustomFieldsSection from '../../property/custom-fields-section.vue'
import CustomFieldPinProvider from '@/components/sidebar-v2/custom-field-pin-provider.vue'
import { sidebarCustomFieldSplit } from '@data/form'
import { fieldFilterOptions as buildFieldFilterOptions } from '@/composables/useFieldFilter'
import { useAssetFields } from '@/modules/asset/composables/useAssetFields'
import { useAssetCustomFields } from '@/modules/asset/composables/useAssetCustomFields'
import ViewMoreToggle from '@/components/sidebar-v2/view-more-toggle.vue'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'
import constants from '@/constants'

defineOptions({ name: 'AssetPanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  // Read by useAssetFields (field-rule hide/disable/mandatory on the rows), not
  // by this file directly — so a grep for the names here under-counts them.
  hiddenFields: { type: Array, default: () => [] },
  isRequiredFn: { type: Function, default: () => false },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  updateApi: { type: Function, required: true },
  // Portal-visible allow-list (param names). undefined = show everything, which
  // is what the technician detail passes.
  allowedFields: { type: Array, default: undefined },
})

const emit = defineEmits(['identifiedAsProblem', 'edit-property-tab', 'edit'])

const { t } = useI18n()

// CMDB reuses this asset panel, so the noun has to follow the module.
const infoCardTitle = computed(() =>
  props.moduleName === constants.CMDB ? t('ci_information') : t('asset_information')
)

const showMore = ref(false)
const openSections = ref(['pinned', 'key', 'assetInfo', 'system'])

// Keys are semantic (`status`, not `ciStatusId`), so the same key names the
// field on the CMDB and asset branches; the pin set itself is per module.
const { isPinned, togglePin, pinnedCustomFieldKeys } = usePinnedFields(props.moduleName)

const searchQuery = ref('')
const fieldFilter = ref('all')

const fieldFilterOptions = computed(() => buildFieldFilterOptions(t))

// A live search/filter has to reach fields behind "View more" too, or most of
// the list is unreachable from the search box.
const fieldsExpanded = computed(
  () => showMore.value || !!searchQuery.value || fieldFilter.value !== 'all'
)

// MDropdown emits the whole option, not its key.
function handleFieldFilterChange(option) {
  fieldFilter.value = option?.key || 'all'
}

function updateResource(change) {
  return props.updateApi({ id: props.resource.id, ...change })
}

// ── Asset field dispatch — every field, see useAssetFields ──
const {
  pinnedFieldKeys,
  unpinnedPrimaryKeys,
  unpinnedSecondaryKeys,
  fieldLabel,
  fieldComponent,
  fieldProps,
  isVisible,
} = useAssetFields(props, {
  searchQuery,
  fieldFilter,
  isPinned,
  onChange: updateResource,
})

// Record bookkeeping the reference groups as "System Information"; everything
// else in the secondary list stays under Key Information's "View more".
const SYSTEM_FIELD_KEYS = [
  'origin',
  'resourceId',
  'lastScanBy',
  'lastScanDate',
  'createdTime',
  'lastUpdatedDate',
  'createdBy',
  'lastUpdatedBy',
]

const keyFieldKeys = computed(() => unpinnedPrimaryKeys.value.filter(isVisible))
const moreFieldKeys = computed(() =>
  unpinnedSecondaryKeys.value.filter((key) => !SYSTEM_FIELD_KEYS.includes(key) && isVisible(key))
)
const systemFieldKeys = computed(() =>
  unpinnedSecondaryKeys.value.filter((key) => SYSTEM_FIELD_KEYS.includes(key) && isVisible(key))
)

const SECTIONS = computed(() => [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  { key: 'assetInfo', view: 'custom_information', icon: 'lucide-tag', label: infoCardTitle.value },
  {
    key: 'system',
    view: 'system_information',
    icon: 'info-circle',
    label: t('system_information'),
  },
])

const {
  order: sectionOrder,
  setOrder: setSectionOrder,
  orderIndex,
} = useCustomizableLayout(props.moduleName, SECTIONS.value)

// Drop a section with nothing left to show (all pinned, or filtered out), then lay
// the rest out in the saved order. Custom fields aren't searchable, so a search hides them.
const sectionHasContent = {
  key: () => keyFieldKeys.value.length || moreFieldKeys.value.length,
  assetInfo: () => customFieldSplit.value.unpinnedCount > 0,
  system: () => systemFieldKeys.value.length,
}
const visibleSections = computed(() =>
  SECTIONS.value
    .filter((s) => sectionHasContent[s.key]())
    .sort((a, b) => orderIndex(a.key) - orderIndex(b.key))
)

// Same derivation the section renders from, so card and body can never disagree.
// Custom fields only, so the card drops outright when the asset type carries none.
const { totalCustomFields } = useAssetCustomFields(
  toRef(props, 'resource'),
  toRef(props, 'moduleName')
)

// Search-aware view of the custom fields: what the Pinned card shows, and
// whether the fields' own card has anything left (unpinned and matching).
const customFieldSplit = computed(() =>
  sidebarCustomFieldSplit(totalCustomFields.value, {
    searchQuery: searchQuery.value,
    pinnedKeys: pinnedCustomFieldKeys.value,
    isPinned,
    fieldFilter: fieldFilter.value,
    resource: props.resource,
  })
)

const activePinnedCustomKeys = computed(() => customFieldSplit.value.pinnedKeys)

const PANEL_HINTS = computed(() => [
  { icon: 'lucide-pin', term: t('pin'), text: t('pin_hint') },
  { icon: 'lucide-search', term: t('search'), text: t('search_field_hint') },
  { icon: 'lucide-filter', term: t('filter'), text: t('filter_field_hint') },
])
</script>

<style scoped>
/* Shell, search row, card chrome and field rows come from
   detail-v2-sidebar-panel.less, shared with ticket, patch and vulnerability.
   Only the two in-card controls stay here. */
.apv2-expand-icon {
  color: var(--neutral-regular);
  transition: color 0.12s;
}
.apv2-expand-icon:hover {
  color: var(--primary);
}
</style>
