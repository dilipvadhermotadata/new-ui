<template>
  <FlotoFixedView class="detail-v2-root">
    <!-- ═══ Header: ID pill · title · actions ═══ -->
    <slot name="header">
      <HeaderV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        :update-api="updateApi"
        :is-portal="isPortal"
        :change-stage="changeStage"
        :is-ticket-closed="isTicketClosed"
        :single-field-rules-state-fn="singleFieldRulesStateFn"
        :status-hidden="isStatusHidden"
        @relation-added="handleRelationAdded"
      >
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #title-append>
          <slot name="title-append" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <!-- ═══ Meta bar: sentiment · status · priority · assignee · SLA ═══ -->
    <slot name="primary-row">
      <PrimaryRowV2
        :resource="resource"
        :module-name="moduleName"
        :is-ticket-closed="isTicketClosed"
        :is-portal="isPortal"
        :relation-counts="relationCounts"
        :pending-approval-count="pendingApprovalCount"
        :now="now"
        :hidden-fields="hiddenFields"
        :allowed-fields="allowedFields"
        @refresh="emit('refresh')"
        @change="updateApi($event)"
        @identified-as-problem="localActiveTabKey = 'relation'"
        @purchase-request="localActiveTabKey = 'relation'"
      />
    </slot>

    <!-- ═══ Body: left content + right sidebar ═══ -->
    <div class="detail-v2-body">
      <!-- Left panel: ONE scroll container for the whole column, as the reference
           prototype does. Description / AI summary / stages scroll away; the tab
           bar sticks to the top of that scroller and the conversation's reply
           footer sticks to its bottom. -->
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- Ticket context — scrolls away with the rest of the column -->
          <div class="detail-v2-left-header">
            <!-- Change/Release stage workflow — first in the column, directly
                 under the meta bar, as the reference does. It is the record's
                 position in the workflow, so it reads before the description.
                 (ChangeStagesContainer carries its own top padding.) -->
            <div v-if="isChangeOrRelease" class="mx-[var(--detail-gutter)] pb-4">
              <ChangeStagesContainer
                :module-name="moduleName"
                :resource="resource"
                :update-api="updateApi"
                :single-field-rules-state-fn="singleFieldRulesStateFn"
                @refresh="emit('refresh')"
              />
            </div>

            <!-- Description card. The requester line is the record's
                 provenance — who raised it, when, through which channel — so it
                 stands on its own; only the body below is gated on there being
                 a description, which plenty of tickets never carry. -->
            <div class="mx-[var(--detail-gutter)] mt-3">
              <div class="dv2-desc-header flex items-center gap-2 mb-2">
                <FlotoUserDrawer show-avatar :size="24" :user-id="resource.createdBy" />
                <!-- VIP rides with the requester's name, not the meta row: it
                     describes who raised this, not the record's state. -->
                <DetailTagPill
                  v-if="resource.vipRequest"
                  :label="t('vip')"
                  tone="warning"
                  size="sm"
                  icon="lucide-crown"
                />
                <span class="dv2-desc-time"
                  >{{
                    t('created_at_ago', {
                      date: datetime(resource.createdAt),
                      ago: timeago(resource.createdAt),
                    })
                  }}<template v-if="sourceLabel && !isSourceHidden">
                    via <span class="dv2-desc-source">{{ sourceLabel }}</span>
                  </template></span
                >
                <!-- Jumps to the description's own attachment list: expands the
                   description (which is what reveals the list), scrolls it into
                   view and flashes the chips, as the reference does. -->
                <span
                  v-if="attachmentCount"
                  class="dv2-desc-attachments flex shrink-0 items-center gap-1 ml-auto cursor-pointer"
                  role="button"
                  tabindex="0"
                  @click="focusAttachments"
                  @keydown.enter.space.prevent="focusAttachments"
                >
                  <MIcon name="lucide-paperclip" size="xs" />
                  {{ attachmentCount }}
                </span>
              </div>
              <!-- FlotoReadMore measures the content and only renders its toggle
                 when it actually exceeds the cap — the hand-rolled version showed
                 "View more" on a one-line description, only expanded (never
                 collapsed back), and hardcoded English. 4 lines at the 22.75px
                 this text computes to. -->
              <!-- ml-7 lines the text up under the requester name, past the
                   24px avatar; the toggle follows the text rather than being
                   pushed to the far edge of the pane. -->
              <!-- Always rendered, even with no description: the attachment list
                   lives in its slot, so a v-if here would strand the files of a
                   ticket that only ever carried attachments. Collapsed, that
                   slot is empty and measures under the cap, so no toggle
                   appears — the paperclip count is the only way in. -->
              <FlotoReadMore
                ref="descReadMoreRef"
                with-icon
                :height="4 * 23"
                class="ml-7 text-start text-[length:var(--text-base)]"
                @update:expanded="descExpanded = $event"
              >
                <!-- eslint-disable-next-line vue/no-v-html -- sanitized above -->
                <div
                  v-if="resource.description && !isDescriptionHidden"
                  class="dv2-desc-text"
                  v-html="descriptionSafe"
                />
                <!-- Inside the slot, so the toggle sits below the files as the
                     reference does. Gated on expansion: a collapsed description
                     shows only the paperclip count, and clicking it is what
                     brings this list on screen. -->
                <div v-if="showDescAttachments" ref="descAttachmentsRef" class="scroll-mt-4 !my-2">
                  <AttachmentList
                    :files="descAttachments"
                    :deletable="!attachmentsDisabled"
                    :highlighted="descAttachmentsHighlighted"
                    :zip-name="`${resource.name || 'attachments'}.zip`"
                    @remove="removeDescAttachment"
                  />
                </div>
              </FlotoReadMore>
            </div>

            <!-- AI Summary — above the tab bar as in the prototype. Request /
               service-catalog / problem, technician-only (hidden for
               requesters). SummariseSection self-hides without an AI license or
               a stored summary, so this only gates on who is looking. -->
            <div v-if="showSummary" class="dv2-summary-slot mx-[var(--detail-gutter)] mt-3">
              <SummariseSection :id="resource.id" :module-name="moduleName" />
            </div>
          </div>

          <!-- Whole tab region, bar included — my-approval replaces it with its own
               approval-scoped strip, pinned via the affix container passed here. -->
          <slot name="tabs" :get-affix-container="getTabsAffixContainer">
            <!-- Affixed against .detail-v2-left-scroll, not the window — the
                 column is the scroller, so Affix needs it as its container. -->
            <div class="detail-v2-tabs-wrap mt-3">
              <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
                <MTab
                  v-model:activeKey="localActiveTabKey"
                  size="small"
                  class="detail-v2-tab-bar detail-v2-tab-bar--sticky"
                >
                  <MTabPane v-for="tab in allowedTabs" :key="tab.id">
                    <template #tab>
                      <div class="flex items-center">
                        <span>{{ t(tab.name) }}</span>
                      </div>
                    </template>
                  </MTabPane>
                </MTab>
              </MAffix>
            </div>

            <!-- Tab body — grows inside .detail-v2-left-scroll rather than
               scrolling on its own. Parents that need full control of the tab
               content (the requester portal, whose tabs bind different
               module-names/props per tab) render it through the #tab-content
               slot; the default is the single dynamic tabComponent the
               technician detail drives. -->
            <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
              <slot name="tab-content" :active-tab-key="activeTabKey">
                <!-- Keyed so the parent can force a refetch. Switching to the tab you
                   are already on changes nothing, so after an add made from the
                   header the list would otherwise keep showing its pre-add fetch. -->
                <component
                  :is="tabComponent"
                  :key="tabRenderKey"
                  v-bind="tabComponentProps"
                  :disabled="
                    tabComponentProps.alwaysEditable
                      ? tabComponentProps.disabledByFormRules || false
                      : tabComponentProps.disabled || tabComponentProps.disabledByFormRules
                  "
                  :resource-id="resource.id"
                  :created-at="resource.createdAt"
                  :watcher="resource.watcher"
                  :group-id="resource.groupId"
                  :module-name="moduleName"
                  :resource="resource"
                  :has-stages="resource.requestType === 'service_request'"
                  :custom-rules="customRules"
                  :update-api="updateApi"
                  :single-field-rules-state-fn="singleFieldRulesStateFn"
                  @refresh="emit('refresh')"
                  @refresh-page="emit('refresh-page')"
                  @relation-added="emit('relation-added', $event)"
                  @relation-removed="emit('relation-removed', $event)"
                  @update:total-count="emit('update:total-count', $event)"
                  @solution-added="emit('solution-added', $event)"
                  @expansion-change="emit('expansion-change', $event)"
                  @edit-request-info-tab="emit('edit-request-info-tab')"
                />
              </slot>
            </div>
          </slot>
        </FlotoScrollView>
      </div>

      <!-- Resize handle -->
      <ResizeHandle @resize-start="startResize" />

      <!-- Right sidebar -->
      <SidebarV2
        :model-value="resource"
        :resource="resource"
        :resource-id="resource.id"
        :module-name="moduleName"
        :disabled="disabled"
        :is-portal="isPortal"
        :portal-panels="portalPanels"
        :access="sidebarAccess"
        :custom-rules="customRules"
        :allowed-fields="allowedFields"
        :hidden-fields="hiddenFields"
        :is-required-fn="isRequiredFn"
        :change-stage="changeStage"
        :is-ticket-closed="isTicketClosed"
        :is-ticket-resolve="isTicketResolve"
        :single-field-rules-state-fn="singleFieldRulesStateFn"
        :is-form-rules-available="isFormRulesAvailable"
        :is-allowed-to-edit-due-by="isAllowedToEditDueBy"
        :is-similarity-enabled="isSimilarityEnabled"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @update:model-value="handleSidebarChange"
        @panel-change="setActivePanel"
        @relation-added="handleRelationAdded"
        @edit="emit('edit-request-info-tab')"
      />
    </div>
    <GuidedTour
      v-model:open="isTourOpen"
      variant="detail"
      :steps="tourSteps"
      @finish="onTourFinish"
    />
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, inject, provide, onMounted, onUnmounted } from 'vue'
import moment from 'moment'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { useDetailLayout } from '@/composables/useDetailLayout'
import { useDetailTour } from '@/composables/useDetailTour'
import GuidedTour from '@/components/guided-tour.vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import { useChangeTypeComputed, useChangeTypeMethods } from '@/state/change-type/helpers'
import { useReleaseTypeComputed, useReleaseTypeMethods } from '@/state/release-type/helpers'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import { useSourceComputed, useSourceMethods } from '@/state/source/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { ticketStageLabel } from '@/utils/status'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { transformAttachment } from '@/data/attachment'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import constants from '@/constants'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'
import ResizeHandle from '@/components/resize-handle.vue'
import { smoothScrollIntoView } from '@/utils/smooth-scroll'
import ChangeStagesContainer from '../change-stages-container/change-stage-container.vue'
import SummariseSection from '@/modules/ticket/components/summarise-section.vue'
import AttachmentList from '@/components/attachments/attachment-list.vue'
import DetailTagPill from '@/components/detail-card/detail-tag-pill.vue'
import { useDetailShortcuts } from '@/composables/keyboard/useDetailShortcuts.js'
import { useIsApprovalDetailHost } from '@/composables/useApprovalDetailHost'

