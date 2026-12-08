<template>
  <div
    ref="rootRef"
    class="cv2-root flex min-h-0 flex-auto flex-col"
    :class="{ 'cv2-root--compact': compact }"
  >
    <!-- AI Summary now lives above the tab bar in detail-v2.vue (prototype),
         not inside this tab. -->

    <!-- Sub-filter (sticky under the tab bar).
         Load More marks the older history, so it sits on whichever end that
         history is on — top when oldest-first, bottom when newest-first. Both
         placements live OUTSIDE the thread scroller, so the pill holds its end
         of the panel while the conversation scrolls under it. Each rides inside
         the sticky element already pinned at that end (this wrap, and the
         bottom dock below) — parked as a bare sibling it stayed put only while
         the column behind it did, and scroll chaining out of the thread slid it
         under this filter. -->
    <!-- pt-0 in a drawer: the drawer title already provides the gap, and the
         extra 12px only pushed the toolbar strip off its own rule. -->
    <div class="cv2-filter-wrap" :class="{ 'pt-0': compact }">
      <ConversationSubFilter
        v-model:subTab="subTab"
        :compact="compact"
        :audience="audienceFilter"
        :count="compact ? totalCount : null"
        :type-options="filterTypeOptions"
        :active-type="filters.conversationType"
        :sort-desc="sortDesc"
        @search="onKeyword"
        @type-change="onType"
        @toggle-sort="sortDesc = !sortDesc"
      />
      <ConversationActivityPill
        v-if="hasMore && !sortDesc"
        :label="remainingLabel"
        :loading="loadingMore"
        data-testid="conversation-load-more"
        @click="loadMore"
      />
    </div>

    <!-- Thread — a plain list that GROWS, so the detail column's scroller is the
         only one on the page and the whole record scrolls as one, the way every
         other tab already behaves. Load More stays reachable without a bound
         here because it rides inside whichever sticky end its history is on
         (the filter wrap above, or the bottom dock), never at the end of the
         list. In a drawer (`compact`) there is no column to scroll, so the
         thread becomes its own scroller — see the --compact rules below. -->
    <div ref="threadRef" class="cv2-thread">
      <FlotoContentLoader
        :loading="loading && !conversations.length"
        skeleton="card-list"
        class="cv2-loader min-h-0 flex-[1_0_auto]"
      >
        <div v-if="scrollerRows.length" class="cv2-list pt-2 pb-3">
          <template v-for="row in scrollerRows" :key="row.rowId">
            <div>
              <!-- Work item — conclusion only; see scrollerRows -->
              <ConversationItemV2
                v-if="row.rowKind === 'work'"
                :type="row.workType"
                :disabled="disabled"
                :text="row.work.text"
                :created-at="row.work.createdAt"
                :attachments="row.work.fileAttachments || []"
                :owner="row.work.owner"
                :use-private-indicator="usePrivateIndicator"
                :can-edit="WORK_HANDLERS[row.workType].canEdit()"
                :can-delete="WORK_HANDLERS[row.workType].canEdit()"
                :rich-box-rows="richBoxRows"
                @edit="WORK_HANDLERS[row.workType].edit()"
                @delete="WORK_HANDLERS[row.workType].remove()"
              />

              <!-- Collapsed older-activity group -->
              <ConversationActivityPill
                v-else-if="row.rowKind === 'collapsed'"
                :label="`${row.collapsed.count} activities`"
                :avatars="row.collapsed.avatars"
                @click="collapsedExpanded = true"
              />

              <!-- Date separator -->
              <!-- Hairlines fade out away from the label, matching the activity
                   pill's rules (conversation-activity-pill.vue) — the two sit in
                   the same thread, so a flat line read as a different divider. -->
              <div v-else-if="row.rowKind === 'sep'" class="flex items-center gap-4 px-6 pt-2 pb-6">
                <div
                  class="h-px flex-1 rounded-sm opacity-40 bg-gradient-to-r from-transparent to-[var(--detail-border)]"
                />
                <span class="cv2-date-label">{{ row.label }}</span>
                <div
                  class="h-px flex-1 rounded-sm opacity-40 bg-gradient-to-r from-[var(--detail-border)] to-transparent"
                />
              </div>

              <!-- Conversation item -->
              <ConversationItemV2
                v-else
                :id="row.item.id"
                :disabled="disabled"
                :type="row.item.type"
                :can-edit="row.item.canEdit || row.item.conversationState === 'draft'"
                :can-delete="row.item.canDelete"
                :is-deletable="isDeletable"
                :is-private="row.item.isPrivate"
                :text="row.item.text"
                :created-at="row.item.createdAt"
                :attachments="row.item.fileAttachments"
                :owner="row.item.owner"
                :rating="row.item.rating"
                :field-value-details="row.item.fieldValueDetails"
                :subject="row.item.subject"
                :resource="resource"
                :email-ids="row.item.emailIds"
                :cc-email-ids="row.item.ccEmailIds"
                :sentiment="row.item.sentiment"
                :use-private-indicator="usePrivateIndicator"
                inline-edit
                :allow-save-in-draft="conversationCanSaveInDraft"
                :is-draft="row.item.conversationState === 'draft'"
                :update="updateItem"
                :rich-box-rows="richBoxRows"
                :allow-templates="allowTemplates"
                :allow-knowledges="allowInsertKnowledges"
                :module-name="moduleName"
                :default-email-send-config-id="defaultOutgoingEmail.id"
                @delete="deleteItem(row.item)"
                @forward="handleForwardConversation"
                @reply="handleForwardConversation($event, 'technician_to_requester')"
                @retry-sentiment="refresh"
              />
            </div>
          </template>
        </div>

        <!-- `small` in a drawer: the full block overwhelms a narrow panel. -->
        <DetailEmptyState
          v-if="!hasAnyContent && !loading"
          :size="compact ? 'small' : 'default'"
          icon="lucide-message-square"
          :title="emptyTitle"
          :subtitle="emptySubtitle"
        />
      </FlotoContentLoader>
    </div>

    <!-- Bottom dock — carries the stickiness for everything pinned to this end,
         so the pill stays put even on a ticket with no reply footer.
         In a drawer it is ruled off from the thread, full-bleed like the
         toolbar strip at the other end; the Work tab needs no rule because its
         reply bar floats as its own shadowed card. -->
    <div
      class="cv2-bottom-dock"
      :class="{ '-mx-3 border-t border-[var(--detail-border)] px-3': compact }"
    >
      <ConversationActivityPill
        v-if="hasMore && sortDesc"
        :label="remainingLabel"
        :loading="loadingMore"
        data-testid="conversation-load-more"
        @click="loadMore"
      />

      <!-- Fixed reply footer -->
      <div
        v-if="!disabled && (createOptions.length || currentConversationType)"
        class="cv2-footer pt-2 pb-3"
      >
        <Transition name="cv2-footer-fade" mode="out-in">
          <div v-if="currentConversationType" key="editor" ref="editorEl" class="cv2-editor">
            <AddBox
              ref="addBoxRef"
              :resource="resource"
              :compact="compact"
              :processing="processing"
              :conversation-type="currentConversationType"
              :is-private="isAddingPrivateConversation"
              v-bind="currentConversation"
              :allow-templates="allowTemplates"
              :allow-subject="allowSubject"
              :allow-email="allowEmail"
              :allow-cc-email="allowCcEmail"
              :allow-outgoing-email="allowOutgoingEmail"
              :module-name="moduleName"
              :allow-knowledges="allowInsertKnowledges"
              :rich-box-rows="richBoxRows"
              :latest-replay="latestReplay"
              :forward-defalut-content="forwardDefaultContent"
              :show-note-as-first-response="showNoteAsFirstResponse"
              :allow-save-in-draft="conversationCanSaveInDraft"
              :default-email-send-config-id="defaultOutgoingEmail.id"
              :default-outgoing-email="defaultOutgoingEmail"
              @update="handleUpdateWork"
              @submit="handleAddSubmit"
              @remove="resetConversationState"
            >
              <!-- autoOpenEditor keeps one composer permanently open, so its
                   header would offer a close that only reopens itself. A
                   single-type drawer thread names the composer in its own
                   title, so the header is redundant there too. -->
              <template v-if="!autoOpenEditor && !compact" #editor-actions>
                <EditorHeader
                  :title="currentConversationType.name"
                  :fullscreen="editorFullscreen"
                  @toggle-fullscreen="toggleEditorFullscreen"
                  @close="resetConversationState"
                >
                  <template #before-actions>
                    <span v-if="isAddingPrivateConversation" class="cv2-editor-private">
                      <MIcon name="lock-alt" size="sm" />
                      {{ t('not_visible_to_requester') }}
                    </span>
                  </template>
                </EditorHeader>
              </template>
            </AddBox>
          </div>

          <!-- Single-type drawer thread: one placeholder standing in for the
               composer, since there is nothing to choose between. -->
          <MButton
            v-else-if="compact"
            key="placeholder"
            variant="transparent"
            :shadow="false"
            class="block h-auto! w-full! rounded-lg! border! border-[var(--detail-border)]! bg-[var(--card-background-color)]! px-4! py-2.5! text-left! text-[length:var(--text-base)]! font-normal! text-[var(--detail-text-muted)]! hover:border-[var(--detail-accent)]! hover:text-[var(--detail-text-secondary)]!"
            @click="openDefaultEditor"
          >
            {{ placeholderLabel }}
          </MButton>

          <!-- Collapsed quick-action bar -->
          <div v-else key="bar" class="cv2-reply-bar">
            <FlotoUserAvatar size="24" :disabled="true" :user-id="currentUserId" class="shrink-0" />
            <!-- A thread whose only type has no quick-action command (approval comments)
                 would otherwise show a bar with nothing to click. -->
            <MButton
              v-if="!replyType && !quickActions.length"
              variant="transparent"
              :shadow="false"
              class="cv2-quick flex-1! justify-start! font-normal! text-[var(--detail-text-muted)]!"
              data-testid="conversation-placeholder"
              @click="openDefaultEditor"
            >
              {{ placeholderLabel }}
            </MButton>
            <MDropdown v-if="replyType" placement="topLeft">
              <template #trigger>
                <MButton variant="transparent" :shadow="false" class="cv2-quick cv2-quick-ai">
                  <AiGradientIcon name="ask-ai" class="cv2-ai-icon" />
                  <span>{{ t('reply_with_ai') }}</span>
                  <MIcon name="lucide-chevron-up" size="sm" />
                </MButton>
              </template>
              <template #menu>
                <MMenu class="action-menu ai-assist-menu p-1-5" :selectable="false">
                  <MMenuItem
                    v-for="option in replyToneOptions"
                    :key="option.id"
                    @click="startAiReply(option.id)"
                  >
                    <div id="action-menu-child">
                      <MIcon
                        :name="option.icon"
                        size="1x"
                        fixed-width
                        class="action-menu-icon"
                        :style="{ color: option.colour }"
                      />
                      <span class="action-menu-text">{{ option.name }}</span>
                    </div>
                  </MMenuItem>
                </MMenu>
              </template>
            </MDropdown>
            <MButton
              v-for="action in quickActions"
              :key="action.cmd"
              variant="transparent"
              :shadow="false"
              class="cv2-quick"
              @click="setAddConversationType(action.type)"
            >
              <MIcon :name="action.icon" size="sm" />
              <span>{{ action.label }}</span>
            </MButton>
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onActivated,
  onDeactivated,
  onBeforeUnmount,
  nextTick,
} from 'vue'
import { sortBy as _sortBy, orderBy } from 'lodash'
import Bus from '@utils/emitter'
import { useEditorFullscreen } from '@/composables/useEditorFullscreen'
import {
  getDefaultOutgoingEmailApi,
  updateSolutionApi,
  updateConclusionApi,
  updateDiagnosisApi,
  getWorkApi,
  addConversationApi,
  updateConversationApi,
  deleteConversationApi,
  getConversationsApi,
} from '../api'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { ConversationType } from '../conversation-types'
import AddBox from '../conversation-add-box.vue'
import AiGradientIcon from '@/components/ai/ai-gradient-icon.vue'
import ConversationActivityPill from './conversation-activity-pill.vue'
import ConversationItemV2 from './conversation-item-v2.vue'
import ConversationSubFilter from './conversation-sub-filter.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import EditorHeader from '@/components/editor-header/editor-header.vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useEdgeAutoScrollSelection } from '@/composables/useEdgeAutoScrollSelection'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import constants from '@/constants'

