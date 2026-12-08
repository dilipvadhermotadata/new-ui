<template>
  <div
    class="sidebar-v2-shell"
    :class="{ 'sidebar-v2-shell--resizing': isResizing }"
    :style="{ width: sidebarWidth + 'px' }"
  >
    <!-- Panel content area -->
    <div class="sidebar-v2-shell-panel">
      <div class="sidebar-v2-shell-panel-header">
        <span class="sidebar-v2-shell-panel-title">{{ activePanelConfig.label }}</span>
      </div>
      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="activePanel === 'properties'"
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          @update:model-value="emit('update:model-value', $event)"
        />
      </div>
    </div>

    <!-- Icon strip -->
    <div class="sidebar-v2-shell-icons">
      <MTooltip v-for="panel in panels" :key="panel.id" placement="left">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="sidebar-v2-shell-icon-btn"
            :class="{ active: activePanel === panel.id }"
            :aria-label="panel.label"
            :data-panel="panel.id"
            @click="emit('panel-change', panel.id)"
          >
            <MIcon :name="panel.icon" size="md" />
          </MButton>
        </template>
        {{ panel.label }}
      </MTooltip>
      <div class="sidebar-v2-shortcut-trigger mt-auto flex flex-col gap-2">
        <DetailTourTrigger />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelProperties from './panel-properties.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'RemoteDeploymentSidebarV2' })

// Only the properties panel exists here, so this shell takes none of the
// resourceId/updateApi/refresh plumbing patch's extra panels need.
const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 380 },
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'panel-change'])

const { t, tc } = useI18n()

// One panel: endpoint/patch/package scope already live in the tab strip, not
// here. Named after the record type ("Patch Deployment Properties"), as the
// prototype and every other v2 sidebar do, rather than a generic "Other Info".
const panels = computed(() => [
  {
    id: 'properties',
    icon: 'lucide-file-text',
    label: t('module_properties', { module: tc(props.moduleName) }),
  },
])

const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)
</script>