defineOptions({ name: 'TicketDetailV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'request' },
  disabled: { type: Boolean, default: false },
  isTicketClosed: { type: Boolean, default: false },
  isTicketResolve: { type: Boolean, default: false },
  isChangeDisabled: { type: Boolean, default: false },
  changeStage: { type: String, default: undefined },
  isAllowedToEditDueBy: { type: Boolean, default: true },
  isSimilarityEnabled: { type: Boolean, default: false },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  isFormRulesAvailable: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: 'work' },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
  /** Bump to force the active tab body to remount and refetch. */
  tabRenderKey: { type: Number, default: 0 },
  /** Relation counts keyed by related module, e.g. { request: 5, asset: 2 }. */
  relationCounts: { type: Object, default: () => ({}) },
  /** Approvals still awaiting a decision — shown in the Change/Release meta bar. */
  pendingApprovalCount: { type: Number, default: 0 },
  /** Custom rules — currently `allowedWorklogAccess`, read by WorkLogContainer. */
  customRules: { type: Object, default: () => ({}) },
  // ── Portal (requester) mode ──
  // Read-only requester surface: hides technician-only affordances — the inline
  // status picker, Add Relation, AI summary/sentiment, and the work-tracker / AI
  // / notifications sidebar panels (see SidebarV2). The requester-visible tabs
  // are supplied by the parent through the #tab-content slot instead of the
  // dynamic tabComponent, and field visibility/edit-access is driven by the
  // allowed-fields / hidden-fields / is-required-fn below.
  isPortal: { type: Boolean, default: false },
  portalPanels: { type: Array, default: () => ['properties'] },
  /** Approval screen: `{ panels, slaHistory }` this approver may see; unset = everything. */
  sidebarAccess: { type: Object, default: undefined },
  allowedFields: { type: Array, default: undefined },
  hiddenFields: { type: Array, default: () => [] },
  isRequiredFn: { type: Function, default: () => false },
})