defineOptions({ name: 'ConversationContainerV2' })

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  searchable: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  hideSearchBar: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
  moduleName: { type: String, required: true },
  allowedTypes: { type: Array, default: () => [] },
  excludedTypes: { type: Array, default: () => ['requestor_to_technician'] },
  allowTemplates: { type: Boolean, default: false },
  allowKnowledges: { type: Boolean, default: false },
  usePrivateIndicator: { type: Boolean, default: false },
  richBoxRows: { type: Number, default: 8 },
  stickySearch: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
  excludedTypesForCreate: { type: Array, default: undefined },
  allowSaveInDraft: { type: Boolean, default: false },
  canCreate: { type: Boolean, default: true },
  canAddReview: { type: Boolean, default: false },
  applyAddedByFilter: { type: Boolean, default: false },
  /** Technician/requester audience tabs; off for records that have no requester. */
  audienceFilter: { type: Boolean, default: true },
  isDeletable: { type: Boolean, default: true },
  parentModuleName: { type: String, default: constants.REQUEST },
  // Drawer/panel presentation: single-type toolbar and no viewport-derived
  // height cap — the host bounds the thread instead.
  compact: { type: Boolean, default: false },
  // Threads with a single conversation type have no quick-action bar to open
  // the composer from, so keep it open instead of hiding it behind one.
  autoOpenEditor: { type: Boolean, default: false },
  emptyTitle: { type: String, default: 'No Conversations Yet' },
  emptySubtitle: {
    type: String,
    default: 'Replies, forwards and internal notes on this ticket will appear here.',
  },
})

