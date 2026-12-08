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
          v-if="activePanelConfig.id === 'properties'"
          :resource="resource"
          :image="image"
          :module-name="moduleName"
        />
      </div>
    </div>

    <div class="sidebar-v2-shell-icons">
      <MTooltip v-for="panel in panels" :key="panel.id" placement="left">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="sidebar-v2-shell-icon-btn"
            :class="{ active: activePanelConfig.id === panel.id }"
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

defineOptions({ name: 'OsDeploymentSidebarV2' })

// The legacy sidebar was read-only ("Other Info"), so no update plumbing here.
const props = defineProps({
  resource: { type: Object, required: true },
  image: { type: Object, default: () => ({}) },
  moduleName: { type: String, required: true },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 444 },
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['panel-change'])

const { t, tc } = useI18n()

const panels = computed(() => [
  {
    id: 'properties',
    icon: 'lucide-file-text',
    label: t('module_properties', { module: tc('deployment') }),
  },
])

// An unknown persisted id falls back to properties rather than an empty sidebar.
const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)
</script>
