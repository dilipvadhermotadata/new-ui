<template>
  <SidebarCard
    v-if="hasAnySimilar"
    icon="lucide-ticket"
    :title="tc('similar_ticket', 2)"
    :count="activeCount"
  >
    <!-- One chip per licensed module, mirroring the similarity tab's tabs. They
         stay outside the loader and the empty check: a module with no matches
         must still let you switch to the others. -->
    <div v-if="tabs.length > 1" class="flex flex-wrap gap-1.5 mb-2">
      <MButton
        v-for="tab in tabs"
        :key="tab.moduleName"
        variant="default"
        :shadow="false"
        class="st-chip"
        :class="{ 'st-chip--active': activeTab === tab.moduleName }"
        @click="activeTab = tab.moduleName"
      >
        {{ tab.label() }}
        <span v-if="counts[tab.moduleName] !== undefined" class="st-chip__count">
          {{ counts[tab.moduleName] }}
        </span>
      </MButton>
    </div>

    <FlotoContentLoader :loading="loading">
      <div v-if="items.length" class="max-h-[400px] overflow-y-auto">
        <!-- The requester, not the assignee the reference shows: most tickets
             sit Unassigned, so keying on technicianId collapsed the author
             line away entirely. `requesterData` also carries the name, so it
             renders without a second lookup. -->
        <SuggestionRow
          v-for="item in items"
          :key="`${activeTab}-${item.id}`"
          :pill="item.name"
          :title="item.subject"
          :status="statusFor(item)"
          :author="item.requesterData"
          @activate="openTicket(item)"
        >
          <!-- Only when the ticket is editable — relating is a write. -->
          <template v-if="!disabled" #actions>
            <MTooltip placement="top">
              <template #trigger>
                <MButton
                  variant="default"
                  :shadow="false"
                  class="st-link-btn"
                  :disabled="linkingId === item.id"
                  @click.stop="linkTicket(item)"
                >
                  <MIcon
                    :name="linkingId === item.id ? 'spinner' : 'link'"
                    :spin="linkingId === item.id"
                  />
                </MButton>
              </template>
              {{ t('add_relation') }}
            </MTooltip>
          </template>
        </SuggestionRow>
      </div>
      <!-- Only reachable when another module's chip has matches: the card
           hides itself when none do (hasAnySimilar). -->
      <DetailEmptyState
        v-else
        size="small"
        icon="lucide-ticket"
        :title="t('no_similar_tickets_yet')"
        :subtitle="t('no_similar_tickets_yet_subtitle')"
      />
    </FlotoContentLoader>
  </SidebarCard>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getSimilaritiesApi } from '@/components/similarity-tab/similarity-api'
import { bulkAddRelationApi } from '@/components/relation/relation-api'
import { transformTicketForList } from '@/data/ticket'
import { useStatusComputed } from '@/state/status/helpers'
import { useLicenseComputed } from '@/state/license'
import { useI18n } from '@/composables/useI18n'
import moduleManager from '@/modules'
import constants from '@/constants'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import SidebarCard from './sidebar-card.vue'
import SuggestionRow from './suggestion-row.vue'

