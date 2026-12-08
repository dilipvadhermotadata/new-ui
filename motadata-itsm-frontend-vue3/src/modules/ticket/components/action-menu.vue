<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      ref="dropdownMenu"
      @show="handleActionMenuShow"
      @openChange="handleDropdownVisibleChange"
      :open="dropdownOpen"
    >
      <template #trigger>
        <MButton
          id="action-btn"
          variant="neutral-lighter"
          class="!p-0 flex!"
          :aria-label="t('more_actions')"
        >
          <MIcon name="lucide-more-vertical" class="text-light" size="xl" />
        </MButton>
      </template>

      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <div v-if="hasActionsGroup" class="action-menu-group">{{ t('actions') }}</div>

          <MMenuItem
            v-if="showAskForApproval"
            id="ask-for-approval"
            @click="handleMenuClick(openApprovalDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="my-approval" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('ask_for_approval') }}</span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="showRequestSignature"
            id="request-signature"
            @click="handleMenuClick(openRequestSignatureDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="file-signature" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('request_signature') }}</span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="showSplitRequest"
            id="split-request"
            @click="handleMenuClick(openSplitRequestDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="split" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('split_request') }}</span>
            </div>
          </MMenuItem>

          <div v-if="showCollaborationSeparator" class="action-menu-separator" />
          <div v-if="hasCollaborationGroup" class="action-menu-group">
            {{ t('collaboration') }}
          </div>

          <MMenuItem v-if="showMarkAsSpam" id="mark-as-spam">
            <MarkAsSpam
              :module-name="moduleName"
              bind-shortcut
              :handle-spam-requests="handleSpamRequest"
              @trigger="hide"
            />
          </MMenuItem>

          <MMenuItem
            v-if="showAddWatcher"
            id="add-watcher"
            @click="handleMenuClick(openAddWatcherDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="user-plus" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('add_watcher') }}</span>
            </div>
          </MMenuItem>

          <MMenuItem v-if="showWatch" id="watch">
            <Watch
              :is-watching="isUserWatching"
              :module-name="moduleName"
              bind-shortcut
              @watch="handleWatch"
              @unwatch="handleUnwatch"
              @done="hide"
            />
          </MMenuItem>

          <MMenuItem v-if="showSendFeedback" id="ask-for-feedback">
            <SendFeedback :resource-id="ticket.id" @trigger="hide" />
          </MMenuItem>

          <div v-if="showWorkflowSeparator" class="action-menu-separator" />
          <div v-if="hasWorkflowGroup" class="action-menu-group">{{ t('workflow') }}</div>

          <MMenuItem v-if="showScenario" id="scenario" @click="handleMenuClick(openScenarioDrawer)">
            <div id="action-menu-child">
              <MIcon name="sync" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ tc('scenario') }}</span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="isRequestModule"
            id="status-transition"
            @click="handleMenuClick(openStatusTransitionDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="exchange" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('status_transition') }}</span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="isRequestModule"
            id="assignment-transition"
            @click="handleMenuClick(openAssignmentTransitionDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="transition" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('assignment_transition') }}</span>
            </div>
          </MMenuItem>

          <div v-if="showRecordSeparator" class="action-menu-separator" />
          <div v-if="hasRecordGroup" class="action-menu-group">{{ t('record') }}</div>

          <MMenuItem
            v-if="showConversion"
            id="converion-action"
            @click="handleMenuClick(openConversionDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="merge" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ tc('convert_to') }}
                {{ ticket.serviceCatalogId ? tc('incident') : tc('service_request') }}
              </span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="showChangeService"
            id="change-service-action"
            @click="handleMenuClick(openChangeServiceDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="exchange" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ tc('change_service') }}
              </span>
            </div>
          </MMenuItem>

          <MMenuItem id="archive">
            <Archive
              :resource-id="ticket.id"
              :module-name="moduleName"
              bind-shortcut
              @trigger="hide"
              @done="handleArchive"
            />
          </MMenuItem>

          <MMenuItem id="print">
            <Print
              :resource-id="ticket.id"
              :resource="ticket"
              :service-catalog-id="ticket.serviceCatalogId"
              :module-name="moduleName"
              @trigger="hide"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>

  <!-- drawers/components (unchanged) -->
  <Scenario
    :show="showScenarioDrawer"
    :title="`${ticket.name}: ${ticket.subject}`"
    :module-name="moduleName"
    :resource-id="ticket.id"
    @update:show="showScenarioDrawer = $event"
    @done="showScenarioDrawer = false"
  />

  <TransitionDrawer
    :show="showStatusTransitionDrawer"
    :resource="ticket"
    :module-name="moduleName"
    type="status"
    @update:show="showStatusTransitionDrawer = $event"
  />

  <TransitionDrawer
    :show="showAssignmentTransitionDrawer"
    :resource="ticket"
    :module-name="moduleName"
    type="assignment"
    @update:show="showAssignmentTransitionDrawer = $event"
  />

  <AddWatcher
    :show="showAddWatcherDrawer"
    :resource-id="ticket.id"
    :module-name="moduleName"
    @update:show="showAddWatcherDrawer = $event"
    @saved="handleWatcherSaved"
  />

  <SplitRequestAction
    :show="showSplitRequestDrawer"
    :module-name="moduleName"
    :resource="ticket"
    @update:show="showSplitRequestDrawer = $event"
  />

  <ConversionDrawer
    :show="showConversionDrawer"
    :module-name="moduleName"
    :resource="ticket"
    @update:show="showConversionDrawer = $event"
    @refresh="emit('refresh')"
  />

  <ConversionDrawer
    :show="showChangeServiceDrawer"
    :module-name="moduleName"
    :resource="ticket"
    is-change-service
    @update:show="showChangeServiceDrawer = $event"
    @refresh="emit('refresh')"
  />

  <ApprovalAction
    :show="showApprovalDrawer"
    :module-name="moduleName"
    :parent-id="ticket.id"
    :resource-name="ticket.name"
    :service-catalog-id="ticket.serviceCatalogId"
    @update:show="showApprovalDrawer = $event"
    @done="handleApprovalDone"
  />

  <RequestSignaturePreview
    :show="showRequestSignatureDrawer"
    :module-name="requestSignatureModuleName"
    :resource-id="ticket.id"
    :resource-name="ticket.name"
    :service-catalog-id="ticket.serviceCatalogId"
    @update:show="showRequestSignatureDrawer = $event"
    @signature-sent="emit('signature-sent')"
  />
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import api from '@/api'
import Bus from '@/utils/emitter'
import ApprovalAction from '@/components/approval/approval-action.vue'
import RequestSignaturePreview from './action-menu-items/request-signature-preview.vue'
import MarkAsSpam from './action-menu-items/mark-as-spam.vue'
import AddWatcher from './action-menu-items/add-watcher.vue'
import Watch from './action-menu-items/watch.vue'
import SendFeedback from './action-menu-items/send-feedback.vue'
import Scenario from './action-menu-items/scenario.vue'
import Print from './action-menu-items/print.vue'
import Archive from './action-menu-items/archive.vue'
import SplitRequestAction from './action-menu-items/split-request-action.vue'
import TransitionDrawer from '@components/transition/transition-drawer.vue'
import ConversionDrawer from './action-menu-items/conversion/conversion.vue'
import { updateWatcherApi } from '../ticket-api'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference'

