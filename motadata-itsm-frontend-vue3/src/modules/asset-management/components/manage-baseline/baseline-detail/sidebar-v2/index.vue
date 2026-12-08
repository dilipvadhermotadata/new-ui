<template>
  <div
    class="sidebar-v2-shell"
    :class="{ 'sidebar-v2-shell--resizing': isResizing }"
    :style="{ width: sidebarWidth + 'px' }"
  >
    <div class="sidebar-v2-shell-panel">
      <div class="sidebar-v2-shell-panel-header">
        <span class="sidebar-v2-shell-panel-title">{{ activePanelConfig.label }}</span>
      </div>
      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="effectivePanel === 'properties'"
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          :update-api="updateApi"
        />
      </div>
    </div>

    <div class="sidebar-v2-shell-icons">
      <MTooltip v-for="panel in PANELS" :key="panel.id" placement="left">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="sidebar-v2-shell-icon-btn"
            :class="{ active: effectivePanel === panel.id }"
            :aria-label="panel.label"
            :data-panel="panel.id"
            @click="emit('panel-change', panel.id)"
          >
            <MIcon :name="panel.icon" size="md" />
          </MButton>
        </template>
        {{ panel.label }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelProperties from './panel-properties.vue'

defineOptions({ name: 'BaselineSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 440 },
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['panel-change'])

const { t, tc } = useI18n()

// The legacy page had no notes or attachments, so properties is the only panel.
const PANELS = computed(() => [
  {
    id: 'properties',
    icon: 'file-text',
    label: t('module_properties', { module: tc(props.moduleName) }),
  },
])

const activePanelConfig = computed(
  () => PANELS.value.find((p) => p.id === props.activePanel) || PANELS.value[0]
)

// An unknown persisted id falls back to properties rather than an empty sidebar.
const effectivePanel = computed(() => activePanelConfig.value.id)
</script>
