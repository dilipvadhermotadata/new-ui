<template>
  <FlotoContentLoader
    class="!h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading && !isApproval"
    skeleton="detail-v2"
    :skeleton-props="{
      description: true,
      body: 'conversation',
      statusButton: true,
      headerActions: 4,
    }"
  >
    <SuggestedFieldValuesProvider :resource-list="[ticket]" :module-name="moduleName">
      <!-- V2 Layout -->
      <TicketDetailV2
        v-if="ticket?.id"
        ref="ticketDetailRef"
        :resource="ticket"
        :module-name="moduleName"
        :update-api="update"
        :disabled="isTicketClosed || isChangeDisabled"
        :is-ticket-closed="isTicketClosed"
        :is-ticket-resolve="isTicketResolve"
        :change-stage="changeStage"
        :is-allowed-to-edit-due-by="allowToEditDueBy"
        :is-similarity-enabled="isSimilarityEnabled"
        :single-field-rules-state-fn="singleFieldRulesStateFn"
        :is-form-rules-available="isFormRulesAvailable"
        :hidden-fields="hiddenFields"
        :is-required-fn="isRequiredFn"
        :custom-rules="customRules"
        :allowed-tabs="
          visibleTabs.filter(
            (t) => !['sla_history', 'work_log', 'email_notification'].includes(t.id)
          )
        "
        :active-tab-key="activeTabKey"
        :tab-component="tabComponent"
        :tab-component-props="tabComponentProps"
        :tab-render-key="tabRenderKey"
        :relation-counts="relationCounts"
        :pending-approval-count="pendingApprovalCount"
        :sidebar-access="sidebarAccess"
        :is-portal="isPortalLogin"
        @update:active-tab-key="activeTabKey = $event"
        @refresh="refreshTicket"
        @refresh-page="refreshPage"
        @relation-added="handleRelationAddedFromHeader"
        @relation-removed="handleRelationRemoved"
        @update:total-count="handleTotalCountUpdate"
        @solution-added="handleSolutionAdded"
        @expansion-change="handleExpansionChange"
        @edit-request-info-tab="handleShowEditFormModal"
      >
        <template #before-title>
          <FlotoBackButton
            v-if="isPage"
            :to="backLink || getRoute('request')"
            class="text-neutral-light mx-2 mt-1"
          />
          <!-- In approval mode the default slot is my-approval's tab strip, rendered in #tabs. -->
          <span v-else-if="!isApproval"><slot /></span>
        </template>
        <template #title-append>
          <MTooltip v-if="!isTicketClosed">
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('edit')"
                @click="handleShowEditFormModal"
              >
                <MIcon name="lucide-square-pen" size="md" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <slot name="title-extra" />
        </template>
        <template #actions>
          <CurrentWatchingUsers :user-ids="parellelUsers" />
          <MTooltip v-if="isUserWatching">
            <template #trigger>
              <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                <MIcon name="lucide-eye" size="md" />
              </MButton>
            </template>
            {{ t('watching') }}
          </MTooltip>
          <SuggestedFieldsBtn
            v-if="moduleName === constants.REQUEST"
            :resource="ticket"
            :module-name="moduleName"
            @refresh="refreshTicket"
          />
          <slot
            name="actions"
            :is-ticket-closed="isTicketClosed"
            :handle-close-ticket="handleCloseTicket"
            :handle-reopen-ticket="handleReopenTicket"
          >
            <slot name="action-before" />
            <RequestRatingView
              v-if="!isPortalLogin && moduleName === constants.REQUEST && ticket.rating > 0"
              :value="ticket.rating"
            />
            <MTooltip>
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  @click="refreshTicket([activeTabKey], true)"
                >
                  <MIcon name="lucide-refresh-cw" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <!-- No dedicated View button: the panel IS the detail view.
                 Close / Reopen are NOT redundant with the header status picker,
                 though an earlier pass here assumed they were and dropped them.
                 Change/Release scope that picker to the current stage, so
                 "Close: Closed" is unreachable from Review, and once the record
                 is closed the picker is hidden — leaving no way to reopen at
                 all. Both also carry behaviour a raw status pick does not:
                 reopen returns to prevStatusId (or Planning: In Progress) and
                 goes through the note drawer when 'reopen' requires a note. -->
            <MButton
              v-if="isTicketClosed"
              id="reopen-btn"
              :aria-label="`${t('reopen_module', { module: tc(moduleName) })}`"
              @click="handleReopenTicket"
            >
              {{ t('reopen_module', { module: tc(moduleName) }) }}
            </MButton>
            <MButton
              v-else-if="!isClosedStatusHiddenFromFormRule"
              id="close-btn"
              :aria-label="`${t('close_module', { module: tc(moduleName) })}`"
              @click="handleCloseTicket"
            >
              {{ t('close_module', { module: tc(moduleName) }) }}
            </MButton>
            <!-- Wrapped, not bare: ActionMenu is a 10-root fragment — the "..."
                 trigger plus nine drawers/modals that render an empty root while
                 closed. Dropped straight into .detail-v2-header-actions (a flex
                 row with gap: 8px) each empty root still takes a slot and earns
                 a gap, trailing ~72px of blank space off the right of the
                 header. The wrapper makes the whole menu one flex item. -->
            <div class="flex items-center">
              <ActionMenu
                :ticket="ticket"
                :change-stage="changeStage"
                :module-name="moduleName"
                :disabled="isTicketClosed"
                :update-watcher="update"
                :watcher-data="watcherData"
                :is-ticket-closed="isTicketClosed"
                :is-ticket-resolve="isTicketResolve"
                @archive="handleArchiveTicket"
                @update="update"
                @refresh="refreshTicket"
                @approval-changed="refreshTicket(['approval'])"
                @signature-sent="handleSignatureSent"
                @watch-changed="handleWatchChanged"
              />
            </div>
            <slot name="action-after" />
          </slot>
        </template>
        <!-- my-approval renders its own approval-scoped tab strip through the
             default slot; without one, the shell keeps its built-in tabs. -->
        <template v-if="isApproval && $slots.default" #tabs="tabsSlot">
          <slot :ticket="ticket" v-bind="tabsSlot" />
        </template>
      </TicketDetailV2>
    </SuggestedFieldValuesProvider>

    <FlotoConfirmModal
      v-model="showResolveConfirmModal"
      @confirm="handleResolveTicket"
      @cancel="handleCancelResolveTicket"
    >
      <template #icon>
        <MIcon name="check" class="w-full text-secondary-green" size="2x" />
      </template>
      <template #message>
        {{ t('ask_resolve_item', { item: tc(moduleName) }) }}
      </template>
    </FlotoConfirmModal>

    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />

    <!-- confirm modal for if ticket has secondarytickets and it gets closed -->
    <ConfirmCloseModal
      v-if="showConfirmCloseTicketModal"
      :module-name="moduleName"
      @confirm="update($event, true).finally(() => (showConfirmCloseTicketModal = false))"
      @cancel="showConfirmCloseTicketModal = false"
    >
      <template v-if="ticket.hasSecondaryTickets" #message>
        {{
          t('confirm_close_related', {
            resource: tc(moduleName),
            resources: tc(moduleName, 2),
          })
        }}
      </template>
    </ConfirmCloseModal>

    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />

    <DialogRulesConfirmModal
      :key="customRulesModuleName"
      ref="dialogRulesConfirmModalRef"
      :module-name="customRulesModuleName"
      @confirm="handleConfirmDialogRule"
    />

    <TicketFormEditModal
      v-if="formRulesContext.showEditFormModal"
      popover
      :un-touched-resource="ticket"
      :module-name="moduleName"
      :resource="formRulesContext.updatedResource"
      :open="formRulesContext.showEditFormModal"
      :submit-fn="handleSubmitEditFormFn"
      @cancel="handleCancel"
    />
  </FlotoContentLoader>