defineOptions({ name: 'SimilarTicketsCard' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['relation-added'])

const router = useRouter()
const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()
const { requestStatus, problemStatus, changeStatus } = useStatusComputed()

const MODULES = [
  { moduleName: constants.REQUEST, label: () => tc('request') },
  { moduleName: constants.PROBLEM, label: () => tc('problem') },
  { moduleName: constants.CHANGE, label: () => tc('change') },
]

const loading = ref(true)
const activeTab = ref(constants.REQUEST)
const linkingId = ref(null)

// Per-module caches, so switching tabs does not re-hit the endpoint.
const itemsByModule = ref({})
const counts = ref({})

// Licensed modules only — the same gate the similarity tab applies before
// showing a tab (availableModules comes from the license store).
const tabs = computed(() =>
  MODULES.filter((m) => (availableModules.value || []).includes(m.moduleName))
)

const items = computed(() => itemsByModule.value[activeTab.value] || [])
const activeCount = computed(() => counts.value[activeTab.value])

// The card is hidden outright when no module has a match, so the panel never
// shows an empty "Similar Tickets" accordion. It stays hidden while loading
// too — appearing and then vanishing reads worse than appearing once.
const hasAnySimilar = computed(() =>
  tabs.value.some((tab) => (itemsByModule.value[tab.moduleName] || []).length > 0)
)

const statusListFor = (moduleName) =>
  ({
    [constants.REQUEST]: requestStatus,
    [constants.PROBLEM]: problemStatus,
    [constants.CHANGE]: changeStatus,
  })[moduleName]?.value || []

function statusFor(item) {
  return statusListFor(activeTab.value).find((s) => s.key === item.statusId)
}

// New tab, as the suggested-knowledge rows do — this detail lives inside a
// split-pane/tab shell, so navigating in place would drop the ticket the
// suggestions belong to.
function openTicket(item) {
  const route = moduleManager.getModuleRoute(activeTab.value, 'view', { params: { id: item.id } })
  window.open(router.resolve(route).href, '_blank', 'noopener')
}

async function linkTicket(item) {
  linkingId.value = item.id
  try {
    // The API raises its own success toast; the emit is what refreshes the
    // Relations tab count, which would otherwise go stale.
    await bulkAddRelationApi(props.moduleName, props.resourceId, activeTab.value, [item.id])
    emit('relation-added', activeTab.value)
  } finally {
    linkingId.value = null
  }
}

async function fetchModule(moduleName) {
  try {
    const { items: rows, total } = await getSimilaritiesApi(
      props.moduleName,
      props.resourceId,
      moduleName,
      undefined,
      25,
      0
    )
    itemsByModule.value[moduleName] = (rows || []).map(transformTicketForList)
    counts.value[moduleName] = total ?? (rows || []).length
  } catch (e) {
    // Best-effort: a failing module shows as empty rather than breaking the card.
    itemsByModule.value[moduleName] = []
    counts.value[moduleName] = 0
  }
}

// Every licensed module is fetched up front: whether the card renders at all
// depends on all of them, not just the selected tab, and it also fills in the
// per-chip counts that were previously blank until a tab was visited.
let loadToken = 0

async function loadAll() {
  const list = tabs.value
  if (!list.length) return
  const token = ++loadToken
  loading.value = true
  await Promise.all(list.map((tab) => fetchModule(tab.moduleName)))
  // A newer load already owns the spinner; leave it to that call.
  if (token === loadToken) loading.value = false
}

// availableModules arrives from the license store asynchronously, so the tab set
// can land after mount. Keeps the selection on Request whenever it is licensed.
watch(
  tabs,
  (list) => {
    if (!list.length) return
    if (!list.some((tab) => tab.moduleName === activeTab.value)) {
      activeTab.value = list[0].moduleName
    }
    loadAll()
  },
  { immediate: true }
)

function refresh() {
  itemsByModule.value = {}
  counts.value = {}
  loadAll()
}

defineExpose({ refresh })
</script>

<style scoped>
/* MButton sized down to a chip. `height: auto` and the font-size !important
   are what undo `.ant-btn`'s 32px floor and its own !important font-size. */
.st-chip {
  display: inline-flex;
  gap: 4px;
  /* baseline, not center: the count is a smaller font, so box-centring floats
     it above the label's baseline and it reads as raised. */
  align-items: baseline;
  height: auto !important;
  padding: 3px 10px !important;
  font-size: var(--text-caption) !important;
  font-weight: 500;
  color: var(--detail-text-secondary);
  cursor: pointer;
  background: var(--widget-background, var(--page-background-color)) !important;
  border: 1px solid var(--detail-border) !important;
  border-radius: 3px;
  box-shadow: none !important;
  transition:
    background 0.12s,
    border-color 0.12s,
    color 0.12s;
}

.st-chip:hover {
  color: var(--detail-text-secondary);
  background: var(--neutral-lightest) !important;
}

.st-chip--active,
.st-chip--active:hover {
  color: var(--primary);
  background: var(--primary-faded) !important;
  border-color: var(--primary) !important;
}

.st-chip__count {
  font-size: var(--text-micro);
  opacity: 0.75;
}

.st-link-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px !important;
  min-width: 0;
  height: 24px !important;
  padding: 0 !important;
  font-size: var(--text-body) !important;
  color: var(--primary);
  cursor: pointer;
  background: none !important;
  border: 0 !important;
  border-radius: 4px;
  box-shadow: none !important;
  transition: background 0.12s;
}

.st-link-btn:hover:not(:disabled) {
  color: var(--primary);
  background: var(--primary-faded-bg) !important;
}

.st-link-btn:disabled {
  cursor: default;
}
</style>
