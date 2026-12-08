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
              class="!border-transparent !bg-[var(--primary)]"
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
          @update:model-value="emit('update:modelValue', $event)"
        />
        <!-- Never disabled: the legacy Notifications tab was alwaysEditable. -->
        <PanelNotifications
          v-else-if="effectivePanel === 'notifications'"
          ref="notificationsPanelRef"
          :resource="resource"
          :resource-id="resource.id"
          :module-name="moduleName"
          :watcher="watcher"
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
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelNotifications from '@/components/email-notification/panel-notifications.vue'
import PanelProperties from './panel-properties.vue'

defineOptions({ name: 'UserSurveySidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 440 },
  isResizing: { type: Boolean, default: false },
  /** Default recipients for a new email (the assignee). */
  watcher: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'panel-change'])

const { t, tc } = useI18n()

const notificationsPanelRef = ref(null)

// The "+" stands down while the list is empty — its empty state already offers Send Email.
const headerAdd = computed(() => {
  if (props.activePanel === 'notifications' && notificationsPanelRef.value?.isEmpty === false) {
    return { label: t('send_email'), onClick: () => notificationsPanelRef.value?.openCompose?.() }
  }
  return null
})

// Notifications sit on the rail as on ticket; surveys have no notes or attachments.
const PANELS = computed(() => [
  {
    id: 'properties',
    icon: 'file-text',
    label: t('module_properties', { module: tc(props.moduleName) }),
  },
  { id: 'notifications', icon: 'lucide-mail', label: tc('notification', 2) },
])

const activePanelConfig = computed(
  () => PANELS.value.find((p) => p.id === props.activePanel) || PANELS.value[0]
)

// An unknown persisted id falls back to properties rather than an empty sidebar.
const effectivePanel = computed(() => activePanelConfig.value.id)
</script>
