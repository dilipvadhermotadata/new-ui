<template>
  <!-- .pages-inner-right-slide-panel strips the borders off the field pickers
       so they read as inline values (side-bar.less), as on the asset sidebar. -->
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
            <!-- Ant shares one click handler across the header, so the expand
                 control stops its own click or it would also toggle the card. -->
            <MTooltip v-if="section.key === 'custom' && !disabled" placement="top">
              <template #trigger>
                <MIcon
                  name="lucide-maximize2"
                  size="sm"
                  class="amv2-expand-icon shrink-0 transition-colors"
                  @click.stop="openCustomFieldsModal"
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

        <template v-else-if="section.key === 'custom'">
          <CustomFieldPinProvider mode="unpinned" :is-pinned="isPinned" :toggle-pin="togglePin">
            <!-- Read-only here, as on purchase: the header's expand control opens the form. -->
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

    <FieldsFormModal
      :open="customFieldsModalOpen"
      :title="customInfoTitle"
      :search="customFieldsSearch"
      :updating="!!additionalInfoRef?.updating"
      :visible-count="additionalInfoRef?.visibleFieldCount ?? 0"
      :total-count="additionalInfoRef?.totalFieldCount ?? 0"
      @update:open="customFieldsModalOpen = $event"
      @update:search="customFieldsSearch = $event"
      @submit="additionalInfoRef?.submit()"
    >
      <AdditionalInfo
        v-if="customFieldsModalOpen"
        ref="additionalInfoRef"
        :module-name="moduleName"
        :resource="resource"
        :disabled="disabled"
        :search-query="customFieldsSearch"
        :update-fn="submitCustomFields"
      />
    </FieldsFormModal>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed } from 'vue'
import IsEqual from 'lodash/isEqual'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import { usePinnedFields } from '@/composables/usePinnedFields'
import { useCustomizableLayout } from '@/composables/useCustomizableLayout'
import { useFormComputed } from '@/state/form/helpers'
import { useAssetMovementFields } from '@/modules/asset-management/composables/useAssetMovementFields'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'
import FieldsFormModal from '@/components/sidebar-v2/fields-form-modal.vue'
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

defineOptions({ name: 'AssetMovementPanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  isDraft: { type: Boolean, default: false },
  isTransferReceived: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  statusEditable: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value'])

const { t, tc } = useI18n()
const formComputed = useFormComputed()
const isRequiredFn = (paramName) =>
  formFieldRequired(formComputed[`${props.moduleName}Fields`]?.() ?? [], paramName)

const searchQuery = ref('')
const fieldFilter = ref('all')
const showMore = ref(false)
const openSections = ref(['pinned', 'key', 'custom', 'system'])

const customFieldsModalOpen = ref(false)
const customFieldsSearch = ref('')
const additionalInfoRef = ref(null)

const customInfoTitle = t('module_information', { module: tc(props.moduleName) })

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
  useAssetMovementFields(props, { emit, searchQuery, fieldFilter, isPinned, isRequiredFn })

const keyFieldKeys = computed(() => unpinnedFieldKeysBySection.value.key)
const moreFieldKeys = computed(() => unpinnedFieldKeysBySection.value.more)
const systemFieldKeys = computed(() => unpinnedFieldKeysBySection.value.system)

function updateResource(data) {
  return props.updateApi({ id: props.resource.id, ...data })
}

function openCustomFieldsModal() {
  customFieldsSearch.value = ''
  customFieldsModalOpen.value = true
}

// fieldValueDetails is echoed back whole so the server keeps the untouched fields.
function submitCustomFields(data) {
  const current = props.resource.fieldValueDetails || {}
  const changed = Object.keys(data).filter((k) => !IsEqual(current[k], data[k]))
  return updateResource({ ...Pick(data, changed), fieldValueDetails: { ...current } }).then(
    (result) => {
      customFieldsModalOpen.value = false
      return result
    }
  )
}

const customFields = computed(
  () => formComputed[`${props.moduleName}Fields`]?.({ exclude: ['system', 'api'] }) ?? []
)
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

// `view` must match the backend DetailViewSectionType set for asset_movement.
const SECTIONS = computed(() => [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  { key: 'custom', view: 'custom_information', icon: 'lucide-tag', label: customInfoTitle },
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

const sectionHasContent = {
  key: () => keyFieldKeys.value.length || moreFieldKeys.value.length,
  custom: () => customFieldSplit.value.unpinnedCount > 0,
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

<style scoped>
/* Hover colour on an MIcon glyph; Tailwind text colours lose to the unlayered icon rule. */
.amv2-expand-icon {
  color: var(--neutral-regular);
}
.amv2-expand-icon:hover {
  color: var(--primary);
}
</style>
