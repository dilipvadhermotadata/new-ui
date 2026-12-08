<template>
  <div
    class="sidebar-v2-shell"
    :class="{ 'sidebar-v2-shell--resizing': isResizing }"
    :style="{ width: sidebarWidth + 'px' }"
  >
    <div class="sidebar-v2-shell-panel">
      <div class="sidebar-v2-shell-panel-header">
        <span class="sidebar-v2-shell-panel-title">{{ activePanelConfig.label }}</span>
        <MTooltip v-if="effectivePanel === 'notes' && !disabled" placement="top">
          <template #trigger>
            <MButton
              variant="default"
              shape="circle"
              :shadow="false"
              class="!border-transparent !bg-[var(--primary)]"
              :aria-label="t('add')"
              @click="notesPanelRef?.openCreateForm()"
            >
              <MIcon name="lucide-plus" class="text-inverse" size="md" />
            </MButton>
          </template>
          {{ t('add') }}
        </MTooltip>
      </div>

      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="effectivePanel === 'properties'"
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          :is-approval="isApproval"
          :approval="approval"
          :update-api="updateApi"
          :hidden-fields="hiddenFields"
          :is-required-fn="isRequiredFn"
          :single-field-rules-state-fn="singleFieldRulesStateFn"
          @identifiedAsProblem="emit('identifiedAsProblem')"
          @edit-property-tab="emit('edit-property-tab')"
          @edit="emit('edit')"
        />
        <PanelNotes
          v-else-if="effectivePanel === 'notes'"
          ref="notesPanelRef"
          :resource-id="resource.id"
          :module-name="moduleName"
          :disabled="disabled"
        />
        <PanelAttachments
          v-else-if="effectivePanel === 'attachments'"
          :resource="resource"
          :disabled="disabled"
          :update-api="updateApi"
        />
      </div>
    </div>

    <!-- Icon strip (rightmost) -->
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

      <div v-if="!isApproval" class="sidebar-v2-shortcut-trigger mt-auto flex flex-col gap-2">
        <DetailTourTrigger />
        <KeyboardShortcutHelper scoped-help button-class="sidebar-v2-shell-icon-btn" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PanelProperties from './panel-properties.vue'
import PanelNotes from '@components/notes/panel-notes.vue'
import PanelAttachments from '@/components/attachments/panel-attachments.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'
import KeyboardShortcutHelper from '@/components/layout/keyboard-shortcut-helper.vue'
import constants from '@/constants'

defineOptions({ name: 'AssetSidebarV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  /** Approval screen: `{ panels }` this approver may see; unset = everything. */
  access: { type: Object, default: undefined },
  updateApi: { type: Function, required: true },
  hiddenFields: { type: Array, default: () => [] },
  isRequiredFn: { type: Function, default: () => false },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 444 },
  // Suspends the width transition below while a manual drag is in progress
  // (see useDetailLayout.js) — that width is already driven 1:1 by mousemove.
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['panel-change', 'identifiedAsProblem', 'edit-property-tab', 'edit'])

const { t, tc } = useI18n()

const notesPanelRef = ref(null)

const isCmdb = computed(() => props.moduleName === constants.CMDB)

// Icons picked from the set actually registered in src/assets/icons/*.js — the
// same ones the ticket sidebar rail draws from, so both details read alike.
const PANELS = computed(() =>
  [
    {
      id: 'properties',
      icon: 'file-text',
      label: isCmdb.value ? t('ci_properties') : t('asset_properties'),
    },
    // 'sticky-note' is NOT registered in src/assets/icons/*.js and would render
    // blank — 'conversation-note' is what get-icon.js already maps notes to.
    { id: 'notes', icon: 'sticky-note', label: tc('note', 2) },
    { id: 'attachments', icon: 'paperclip', label: tc('attachment', 2) },
  ].filter((p) => !props.access || props.access.panels.includes(p.id))
)

const activePanelConfig = computed(
  () => PANELS.value.find((p) => p.id === props.activePanel) || PANELS.value[0]
)

// The chosen panel is remembered across assets, so one picked on a hardware
// asset can be missing here — fall back rather than render an empty sidebar.
const effectivePanel = computed(() => activePanelConfig.value.id)
</script>
