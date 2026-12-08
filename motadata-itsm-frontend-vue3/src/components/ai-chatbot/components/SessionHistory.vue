<template>
  <div class="flex flex-col h-full bg-[var(--nav-panel-bg)]">
    <!-- Header -->
    <div class="flex items-center justify-between px-2 pt-3 pb-2 flex-shrink-0">
      <div class="flex items-center">
        <MButton
          shape="circle"
          variant="transparent"
          class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] small-icon-button"
          @click="$emit('close')"
        >
          <MIcon name="chevron-left" class="!text-[var(--neutral-regular)]" />
        </MButton>

        <span class="font-semibold text-[12px] !text-[var(--neutral-regular)]">{{
          t('all_chats')
        }}</span>
      </div>
      <div class="flex items-center gap-1"></div>
    </div>

    <!-- Session List -->
    <FlotoScrollView class="flex-1">
      <!-- Loading State (Initial) -->
      <div v-if="isLoading && sessions.length === 0" class="flex items-center justify-center py-8">
        <div class="flex flex-col items-center gap-2 text-neutral-regular">
          <MIcon name="spinner" size="2x" spin />
          <span class="text-sm">{{ t('loading_sessions') }}</span>
        </div>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="sessions.length === 0"
        class="flex flex-col items-center justify-center py-12 px-4 text-center"
      >
        <MIcon name="comments" class="text-5xl text-neutral-lighter mb-3" />
        <p class="text-neutral-regular text-sm">
          {{ t('no_previous_conversations') }}
        </p>
        <p class="text-neutral-light text-xs mt-1">
          {{ t('start_new_chat_to_begin') }}
        </p>
      </div>

      <!-- Sessions -->
      <div v-else class="py-2">
        <div v-for="group in groupedSessions" :key="group.key" class="mb-4">
          <!-- Group Header -->
          <div class="px-4 py-2 text-[12px] font-medium text-[var(--neutral-regular)]">
            {{ group.label }}
          </div>

          <!-- Sessions in Group -->
          <div
            v-for="session in group.sessions"
            :key="session.session_id"
            class="group flex items-center gap-3 px-2 mx-2 py-1 cursor-pointer hover:bg-[var(--neutral-lightest)] transition-colors rounded"
            :class="{
              'bg-[var(--primary-lightest)]': session.session_id === currentSessionId,
            }"
          >
            <!-- Session Info -->
            <div class="flex-1 min-w-0">
              <InlineEdit
                :model-value="session.session_name || t('untitled_chat')"
                :field="tc('session_name')"
                :update-fn="(newName) => updateSessionName(session.session_id, newName)"
                @current-editing="(isEditing) => handleEditingChange(session.session_id, isEditing)"
                @remove="handleDelete(session)"
              >
                <template #item-renderer="{ edit, remove, item }">
                  <div
                    class="flex items-center justify-between"
                    @click="!editingSessionId && handleSelectSession(session)"
                  >
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-2">
                        <span
                          class="font-medium text-sm text-[var(--page-text-color)] truncate"
                          :class="{
                            'text-[var(--primary)}': session.session_id === currentSessionId,
                          }"
                        >
                          {{ item }}
                        </span>
                        <span
                          v-if="session.session_id === currentSessionId"
                          class="text-xs px-1.5 py-0.5 bg-primary !text-[var(--page-background-color)] rounded flex-shrink-0"
                        >
                          {{ t('current') }}
                        </span>
                      </div>
                      <div
                        class="flex items-center gap-2 mt-1 text-xs text-[var(--neutral-regular)]"
                      >
                        <span v-if="session.message_count" class="flex items-center gap-1">
                          <MIcon name="comment" size="xs" />
                          {{ session.message_count }}
                        </span>
                        <span
                          v-if="session.ref_id && componentMap[session.ref_id]"
                          class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--neutral-lightest)] text-[var(--neutral-regular)] flex-shrink-0"
                        >
                          <span class="truncate max-w-[80px]">{{
                            componentMap[session.ref_id]
                          }}</span>
                        </span>
                      </div>
                    </div>

                    <!-- Actions -->
                    <div class="flex ml-2 items-center gap-1 flex-shrink-0" @click.stop>
                      <MTooltip>
                        <template #trigger>
                          <MButton
                            shape="circle"
                            variant="text"
                            class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] hover:!text-[var(--primary)] hover:!bg-[var(--primary-lightest)]"
                            @click.stop="edit"
                          >
                            <MIcon name="pencil" size="lg" />
                          </MButton>
                        </template>
                        {{ t('rename') }}
                      </MTooltip>
                      <FlotoDeleteBtn
                        :message="
                          t('confirm_delete_item', {
                            item: tc('chat'),
                          })
                        "
                        @confirm="remove"
                      >
                        <MTooltip>
                          <template #trigger>
                            <MButton
                              shape="circle"
                              variant="text"
                              class="!w-7 !h-7 !min-w-0 !text-[var(--neutral-regular)] hover:!text-secondary-red hover:!bg-[var(--secondary-red-hover)]"
                            >
                              <MIcon name="trash-alt" size="lg" />
                            </MButton>
                          </template>
                          {{ t('delete') }}
                        </MTooltip>
                      </FlotoDeleteBtn>
                    </div>
                  </div>
                </template>
              </InlineEdit>
            </div>
          </div>
        </div>
      </div>

      <!-- Sentinel for Infinite Scroll & Loading Indicator -->
      <div class="flex flex-col items-center">
        <div
          v-if="isLoading && sessions.length > 0"
          class="py-2 flex items-center justify-center text-[var(--neutral-regular)]"
        >
          <MIcon name="spinner" size="md" spin class="mr-2" />
          <span class="text-xs">{{ t('loading') }}...</span>
        </div>
        <div ref="sentinelRef" class="h-4 w-full flex-shrink-0"></div>
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import moment from 'moment'
import groupBy from 'lodash/groupBy'
import { useAiChat } from '../composables/useAiChat'
import { useAuthComputed } from '@/state/auth/helpers'
import { sendAgentInitToWebSocket } from '../utils/websocket-helpers'
import { useI18n } from '@/composables/useI18n'
import { formatRelativeDate } from '@/utils/date'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'