const emit = defineEmits([
  'update:activeTabKey',
  'refresh',
  'refresh-page',
  'relation-added',
  'relation-removed',
  'update:total-count',
  'solution-added',
  'expansion-change',
  'edit-request-info-tab',
])

const { tc, t } = useI18n()

// Description is user-authored rich text — sanitize before v-html (stored-XSS).
const descriptionSafe = computed(() => sanitizeHtml(props.resource?.description || ''))

// Surface marker for descendants rendered through the generic tab slot (task
// rows, etc.) that need the V2 layout rather than the legacy one. A prop would
// have to be threaded through detail.vue's tabComponentProps and then two more
// shared containers that have no other reason to know about it.
provide('ticketDetailV2', true)

// The new detail UI renders this component, not the legacy detail.vue.
const router = useRouter()
const modulesStore = useModulesStore()
// Record shortcuts (close, reply, archive…) must not act on a record under approval.
const inApproval = useIsApprovalDetailHost()
if (!inApproval) {
  useDetailShortcuts({
    scope: 'ticket-detail',
    moduleName: props.moduleName,
    getRecordId: () => props.resource?.name,
    // Same route the header's copy button resolves (see header-v2.vue).
    getRecordUrl: () => {
      const params = { id: props.resource?.id }
      const route = props.isPortal
        ? modulesStore.getModuleRoute('support-portal', `view-${props.moduleName}`, { params })
        : modulesStore.getModuleRoute('ticket', 'view', {
            params: { ...params, ticketType: props.moduleName },
          })
      return window.location.origin + router.resolve(route).href
    },
  })
}

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'ticket-detail-v2-layout',
})
const { isTourOpen, tourSteps, onTourFinish } = useDetailTour({
  setActivePanel,
  tourKey: props.moduleName,
})
const { changeTypes } = useChangeTypeComputed()
const { fetchChangeTypes } = useChangeTypeMethods()
const { releaseTypes } = useReleaseTypeComputed()
const { fetchReleaseTypes } = useReleaseTypeMethods()
const { hasAiLicense } = useAiTextIntelligenceComputed()
const { sourceOptions } = useSourceComputed()
const { fetchSource } = useSourceMethods()