</template>

<script setup>
import {
  defineAsyncComponent,
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onActivated,
  onBeforeUnmount,
  nextTick,
  h,
  inject,
  resolveComponent,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { stageConstants } from '@/utils/status'
import isEqual from 'lodash/isEqual'
import CloneDeep from 'lodash/cloneDeep'
import Intersection from 'lodash/intersection'
import Bus from '@/utils/emitter'
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import { getTasksApi } from '@/components/task/api'
import { getResourceApprovalsApi } from '@/components/approval/approval-api'
// TFS-42935 H2: eager because shortcuts (c t / c w) switch to these tabs then emit a Bus event on nextTick,
// which an async tab would miss because its listener isn't mounted yet.
import TaskContainer from '@/components/task/task-container.vue'
import WorkLogContainer from '@/components/worklog/worklog-container.vue'
import IntegrationContainer from '@/components/integration/integration-container.vue'
// Detail renders one tab at a time via <component :is>, so the other tabs are
// pure download weight until opened.
const EmailNotificationContainer = defineAsyncComponent(
  () => import('@/components/email-notification/email-notification-container.vue')
)
const SimilarityContainer = defineAsyncComponent(
  () => import('@/components/similarity-tab/similarity-container.vue')
)
const RelationContainer = defineAsyncComponent(
  () => import('@/components/relation/relation-container.vue')
)
const ApprovalContainer = defineAsyncComponent(
  () => import('@/components/approval/approval-container.vue')
)
const SignatureContainer = defineAsyncComponent(
  () => import('@/components/signature/signature-container.vue')
)
const SlaHistoryTab = defineAsyncComponent(
  () => import('@/components/sla-history/sla-history-tab.vue')
)
import DialogRulesConfirmModal from '@/components/dialog-rules/dialog-rules.vue'
import {
  getRequestChangeApprovalDetailApi,
  getApprovalResourceDetailApi,
} from '@/modules/my-approval/my-approval-api'
import { getApi, updateApi, archiveApi, getWatcherApi } from '../ticket-api'
import ActionMenu from './action-menu.vue'
import TicketDetailV2 from './detail/detail-v2.vue'
import { useOpenPanels } from '@/composables/useOpenPanels'
const RequestInformationTab = defineAsyncComponent(() => import('./request-information-tab.vue'))
import ProblemAnalysisTab from './problem-analysis-tab.vue'
import ResolutionTab from './detail/resolution-tab.vue'
const ChangeActivityTab = defineAsyncComponent(() => import('./change-activity-tab.vue'))
import CurrentWatchingUsers from './current-watching-users.vue'
import { getDisabledTabsForStage } from './helpers/change-stage-tabs'
import SuggestedFieldsBtn from '@/components/smart-suggestions/suggested-field-btn.vue'
import SuggestedFieldValuesProvider from '@/components/providers/suggested-field-value-provider.vue'
import {
  executionTypeMap,
  userTypeMap,
  eventTypeMap,
  formRulesSupportedModules,
} from '@/data/form-rules'
import { getFormApi } from '@/modules/form/form-api'
import { getServiceCatalogCustomRulesInfoApi } from '@/modules/custom-rules/custom-rules-api'
import { getDefaultOutgoingEmailApi } from '@/components/conversation/api'
import { getApprovalSettingApi } from '@/modules/approval/approval-api'
import RequestRatingView from './request-rating-view.vue'
import {
  useAiTextIntelligenceComputed,
  useAiTextIntelligenceMethods,
} from '@/state/ai-text-intelligence/helpers'
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import { handleCheckRequiredNoteQualified } from '../helpers/check-required-note-field'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed, useFormMethods } from '@/state/form'
import { useStatusComputed, useStatusMethods } from '@/state/status'
import { useCustomRulesComputed } from '@/state/custom-rules'
import Constants from '@constants'
import { getRelationCountApi } from '@/components/relation/relation-api'
import constants from '@/constants'
import { getSLASettingApi } from '@/modules/sla/sla-api'
import { useI18n } from '@/composables/useI18n'
import { useTaskPermissions } from '@/composables/useTaskPermission'
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceComputed } from '@/state/preference'
import ConfirmCloseModal from './confirm-close-modal.vue'
import NoteRules from '@/components/note-rules/note-rules.vue'
import TicketFormEditModal from './ticket-form-edit-modal.vue'
// AI Chatbot - Page Context
import { usePageContext } from '@/components/ai-chatbot'

defineOptions({
  name: 'TicketDetailView',
  inheritAttrs: false,
})

const { user, isPortalLogin } = useAuthComputed()
const formComputed = useFormComputed()
const statusComputed = useStatusComputed()
const statusMethods = useStatusMethods()
const customRulesComputed = useCustomRulesComputed()
const { canViewTask } = useTaskPermissions()
const { getModuleRoute, getRoute } = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()

// const {constants} = Constants
// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  isPage: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  // Approval screen only: `{ panels, slaHistory }` the sidebar may show to this approver.
  sidebarAccess: { type: Object, default: undefined },
  ongoingCallDetails: { type: Object, default: undefined },
  defaultSidebarVisible: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['resource', 'delete', 'hidden-tabs-change'])

// Composables
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { fetchForm } = useFormMethods()
const { isEnabled: isSimilarityEnabledC } = useAiTextIntelligenceComputed(constants.AI_SIMILARITY)
const { fetchAllAiConfigs } = useAiTextIntelligenceMethods()

// Injections
// socketIOClientContext is a computed ref from ChatSocketProvider — unwrap .value
const socketIOClientContextRef = inject('socketIOClientContext', null)
const socketIOClientContext = computed(() => {
  return socketIOClientContextRef?.value || { socket: undefined, connected: false }
})
const formRulesContext = inject('formRulesContext')

// Template refs
const ticketDetailRef = ref(null)
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)

// Reactive data
const pendingChanges = ref(null)
const ticket = ref({})
const watcherData = ref({})
const parellelUsers = ref([])
const showConfirmCloseTicketModal = ref(false)
// The tab a module lands on with no explicit ?activeTab. Problem opens on its
// analysis units rather than the conversation — that is the work the module
// exists for, and it is the first tab in the bar.
const defaultTabKey = () => {
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    return 'change_activity'
  }
  if (props.moduleName === constants.PROBLEM) {
    return 'analysis'
  }
  return 'work'
}
const activeTabKey = ref(route.query.activeTab ? route.query.activeTab : defaultTabKey())
const error = ref(null)
const loading = ref(true)
const showResolveConfirmModal = ref(false)
const allowedTabs = ref([])
const changeStage = ref(undefined)
const solutionAddedData = ref(undefined)
const relationCount = ref(0)
// Same payload as relationCount, kept unsummed: Problem's "Affected Items" row
// needs the per-module breakdown, not the total.
const relationCounts = ref({})
// Bumped to force the V2 tab body to remount when its data changed underneath
// it without the active tab itself changing.
const tabRenderKey = ref(0)
const taskCount = ref(0)
const approvalCount = ref(0)
const conversationCount = ref(0)
const pendingApprovalCount = ref(0)
const ticketNoteRequiredFields = ref([])
const ticketQualifiedNoteRequiredFields = ref(null)
const ticketDialogFields = ref(null)
const ticketQulifiedDialogFields = ref(null)
// null = no service-specific rule, so the module-level rule from the store applies.
// The store is read in `customRules`, not snapshotted here: on a cold load the ticket
// GET resolves before the custom-rules fetch, and a snapshot taken then would pin the
// rule to empty for the life of the page.
const allowedWorklogAccess = ref(null)
const defaultOutgoingEmail = ref({})
const allowToEditDueBy = ref(true)
const approvalSettings = ref({})
const isSimilarityEnabled = ref(false)
const serviceCatalogForm = ref(undefined)
const isAdditionalInfoExpanded = ref(false)
const hasSignatureData = ref(false)