defineOptions({ name: 'ActionMenu' })

const props = defineProps({
  moduleName: { type: String, required: true },
  changeStage: { type: String, default: undefined },
  ticket: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  isTicketClosed: { type: Boolean, default: false },
  isTicketResolve: { type: Boolean, default: false },
  updateWatcher: { type: Function, required: true },
  watcherData: { type: Object, default: () => ({}) },
})

const emit = defineEmits([
  'approval-changed',
  'signature-sent',
  'update',
  'refresh',
  'archive',
  'watch-changed',
])

const allowSendFeedbackManually = ref(true)
const watcher = ref({ ...props.watcherData })

watch(
  () => props.watcherData,
  (val) => {
    watcher.value = val ? { ...val } : {}
  },
  { deep: true }
)
const dropdownMenu = ref(null)
const actionMenuWrapper = ref(null)
const menuContainerRef = ref(null)
const dropdownOpen = ref(false)

const authComputed = useAuthComputed()
const { availableModules } = useLicenseComputed()
const { t, tc } = useI18n()
const { myAllowedModules } = usePreferenceComputed()
const user = computed(() => authComputed.user.value)

const hasRequestModule = computed(() => {
  const modules = availableModules.value || []
  return modules.includes(constants.REQUEST)
})
const hasServiceCatalogModule = computed(() => {
  const modules = availableModules.value || []
  return modules.includes(constants.SERVICE_CATALOG)
})
const isUserWatching = computed(() =>
  watcher.value?.technicians?.includes(authComputed.user.value.id)
)
const requestSignatureModuleName = computed(() =>
  props.moduleName === constants.REQUEST && props.ticket?.serviceCatalogId
    ? constants.SERVICE_CATALOG
    : props.moduleName
)