// Sources are admin-configurable master data, so the ticket only carries the id.
const sourceLabel = computed(
  () => sourceOptions.value.find((s) => s.id === props.resource?.sourceId)?.text || ''
)

const { requestStatus, problemStatus, changeStatus, releaseStatus } = useStatusComputed()
const { priorities } = usePriorityComputed()
const { technician } = useTechnicianComputed()

// A status id is only meaningful within its own module's list — same lookup
// primary-row-v2's meta bar uses.
const panelStatusList = computed(() => {
  if (props.moduleName === constants.PROBLEM) return problemStatus.value
  if (props.moduleName === constants.CHANGE) return changeStatus.value
  if (props.moduleName === constants.RELEASE) return releaseStatus.value
  return requestStatus.value
})

// A form-rule/config hide or the portal's requester field-access list: the same
// two gates the meta bar and the sidebar apply to a business field.
const isFieldHidden = (paramName) =>
  props.hiddenFields.includes(paramName) ||
  (!!props.allowedFields && !props.allowedFields.includes(paramName))

// Feeds the split-view tab's hover card with the same status/priority/assignee
// chips the meta bar shows, so the router-opened tab isn't stuck on its shimmer.
function mapPanelTabInfo(record) {
  const status = isFieldHidden('statusId')
    ? undefined
    : panelStatusList.value?.find((s) => s.id === record.statusId)
  const priority = isFieldHidden('priorityId')
    ? undefined
    : priorities.value?.find((p) => p.id === record.priorityId)
  const entries = []
  if (status) {
    // Change/Release statuses sit inside a stage — "Build: In Progress" —
    // read off the status itself, as the meta bar does.
    const stage = ticketStageLabel(props.moduleName, status.stage)
    const label = stage ? `${stage}: ${status.name}` : status.name
    entries.push({ key: 'status', label, color: status.color })
  }
  if (priority) entries.push({ key: 'priority', label: priority.name, color: priority.color })
  // Unassigned is a state worth showing; a technician whose name has not
  // loaded yet is not, so that case waits for the list to land.
  if (isFieldHidden('technicianId')) return { meta: { entries } }
  if (!record.technicianId) entries.push({ key: 'assignee', label: t('unassigned'), user: true })
  else {
    const assignee = technician.value(record.technicianId)?.name
    if (assignee) entries.push({ key: 'assignee', label: assignee, user: true })
  }
  return { meta: { entries } }
}

