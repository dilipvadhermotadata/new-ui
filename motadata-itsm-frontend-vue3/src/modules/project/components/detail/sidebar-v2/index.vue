<template>
  <div
    class="sidebar-v2-shell"
    :class="{ 'sidebar-v2-shell--resizing': isResizing }"
    :style="{ width: sidebarWidth + 'px' }"
  >
    <div class="sidebar-v2-shell-panel">
      <div class="sidebar-v2-shell-panel-header">
        <span class="sidebar-v2-shell-panel-title">{{ activePanelConfig.label }}</span>
        <MTooltip v-if="headerAdd" placement="top">
          <template #trigger>
            <MButton
              variant="default"
              shape="circle"
              :shadow="false"
              class="!border-transparent !bg-primary"
              :aria-label="headerAdd.label"
              @click="headerAdd.onClick()"
            >
              <MIcon name="lucide-plus" class="text-inverse" size="md" />
            </MButton>
          </template>
          {{ headerAdd.label }}
        </MTooltip>
      </div>
      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="effectivePanel === 'properties'"
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          :update-api="updateApi"
          :available-fields="availableFields"
          :disabled-fields="disabledFields"
          :is-portal="isPortal"
          @update:model-value="emit('update:modelValue', $event)"
          @edit="emit('edit')"
        />
        <PanelActivity
          v-else-if="effectivePanel === 'activity'"
          :resource="resource"
          :resource-id="resourceId"
          :module-name="moduleName"
          :disabled="disabled"
        />
        <PanelNotifications
          v-else-if="effectivePanel === 'notifications'"
          ref="notificationsPanelRef"
          :resource="resource"
          :resource-id="resourceId"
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
      <div class="sidebar-v2-shortcut-trigger mt-auto flex flex-col gap-2">
        <DetailTourTrigger />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelProperties from './panel-properties.vue'
import PanelActivity from './panel-activity.vue'
import PanelNotifications from '@/components/email-notification/panel-notifications.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'ProjectSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 440 },
  isResizing: { type: Boolean, default: false },
  availableFields: { type: Array, default: () => [] },
  disabledFields: { type: Array, default: () => [] },
  isPortal: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'panel-change', 'edit'])

const { t, tc } = useI18n()

const notificationsPanelRef = ref(null)

// Hidden while the list is empty (its empty state already offers Send Email); not gated
// on `disabled` since email can still be sent from a closed project.
const headerAdd = computed(() => {
  if (effectivePanel.value === 'notifications' && notificationsPanelRef.value?.isEmpty === false) {
    return { label: t('send_email'), onClick: () => notificationsPanelRef.value?.openCompose?.() }
  }
  return null
})

// Same rail ticket draws; the portal never had the Notifications tab.
const panels = computed(() => [
  { id: 'properties', icon: 'file-text', label: t('module_properties', { module: tc('project') }) },
  { id: 'activity', icon: 'lucide-activity', label: t('activity_and_resources') },
  ...(props.isPortal
    ? []
    : [{ id: 'notifications', icon: 'lucide-mail', label: tc('notification', 2) }]),
])

const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)

// The chosen panel persists in the layout store; an unknown id falls back to
// properties rather than rendering an empty sidebar.
const effectivePanel = computed(() => activePanelConfig.value.id)
</script>