const signatureModuleName = computed(() =>
  props.moduleName === constants.REQUEST && ticket.value?.serviceCatalogId
    ? constants.SERVICE_CATALOG
    : props.moduleName
)

const { setPanelName, consumePendingPanelTab } = useOpenPanels()

// TicketDetailV2 has no SLA History, Worklog or Email Notification tab (each is a
// sidebar panel), so a stale ?activeTab= deep link to one falls back to the default.
if (['sla_history', 'work_log', 'email_notification'].includes(activeTabKey.value)) {
  activeTabKey.value = defaultTabKey()
}

const moduleNameForTabContent = computed(() =>
  activeTabKey.value === 'signature' ? signatureModuleName.value : props.moduleName
)

// Additional computed properties
const noteRequiredFields = computed(() => {
  return ticketNoteRequiredFields.value.map((i) => `${i}`)
})

const closeStatusId = computed(() => {
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    return (statusMethods.findStatus(props.moduleName, 'closed', 'close') || {}).id
  }
  return (statusMethods.findStatus(props.moduleName, 'closed') || {}).id
})

const openStatusId = computed(() => {
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    if (ticket.value.prevStatusId) {
      return ticket.value.prevStatusId
    }
    return statusMethods.findStatus(props.moduleName, 'in progress', stageConstants.PLANNING).id
  }
  return statusMethods.findStatus(props.moduleName, 'open').id
})

const resolveStatusId = computed(() => {
  if ([constants.REQUEST, constants.PROBLEM].indexOf(props.moduleName) >= 0) {
    return (statusMethods.findStatus(props.moduleName, 'resolved') || {}).id
  }
  return undefined
})

const isTabHiddenByRules = (tabId) => !!((fieldRulesState.value || {})[tabId] || {}).hide

const visibleTabs = computed(() => allowedTabs.value.filter((t) => !isTabHiddenByRules(t.id)))

// A tab hidden by a form rule can't host the action, so don't switch to it.
const switchToTab = (tabId) => {
  if (activeTabKey.value === tabId || isTabHiddenByRules(tabId)) return false
  activeTabKey.value = tabId
  return true
}

const activeTab = computed(() => visibleTabs.value.find((t) => t.id === activeTabKey.value) || {})

const tabComponent = computed(() => activeTab.value.component)

const tabComponentProps = computed(() => ({
  ...(activeTab.value.componentProps || {}),
  disabledByFormRules: ((fieldRulesState.value || {})[activeTabKey.value] || {}).disable,
}))

const isTicketClosed = computed(() => {
  return props.disabled || ticket.value.statusId === closeStatusId.value
})

const isChangeDisabled = computed(() => {
  let disabled = false
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    let disabledKeys = getDisabledTabsForStage(changeStage.value)
    if (ticket.value.approvalStatus === 'referred_back' && changeStage.value === 'approval') {
      disabledKeys = disabledKeys.filter(
        (tab) => tab !== 'change_activity' && tab !== 'relation' && tab !== 'task'
      )
      return disabled
    }
    disabled = disabledKeys.indexOf('field_update') >= 0
  }
  return disabled
})

const isTicketResolve = computed(() => {
  return props.disabled || ticket.value.statusId === resolveStatusId.value
})

const isUserWatching = computed(() =>
  (watcherData.value?.technicians || []).includes(user.value?.id)
)

const fetchWatcher = async () => {
  const ticketId = ticket.value?.id
  if (props.moduleName === constants.REQUEST && ticketId) {
    const data = await getWatcherApi(props.moduleName, ticketId)
    // The preview pane reuses this instance; drop replies for a ticket no longer shown.
    if (ticket.value?.id === ticketId) {
      watcherData.value = data
    }
  }
}

const handleWatchChanged = (updatedWatcher) => {
  watcherData.value = updatedWatcher
}

// Portal users reach this screen only through My Approval; match the portal request details screen.
const formRulesUserTypeFilter = computed(() => {
  return [
    userTypeMap['all'],
    userTypeMap[isPortalLogin.value ? 'requester' : 'technician'],
    userTypeMap['logged_in_user'],
  ]
})

const customRulesModuleName = computed(() => {
  if (ticket.value.serviceCatalogId) {
    return constants.SERVICE_CATALOG
  }
  return props.moduleName
})

const fieldRulesState = computed(() => {
  return (formRulesContext || {}).fieldRulesState || {}
})

// Methods
const getSimilarityConfig = async () => {
  try {
    await fetchAllAiConfigs()
    isSimilarityEnabled.value = isSimilarityEnabledC.value
    setTabs()
  } catch (error) {
    console.error('Error fetching similarity config:', error)
    isSimilarityEnabled.value = false
  }
}

const applyFormRules = () => {
  if (
    formRulesContext.isFormRuleQualified({
      executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['load'],
    })
  ) {
    return formRulesContext.applyFormRules(
      { ...ticket.value },
      { viewOnlyMode: true },
      {
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: formRulesUserTypeFilter.value,
        eventType: eventTypeMap['load'],
      }
    )
  }
  return Promise.resolve()
}

const singleFieldRulesStateFn = (paramName) => {
  return (fieldRulesState.value || {})[paramName] || {}
}

// Service-catalog rules count too: a service request carries its rules on the
// catalog form, not the ticket form, so gating on hasTicketFormRules alone left
// every SR behaving as if it had no rules at all.
const isFormRulesAvailable = computed(
  () =>
    formRulesSupportedModules.indexOf(props.moduleName) >= 0 &&
    (formRulesContext.hasTicketFormRules || formRulesContext.hasServiceCatalogFormRules)
)

// Fields the module's form config hides, plus any a form rule hides. Computed
// here because TicketDetailV2 takes them as props — the requester portal
// supplies its own pair, and without this the technician detail passed neither,
// so a rule-hidden field still rendered in the sidebar and stayed editable.
const hiddenFields = computed(() => {
  const hiddenFormFields = formComputed[`${props.moduleName}HiddenFields`]?.value || []
  const hiddenFormRulesFields = isFormRulesAvailable.value
    ? Object.keys(fieldRulesState.value || {}).filter((key) => fieldRulesState.value[key]?.hide)
    : []
  return [...hiddenFormFields, ...hiddenFormRulesFields]
})

const isRequiredFn = (paramName) => {
  const fields = formComputed[`${props.moduleName}Form`]?.value?.fields || []
  const currentField = fields.find((f) => f.paramName === paramName)
  const formRulesMandatoryField = isFormRulesAvailable.value
    ? fieldRulesState.value?.[paramName]?.mandatory
    : false
  const configuredRequired = isPortalLogin.value
    ? currentField?.requesterRequired
    : currentField?.required
  return !!(configuredRequired || formRulesMandatoryField)
}