usePanelTabInfo(
  () => props.moduleName,
  () => props.resource,
  mapPanelTabInfo
)

const copiedField = ref(null)
const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

// The parent owns the follow-up: it refetches the relation counts, which both
// reveals the Relations tab and focuses it. Doing it here would race that
// refetch, since the tab does not exist yet at this point.
function handleRelationAdded(type) {
  emit('relation-added', type)
}

// Form-rule Hide / Disable for the description block, which the pre-v2
// additional-info panel honoured.
const isDescriptionHidden = computed(() => props.hiddenFields.includes('description'))
const areAttachmentsHidden = computed(() => props.hiddenFields.includes('fileAttachments'))
const isStatusHidden = computed(() => props.hiddenFields.includes('statusId'))
const isSourceHidden = computed(() => props.hiddenFields.includes('sourceId'))
const attachmentsDisabled = computed(
  () => !!(props.disabled || props.singleFieldRulesStateFn('fileAttachments').disable)
)

const visibleFileAttachments = computed(() =>
  areAttachmentsHidden.value ? [] : props.resource.fileAttachments || []
)

const attachmentCount = computed(() => visibleFileAttachments.value.length)

const descAttachments = computed(() =>
  visibleFileAttachments.value.map((a) => transformAttachment(a))
)

// Detaching from the description writes through the same updateApi as every
// other inline edit on this screen.
function removeDescAttachment(file) {
  props.updateApi({
    fileAttachments: (props.resource.fileAttachments || []).filter(
      (a) => a.refFileName !== file.refFileName
    ),
  })
}

const descReadMoreRef = ref(null)
const descAttachmentsRef = ref(null)
const descExpanded = ref(false)
const descAttachmentsHighlighted = ref(false)
let attachmentHighlightTimer
let attachmentScrollTimer

// Past FlotoReadMore's own re-measure, which mounting this list triggers: the
// slot text changes, so its onUpdated schedules calculateContentHeight() 450ms
// later, and that pass takes the container out of flow for a tick. Scrolling
// before it lands on a position the re-measure then invalidates.
const ATTACHMENT_SCROLL_DELAY_MS = 500

// Purely a function of expansion — including when there is no description at
// all, where the paperclip count is the only way in and "Read Less" the only way
// back out. Deliberately independent of anything the read-more measures: gating
// on its state mounted this list mid-measurement, which changed the slot text
// and retriggered the measure, looping forever.
const showDescAttachments = computed(() => descAttachments.value.length > 0 && descExpanded.value)

// The paperclip count is the way in to the list: expand, scroll, flash. Both
// timers are held so a second click restarts them rather than stacking, and so
// unmount can cancel them.
function focusAttachments() {
  descReadMoreRef.value?.expand()
  descExpanded.value = true
  descAttachmentsHighlighted.value = true
  clearAttachmentTimers()
  attachmentScrollTimer = setTimeout(() => {
    smoothScrollIntoView(descAttachmentsRef.value, { block: 'center' })
  }, ATTACHMENT_SCROLL_DELAY_MS)
  attachmentHighlightTimer = setTimeout(() => {
    descAttachmentsHighlighted.value = false
  }, 3000)
}

function clearAttachmentTimers() {
  clearTimeout(attachmentScrollTimer)
  clearTimeout(attachmentHighlightTimer)
}

// Same gate the V1 header uses: sentiment is an AI-licensed field and only
// exists on request-like modules.
const showSentiment = computed(
  () => hasAiLicense.value && !!props.resource.sentiment && isRequestModule.value && !props.isPortal
)