defineOptions({
  name: 'SessionHistory',
})

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'session-selected'])

const aiChat = useAiChat()
const { t, tc } = useI18n()

// State
const sessions = ref([])
const isLoading = ref(false)
// uuid → name lookup for pill display, derived from the shared provider lists
const componentMap = computed(() => {
  const map = {}
  for (const a of aiChat.agents?.value || []) if (a.uuid) map[a.uuid] = a.name
  for (const t of aiChat.teams?.value || []) if (t.uuid) map[t.uuid] = t.name
  return map
})
const currentPage = ref(1)
const totalSessions = ref(0)
const limit = 20
const sentinelRef = ref(null)
let observer = null

// Inline Edit State
const editingSessionId = ref(null)

// Computed
const currentSessionId = computed(() => aiChat.sessionId?.value)
const hasMore = computed(() => sessions.value.length < totalSessions.value)

// Compute date thresholds once (they're static for the component lifecycle)
const todayStart = computed(() => moment().startOf('day'))
const yesterdayStart = computed(() => moment().subtract(1, 'days').startOf('day'))
const last7DaysStart = computed(() => moment().subtract(7, 'days').startOf('day'))
const last30DaysStart = computed(() => moment().subtract(30, 'days').startOf('day'))

// Helper function to determine time category
function getTimeCategory(timestamp) {
  const sessionDate = moment(timestamp)

  if (sessionDate.isSameOrAfter(todayStart.value)) return 'today'
  if (sessionDate.isSameOrAfter(yesterdayStart.value)) return 'yesterday'
  if (sessionDate.isSameOrAfter(last7DaysStart.value)) return 'last7Days'
  if (sessionDate.isSameOrAfter(last30DaysStart.value)) return 'last30Days'

  // For older sessions, return the date in YYYY-MM-DD format for grouping
  return sessionDate.format('YYYY-MM-DD')
}