// Worklog add-access custom rule. It gates the add controls in both places a
// worklog can be created — the Work Log tab body and the sidebar's Work Tracker
// card — so it has to reach both.
const customRules = computed(() => ({
  allowedWorklogAccess:
    allowedWorklogAccess.value === null
      ? customRulesComputed.worklogAccess.value[customRulesModuleName.value] || ''
      : allowedWorklogAccess.value,
}))

// A form rule can hide the closed status, which has to hide the Close button
// with it — otherwise it writes a status the rule says is unavailable.
const isClosedStatusHiddenFromFormRule = computed(() => {
  const hiddenStatuses = singleFieldRulesStateFn('statusId').hiddenOptionsKeys || []
  return (
    formRulesSupportedModules.indexOf(props.moduleName) >= 0 &&
    hiddenStatuses.indexOf(closeStatusId.value) >= 0
  )
})

const updateParellelUsers = (data) => {
  if (data.resourceType === props.moduleName && data.resourceId === props.resourceId) {
    const currentUserId = user.value.id
    parellelUsers.value = Object.freeze(data.users.filter((id) => id !== currentUserId))
  }
}

// Assign the total instead of accumulating: adding a relation can emit both
// `refresh` and `relation-added`, so two fetches may be in flight at once.
const getRelationModuleCount = () => {
  const resourceId = props.resourceId
  return getRelationCountApi(props.moduleName, resourceId).then((data) => {
    if (props.resourceId !== resourceId) return
    relationCounts.value = data || {}
    relationCount.value = Object.values(data || {}).reduce((sum, value) => sum + (value || 0), 0)
    setTabs()
  })
}

const handleRelationCount = () => {
  return getRelationModuleCount()
}

// Adding from the header: land the user on the result. The tab is hidden while
// the count is zero, so this has to wait for the refetch that rebuilds the tab
// list — setting the key before then would be dropped by the "active tab no
// longer exists" fallback.
const handleRelationAddedFromHeader = () => {
  return getRelationModuleCount().then(() => {
    if (!visibleTabs.value.some((t) => t.id === 'relation')) return
    activeTabKey.value = 'relation'
    // Remount the tab body as well. When the user was already sitting on the
    // Relations tab the line above is a no-op, so nothing would refetch and the
    // list would still show its pre-add contents.
    tabRenderKey.value += 1
  })
}

// Removing the last relation drops the Relations tab while the user is on it.
const handleRelationRemoved = () => {
  return getRelationModuleCount().then(ensureActiveTabExists)
}

// Seeds the Tasks tab count before the tab is first opened (mirrors relation count)
const getTaskModuleCount = () => {
  return getTasksApi({ moduleName: props.moduleName }, props.resourceId, 1, 0).then((data) => {
    taskCount.value = data.total || 0
    setTabs()
  })
}

const handleTaskCount = (count) => {
  if (count !== taskCount.value) {
    taskCount.value = count
    setTabs()
  }
}

// Seeds the Approvals tab count before the tab is first opened (mirrors relation/task count)
// Fetches the approvals themselves rather than just the total: the V2 meta bar
// reports how many are still awaiting a decision, which the total alone can't
// tell us. A ticket's approval list is small, so this is one request either way.
const getApprovalModuleCount = () => {
  return getResourceApprovalsApi(props.moduleName, props.resourceId).then((data) => {
    approvalCount.value = data.total || 0
    pendingApprovalCount.value = (data.items || []).filter((a) => a.status === 'pending').length
    setTabs()
  })
}

const handleApprovalCount = (count) => {
  if (count !== approvalCount.value) {
    approvalCount.value = count
    setTabs()
  }
}

// Both Task and Approval tab content emit the same generic `update:total-count`
// event through the single dynamic tab-component slot, so route by whichever
// tab is actually active to avoid one tab's count clobbering the other's.
const handleConversationCount = (count) => {
  if (count !== conversationCount.value) {
    conversationCount.value = count
    setTabs()
  }
}

const handleTotalCountUpdate = (count) => {
  if (activeTabKey.value === 'task') {
    handleTaskCount(count)
  } else if (activeTabKey.value === 'approval') {
    handleApprovalCount(count)
  } else if (activeTabKey.value === 'work') {
    handleConversationCount(count)
  }
}

const integrationTab = () => {
  const integration = {
    id: 'integration',
    name: tc('integration'),
    component: IntegrationContainer,
    componentProps: {
      alwaysEditable: true,
      stickySearch: true,
      offsetTop: 38,
    },
  }
  if (props.moduleName === constants.REQUEST && ticket.value.showIntegrationTab) {
    return integration
  }
}

const similarityTab = () => {
  const similarity = {
    id: 'similarity',
    name: `${tc('similar_ticket', 2)} `,
    component: SimilarityContainer,
  }
  if (
    !ticket.value.serviceCatalogId &&
    isSimilarityEnabled.value &&
    props.moduleName !== constants.RELEASE
  ) {
    return similarity
  }
}

const workTab = () => {
  // Server total, not the loaded page — the thread only ever holds one page.
  const work = { id: 'work', count: conversationCount.value }
  if (props.moduleName === constants.REQUEST) {
    work.name = tc('conversation')
    work.component = ConversationContainerV2
    work.componentProps = {
      isDeletable: !isTicketClosed.value,
      allowKnowledges: true,
      allowTemplates: true,
      usePrivateIndicator: true,
      richBoxRows: 8,
      alwaysEditable: true,
      stickySearch: true,
      offsetTop: 38,
      ongoingCallDetails: props.ongoingCallDetails,
      allowSaveInDraft: true,
    }
  }
  if (props.moduleName === constants.PROBLEM) {
    work.name = tc('conversation')
    work.component = ConversationContainerV2
    work.componentProps = {
      stickySearch: true,
      alwaysEditable: true,
      offsetTop: 38,
      allowKnowledges: true,
      allowSaveInDraft: true,
      isDeletable: !isTicketClosed.value,
    }
  }
  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    work.name = tc('collaboration')
    work.component = ConversationContainerV2
    work.componentProps = {
      stickySearch: true,
      alwaysEditable: true,
      offsetTop: 38,
      allowSaveInDraft: true,
      isDeletable: !isTicketClosed.value,
    }
  }
  return work
}

// Problem only: the four analysis work units in their own tab ahead of the
// conversation. The solution lives in the Resolution tab added in setTabs.
const analysisTab = () => {
  if (props.moduleName !== constants.PROBLEM) return {}
  return {
    id: 'analysis',
    name: t('analysis'),
    component: ProblemAnalysisTab,
  }
}

const canViewSignatures = computed(
  () =>
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.view`) ||
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.manage`)
)