// Re-read the clock every minute so a countdown rendered on mount does not sit
// frozen for the life of the page (sla-status.vue ticks on the same interval).
const now = ref(moment())
let slaTimer
onMounted(() => {
  slaTimer = setInterval(() => {
    now.value = moment()
  }, 60000)

  // The meta bar names the change/release type, and these lists are otherwise
  // only loaded by their pickers — which live inside a sidebar section that may
  // never be expanded. Skipped once loaded.
  if (props.moduleName === constants.CHANGE && !changeTypes.value?.length) {
    fetchChangeTypes()
  }
  if (props.moduleName === constants.RELEASE && !releaseTypes.value?.length) {
    fetchReleaseTypes()
  }

  // The requester line names the source, and the list is otherwise only loaded
  // by its picker inside a sidebar section that may never be expanded. The
  // store skips the call once loaded.
  if (!sourceOptions.value.length) {
    fetchSource()
  }
})
onUnmounted(() => {
  clearInterval(slaTimer)
  clearAttachmentTimers()
})

const isChangeOrRelease = computed(
  () => props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE
)

const isRequestModule = computed(
  () => props.moduleName === constants.REQUEST || props.moduleName === constants.SERVICE_CATALOG
)

// Mirrors SummariseSection's own module allow-list — keep the two in step.
const showSummary = computed(() => isRequestModule.value && !props.isPortal)

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})

function handleSidebarChange(patch) {
  props.updateApi(patch)
}

// ── Form rules: re-run the on-load rules against a freshly edited resource ──
// The parent calls this through its template ref after the form-rules edit
// modal is submitted or cancelled. Ported from the legacy DetailView, which
// owned it before this shell replaced it — without a defineExpose the call
// site threw and the rules were never re-evaluated against the new values.
const formRulesContext = inject('formRulesContext', {
  fieldRulesState: {},
  hasTicketFormRules: false,
  hasServiceCatalogFormRules: false,
  executeFormRules: () => {},
})
const { loggedIn, isPortalLogin } = useAuthComputed()

const formRulesUserTypeFilter = computed(() => {
  if (!loggedIn.value) {
    return [userTypeMap['all'], userTypeMap['requester']]
  }
  if (isPortalLogin.value) {
    return [userTypeMap['all'], userTypeMap['requester'], userTypeMap['logged_in_user']]
  }
  return [userTypeMap['all'], userTypeMap['technician'], userTypeMap['logged_in_user']]
})

// Rules can branch on requester attributes, so the lookup is cached. Keyed by
// the id it was fetched for: an edit can change requesterId, and replaying the
// previous record would evaluate the rules against the wrong user.
let cachedRequester = { id: null, details: undefined }

async function handleExecuteFormRules(newValue) {
  if (!props.isFormRulesAvailable || !newValue || !Object.keys(newValue).length) return
  const execute = (details) =>
    formRulesContext.executeFormRules(newValue, {
      executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
      userTypes: formRulesUserTypeFilter.value,
      eventType: eventTypeMap['load'],
      requesterDetails: details,
    })

  // Change/Release carry no requester — run the rules rather than losing them
  // to a lookup on `undefined`.
  if (!newValue.requesterId) {
    execute(undefined)
    return
  }
  if (cachedRequester.id === newValue.requesterId) {
    execute(cachedRequester.details)
    return
  }
  try {
    const data = await getGlobalUserApi(newValue.requesterId, { archived: true })
    cachedRequester = { id: newValue.requesterId, details: data }
    execute(data)
  } catch (e) {
    console.error('Failed to fetch requester details:', e)
  }
}

defineExpose({ handleExecuteFormRules })
</script>

<style scoped>
/* .detail-v2-left-scroll / .detail-v2-left-header / .detail-v2-tab-bar--sticky
   / .detail-v2-tab-content--in-scroll-col: the shared V2 detail shell's
   single-outer-scroller variant (src/design/detail-layout.less), applied
   directly in the template — any module needing this layout shape can reuse
   the same classes. */

/* .dv2-desc-*: creator/description typography shared with project, in
   detail-v2-shell.less. */

/* .detail-v2-tabs-wrap / .detail-v2-tab-count: shared classes from
   detail-layout.less, applied directly in the template. */

/* SummariseSection self-hides (v-if on its root), leaving this wrapper's
   mt-3 as a phantom gap above the tab bar on request — the one module that
   renders the slot. Collapse it so every module spaces the tab bar the same. */
.dv2-summary-slot:not(:has(*)) {
  display: none;
}
</style>
