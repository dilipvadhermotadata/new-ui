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
        v-for="section in visibleSections"
        :key="section.key"
        :stable-key="section.key"
      >
        <template #header>
          <span class="sidebar-v2-panel-card-title min-w-0 flex-1">
            <MIcon :name="section.icon" size="md" class="sidebar-v2-panel-card-icon" />
            {{ section.label }}
          </span>
        </template>
        <FieldRow v-for="key in sectionFieldKeys(section.key)" :key="key" :label="fieldLabel(key)">
          <component :is="fieldComponent(key)" v-bind="fieldProps(key)" />
        </FieldRow>
      </MCollapsePanel>
    </MCollapse>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useBaselineFields } from '@/modules/asset-management/composables/useBaselineFields'
import FieldRow from '@/components/detail-field-row/field-row.vue'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'
import { fieldFilterOptions as buildFieldFilterOptions } from '@/composables/useFieldFilter'

defineOptions({ name: 'BaselinePanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})

const { t } = useI18n()

const searchQuery = ref('')
const fieldFilter = ref('all')
const openSections = ref(['key', 'system'])

const fieldFilterOptions = computed(() => buildFieldFilterOptions(t))

// MDropdown emits the whole option, not its key.
function handleFieldFilterChange(option) {
  fieldFilter.value = option?.key || 'all'
}

// Admin detail pages carry no pin/unpin or customised layout, so nothing is ever pinned.
const { unpinnedFieldKeysBySection, fieldLabel, fieldComponent, fieldProps } = useBaselineFields(
  props,
  { searchQuery, fieldFilter, isPinned: () => false }
)

const sectionFieldKeys = (key) => unpinnedFieldKeysBySection.value[key] || []

// Fixed order; no form, so no custom section.
const SECTIONS = computed(() => [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: t('key_information') },
  {
    key: 'system',
    view: 'system_information',
    icon: 'info-circle',
    label: t('system_information'),
  },
])

const visibleSections = computed(() => SECTIONS.value.filter((s) => sectionFieldKeys(s.key).length))
</script>