const setTabs = (activeModule = undefined) => {
  let tabs = [
    ...(props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE
      ? [
          {
            id: 'change_activity',
            name: tc('planning'),
            component: ChangeActivityTab,
            componentProps: {
              changeStage: changeStage.value,
            },
          },
        ]
      : []),
    {
      ...analysisTab(),
    },
    {
      ...workTab(),
    },
    ...(canViewTask(props.moduleName)
      ? [
          {
            id: 'task',
            name: tc('task', 2),
            count: taskCount.value,
            component: TaskContainer,
            componentProps: { stickySearch: true, offsetTop: 38 },
          },
        ]
      : []),
    {
      id: 'approval',
      name: tc('approval', 2),
      count: approvalCount.value,
      component: ApprovalContainer,
    },
    ...(hasSignatureData.value && canViewSignatures.value
      ? [
          {
            id: 'signature',
            name: tc('signature', 2),
            component: SignatureContainer,
          },
        ]
      : []),
    ...(ticket.value.serviceCatalogId
      ? [
          {
            id: 'request_information',
            name: t('request_information'),
            component: RequestInformationTab,
            componentProps: {
              disabled:
                (ticket.value.approvalStatus === 'pre_approved' ||
                  ticket.value.approvalStatus === 'approved') &&
                !approvalSettings.value.allowToUpdateSRFieldAfterApproval,
            },
          },
        ]
      : []),
    {
      // ...similarityTab(),
    },
    // Only once there is something to show. Adding is driven from the header's
    // Add Relation control, which is not gated on this tab, so hiding it while
    // empty does not strand the user with no way to create the first relation.
    ...(relationCount.value > 0
      ? [
          {
            id: 'relation',
            name: tc('relation', 2),
            count: relationCount.value,
            component: RelationContainer,
            componentProps: {
              defaultActive: activeModule,
              stickySearch: true,
              offsetTop: 38,
            },
          },
        ]
      : []),
    {
      id: 'sla_history',
      name: `${tc('sla')}`,
      component: SlaHistoryTab,
    },
    {
      id: 'work_log',
      name: t('work_log'),
      component: WorkLogContainer,
      componentProps: {
        alwaysEditable: true,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
    // Request gets Diagnosis + Solution; Problem gets Solution only — the tab
    // itself scopes which entries it renders per module.
    ...(props.moduleName === constants.REQUEST || props.moduleName === constants.PROBLEM
      ? [
          {
            id: 'resolution',
            name: t('resolution'),
            component: ResolutionTab,
          },
        ]
      : []),
    {
      id: 'email_notification',
      name: tc('notification', 2),
      component: EmailNotificationContainer,
      componentProps: {
        alwaysEditable: true,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      ...integrationTab(),
    },
  ]

  if (
    (!ticket.value.approvalStatus || ticket.value.approvalStatus === 'pre_approved') &&
    'showApprovalTab' in ticket.value &&
    !ticket.value.showApprovalTab
  ) {
    tabs = tabs.filter((t) => t.id !== 'approval')
  }

  if (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) {
    let disabledKeys = getDisabledTabsForStage(changeStage.value)
    if (ticket.value.approvalStatus === 'referred_back' && changeStage.value === 'approval') {
      disabledKeys = disabledKeys.filter(
        (tab) => tab !== 'change_activity' && tab !== 'relation' && tab !== 'task'
      )
    }
    tabs = tabs.map((t) => {
      return {
        ...t,
        componentProps: {
          ...(t.componentProps || {}),
          disabled: disabledKeys.indexOf(t.id) >= 0,
        },
      }
    })
  }
  allowedTabs.value = Object.freeze(tabs.filter((e) => e.id))
}

// If the currently active tab no longer exists in the rebuilt tab set (e.g. the
// signature tab was removed after its last signature/signer was deleted), fall
// back to the first available tab so the user isn't stranded on an empty tab.
const ensureActiveTabExists = () => {
  if (visibleTabs.value.length && !visibleTabs.value.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = visibleTabs.value[0].id
  }
}

// My Approval replaces this tab strip with its own, so it needs the rule-hidden ids.
watch(
  () =>
    Object.keys(fieldRulesState.value || {})
      .filter((key) => isTabHiddenByRules(key))
      .join(','),
  (ids) => emit('hidden-tabs-change', ids ? ids.split(',') : []),
  { immediate: true }
)

// Only react to rule-hidden tabs: async-added tabs (similarity, signature) must keep deep links.
watch(
  () => isTabHiddenByRules(activeTabKey.value),
  (hidden) => hidden && ensureActiveTabExists()
)

// Fetch the resource's digital signatures, then (re)build the tab set so the
// signature tab is present iff signatures exist. Returns the promise so callers
// can chain tab-switch logic that depends on the signature tab existing — e.g.
// landing the user on the signature tab right after one is requested.
const fetchSignatureAndSetTabs = () => {
  if (!ticket.value?.id || !canViewSignatures.value) {
    setTabs()
    return Promise.resolve()
  }
  hasSignatureData.value = false
  return searchResourceDigitalSignaturesApi(
    signatureModuleName.value,
    ticket.value.id,
    undefined,
    1,
    0
  )
    .then(({ items }) => {
      hasSignatureData.value = Array.isArray(items) && items.length > 0
      setTabs()
      ensureActiveTabExists()
    })
    .catch(() => {
      hasSignatureData.value = false
      setTabs()
      ensureActiveTabExists()
    })
}

const handleNoteAdded = (data) => {
  const changes = { ...data, ...pendingChanges.value }
  if (showDialogRule(changes)) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return Promise.resolve()
  }
  return update(changes, true, false).then(() => {
    noteDrawer.value.closeForm()
    refreshTicket(['work'])
  })
}

const handleConfirmDialogRule = () => {
  const changes = { ...pendingChanges.value }
  return update(changes, true, false).then(() => {
    dialogRulesConfirmModalRef.value.handleHide()
    if ('notes' in changes) refreshTicket(['work'])
  })
}

const prepairSolutionDataForKnowledge = (solution) => {
  return {
    subject: ticket.value.subject,
    content: solution.text,
    fileAttachments: solution.fileAttachments,
  }
}

const handleResolveTicket = () => {
  update({ statusId: resolveStatusId.value })
    .then((data) => {
      return data
    })
    .finally(() => {
      if (solutionAddedData.value) {
        return router.replace(
          getModuleRoute('knowledge', 'create', {
            // JSON-clone strips Vue reactive Proxies so history.pushState
            // can structured-clone the payload without DataCloneError.
            state: solutionAddedData.value
              ? JSON.parse(JSON.stringify(prepairSolutionDataForKnowledge(solutionAddedData.value)))
              : {},
          })
        )
      }
    })
}

// Declining the resolve prompt must not navigate anywhere. Drop the pending solution so a
// later confirm can't replay this one's KB redirect. Also fires on Esc/backdrop dismissal.
const handleCancelResolveTicket = () => {
  solutionAddedData.value = undefined
}

const handleSolutionAdded = (data) => {
  solutionAddedData.value = data
  if (isTicketClosed.value || isTicketResolve.value) {
    if (data) {
      router.push(
        getModuleRoute('knowledge', 'create', {
          state: data ? JSON.parse(JSON.stringify(prepairSolutionDataForKnowledge(data))) : {},
        })
      )
    }
    return true
  }
  showResolveConfirmModal.value = true
}

const notifyOtherUserOnVisit = () => {
  if (!props.isPage) {
    return
  }
  if (props.isApproval) {
    return
  }
  if (!['request'].includes(props.moduleName)) {
    return
  }
  if (socketIOClientContext.value.connected) {
    sendPageVisitEvent()
  }
}

const sendPageVisitEvent = () => {
  socketIOClientContext.value.socket.emit(`${socketIOClientContext.value.eventPrefix}-visit_page`, {
    resourceType: props.moduleName,
    resourceId: props.resourceId,
  })
}

const sendPageLeaveEvent = () => {
  socketIOClientContext.value.socket.emit(`${socketIOClientContext.value.eventPrefix}-leave_page`, {
    resourceType: props.moduleName,
    resourceId: props.resourceId,
  })
}

const getServiceForm = (serviceCatalogId) => {
  return getFormApi(
    constants.SERVICE_CATALOG,
    serviceCatalogId,
    {
      archived: true,
    },
    isPortalLogin.value
  ).then((data) => {
    serviceCatalogForm.value = data
    formRulesContext.setServiceCatalogFormFieldsForDetails(data.fields)
    return data
  })
}

const getCustomRules = (serviceCatalogId) => {
  if (serviceCatalogId) {
    getServiceCatalogCustomRulesInfoApi([serviceCatalogId]).then((data) => {
      if (data[serviceCatalogId]) {
        ticketNoteRequiredFields.value = data[serviceCatalogId].noteRules || []
        ticketQualifiedNoteRequiredFields.value =
          data[serviceCatalogId].qualifiedRequiredNoteRules || {}
        ticketDialogFields.value = data[serviceCatalogId].dialogRules || []
        ticketQulifiedDialogFields.value = data[serviceCatalogId].qualifiedDialogRules || {}
        allowedWorklogAccess.value = data[serviceCatalogId].worklogAccessRules || ''
      } else {
        ticketNoteRequiredFields.value =
          customRulesComputed.fields.value[customRulesModuleName.value] || []
        allowedWorklogAccess.value = null
      }
    })
  } else {
    ticketNoteRequiredFields.value =
      customRulesComputed.fields.value[customRulesModuleName.value] || []
    allowedWorklogAccess.value = null
  }
}

// When the resource header was last fetched — drives the panel re-activation
// refresh below so a returned-to (KeepAlive-cached) panel doesn't show a stale
// status/assignee next to freshly-refetched inner-tab data.
const lastResourceFetchAt = ref(0)

// Approvers may sit outside the record's scope, so every fetch goes through the approval API.
const fetchRecord = (resourceId = props.resourceId) => {
  const api = props.isApproval
    ? [constants.REQUEST, constants.CHANGE].indexOf(props.moduleName) >= 0
      ? getRequestChangeApprovalDetailApi
      : getApprovalResourceDetailApi
    : getApi
  return api(props.moduleName, resourceId, isPortalLogin.value)
}

const getTicket = () => {
  // The preview pane swaps resourceId on this instance; a late reply for a
  // ticket no longer shown must not overwrite the current one.
  const requestedResourceId = props.resourceId
  loading.value = true
  ticket.value = {}
  // The list preview pane swaps resourceId on the same instance (no remount),
  // so per-ticket state must be reset here rather than only on mount.
  watcherData.value = {}
  parellelUsers.value = []
  relationCount.value = 0
  relationCounts.value = {}
  getRelationModuleCount()

  return fetchRecord(requestedResourceId)
    .then((ticketData) => {
      if (props.resourceId !== requestedResourceId) return ticketData
      ticket.value = ticketData
      lastResourceFetchAt.value = Date.now()
      if (ticketData?.name)
        setPanelName(ticketData.id, props.moduleName, ticketData.name, ticketData.subject)
      fetchWatcher()
      emit('resource', ticketData)
      notifyOtherUserOnVisit()

      fetchSignatureAndSetTabs()

      if (ticketData.serviceCatalogId) {
        Promise.all([
          getServiceForm(ticketData.serviceCatalogId),
          formRulesContext.fetchServiceCatalogFormRules(ticketData.serviceCatalogId),
        ]).then(() => {
          applyFormRules()
            .then(() => {
              loading.value = false
            })
            .catch(() => {
              loading.value = false
            })
        })
        getApprovalSettingApi().then((data) => {
          approvalSettings.value = data
          setTabs()
        })
      } else {
        applyFormRules()
        setTabs()
        loading.value = false
      }

      getCustomRules(ticketData.serviceCatalogId)

      return ticketData
    })
    .catch((e) => {
      if (props.resourceId !== requestedResourceId) return
      error.value = e
      loading.value = false
      router.replace(
        getModuleRoute('ticket', undefined, {
          params: { ticketType: route.params.ticketType },
        })
      )
    })
}

const refreshPage = () => {
  activeTabKey.value = defaultTabKey()
  refreshTicket()
}

const refreshTicket = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  Bus.emit('refresh-age')
  const prevServiceCatalogId = ticket.value?.serviceCatalogId

  return fetchRecord()
    .then((ticketData) => {
      ticket.value = ticketData
      lastResourceFetchAt.value = Date.now()
      fetchWatcher()

      // Reload service catalog form if serviceCatalogId changed (e.g. after change service)
      if (ticketData.serviceCatalogId && ticketData.serviceCatalogId !== prevServiceCatalogId) {
        // Clear stale form so request-information-tab fetches fresh on re-mount
        serviceCatalogForm.value = undefined
        Promise.all([
          getServiceForm(ticketData.serviceCatalogId),
          formRulesContext.fetchServiceCatalogFormRules(ticketData.serviceCatalogId),
        ]).then(() => {
          applyFormRules()
          // Re-mount tabs after new form is ready
          tabRenderKey.value += 1
        })
        getCustomRules(ticketData.serviceCatalogId)
        if (canViewTask(props.moduleName)) {
          getTaskModuleCount()
        }
        getApprovalModuleCount()
      }

      // Relation counts can change from outside this tab (e.g. another user
      // linking a CI), so refresh them on every manual refresh, not just
      // when the service catalog changes.
      getRelationModuleCount()

      // Remount the tab body when the caller named the tab the user is already
      // sitting on — the activeTabKey switch further down is a no-op there, so
      // the key is the only thing that makes the list refetch. This is what
      // makes a header-created approval show up on an open Approvals tab.
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabRenderKey.value += 1
      }

      // Approving/rejecting reaches here via ApprovalContainer's `refresh`,
      // which passes no reRenderTabs — so this cannot live in the
      // serviceCatalogId branch above with the other count refetches. The meta
      // bar reports how many approvals are still pending, and a decision
      // changes that without changing the total the Approvals tab emits, so
      // nothing else would correct it.
      getApprovalModuleCount()

      // Rebuild tabs after the signature fetch resolves so the signature tab
      // (added only when signatures exist) is present before we try to switch
      // to it — otherwise the switch would be silently skipped.
      return fetchSignatureAndSetTabs().then(() => {
        if (
          reRenderTabs &&
          reRenderTabs.indexOf('approval') >= 0 &&
          visibleTabs.value.find((t) => t.id === 'approval') &&
          activeTabKey.value !== 'approval'
        ) {
          activeTabKey.value = 'approval'
        }
        if (
          reRenderTabs &&
          reRenderTabs.indexOf('signature') >= 0 &&
          visibleTabs.value.find((t) => t.id === 'signature') &&
          activeTabKey.value !== 'signature'
        ) {
          activeTabKey.value = 'signature'
        }
        return ticketData
      })
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const handleSignatureSent = () => {
  refreshTicket(['signature'])
}

const handleCloseTicket = () => {
  update({ statusId: closeStatusId.value })
}

const handleReopenTicket = () => {
  if (noteRequiredFields.value.indexOf('reopen') >= 0) {
    pendingChanges.value = { statusId: openStatusId.value }
    noteDrawer.value.openForm()
  } else {
    update({ statusId: openStatusId.value }, false, false)
  }
}

const handleCheckUpdatedFieldAvailableInNoteRequiredField = (noteRequiredFieldsList, change) => {
  let isUpdated = false
  noteRequiredFieldsList.forEach((field) => {
    if (field in change) {
      const isSame = Array.isArray(change[field])
        ? !isEqual(change[field], ticket.value[field])
        : change[field] !== ticket.value[field]

      if (isSame) {
        isUpdated = true
        return isUpdated
      }
    }
  })
  return isUpdated
}

const showDialogRule = (change) =>
  dialogRulesConfirmModalRef.value?.showIfQualified(
    change,
    ticketDialogFields.value,
    ticketQulifiedDialogFields.value,
    ticket.value
  )

const update = (change, forceUpdate = false, checkFormRules = true) => {
  if (Object.keys(change).length) {
    // check form rules
    if (
      checkFormRules &&
      formRulesContext.isFormRuleQualified({
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: formRulesUserTypeFilter.value,
        eventType: eventTypeMap['change'],
        triggerFields: Object.keys(change),
      })
    ) {
      formRulesContext.applyFormRules(
        { ...ticket.value, ...change },
        {},
        {
          executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
          userTypes: formRulesUserTypeFilter.value,
          eventType: eventTypeMap['change'],
          triggerFields: Object.keys(change),
        }
      )
      return Promise.resolve()
    }

    // check note rules
    const noteRequiredFieldsList = CloneDeep(noteRequiredFields.value)
    const ticketQualifiedNoteRequiredFieldsValue = ticketQualifiedNoteRequiredFields.value

    if (
      (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) &&
      'statusId' in change
    ) {
      const status = statusMethods.findStatusFromId(props.moduleName, change.statusId) || {}
      let statusString = `${status.stage}@${status.name.toLowerCase()}`
      if (status.systemName) {
        statusString = `${status.stage}@${status.systemName.toLowerCase()}`
      }
      if (noteRequiredFieldsList.indexOf(statusString) >= 0) {
        noteRequiredFieldsList.push('statusId')
      }
    }

    if (
      Intersection(noteRequiredFieldsList, Object.keys(change)).length &&
      forceUpdate === false &&
      handleCheckUpdatedFieldAvailableInNoteRequiredField(noteRequiredFieldsList, change) &&
      handleCheckRequiredNoteQualified(
        change,
        noteRequiredFieldsList,
        noteRequiredFieldsList && ticketQualifiedNoteRequiredFieldsValue
          ? ticketQualifiedNoteRequiredFieldsValue
          : CloneDeep(customRulesComputed.qualifiedFields.value[customRulesModuleName.value] || {}),
        props.moduleName
      )
    ) {
      pendingChanges.value = change
      noteDrawer.value.openForm()
      return Promise.resolve()
    } else if (!forceUpdate && showDialogRule(change)) {
      pendingChanges.value = change
      return Promise.resolve()
    }

    if (
      forceUpdate !== true &&
      'statusId' in change &&
      change.statusId === closeStatusId.value &&
      checkFormRules
    ) {
      showConfirmCloseTicketModal.value = true
      return Promise.resolve()
    }

    return updateApi(
      props.moduleName,
      {
        id: ticket.value.id,
        ...change,
      },
      isPortalLogin.value
    )
      .then((data) => {
        pendingChanges.value = null
        ticket.value = { ...ticket.value, ...data }
        if (props.onChange) {
          props.onChange(data)
        } else {
          if (!('startDate' in change || 'endDate' in change)) {
            refreshTicket(['request_information'])
          }
        }
        return data
      })
      .catch((e) => {
        if (dialogRulesConfirmModalRef.value) {
          dialogRulesConfirmModalRef.value.handleHide()
        }
      })
  }
  return refreshTicket(['approval'])
}

const handleArchiveTicket = () => {
  archiveApi(props.moduleName, ticket.value.id).then(() => emit('delete'))
}

const handleSubmitEditFormFn = (change) => {
  // Nothing edited: update({}) would refetch the ticket and its approvals instead.
  if (!Object.keys(change || {}).length) {
    handleCancel()
    return Promise.resolve()
  }
  return update(change, false, false).then((data) => {
    formRulesContext.handleHideEditFormModal()
    formRulesContext.setInitState()
    ticketDetailRef.value && ticketDetailRef.value.handleExecuteFormRules(data)
  })
}

const handleCancel = () => {
  formRulesContext.handleHideEditFormModal()
  formRulesContext.setInitState()
  ticketDetailRef.value && ticketDetailRef.value.handleExecuteFormRules(ticket.value)
}

// Load rules re-evaluate against every saved value, as the pre-v2 detail's
// resource watcher did. The id guard leaves the first fetch to getTicket, and
// the open drawer owns its own rule state until submit/cancel.
const reapplyLoadRules = (resource, detail) => {
  if (!detail) return
  formRulesContext.setInitState()
  detail.handleExecuteFormRules(resource)
}

// The toolbar Refresh shows the loader, which unmounts TicketDetailV2 — the
// ref is null when the refetched ticket lands, so the rules wait for remount
// instead of being reset and never re-run.
const pendingLoadRulesResource = ref(undefined)
watch(ticket, (next, prev) => {
  if (!isFormRulesAvailable.value || !prev?.id || next?.id !== prev.id) {
    pendingLoadRulesResource.value = undefined
    return
  }
  if (formRulesContext.showEditFormModal) {
    pendingLoadRulesResource.value = undefined
    return
  }
  const detail = ticketDetailRef.value
  if (detail) reapplyLoadRules(next, detail)
  else pendingLoadRulesResource.value = next
})
watch(ticketDetailRef, (detail) => {
  const resource = pendingLoadRulesResource.value
  if (!detail || !resource) return
  pendingLoadRulesResource.value = undefined
  reapplyLoadRules(resource, detail)
})
onBeforeUnmount(() => {
  pendingLoadRulesResource.value = undefined
})

const handleShowEditFormModal = () => {
  formRulesContext.handleShowEditFormModal(ticket.value)
}

const getDefaultOutgoingEmail = () => {
  return getDefaultOutgoingEmailApi(props.moduleName, props.resourceId).then((data) => {
    defaultOutgoingEmail.value = data
  })
}

const getSLASetting = () => {
  getSLASettingApi().then((data) => (allowToEditDueBy.value = data.allowToEditDueBy))
}

const handleExpansionChange = (expanded) => {
  isAdditionalInfoExpanded.value = expanded
}

const renderTabWithIcon = (text, iconClass) => {
  return h('div', { class: 'flex items-center' }, [
    h(resolveComponent('MIcon'), {
      name: iconClass,
      size: 'lg',
      class: 'mr-1',
    }),
    h('span', {}, [t(text)]),
  ])
}

// Event handlers for Bus events
const createTaskHandler = (payload) => {
  const e = payload?.event || payload
  if (e?.stopPropagation) e.stopPropagation()
  if (e?.preventDefault) e.preventDefault()
  if (switchToTab('task')) nextTick(() => Bus.emit('create-task'))
}

const createWorklogHandler = (payload) => {
  const e = payload?.event || payload
  if (e?.stopPropagation) e.stopPropagation()
  if (e?.preventDefault) e.preventDefault()
  // No tab switch: the sidebar Activity panel keeps WorkLogContainer mounted and listening.
  nextTick(() => Bus.emit('create-worklog'))
}

const createIntegrationHandler = (payload) => {
  const e = payload?.event || payload
  if (e?.stopPropagation) e.stopPropagation()
  if (e?.preventDefault) e.preventDefault()
  if (switchToTab('integration')) nextTick(() => Bus.emit('create-integration'))
}

const closeTicketHandler = (e) => {
  handleCloseTicket()
}

// mitt passes a single object payload instead of multiple args.
// Extract 'command' (e.g. 'reply', 'note') to determine which tab to activate.
const conversationHandler = (payload) => {
  const nextCommand = payload?.command
  let availableCommands = []
  if (route.params.ticketType === constants.REQUEST) {
    availableCommands = ['reply', 'collaborate', 'note', 'solution', 'diagnosis']
  }
  if (route.params.ticketType === constants.PROBLEM) {
    availableCommands = ['collaborate', 'note', 'solution']
  }
  if (
    route.params.ticketType === constants.CHANGE ||
    route.params.ticketType === constants.RELEASE
  ) {
    availableCommands = ['collaborate', 'note']
  }
  if (availableCommands.indexOf(nextCommand) < 0) return
  // Problem's solution editor lives in the analysis tab, not the conversation.
  const targetTab =
    route.params.ticketType === constants.PROBLEM && nextCommand === 'solution'
      ? 'analysis'
      : 'work'
  switchToTab(targetTab)
}

// Watchers
watch(() => props.resourceId, getTicket, { immediate: true })

// A panel has no route of its own — it renders on the module's LIST route — and
// it is KeepAlive'd, so the setup-time read of route.query.activeTab never runs
// again for a panel that was already open. The split view lifts that key off
// the URL into per-panel state (see setPendingPanelTab); this claims the one
// addressed to THIS record. Consumed, so it applies exactly once.
const applyPendingPanelTab = () => {
  const requested = consumePendingPanelTab(Number(props.resourceId), props.moduleName)
  if (requested) activeTabKey.value = requested
}

onMounted(applyPendingPanelTab)

// Panel re-activation freshness: when a split-view panel is brought back from the
// KeepAlive cache, its inner tabs refetch (fresh conversation/tasks) but the
// header stays as last loaded — so a status/assignee changed elsewhere would show
// stale beside fresh activity. Refresh the resource header on re-activate, guarded
// by a short staleness window so rapid tab toggling doesn't refetch needlessly.
// onActivated only fires inside KeepAlive (the panel), so full-page is unaffected.
const REACTIVATE_STALE_MS = 30000
onActivated(() => {
  applyPendingPanelTab()
  if (!ticket.value?.id) return
  if (Date.now() - lastResourceFetchAt.value < REACTIVATE_STALE_MS) return
  refreshTicket()
})

watch(changeStage, () => {
  setTabs()
})

// Watch the status list for current module so changeStage is set when statuses load (e.g. after full page refresh)
watch(
  () =>
    props.moduleName === constants.RELEASE
      ? statusComputed.releaseStatus.value
      : statusComputed.changeStatus.value,
  () => {
    if (
      (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) &&
      ticket.value.statusId
    ) {
      changeStage.value = (
        statusMethods.findStatusFromId(props.moduleName, ticket.value.statusId) || {}
      ).stage
    }
  }
)

// Watch ticket.statusId like Vue 2
watch(
  () => ticket.value.statusId,
  () => {
    if (
      (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) &&
      ticket.value.statusId
    ) {
      changeStage.value = (
        statusMethods.findStatusFromId(props.moduleName, ticket.value.statusId) || {}
      ).stage
    }
  },
  { immediate: true }
)

watch(
  () => props.approval?.status,
  (newStatus, oldStatus) => {
    if (oldStatus && newStatus && newStatus !== oldStatus) {
      refreshTicket()
    }
  }
)

const attachSocketListeners = () => {
  if (socketIOClientContext.value.socket) {
    socketIOClientContext.value.socket.on('connect', notifyOtherUserOnVisit)
    socketIOClientContext.value.socket.on('connect_error', sendPageLeaveEvent)
    socketIOClientContext.value.socket.on(
      `${socketIOClientContext.value.eventPrefix}-presence_change`,
      updateParellelUsers
    )
  }
}

// ChatSocketProvider creates the socket in its own onMounted, which can run
// after this component's onMounted (child-before-parent order) — watch for
// the socket becoming available so listeners still attach on first load.
watch(
  () => socketIOClientContext.value?.socket,
  (newSocket, oldSocket) => {
    if (newSocket && !oldSocket) {
      attachSocketListeners()
    }
  }
)

// Lifecycle hooks
onMounted(() => {
  // Shortcut commands act on the record; an approval screen is read-only.
  if (!props.isApproval) {
    Bus.on('create-task', createTaskHandler)
    Bus.on('create-worklog', createWorklogHandler)
    Bus.on('create-integration', createIntegrationHandler)
    Bus.on('close-ticket', closeTicketHandler)
    Bus.on('conversation', conversationHandler)
  }

  attachSocketListeners()

  if (canViewTask(props.moduleName)) {
    getTaskModuleCount()
  }
  getApprovalModuleCount()
  getSLASetting()
  getSimilarityConfig()
  fetchForm(props.moduleName)
  // Fetch feedback form for conversation feedback display
  fetchForm(constants.FEEDBACK)

  if (props.moduleName === constants.REQUEST && !isPortalLogin.value) {
    getDefaultOutgoingEmail()
  }
})

// AI Page Context for contextual AI assistance
const { setPageContext, clearPageContext, pageContext } = usePageContext()

function syncPageContext() {
  if (!ticket.value?.id) return
  const isRequest = props.moduleName === constants.REQUEST
  setPageContext({
    moduleName: props.moduleName,
    id: ticket.value.name,
    // Always set: setPageContext merges, so omitting either keeps the previous
    // record's value. null is stripped by contextForApi. Both only apply to the
    // request module — problem/change/release share this detail page.
    serviceCatalogId: (isRequest && ticket.value.serviceCatalogId) || null,
    requestType: isRequest
      ? ticket.value.serviceCatalogId
        ? 'service_request'
        : 'incident'
      : null,
  })
}

// activeTabKey is a trigger, not a payload field.
watch([ticket, activeTabKey], syncPageContext, { immediate: true, deep: true })

// Panels are KeepAlive-cached, so a tab switch deactivates instead of
// unmounting and no watcher re-fires on the restored panel.
onActivated(syncPageContext)

onBeforeUnmount(() => {
  Bus.off('create-task', createTaskHandler)
  Bus.off('create-worklog', createWorklogHandler)
  Bus.off('create-integration', createIntegrationHandler)
  Bus.off('close-ticket', closeTicketHandler)
  Bus.off('conversation', conversationHandler)

  if (socketIOClientContext.value.socket) {
    socketIOClientContext.value.socket.off('connect', sendPageVisitEvent)
    socketIOClientContext.value.socket.off('connect_error', sendPageLeaveEvent)
    socketIOClientContext.value.socket.off(
      `${socketIOClientContext.value.eventPrefix}-presence_change`,
      updateParellelUsers
    )
    sendPageLeaveEvent()
  }

  // Only if still ours — a KeepAlive eviction unmounts an off-screen panel.
  if (pageContext.value.id === ticket.value?.name) {
    clearPageContext()
  }
})
</script>

<style lang="less">
.ticket-detail-tabs {
  .@{ant-prefix}-affix {
    background-color: var(--page-background-color);
  }
}

.ticket-detail-tabs .ant-tabs-top.ant-tabs.ant-tabs-top {
  padding-bottom: 0px !important;
}
</style>