const hasCreateApprovalPermission = computed(() =>
  myAllowedModules.value.includes(`${props.moduleName}.create.approval`)
)

const canRequestSignature = computed(
  () =>
    !props.ticket.spam &&
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.request`)
)
const allowAskForApproval = computed(() => {
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    return props.changeStage === 'approval' && !props.disabled
  }
  return !props.disabled
})

// Each item's condition is lifted to a named flag so headings can be driven off
// them — a permission-trimmed menu would otherwise show empty group labels.
const isRequestModule = computed(() => props.moduleName === constants.REQUEST)

const showAskForApproval = computed(
  () => !props.disabled && allowAskForApproval.value && hasCreateApprovalPermission.value
)
const showRequestSignature = computed(() => !props.disabled && canRequestSignature.value)
const showSplitRequest = computed(() => !props.disabled && isRequestModule.value)

const showMarkAsSpam = computed(
  () => !props.ticket.spam && !props.disabled && isRequestModule.value
)
const showAddWatcher = computed(() => !props.disabled && isRequestModule.value)
const showWatch = computed(() => !props.disabled && isRequestModule.value)
const showSendFeedback = computed(() => allowSendFeedbackManually.value && isRequestModule.value)

const showScenario = computed(() => !props.disabled && isRequestModule.value)

const showConversion = computed(
  () =>
    !props.isTicketClosed &&
    !props.isTicketResolve &&
    isRequestModule.value &&
    hasRequestModule.value &&
    hasServiceCatalogModule.value
)
const showChangeService = computed(
  () =>
    !props.isTicketClosed &&
    !props.isTicketResolve &&
    isRequestModule.value &&
    Boolean(props.ticket.serviceCatalogId) &&
    hasServiceCatalogModule.value
)

const hasActionsGroup = computed(
  () => showAskForApproval.value || showRequestSignature.value || showSplitRequest.value
)
const hasCollaborationGroup = computed(
  () => showMarkAsSpam.value || showAddWatcher.value || showWatch.value || showSendFeedback.value
)
// Status/assignment transition are request-only with no further gating, so the
// group reduces to the module check.
const hasWorkflowGroup = computed(() => isRequestModule.value)
// Archive and print are unconditional, so this group always has content.
const hasRecordGroup = computed(() => true)

// Each separator asks whether anything precedes it, rather than assuming the
// group above rendered — no stray rule at the top of a trimmed menu.
const showCollaborationSeparator = computed(
  () => hasCollaborationGroup.value && hasActionsGroup.value
)
const showWorkflowSeparator = computed(
  () => hasWorkflowGroup.value && (hasActionsGroup.value || hasCollaborationGroup.value)
)
const showRecordSeparator = computed(
  () =>
    hasRecordGroup.value &&
    (hasActionsGroup.value || hasCollaborationGroup.value || hasWorkflowGroup.value)
)

const showScenarioDrawer = ref(false)
const showStatusTransitionDrawer = ref(false)
const showAssignmentTransitionDrawer = ref(false)
const showAddWatcherDrawer = ref(false)
const showSplitRequestDrawer = ref(false)
const showConversionDrawer = ref(false)
const showChangeServiceDrawer = ref(false)
const showApprovalDrawer = ref(false)
const showRequestSignatureDrawer = ref(false)

// ✅ universal menu click handler
const handleMenuClick = (fn) => {
  hide()
  fn?.()
}

const openScenarioDrawer = () => {
  showScenarioDrawer.value = true
}
const openStatusTransitionDrawer = () => {
  showStatusTransitionDrawer.value = true
}
const openAssignmentTransitionDrawer = () => {
  showAssignmentTransitionDrawer.value = true
}
const openAddWatcherDrawer = () => {
  showAddWatcherDrawer.value = true
}
const openSplitRequestDrawer = () => {
  showSplitRequestDrawer.value = true
}
const openConversionDrawer = () => {
  showConversionDrawer.value = true
}
const openChangeServiceDrawer = () => {
  showChangeServiceDrawer.value = true
}
const openApprovalDrawer = () => {
  showApprovalDrawer.value = true
}
const openRequestSignatureDrawer = () => {
  showRequestSignatureDrawer.value = true
}

const handleUpdateWatcher = async (data) => {
  const updatedWatcher = await updateWatcherApi(props.moduleName, {
    ...data,
    id: props.ticket.id,
  })
  watcher.value = updatedWatcher
  emit('watch-changed', updatedWatcher)
  return updatedWatcher
}

// Keep the local watcher in sync, otherwise a subsequent watch/unwatch toggle
// would PATCH a stale list and drop the just-added watchers.
const handleWatcherSaved = (savedWatcher) => {
  watcher.value = savedWatcher
  emit('watch-changed', savedWatcher)
}

const handleWatch = () => {
  hide()
  handleUpdateWatcher({
    ...watcher.value,
    technicians: [...(watcher.value?.technicians || []), user.value?.id],
  })
}

const handleUnwatch = () => {
  hide()
  handleUpdateWatcher({
    ...watcher.value,
    technicians: (watcher.value?.technicians || []).filter((e) => e !== user.value?.id),
  })
}

const hide = () => {
  dropdownOpen.value = false
}
const handleArchive = () => {
  emit('archive')
}
const handleSpamRequest = async () => {
  emit('update', { spam: true })
}
const handleApprovalDone = () => {
  showApprovalDrawer.value = false
  emit('approval-changed')
}
const handleActionMenuShow = () => {
  actionMenuWrapper.value?.updateMenuItems(menuContainerRef.value)
}
const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

onMounted(() => {
  if (props.moduleName === constants.REQUEST) {
    api.get('/feedbacksetting').then((data) => {
      allowSendFeedbackManually.value = data.sendManually
    })
  }

  // mitt passes single object payload — extract 'command' to determine which
  // shortcut triggered the dropdown (scenario, mark-spam, watch, etc.)
  const dropdownOpenHandler = (payload) => {
    const nextCommand = payload?.command
    if (
      ['scenario', 'mark-spam', 'watch'].includes(nextCommand) &&
      props.moduleName !== constants.REQUEST
    ) {
      return
    }
    if (nextCommand === 'watch' && isUserWatching.value) {
      return
    }
    dropdownOpen.value = true
  }

  // In Vue 2, the scenario component itself listened for 'scenario' event.
  // In Vue 3, it was refactored to be parent-controlled via show prop,
  // so we handle the shortcut here and close the dropdown before opening the drawer.
  const scenarioShortcutHandler = () => {
    // Registered on the always-mounted parent, so the guard must be repeated
    // here — dropdownOpenHandler's only decides whether the menu opens.
    if (props.moduleName !== constants.REQUEST) return
    dropdownOpen.value = false
    openScenarioDrawer()
  }

  Bus.on('dropdown-open', dropdownOpenHandler)
  Bus.on('scenario', scenarioShortcutHandler)
  onUnmounted(() => {
    Bus.off('dropdown-open', dropdownOpenHandler)
    Bus.off('scenario', scenarioShortcutHandler)
  })
})
</script>
