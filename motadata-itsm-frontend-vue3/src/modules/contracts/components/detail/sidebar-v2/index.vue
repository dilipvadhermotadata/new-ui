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
          :update-api="updateApi"
          @update:model-value="emit('update:modelValue', $event)"
          @edit="emit('edit')"
        />
        <PanelAttachments
          v-else-if="effectivePanel === 'attachments'"
          :resource="resource"
          :disabled="disabled"
          :update-api="updateApi"
        />
        <PanelNotifications
          v-else-if="effectivePanel === 'notifications'"
          ref="notificationsPanelRef"
          :resource="resource"
          :resource-id="resource.id"
          :module-name="moduleName"
          :watcher="notificationWatcher"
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
import PanelAttachments from '@/components/attachments/panel-attachments.vue'
import PanelNotifications from '@/components/email-notification/panel-notifications.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'

defineOptions({ name: 'ContractSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 440 },
  isResizing: { type: Boolean, default: false },
  /** Default recipients/body for a new email, as the legacy Notifications tab pre-filled. */
  notificationWatcher: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'panel-change', 'refresh', 'edit'])

const { t, tc } = useI18n()

const notificationsPanelRef = ref(null)

// The header "+" stands down for notifications while the list is empty — that empty
// state already offers "Send Email", and two triggers for one action reads as clutter.
// Not gated on `disabled`: the legacy Notifications tab stayed editable on a
// cancelled contract, so email can still be sent from one.
const headerAdd = computed(() => {
  if (props.activePanel === 'notifications' && notificationsPanelRef.value?.isEmpty === false) {
    return { label: t('send_email'), onClick: () => notificationsPanelRef.value?.openCompose?.() }
  }
  return null
})

// Same rail purchase draws — attachments sat in the header edit drawer and
// notifications were a tab; the prototype keeps them both here.
const PANELS = computed(() => [
  { id: 'properties', icon: 'file-text', label: t('contract_properties') },
  { id: 'attachments', icon: 'paperclip', label: tc('attachment', 2) },
  { id: 'notifications', icon: 'lucide-mail', label: tc('notification', 2) },
])

const activePanelConfig = computed(
  () => PANELS.value.find((p) => p.id === props.activePanel) || PANELS.value[0]
)

// The chosen panel persists in the layout store; an unknown id falls back to
// properties rather than rendering an empty sidebar.
const effectivePanel = computed(() => activePanelConfig.value.id)
</script>
