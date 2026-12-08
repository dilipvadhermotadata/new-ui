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
          v-if="shownPanel === 'properties'"
          :resource="resource"
          :disabled="disabled"
          :allowed-system-fields="allowedSystemFields"
          :single-field-rules-state-fn="singleFieldRulesStateFn"
          @update:model-value="emit('update:modelValue', $event)"
        />
        <PanelActivity
          v-else-if="shownPanel === 'activity'"
          :resource="resource"
          :resource-id="resourceId"
          :disabled="disabled"
          @update:model-value="emit('update:modelValue', $event)"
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
            :class="{ active: shownPanel === panel.id }"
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
import PanelActivity from './panel-activity.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'MyTaskSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  disabled: { type: Boolean, default: false },
  isPortal: { type: Boolean, default: false },
  allowedSystemFields: { type: Array, default: () => [] },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 380 },
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'panel-change'])

const { t, tc } = useI18n()

// Requesters get the properties panel only, as on ticket's portal sidebar.
const panels = computed(() =>
  [
    {
      id: 'properties',
      icon: 'lucide-file-text',
      label: t('module_properties', { module: tc('task') }),
    },
    { id: 'activity', icon: 'lucide-activity', label: t('activity_and_resources') },
  ].filter((p) => !props.isPortal || p.id === 'properties')
)

const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)
const shownPanel = computed(() => activePanelConfig.value.id)
</script>
