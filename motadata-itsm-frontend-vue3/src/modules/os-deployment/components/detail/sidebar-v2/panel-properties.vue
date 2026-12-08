<template>
  <FlotoScrollView class="sidebar-v2-panel-scroll" suppress-x>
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
          <span class="sidebar-v2-panel-card-title">
            <MIcon :name="section.icon" size="md" class="sidebar-v2-panel-card-icon" />
            {{ section.label }}
          </span>
        </template>
        <FieldRow
          v-for="key in unpinnedFieldKeysBySection[section.key]"
          :key="key"
          :label="fieldLabel(key)"
        >
          <component :is="fieldComponent(key)" v-bind="fieldProps(key)" />
        </FieldRow>
      </MCollapsePanel>
    </MCollapse>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useOsDeploymentFields } from '@/modules/os-deployment/composables/useOsDeploymentFields'
import FieldRow from '@/components/detail-field-row/field-row.vue'

defineOptions({ name: 'OsDeploymentPanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  /** The deployment's OS image, fetched by the host. */
  image: { type: Object, default: () => ({}) },
  moduleName: { type: String, required: true },
})

const { t } = useI18n()

const searchQuery = ref('')
const openSections = ref(['key', 'system'])

// Admin detail pages carry no pin/unpin or customised layout, so nothing is ever pinned.
const { unpinnedFieldKeysBySection, fieldLabel, fieldComponent, fieldProps } =
  useOsDeploymentFields(props, { searchQuery, isPinned: () => false })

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

const visibleSections = computed(() =>
  SECTIONS.value.filter((s) => unpinnedFieldKeysBySection.value[s.key].length)
)
</script>