const emit = defineEmits(['refresh', 'work-received', 'solution-added', 'update:total-count'])

const { t } = useI18n()

const systemUserId = -93102
const currentConversationType = ref(null)
// Expand drives the rich editor's own fullscreen, so only the editor expands; the
// element bound below is the card, purely as the lookup root for that button.
const {
  isFullscreen: editorFullscreen,
  elementRef: editorEl,
  toggle: toggleEditorFullscreen,
  exitIfActive: exitEditorFullscreen,
} = useEditorFullscreen()
const addBoxRef = ref(null)

// Mirrors the in-editor AI Assist menu so the collapsed bar offers the same four
// replies, with the prototype's per-action colours.
const replyToneOptions = computed(() => [
  { id: 'acknowledge', name: t('acknowledge'), icon: 'check-circle', colour: 'var(--green-600)' },
  {
    id: 'request_additional_details',
    name: t('request_additional_details'),
    icon: 'lucide-file-text',
    colour: 'var(--blue-600)',
  },
  { id: 'follow_up', name: t('follow_up'), icon: 'lucide-mail', colour: 'var(--orange-600)' },
  {
    id: 'request_closure_confirmation',
    name: t('request_closure_confirmation'),
    icon: 'times-circle',
    colour: 'var(--red-600)',
  },
])

// AddBox -> rich editor -> AI popover mounts behind a <Transition> and AiEditor
// initialises async, so one nextTick is not enough — poll, and give up rather than hang.
const AI_REPLY_READY_TIMEOUT = 3000

