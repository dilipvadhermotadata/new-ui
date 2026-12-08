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
        <MTooltip v-if="showNotificationsAdd" placement="bottom">
          <template #trigger>
            <!-- Same "+" add control the Work Tracker and Attachments cards use
                 (panel-activity.vue) — variant="default" with an explicit fill,
                 not variant="primary" or transparent. -->
            <MButton
              variant="default"
              shape="circle"
              :shadow="false"
              class="shrink-0 !border-transparent !bg-[var(--primary)]"
              :aria-label="t('send_email')"
              @click="notificationsPanelRef?.openCompose?.()"
            >
              <MIcon name="lucide-plus" class="text-inverse" size="md" />
            </MButton>
          </template>
          {{ t('send_email') }}
        </MTooltip>
      </div>

      <div class="sidebar-v2-shell-panel-body">
        <PanelProperties
          v-if="shownPanel === 'properties'"
          :model-value="modelValue"
          :module-name="moduleName"
          :disabled="disabled"
          :allowed-fields="allowedFields"
          :hidden-fields="hiddenFields"
          :is-required-fn="isRequiredFn"
          :change-stage="changeStage"
          :is-ticket-closed="isTicketClosed"
          :is-ticket-resolve="isTicketResolve"
          :resource="resource"
          :single-field-rules-state-fn="singleFieldRulesStateFn"
          :is-form-rules-available="isFormRulesAvailable"
          :is-allowed-to-edit-due-by="isAllowedToEditDueBy"
          :show-sla-history="!access || access.slaHistory"
          @update:model-value="emit('update:modelValue', $event)"
          @edit="emit('edit')"
        />
        <PanelActivity
          v-else-if="shownPanel === 'activity'"
          :resource="resource"
          :resource-id="resourceId"
          :module-name="moduleName"
          :disabled="disabled"
          :worklog-disabled="worklogDisabled"
          :attachments-hidden="hiddenFields.includes('fileAttachments')"
          :attachments-disabled="attachmentsDisabled"
          :custom-rules="customRules"
          @update:model-value="emit('update:modelValue', $event)"
        />
        <PanelAi
          v-else-if="shownPanel === 'ai'"
          :resource="resource"
          :resource-id="resourceId"
          :module-name="moduleName"
          :disabled="disabled"
          :is-similarity-enabled="isSimilarityEnabled"
          @relation-added="emit('relation-added', $event)"
        />
        <PanelNotifications
          v-else-if="shownPanel === 'notifications'"
          ref="notificationsPanelRef"
          :resource="resource"
          :resource-id="resourceId"
          :module-name="moduleName"
          :disabled="notificationsDisabled"
        />
      </div>
    </div>

    <!-- Icon strip (rightmost) -->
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

      <div v-if="!inApproval" class="sidebar-v2-shortcut-trigger mt-auto flex flex-col gap-2">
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
import PanelActivity from './panel-activity.vue'
import PanelAi from './panel-ai.vue'
import PanelNotifications from '@/components/email-notification/panel-notifications.vue'
import DetailTourTrigger from '@/components/detail-tour-trigger.vue'
import KeyboardShortcutHelper from '@/components/layout/keyboard-shortcut-helper.vue'
import { useIsApprovalDetailHost } from '@/composables/useApprovalDetailHost'

defineOptions({
  name: 'SidebarV2',
})

// No shortcuts are registered for a record under approval, so there is nothing to list.
const inApproval = useIsApprovalDetailHost()

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  resource: { type: Object, required: true },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  // Portal (requester) mode: read-only Properties panel only, no work tracker, AI
  // suggestions, notifications or chat bar. Field access flows through the props below.
  isPortal: { type: Boolean, default: false },
  // Which rail panels a requester gets; change exposes work log + notifications.
  portalPanels: { type: Array, default: () => ['properties'] },
  // Approval screen: `{ panels, slaHistory }` this approver may see; unset = everything.
  access: { type: Object, default: undefined },
  /** Custom rules — currently `allowedWorklogAccess`, read by WorkLogContainer. */
  customRules: { type: Object, default: () => ({}) },
  allowedFields: { type: Array, default: undefined },
  hiddenFields: { type: Array, default: () => [] },
  isRequiredFn: { type: Function, default: () => false },
  changeStage: { type: String, default: undefined },
  isTicketClosed: { type: Boolean, default: false },
  isTicketResolve: { type: Boolean, default: false },
  singleFieldRulesStateFn: { type: Function, default: (e) => ({}) },
  isFormRulesAvailable: { type: Boolean, default: false },
  isAllowedToEditDueBy: { type: Boolean, default: true },
  isSimilarityEnabled: { type: Boolean, default: false },
  activePanel: { type: String, default: 'properties' },
  sidebarWidth: { type: Number, default: 380 },
  // Suspends the width transition below while a manual drag is in progress — the
  // transition is only there for the container-query collapse to the icon rail.
  isResizing: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'panel-change', 'relation-added', 'edit'])

const { t, tc } = useI18n()

const notificationsPanelRef = ref(null)

// Work Log and Notifications moved out of the tab bar into this rail, so the
// tab-level form-rule Disable (work_log / email_notification) is applied here.
// Both were `alwaysEditable` tabs, which took their disabled state from the
// form rule ALONE — never from `disabled` (isTicketClosed || isChangeDisabled).
// Folding it in here blocked worklogs on closed tickets and on a Change parked
// in the approval/review stage, where the stage map lists 'field_update'.
const ruleDisabled = (key) => !!(props.disabled || props.singleFieldRulesStateFn(key)?.disable)
const worklogDisabled = computed(() => !!props.singleFieldRulesStateFn('work_log')?.disable)
const notificationsDisabled = computed(
  () => !!props.singleFieldRulesStateFn('email_notification')?.disable
)
// A ticket field, not a relocated tab — it stays gated on `disabled` too.
const attachmentsDisabled = computed(() => ruleDisabled('fileAttachments'))

// One action at a time: with no notifications yet, the panel's empty state
// already offers "Send Email", so the header "+" stands down rather than
// doubling it up.
const showNotificationsAdd = computed(
  () =>
    shownPanel.value === 'notifications' &&
    !notificationsDisabled.value &&
    notificationsPanelRef.value?.isEmpty === false
)

// `lucide-*` icons come from the prototype's Icon Library: the FontAwesome
// near-equivalents read as different glyphs (FA `waveform` is audio bars).
const allPanels = computed(() => [
  {
    id: 'properties',
    icon: 'lucide-file-text',
    // Titled after the module in view — Request / Problem / Change / Release —
    // not the generic "Ticket".
    label: t('module_properties', { module: tc(props.moduleName) }),
  },
  { id: 'activity', icon: 'lucide-activity', label: t('activity_and_resources') },
  { id: 'ai', icon: 'lucide-lightbulb', label: t('ai_suggestions') },
  { id: 'notifications', icon: 'lucide-mail', label: tc('notification', 2) },
])

// Requesters default to the read-only Properties panel; the rest is technician
// tooling unless the page opts a panel in through `portalPanels`.
const panels = computed(() => {
  if (props.access) {
    return allPanels.value.filter((p) => props.access.panels.includes(p.id))
  }
  return props.isPortal
    ? allPanels.value.filter((p) => props.portalPanels.includes(p.id))
    : allPanels.value
})

const activePanelConfig = computed(
  () => panels.value.find((p) => p.id === props.activePanel) || panels.value[0]
)
// The remembered panel may be one this viewer cannot see.
const shownPanel = computed(() => activePanelConfig.value.id)
</script>
