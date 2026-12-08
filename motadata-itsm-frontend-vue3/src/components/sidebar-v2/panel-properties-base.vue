<template>
  <!-- .pages-inner-right-slide-panel strips the borders off the field pickers
       so they read as inline values (side-bar.less), as on the purchase sidebar. -->
  <FlotoScrollView class="sidebar-v2-panel-scroll pages-inner-right-slide-panel" suppress-x>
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
              <AdditionalInfo
                :module-name="moduleName"
                :resource="resource"
                disabled
                :search-query="searchQuery"
                :field-filter="fieldFilter"
                :update-fn="updateResource"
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
            <!-- Ant shares one click handler across the header, so the expand control
                 stops its own click. Hidden when read-only: the modal only edits. -->
            <MTooltip v-if="section.key === 'moduleInfo' && !disabled" placement="top">
              <template #trigger>
                <MIcon
                  name="lucide-maximize2"
                  size="sm"
                  class="sidebar-v2-panel-expand-icon"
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

        <template v-else-if="section.key === 'moduleInfo'">
          <CustomFieldPinProvider mode="unpinned" :is-pinned="isPinned" :toggle-pin="togglePin">
            <!-- Read-only here by design: the header's expand control opens the full form. -->
            <FieldValuePreviewProvider>
              <div class="sidebar-form-fields sidebar-form-fields--flat">
                <AdditionalInfo
                  :module-name="moduleName"
                  :resource="resource"
                  disabled
                  :search-query="searchQuery"
                  :field-filter="fieldFilter"
                  :update-fn="updateResource"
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
    <slot name="after" />
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, toRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePinnedFields } from '@/composables/usePinnedFields'
import { useCustomizableLayout } from '@/composables/useCustomizableLayout'
import { useFormComputed } from '@/state/form/helpers'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'
import ViewMoreToggle from '@/components/sidebar-v2/view-more-toggle.vue'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'
import FieldValuePreviewProvider from '@/components/field-value-preview-provider.vue'
import AdditionalInfo from '@/components/additional-information/additional-info.vue'
import CustomFieldPinProvider from '@/components/sidebar-v2/custom-field-pin-provider.vue'
import { sidebarCustomFieldSplit } from '@data/form'
import {
  fieldFilterOptions as buildFieldFilterOptions,
  formFieldRequired,
} from '@/composables/useFieldFilter'

defineOptions({ name: 'PanelPropertiesBase' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  /** The module's field composable, e.g. useContractFields. */
  useFields: { type: Function, required: true },
  /** Term for the custom-field card title ("<module> Information"), e.g. 'contract'. */
  moduleTerm: { type: String, required: true },
  /** Form fields the viewer may see (portal); empty means all. */
  availableFields: { type: Array, default: () => [] },
  /** Fields the portal viewer may see but not edit. */
  disabledFields: { type: Array, default: () => [] },
  /** Narrows the custom fields the card counts; must match what AdditionalInfo renders. */
  customFieldFilter: { type: Function, default: null },
  /** Read by field composables that change behaviour on the portal (e.g. useProjectFields). */
  isPortal: { type: Boolean, default: false },
})

// Field composables emit either spelling of the model event.
const emit = defineEmits(['update:modelValue', 'update:model-value', 'edit'])

const { t, tc } = useI18n()
const formComputed = useFormComputed()
// "Required" = the asterisk on the module's form; these modules have no form rules.
const isRequiredFn = (paramName) =>
  formFieldRequired(formComputed[`${props.moduleName}Fields`]?.() ?? [], paramName)

const searchQuery = ref('')
const fieldFilter = ref('all')
const showMore = ref(false)
const openSections = ref(['pinned', 'key', 'moduleInfo', 'system'])

const moduleInfoTitle = computed(() => t('module_information', { module: tc(props.moduleTerm) }))

const fieldFilterOptions = computed(() => buildFieldFilterOptions(t))

// MDropdown emits the whole option, not its key.
function handleFieldFilterChange(option) {
  fieldFilter.value = option?.key || 'all'
}

// A live search/filter has to reach fields behind "View more" too.
const fieldsExpanded = computed(
  () => showMore.value || !!searchQuery.value || fieldFilter.value !== 'all'
)

const { isPinned, togglePin, pinnedCustomFieldKeys } = usePinnedFields(props.moduleName)

const { pinnedFieldKeys, unpinnedFieldKeysBySection, fieldLabel, fieldComponent, fieldProps } =
  props.useFields(props, {
    emit,
    searchQuery,
    fieldFilter,
    isPinned,
    isRequiredFn,
    availableFields: toRef(props, 'availableFields'),
    disabledFields: toRef(props, 'disabledFields'),
  })

const keyFieldKeys = computed(() => unpinnedFieldKeysBySection.value.key)
const moreFieldKeys = computed(() => unpinnedFieldKeysBySection.value.more)
const systemFieldKeys = computed(() => unpinnedFieldKeysBySection.value.system)

function updateResource(data) {
  return props.updateApi({ id: props.resource.id, ...data })
}

// Same selection AdditionalInfo renders: the form's custom fields, narrowed on
// the portal to the ones the viewer may see.
const customFields = computed(() => {
  const fieldsGetter = formComputed[`${props.moduleName}Fields`]
  if (!fieldsGetter) return []
  let fields = fieldsGetter({ exclude: ['system', 'api'] })
  if (props.customFieldFilter) fields = fields.filter(props.customFieldFilter)
  if (!props.availableFields.length) return fields
  return fields.filter((f) => props.availableFields.includes(f.paramName || f.id))
})

// Search-aware view of the custom fields: what the Pinned card shows, and
// whether the fields' own card has anything left (unpinned and matching).
const customFieldSplit = computed(() =>
  sidebarCustomFieldSplit(customFields.value, {
    searchQuery: searchQuery.value,
    pinnedKeys: pinnedCustomFieldKeys.value,
    isPinned,
    fieldFilter: fieldFilter.value,
    resource: props.resource,
  })
)
const activePinnedCustomKeys = computed(() => customFieldSplit.value.pinnedKeys)

// The saved card order is keyed by `view`, so `key` is free to stay generic.
// `info-circle` rather than a lucide glyph: the registered set has no `info`.
const SECTIONS = computed(() => [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  {
    key: 'moduleInfo',
    view: 'custom_information',
    icon: 'lucide-tag',
    label: moduleInfoTitle.value,
  },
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
// the rest out in the saved order.
const sectionHasContent = {
  key: () => keyFieldKeys.value.length || moreFieldKeys.value.length,
  moduleInfo: () => customFieldSplit.value.unpinnedCount > 0,
  system: () => systemFieldKeys.value.length,
}
const visibleSections = computed(() =>
  SECTIONS.value
    .filter((s) => sectionHasContent[s.key]())
    .sort((a, b) => orderIndex(a.key) - orderIndex(b.key))
)

const PANEL_HINTS = computed(() => [
  { icon: 'lucide-pin', term: t('pin'), text: t('pin_hint') },
  { icon: 'lucide-search', term: t('search'), text: t('search_field_hint') },
  { icon: 'lucide-filter', term: tc('filter'), text: t('filter_field_hint') },
])
</script>