const startAiReply = async (tone) => {
  await setAddConversationType(replyType.value)
  await nextTick()

  const deadline = Date.now() + AI_REPLY_READY_TIMEOUT
  while (Date.now() < deadline) {
    if (addBoxRef.value?.runAiReply?.(tone)) return
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}
const processing = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const conversations = ref([])
const totalCount = ref(0)
const solution = ref({})
const conclusion = ref({})
const diagnosis = ref({})
const pendingConversationContent = ref({})
const filters = ref({})
const subTab = ref('all')
// Newest on top by default; the toolbar toggle flips to oldest-first.
const sortDesc = ref(true)
const collapsedExpanded = ref(false)
const latestReplay = ref({})
const forwardDefaultContent = ref({})
const showNoteAsFirstResponse = ref(false)
const defaultOutgoingEmail = ref({})
const showForwardOption = ref(false)
const showReplyOption = ref(false)
const threadRef = ref(null)
const rootRef = ref(null)

const { isPortalLogin, user } = useAuthComputed()
const { technician } = useTechnicianComputed()
const { allowRequesterToAccessSolution } = useSupportPortalConfigComputed()
const { allowConversationSaveInDraft } = useTaskPermissions()
const { tenantPrefrences } = usePreferenceComputed()
useEdgeAutoScrollSelection('.cv2-thread')

const currentUserId = computed(() => user.value?.id)

const technicianDetails = (id) => {
  const techUser = technician.value(id)
  return techUser.id ? technician.value(id) : undefined
}

const availableTypes = computed(() => {
  let types = _sortBy(
    Object.values(ConversationType()).filter((c) => c.modules.includes(props.moduleName)),
    'order'
  )
  if (props.allowedTypes.length) {
    types = types.filter((c) => props.allowedTypes.includes(c.type))
  }
  if (props.excludedTypes.length) {
    types = types.filter((c) => !props.excludedTypes.includes(c.type))
  }
  return types
})

const createOptions = computed(() =>
  availableTypes.value
    .filter((c) => c.canCreate !== false)
    .filter((c) => {
      const excluded = ['solution', 'conclusion', 'diagnosis']
      if (showForwardOption.value || showReplyOption.value) return true
      if (isPortalLogin.value) {
        if (
          ['requestor_to_technician', 'comment_on_approval', 'note']
            .concat(
              props.moduleName === constants.PROJECT
                ? ['collaborate']
                : props.moduleName === constants.TASK
                  ? ['comment_on_task']
                  : []
            )
            .includes(c.type)
        ) {
          return true
        }
        return c.type === 'review' && props.canAddReview
      }
      if (c.type === 'review') return props.canAddReview
      if (props.excludedTypesForCreate && !props.excludedTypesForCreate.includes(c.type)) {
        return false
      }
      if (!excluded.includes(c.type)) return true
      return true
    })
)

const filterTypeOptions = computed(() =>
  availableTypes.value.filter((f) => !['solution', 'conclusion', 'diagnosis'].includes(f.type))
)

// The prototype's fixed reply bar: Reply · Forward · Collaborate · Note. Conclusion only
// exists on user surveys, which open it from here as the V1 thread's button did.
const replyType = computed(() => createOptions.value.find((c) => c.command === 'reply') || null)
const quickActions = computed(() => {
  const byCommand = {}
  createOptions.value.forEach((c) => {
    if (c.command) byCommand[c.command] = c
  })
  return ['reply', 'forward', 'collaborate', 'note', 'conclusion']
    .filter((cmd) => byCommand[cmd])
    .map((cmd) => ({
      cmd,
      type: byCommand[cmd],
      icon: byCommand[cmd].icon,
      label: byCommand[cmd].name,
    }))
})

const conversationCanSaveInDraft = computed(() => {
  if (
    currentConversationType.value &&
    ['solution', 'conclusion', 'diagnosis', 'note'].includes(currentConversationType.value.type)
  ) {
    return false
  }
  return props.allowSaveInDraft && allowConversationSaveInDraft.value
})

const allowSubject = computed(() =>
  ['forward_notification'].includes(currentConversationType.value?.type ?? '')
)
const allowEmail = computed(() =>
  ['forward_notification', 'technician_to_requester'].includes(
    currentConversationType.value?.type ?? ''
  )
)
const allowCcEmail = computed(() => allowEmail.value)
const allowOutgoingEmail = computed(() => allowEmail.value)

const isAddingPrivateConversation = computed(
  () =>
    !!currentConversationType.value &&
    props.moduleName === constants.REQUEST &&
    ['diagnosis', 'note', 'collaborate'].includes(currentConversationType.value.type)
)

const allowInsertKnowledges = computed(() =>
  ['solution', 'conclusion'].includes(currentConversationType.value?.type)
    ? true
    : props.allowKnowledges
)

const canEditConclusion = computed(
  () => !props.excludedTypesForCreate || props.excludedTypesForCreate.indexOf('conclusion') >= 0
)

const currentConversation = computed(() => {
  const currentType = currentConversationType.value?.type
  if (currentType === 'diagnosis') {
    return { value: diagnosis.value.text, fileAttachments: diagnosis.value.fileAttachments || [] }
  }
  if (currentType === 'solution') {
    return { value: solution.value.text, fileAttachments: solution.value.fileAttachments || [] }
  }
  if (currentType === 'conclusion') {
    return { value: conclusion.value.text, fileAttachments: conclusion.value.fileAttachments || [] }
  }
  if (currentType && pendingConversationContent.value[currentType]) {
    return {
      value: pendingConversationContent.value[currentType].text,
      fileAttachments: pendingConversationContent.value[currentType].fileAttachments || [],
    }
  }
  return {}
})

// ── List derivation: sub-tab filter → sort → date groups → collapse older ──
const KEEP_GROUPS = 3

// Keyed on conversationType, not isPrivate: isPrivate marks internal notes, so it
// filed every public technician reply under "Requester".
const SUB_TAB_TYPES = {
  technician: ['technician_to_requester'],
  requester: ['requestor_to_technician'],
}

const filteredConversations = computed(() => {
  const sorted = orderBy(conversations.value, ['createdAt'], [sortDesc.value ? 'desc' : 'asc'])
  const types = SUB_TAB_TYPES[subTab.value]
  if (!types) return sorted
  return sorted.filter((i) => types.includes(i.type))
})

const dayLabel = (ts) => {
  const d = new Date(ts)
  const now = new Date()
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diffDays = Math.round((startOf(now) - startOf(d)) / 86400000)
  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} Days Ago`
  // Date only (no time) so same-day items share one separator and group.
  return datetime(ts, 'ddd, MMM DD, YYYY', false)
}

const timelineData = computed(() => {
  const groups = []
  let last = null
  filteredConversations.value.forEach((item) => {
    const label = dayLabel(item.createdAt)
    if (!last || last.label !== label) {
      last = { label, items: [] }
      groups.push(last)
    }
    last.items.push(item)
  })

  // The pill claims "N older activities", which is only true once the whole
  // thread is loaded. While pages remain, Load More owns the older history.
  if (groups.length <= KEEP_GROUPS || collapsedExpanded.value || hasMore.value) {
    return { collapsed: null, groups }
  }
  // The oldest groups swap ends with the sort, so slicing from the head
  // unconditionally would hide the newest activity under a descending sort.
  const collapseCount = groups.length - KEEP_GROUPS
  const collapsedGroups = sortDesc.value
    ? groups.slice(KEEP_GROUPS)
    : groups.slice(0, collapseCount)
  const collapsedItems = collapsedGroups.flatMap((g) => g.items)
  const avatars = [...new Set(collapsedItems.map((i) => i.owner).filter(Boolean))].slice(0, 3)
  return {
    collapsed: { count: collapsedItems.length, avatars, atEnd: sortDesc.value },
    groups: sortDesc.value ? groups.slice(0, KEEP_GROUPS) : groups.slice(collapseCount),
  }
})

// Flatten work items + collapsed pill + date-separators + conversation items
// into ONE ordered list the thread renders directly.
const scrollerRows = computed(() => {
  const rows = []
  // Diagnosis and solution are deliberately absent — each has its own tab, and
  // rendering them here showed the same work twice. Composing them still lives here.
  if (conclusion.value.text) {
    rows.push({
      rowKind: 'work',
      rowId: 'work-conclusion',
      workType: 'conclusion',
      work: conclusion.value,
    })
  }
  const t = timelineData.value
  const pill = { rowKind: 'collapsed', rowId: 'collapsed', collapsed: t.collapsed }
  if (t.collapsed && !t.collapsed.atEnd) rows.push(pill)
  t.groups.forEach((g) => {
    rows.push({ rowKind: 'sep', rowId: `sep-${g.label}`, label: g.label })
    g.items.forEach((item) => rows.push({ rowKind: 'item', rowId: `item-${item.id}`, item }))
  })
  if (t.collapsed && t.collapsed.atEnd) rows.push(pill)
  return rows
})

// Per-work-type edit/delete wiring for the flattened 'work' rows. Conclusion
// only — see scrollerRows for why diagnosis and solution no longer render.
const WORK_HANDLERS = {
  conclusion: {
    edit: () => editConclusion(),
    remove: () => deleteConclusion(),
    canEdit: () => canEditConclusion.value,
  },
}

// Mirrors what scrollerRows actually renders — counting a solution or diagnosis
// here would suppress the empty state on a thread that shows nothing.
const hasAnyContent = computed(() => conversations.value.length > 0 || !!conclusion.value.text)

// ── Data ──
// Matches the old FlotoCrudContainer's `per-page="5"` + loadmore pagination.
const PAGE_SIZE = 5

const remainingCount = computed(() => Math.max(0, totalCount.value - conversations.value.length))
const hasMore = computed(() => remainingCount.value > 0)

// Counts down as pages load. Hardcoded like the rest of this page's reference
// copy; the backend locale bundle has no key for this wording.
const remainingLabel = computed(
  () => `${remainingCount.value} ${remainingCount.value === 1 ? 'older comment' : 'older comments'}`
)

// ALWAYS newest-first however the thread is displayed, so the loaded set stays the
// contiguous "newest N" — that is what lets Load More swap ends with the sort.
const FETCH_SORT = '-createdTime'

// `size` lets refresh() re-fetch every page the user has already loaded in one
// request, so an add/edit/delete doesn't collapse the thread back to page 1.
const loadConversations = async ({ append = false, size = PAGE_SIZE } = {}) => {
  const offset = append ? conversations.value.length : 0
  const flag = append ? loadingMore : loading
  flag.value = true
  try {
    const data = props.fetchFn
      ? await props.fetchFn(size, offset, FETCH_SORT, filters.value)
      : await getConversationsApi(
          props.moduleName,
          props.resourceId,
          { ...filters.value, sortBy: FETCH_SORT },
          size,
          offset
        )
    const items = data.items || []
    conversations.value = append ? conversations.value.concat(items) : items
    totalCount.value = data.total ?? conversations.value.length
    // Feeds the tab header's badge — the thread only ever holds a page, so the
    // server total is the only honest source for it.
    emit('update:total-count', totalCount.value)
    if ((tenantPrefrences.value.populateLastConversationInReply || {}).value === true) {
      getLatestReplayFromList(conversations.value)
    }
    getNoteAsFirstResponse(conversations.value)
  } catch (e) {
    // API errors surface via the global interceptor toast; keep the thread in its
    // last-good state (self-managed fetch, so nothing else catches this).
  } finally {
    flag.value = false
  }
}

// Oldest-first prepends above the viewport, shoving the row being read down. Pin it
// by restoring the distance from the bottom, which the prepend leaves untouched.
const loadMore = async () => {
  const el = threadRef.value
  const anchor = el && !sortDesc.value ? el.scrollHeight - el.scrollTop : null
  await loadConversations({ append: true })
  if (anchor === null) return
  await nextTick()
  el.scrollTop = el.scrollHeight - anchor
}

const refresh = () => loadConversations({ size: Math.max(PAGE_SIZE, conversations.value.length) })

// Page 1 is the newest messages, so open on them rather than on whichever end
// scrollTop 0 happens to be — the thread reads bottom-up when oldest-first.
const reload = async () => {
  await loadConversations()
  await nextTick()
  scrollThreadToNewest()
}

const onKeyword = (keyword) => {
  filters.value = { ...filters.value, keyword: keyword || undefined }
  reload()
}
const onType = (type) => {
  filters.value = { ...filters.value, conversationType: type || undefined }
  reload()
}

const getNoteAsFirstResponse = (items) => {
  const published = items.filter((i) => i.conversationState === 'published')
  const hasReply = published.some((i) => i.type === 'technician_to_requester')
  const hasNoteFirst = published.some((i) => i.noteAsFirstResponse)
  showNoteAsFirstResponse.value = !(hasReply || hasNoteFirst)
}

const getRequester = async (userId) => {
  if (!userId) return { name: '' }
  const u = technician.value(userId)
  if (u?.id || userId === systemUserId) return { name: u?.name || '' }
  return await getGlobalUserApi(userId, { archived: true })
}

const prepareLatestReplay = async () => {
  const requester = technicianDetails(props.resource?.requesterId)
  const base = { text: props.resource?.description, createdAt: props.resource?.createdAt }
  if (requester) {
    latestReplay.value = {
      ...base,
      owner: `${requester.name} ${requester.email ? `(${requester.email})` : ''}`,
    }
  } else {
    const u = await getRequester(props.resource?.requesterId)
    latestReplay.value = { ...base, owner: `${u.name} ${u.email ? `(${u.email})` : ''}` }
  }
}

const prepareForwardContent = async () => {
  if (props.resource?.description || props.resource?.fileAttachments?.length) {
    const requester = technicianDetails(props.resource?.requesterId)
    const base = {
      text: props.resource?.description,
      createdAt: props.resource?.createdAt,
      attachments: props.resource?.fileAttachments,
      subject: props.resource?.subject,
    }
    if (requester) {
      forwardDefaultContent.value = {
        ...base,
        owner: `${requester.name} ${requester.email ? `(${requester.email})` : ''}`,
      }
    } else {
      const u = await getRequester(props.resource?.requesterId)
      forwardDefaultContent.value = { ...base, owner: `${u.name} ${u.email ? `(${u.email})` : ''}` }
    }
  }
}

const getLatestReplayFromList = async (items) => {
  const replayList = items.filter(
    (i) =>
      ['technician_to_requester', 'requestor_to_technician'].includes(i.type) &&
      i.conversationState === 'published'
  )
  const latest = orderBy(replayList, ['createdAt'], ['desc'])[0]
  if (latest) {
    const owner = technicianDetails(latest.owner)
    if (owner) {
      latestReplay.value = {
        text: latest.text,
        createdAt: latest.createdAt,
        owner: `${owner.name} ${owner.email ? `(${owner.email})` : ''}`,
        fromTechnician: true,
      }
    } else if (latest.owner === systemUserId) {
      latestReplay.value = { text: latest.text, createdAt: latest.createdAt, owner: 'System' }
    } else {
      const u = await getRequester(latest.owner)
      latestReplay.value = {
        text: latest.text,
        createdAt: latest.createdAt,
        owner: `${u.name} ${u.email ? `(${u.email})` : ''}`,
      }
    }
  } else if (props.resource?.description) {
    await prepareLatestReplay()
  }
}

// Reply and forward write the outgoing server into their quoted trail once, as the add box
// mounts, so they wait while the default server is still loading. The latest open wins.
const QUOTES_OUTGOING_SERVER = ['technician_to_requester', 'forward_notification']
let outgoingEmailLoading = null
let latestOpen = 0
const afterOutgoingServer = (type, open) => {
  const request = ++latestOpen
  const pending = QUOTES_OUTGOING_SERVER.includes(type) && outgoingEmailLoading
  if (!pending) return open()
  // A box opened directly meanwhile (e.g. a work-tab edit) wins over the waiting one.
  const shownWhenAsked = currentConversationType.value
  return pending.then(() => {
    if (request === latestOpen && currentConversationType.value === shownWhenAsked) open()
  })
}

const setAddConversationType = (c) => {
  if (!props.canCreate) return
  return afterOutgoingServer(c.type, () => {
    currentConversationType.value = c
    nextTick(scrollThreadToNewest)
  })
}

// Newest message is the bottom oldest-first, the top newest-first. The thread is
// normally its own scroller; walk up in case that bound is ever lifted.
const scrollThreadToNewest = () => {
  let el = threadRef.value
  while (el) {
    if (el.scrollHeight > el.clientHeight && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
      el.scrollTop = sortDesc.value ? 0 : el.scrollHeight
      return
    }
    el = el.parentElement
  }
}

// The drawer thread has exactly one create option, so its name is the label.
const placeholderLabel = computed(() =>
  t('start_typing_value', { value: (createOptions.value[0]?.name || '').toLowerCase() })
)

// nextTick so it runs after the reset that cleared the previous composer.
const openDefaultEditor = () =>
  nextTick(() => {
    if (createOptions.value.length) setAddConversationType(createOptions.value[0])
  })

const resetConversationState = async () => {
  // Exit BEFORE unmounting: the fullscreen element lives inside this card, so
  // clearing state first leaves the browser fullscreen with nothing to paint.
  await exitEditorFullscreen()
  currentConversationType.value = null
  pendingConversationContent.value = {}
  showForwardOption.value = false
  showReplyOption.value = false
  if (props.autoOpenEditor) openDefaultEditor()
}

const handleForwardConversation = async (data, type = 'forward_notification') => {
  if (type === 'forward_notification') showForwardOption.value = true
  else if (type === 'technician_to_requester') showReplyOption.value = true

  const target = createOptions.value.find((c) => c.type === type)
  if (!target) return
  // The content below is sent to the add box, so it must be open first.
  await setAddConversationType(target)

  let content
  const owner = technicianDetails(data.owner)
  if (owner) {
    content = {
      text: data.text,
      createdAt: data.createdAt,
      owner: `${owner.name} ${owner.email ? `(${owner.email})` : ''}`,
      fromTechnician: true,
      attachments: data.attachments,
    }
  } else if (data.owner === systemUserId) {
    content = {
      text: data.text,
      createdAt: data.createdAt,
      owner: 'System',
      attachments: data.attachments,
    }
  } else {
    const u = await getRequester(data.owner)
    content = {
      text: data.text,
      createdAt: data.createdAt,
      owner: `${u.name} ${u.email ? `(${u.email})` : ''}`,
      attachments: data.attachments,
    }
  }

  setTimeout(() => {
    Bus.emit(`app:conversation:${type === 'forward_notification' ? 'forward' : 'reply'}:content`, {
      ...content,
      subject: data.subject || props.resource?.subject,
      ...(type === 'technician_to_requester'
        ? { emailIds: data.emailIds, ccEmailIds: data.ccEmailIds }
        : {}),
    })
    showForwardOption.value = false
    showReplyOption.value = false
  }, 500)
}

const handleAddSubmit = async (data) => {
  processing.value = true
  try {
    await addConversationApi(props.moduleName, props.resourceId, {
      ...data,
      type: currentConversationType.value?.type,
      name: currentConversationType.value?.name,
    })
    await resetConversationState()
    emit('refresh')
    await refresh()
    nextTick(scrollThreadToNewest)
  } finally {
    processing.value = false
  }
}

const handleUpdateWork = async (data, saveAndAddToKnowledge) => {
  const type = currentConversationType.value?.type
  let updateFn
  if (type === 'solution') updateFn = updateSolutionApi
  else if (type === 'conclusion') updateFn = updateConclusionApi
  else if (type === 'diagnosis') updateFn = updateDiagnosisApi
  if (!updateFn) return
  processing.value = true
  try {
    const response = await updateFn(props.moduleName, props.resourceId, data)
    solution.value = response.solution
    conclusion.value = response.conclusion
    diagnosis.value = response.diagnosis
    await resetConversationState()
    emit('work-received', response)
    emit('refresh')
    if (type === 'solution' && data.text) {
      emit('solution-added', saveAndAddToKnowledge ? data : undefined)
    }
  } finally {
    processing.value = false
  }
}

const updateItem = async (data) => {
  const response = await updateConversationApi(props.moduleName, props.resourceId, data)
  await refresh()
  emit('refresh')
  return response
}

const deleteItem = async (item) => {
  await deleteConversationApi(item)
  emit('refresh')
  await refresh()
}

// Conclusion is the only work type this thread renders, so the only one with an
// in-thread edit/delete; diagnosis and solution are edited from their own tabs.
const editConclusion = () => setAddConversationType(ConversationType().conclusion)

const deleteConclusion = async () => {
  processing.value = true
  try {
    const response = await updateConclusionApi(props.moduleName, props.resourceId, {
      text: null,
      fileAttachments: [],
    })
    conclusion.value = response.conclusion
    emit('refresh')
  } finally {
    processing.value = false
  }
}

// A failed load still lets a waiting reply open; its trail then quotes the message owner.
const getDefaultOutgoingEmail = () => {
  outgoingEmailLoading = getDefaultOutgoingEmailApi(props.moduleName, props.resourceId)
    .then((data) => {
      defaultOutgoingEmail.value = data
    })
    .catch(() => {})
    .finally(() => {
      outgoingEmailLoading = null
    })
  return outgoingEmailLoading
}

watch(
  () => [props.resource?.description, props.resource?.fileAttachments],
  () => prepareForwardContent()
)

// Live-refresh from the ticket detail bus (new conversation pushed elsewhere).
const handleBusRefresh = () => refresh()

// Inject content into a specific compose type (reply/forward/note/collaborate).
const handleSetContent = (conversationType, content) => {
  if (content && content.text) {
    pendingConversationContent.value[conversationType] = {
      text: content.text,
      fileAttachments: content.fileAttachments || [],
    }
    const target = createOptions.value.find((c) => c.type === conversationType)
    if (target) setAddConversationType(target)
  }
}

const CONTENT_TYPES = ['note', 'collaborate', 'technician_to_requester', 'forward_notification']
let busBound = false
let shortcutHandlers = {}
let contentHandlers = {}

const bindBusListeners = () => {
  if (busBound) return
  shortcutHandlers = {}
  createOptions.value
    .filter((c) => c.command)
    .forEach((c) => {
      const cmd = c.command
      shortcutHandlers[cmd] = () => {
        const target = createOptions.value.find((o) => o.command === cmd)
        if (target) {
          afterOutgoingServer(target.type, () => {
            currentConversationType.value = target
          })
        }
      }
      Bus.on(cmd, shortcutHandlers[cmd])
    })
  contentHandlers = {}
  CONTENT_TYPES.forEach((type) => {
    contentHandlers[type] = (content) => handleSetContent(type, content)
    Bus.on(`app:conversation:${type}:content`, contentHandlers[type])
  })
  Bus.on('conversation', handleBusRefresh)
  busBound = true
}

const unbindBusListeners = () => {
  if (!busBound) return
  Object.entries(shortcutHandlers).forEach(([cmd, h]) => Bus.off(cmd, h))
  Object.entries(contentHandlers).forEach(([type, h]) =>
    Bus.off(`app:conversation:${type}:content`, h)
  )
  Bus.off('conversation', handleBusRefresh)
  busBound = false
}

// onMounted covers the non-KeepAlive (full-page) case; onActivated re-binds when
// this panel becomes active again (both are guarded, so first mount binds once).
onActivated(bindBusListeners)
onDeactivated(unbindBusListeners)

onMounted(() => {
  if (props.moduleName === constants.REQUEST && !isPortalLogin.value) getDefaultOutgoingEmail()

  const hasWorkTypes = availableTypes.value.find((c) =>
    ['diagnosis', 'solution', 'conclusion'].includes(c.type)
  )
  if (hasWorkTypes && (isPortalLogin.value ? allowRequesterToAccessSolution.value : true)) {
    getWorkApi(props.moduleName, props.resourceId, isPortalLogin.value).then((data) => {
      solution.value = data.solution
      conclusion.value = data.conclusion
      diagnosis.value = data.diagnosis
      emit('work-received', data)
    })
  }

  // Bind Bus listeners for the initial (active) mount; onActivated re-binds on
  // later re-activation and is a no-op here (busBound guard).
  bindBusListeners()

  onBeforeUnmount(unbindBusListeners)

  prepareForwardContent()
  reload()

  if (props.autoOpenEditor) openDefaultEditor()
})
</script>

<style scoped>
/* Shrinkable, so the used height comes from the bounded tab body above rather
   than from this thread's own content — that definite height is what .cv2-thread
   flexes against. */
.cv2-filter-wrap {
  position: sticky;
  top: var(--dv2-tabbar-h, 0px);
  z-index: 11;
  flex-shrink: 0;
  background: var(--page-background-color);
  /* Swaps the tab body's top inset for its own: identical in flow, but once
     stuck the gap under the tab bar is painted by this strip rather than left
     as a transparent band for the thread to scroll through. Both properties
     resolve to 0 wherever the shell publishes no inset (the drawer). */
  margin-top: calc(-1 * var(--dv2-tab-body-inset, 0px));
  padding-top: var(--dv2-tab-body-inset, 0px);
}

/* The whole tab, not just the thread, carries the viewport-derived bound: the
   thread alone was capped while the strips around it (sub-filter + Load More
   pill, reply dock) sat outside that cap, so the tab's total height moved
   whenever one of them appeared or went away. The detail column is the page's
   only real scroller and it has barely more travel than the block above the
   tab bar, so any such shrink — dismissing the Load More pill, closing the
   reply editor — clamped the column's scrollTop and slid the Affixed tab bar
   back down. Bounded here instead, the thread below absorbs the change and the
   column's scrollHeight holds still. The subtrahend covers the page banner,
   header and meta bar above the tab body. */
.cv2-root:not(.cv2-root--compact) {
  height: calc(100vh - 155px);
}

/* The thread's own scroller — now sized by what the bound above leaves it. */
.cv2-thread {
  flex: 1 1 auto;
  min-height: 240px;
  overflow-y: auto;
  overflow-x: hidden;
  /* auto, not contain — the column (.dv2-left-scroll) must take over once the
     thread hits its end, the way the v1 detail page handed off. */
  overscroll-behavior-y: auto;
  display: flex;
  flex-direction: column;
  /* Scrolls, but shows no bar — two bars side by side (thread + detail column)
     read as a broken layout. Same treatment the navbar scroller uses. */
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.cv2-thread::-webkit-scrollbar {
  display: none;
}

/* Inside a drawer the host already bounds the height, so the viewport-derived
   bound above (sized for the detail page's tab body) would leave the thread
   short of the panel it sits in. */
.cv2-root--compact {
  height: 100%;
}
/* In a detail tab: fill whatever the tab body leaves under the tab bar, so only
   the thread scrolls — a fixed 100vh bound overshoots once content sits above the tabs. */
.detail-v2-tab-content .cv2-root {
  height: auto;
  flex: 1 1 0;
  min-height: 0;
}
.cv2-root--compact .cv2-filter-wrap {
  top: 0;
}
/* The tab body has no bottom inset (tabs supply their own), so the composer
   carries the same gap below as above or it sits flush on the pane edge. */
.detail-v2-tab-content .cv2-footer {
  padding-top: var(--dv2-tab-body-inset);
  padding-bottom: var(--dv2-tab-body-inset);
}
.detail-v2-tab-content .cv2-root--compact .cv2-filter-wrap {
  top: var(--dv2-tabbar-h, 0px);
}
.cv2-date-label {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--detail-text-muted);
  white-space: nowrap;
}

/* Holds the card off the panel edges and paints the gap behind it, so the
   thread scrolls under an opaque strip rather than up against the card. */
/* Holds the sticky for this end so the pill and the footer pin as one block —
   offsetting the pill against a separately-pinned footer would mean tracking
   that footer's height, which changes with the editor. */
.cv2-bottom-dock {
  position: sticky;
  bottom: 0;
  flex-shrink: 0;
  z-index: 12;
  background: var(--page-background-color);
}

/* The reference floats this as a card — `rounded-xl shadow-lg border` — not as
   a strip ruled off with a top border. The shadow is what lifts it clear of
   the thread scrolling behind. */
.cv2-reply-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--detail-border);
  border-radius: 12px;
  background: var(--page-background-color);
  box-shadow: var(--shadow-feature-card-hover);
}
.cv2-quick {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: auto !important;
  min-width: 0;
  padding: 6px 12px !important;
  border: 1px solid var(--detail-border) !important;
  border-radius: 4px !important;
  background: var(--page-background-color) !important;
  font-size: var(--text-sm) !important;
  font-weight: 500;
  line-height: 1.4;
  color: var(--detail-text) !important;
}
.cv2-quick:hover {
  background: var(--detail-surface) !important;
  border-color: var(--detail-border) !important;
  color: var(--detail-text) !important;
}
.cv2-quick :deep(svg) {
  color: var(--detail-text-muted);
}
/* buttons.less puts `margin: 0 8px` on the span beside an icon inside any
   .ant-btn. That lands ON TOP of this button's 6px gap — 22px between icon and
   label plus 8px of dead space at the edge — which is what kept these wider
   and looser than the reference however the padding was tuned. */
.cv2-quick :deep(.anticon + span),
.cv2-quick :deep(span + .anticon) {
  margin-right: 0;
  margin-left: 0;
}
.cv2-quick-ai {
  border: 2px solid transparent !important;
  background:
    linear-gradient(var(--page-background-color), var(--page-background-color)) padding-box,
    var(--conversation-ai-border-gradient) border-box !important;
}
/* The gradient border is 2px against the others' 1px, so trim the padding to
   keep every button in the bar the same height. */
.cv2-quick-ai {
  padding: 5px 11px !important;
}
.cv2-quick-ai .cv2-ai-icon {
  flex-shrink: 0;
}
/* Restates the gradient: .cv2-quick:hover swaps `background` and paints a solid
   `border-color`, either of which alone drops the gradient border on hover. */
.cv2-quick-ai:hover,
.cv2-quick-ai:focus,
.cv2-quick-ai:active {
  background:
    linear-gradient(var(--page-background-color), var(--page-background-color)) padding-box,
    var(--conversation-ai-border-gradient) border-box !important;
  border-color: transparent !important;
  color: var(--detail-text) !important;
}

.cv2-editor :deep(.box-container) {
  border: 2px solid var(--detail-accent) !important;
  border-radius: 10px !important;
  overflow: hidden;
  /* Prototype card body is p-4 (16px); the shared AddBox ships 24px side padding
     and 0 vertical, so content sat doubly-inset horizontally and cramped
     vertically. Balance it to the prototype. */
  padding: 0 !important;
}

/* Same badge language as the internal marker on posted items
   (.cv2-badge-internal in conversation-item-v2). */
.cv2-editor-private {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: var(--text-caption);
  font-weight: 500;
  white-space: nowrap;
  color: var(--detail-text-muted);
  background: var(--neutral-lighter);
}
.cv2-editor :deep(.ant-comment-avatar) {
  display: none !important;
}
.cv2-editor :deep(.ant-comment-inner) {
  padding: 0 !important;
}

.cv2-footer-fade-enter-active,
.cv2-footer-fade-leave-active {
  transition: opacity 0.15s ease;
}
.cv2-footer-fade-enter-from,
.cv2-footer-fade-leave-to {
  opacity: 0;
}
</style>