const groupedSessions = computed(() => {
  // Group sessions by time category
  const grouped = groupBy(sessions.value, (session) =>
    getTimeCategory(session.created_at || session.updated_at)
  )

  // Define the order and labels for fixed groups
  const fixedGroups = [
    { key: 'today', label: t('today'), order: 0 },
    { key: 'yesterday', label: t('yesterday'), order: 1 },
    { key: 'last7Days', label: t('last_7_days'), order: 2 },
    { key: 'last30Days', label: t('last_30_days'), order: 3 },
  ]

  // Get all date-specific groups for older sessions
  const dateGroups = Object.keys(grouped)
    .filter((key) => !['today', 'yesterday', 'last7Days', 'last30Days'].includes(key))
    .map((key) => {
      // key is in format "YYYY-MM-DD"
      const firstSession = grouped[key][0]
      const sessionTimestamp = firstSession.created_at || firstSession.updated_at
      const dateKey = moment(key, 'YYYY-MM-DD')

      return {
        key,
        label: formatDate(sessionTimestamp), // Use formatRelativeDate for the label
        order: 4 + moment().diff(dateKey, 'days'), // Higher order for older dates
        sessions: grouped[key],
      }
    })
    .sort((a, b) => a.order - b.order) // Sort by most recent first

  // Combine fixed groups with date-specific groups
  const allGroups = [
    ...fixedGroups.map((group) => ({
      ...group,
      sessions: grouped[group.key] || [],
    })),
    ...dateGroups,
  ]

  // Return groups in order, filtering out empty ones
  return allGroups.filter((group) => group.sessions.length > 0)
})

// Load sessions when component becomes visible
watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      loadSessions()
    }
  },
  { immediate: true }
)

onMounted(() => {
  // Ensure agent/team lists are loaded in the provider (no refetch if already loaded)
  aiChat.ensureComponents?.()
})

// Watch for sentinel ref changes to setup observer
watch(sentinelRef, () => {
  setupObserver()
})

// Methods
function setupObserver() {
  if (observer) {
    observer.disconnect()
    observer = null
  }

  if (!sentinelRef.value) return

  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && hasMore.value && !isLoading.value) {
        loadMore()
      }
    },
    {
      root: null,
      rootMargin: '100px', // Load earlier
      threshold: 0.1,
    }
  )

  observer.observe(sentinelRef.value)
}

async function loadSessions() {
  if (isLoading.value) return

  isLoading.value = true
  try {
    const response = await aiChat.listSessions({ page: 1, limit })
    sessions.value = response.items || []
    totalSessions.value = response.total || 0
    currentPage.value = 1

    // Setup observer after initial load
    nextTick(() => {
      setupObserver()
    })
  } catch (error) {
    // Failed to load sessions
  } finally {
    isLoading.value = false
  }
}

async function loadMore() {
  if (isLoading.value || !hasMore.value) return

  isLoading.value = true
  try {
    const nextPage = currentPage.value + 1
    const response = await aiChat.listSessions({
      page: nextPage,
      limit,
      sort_by: 'created_at',
      sort_order: 'desc',
    })
    sessions.value = [...sessions.value, ...(response.items || [])]
    totalSessions.value = response.total || 0
    currentPage.value = nextPage
  } catch (error) {
    // Failed to load more sessions
  } finally {
    isLoading.value = false
  }
}

async function handleSelectSession(session) {
  // Don't navigate if we're editing
  if (editingSessionId.value) return

  if (session.session_id === currentSessionId.value) {
    aiChat.webSocket?.clearElicitation?.()
    emit('close')
    return
  }

  isLoading.value = true
  try {
    // Switch active agent/team if this session belongs to a different one
    if (session.ref_id && session.ref_id !== aiChat.selectedAgentUuid?.value) {
      aiChat.setSelectedAgent({ uuid: session.ref_id, name: componentMap.value[session.ref_id] })
      aiChat.setSelectedType(session.type || 'agent')
    }

    await aiChat.loadSession(session.session_id, session.type)

    // Send init to ensure MCP tools are cached for the (possibly new) agent/team
    const { isPortalLogin } = useAuthComputed()
    await sendAgentInitToWebSocket(aiChat, isPortalLogin.value)

    emit('session-selected', session)
    emit('close')
  } catch (error) {
    // Failed to load session
  } finally {
    isLoading.value = false
  }
}

function handleNewChat() {
  aiChat.startNewSession()
  emit('close')
}

function handleEditingChange(sessionId, isEditing) {
  editingSessionId.value = isEditing ? sessionId : null
}

async function updateSessionName(sessionId, newName) {
  await aiChat.updateSessionName(sessionId, newName)

  // Update local state
  const session = sessions.value.find((s) => s.session_id === sessionId)
  if (session) {
    session.session_name = newName
  }
}

async function handleDelete(session) {
  const deleted = await aiChat.removeSession(session.session_id)
  if (deleted) {
    sessions.value = sessions.value.filter((s) => s.session_id !== session.session_id)
    totalSessions.value--
  }
}

function formatDate(timestamp) {
  return formatRelativeDate(timestamp, { showTimeForToday: true })
}

onUnmounted(() => {
  if (observer) {
    observer.disconnect()
  }
})
</script>
