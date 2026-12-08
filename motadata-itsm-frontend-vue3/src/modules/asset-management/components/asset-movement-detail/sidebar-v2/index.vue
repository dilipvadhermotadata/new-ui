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
          :is-draft="isDraft"
          :is-transfer-received="isTransferReceived"
          :is-approval="isApproval"
          :status-editable="statusEditable"
          @update:model-value="emit('update:modelValue', $event)"
        />
        <PanelNotes
          v-else-if="effectivePanel === 'notes'"
          ref="notesPanelRef"
          :resource-id="resource.id"
          :module-name="moduleName"
          :disabled="notesDisabled"
        />
        <PanelAttachments
          v-else-if="effectivePanel === 'attachments'"
          :resource="resource"
          :disabled="attachmentsDisabled"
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
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelProperties from './panel-properties.vue'
import PanelNotes from '@components/notes/panel-notes.vue'
import PanelAttachments from '@/components/attachments/panel-attachments.vue'

defineOptions({ name: 'AssetMovementSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 440 },
  isResizing: { type: Boolean, default: false },
  isDraft: { type: Boolean, default: false },
  isTransferReceived: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  statusEditable: { type: Boolean, default: false },
  /** Attachments follow the edit link's gate (draft, or a referred-back transfer). */
  attachmentsDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'panel-change', 'refresh'])

const { t, tc } = useI18n()

const notesPanelRef = ref(null)

// Notes stay open on completed/cancelled movements, as the legacy Notes tab
// (`alwaysEditable`) did; only the approval screen shows them read-only.
const notesDisabled = computed(() => props.isApproval)

const headerAdd = computed(() => {
  if (props.activePanel === 'notes' && !notesDisabled.value) {
    return { label: t('add'), onClick: () => notesPanelRef.value?.openCreateForm() }
  }
  return null
})

const PANELS = computed(() => [
  {
    id: 'properties',
    icon: 'file-text',
    label: t('module_properties', { module: tc(props.moduleName) }),
  },
  { id: 'notes', icon: 'sticky-note', label: tc('note', 2) },
  { id: 'attachments', icon: 'paperclip', label: tc('attachment', 2) },
])

const activePanelConfig = computed(
  () => PANELS.value.find((p) => p.id === props.activePanel) || PANELS.value[0]
)

// An unknown persisted id falls back to properties rather than an empty sidebar.
const effectivePanel = computed(() => activePanelConfig.value.id)
</script>
