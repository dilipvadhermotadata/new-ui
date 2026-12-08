<template>
  <MRow :gutter="0" class="flex-1">
    <MCol :size="12">
      <FormRulesProvider :module-name="constants.TASK">
        <!-- Fills the tab pane so its sticky search header and scrolling list stack. -->
        <div class="flex flex-1 flex-col h-full">
          <Component
            :is="stickySearch ? 'MAffix' : 'div'"
            :offset-top="offsetTop"
            @change="searchAffixed = $event"
          >
            <div :class="{ 'pt-2': searchAffixed }" class="sticky-tab-header">
              <MRow class="mb-4">
                <MCol>
                  <Searchbox v-model="filters" @update:modelValue="refreshList" />
                </MCol>
                <MCol
                  v-if="
                    !disabled &&
                    !parentInStage &&
                    canCreateTask(moduleName) &&
                    !showEmptyStateCreate
                  "
                  class="m-align-button"
                >
                  <!-- min-w-max is load-bearing: in the narrow V2 split-view pane the
                       search box takes the row, and without it this flex item collapses
                       to its label's min-content and clips. `!` on width to beat
                       MButton's own unlayered .ant-btn rules. -->
                  <MButton class="w-auto! min-w-max" variant="outline" @click="handleCreate">
                    <MIcon name="lucide-plus" size="sm" />
                    <span>{{ t('add_task') }}</span>
                  </MButton>
                </MCol>
              </MRow>
            </div>
          </Component>
          <!-- Reveal the fully-populated task card at once: hold a skeleton until
               stages AND the list's first data have loaded. The content stays
               mounted (v-show) underneath so its fetch can complete while hidden
               and report `loaded`. `card-list` = stacked full-width cards
               matching the task rows (not the default 3-column grid). -->
          <FlotoContentLoader v-if="areaLoading" :loading="true" skeleton="card-list" />
          <!-- Carries the body wrapper's height down to TaskCrud; without it
               this wrapper is content-sized and the empty state has no free
               space to centre in. -->
          <div v-show="!areaLoading" class="flex flex-1 flex-col min-h-0">
            <MCollapse
              v-if="totalStages > 0 && canViewTask(moduleName)"
              class="mb-4 task-collapse-menu shrink-0"
              :default-active-key="['service_catalog_task']"
              @change="handleCollapseChange"
            >
              <MCollapsePanel key="service_catalog_task">
                <template #header>
                  <!-- The .task-stage-* classes stay as hooks: the V2 detail surface
                       restyles them from the .detail-v2-root block below. -->
                  <h5 class="task-stage-title flex items-center m-0 overflow-hidden text-ellipsis">
                    <MIcon name="tasks" size="sm" class="task-stage-icon" />
                    {{ t('service_catalog_task') }}
                    <small class="task-stage-progress flex items-center ml-auto mr-5">
                      <small class="task-stage-chip text-light mx-1"
                        >{{ activeStageCountRenderer }}/{{ totalStages }}
                        {{ t('stage', totalStages) }}</small
                      >
                    </small>
                  </h5>
                </template>
                <TaskCrud
                  ref="stageCrudContainer"
                  :filters="crudFilters"
                  :total-stages="totalStages"
                  :active-stage="activeStage"
                  :stages="stages"
                  :resource-id="resourceId"
                  :module-name="moduleName"
                  :disabled="disabled || !canUpdateTask(moduleName)"
                  :parent-in-stage="parentInStage"
                  :is-resource-archived="isResourceArchived"
                  has-stages
                  @edit="handleEdit"
                  @refresh="refreshTicket"
                  @refresh-stages="getTaskStages"
                  @loaded="stagedDataLoaded = true"
                />
              </MCollapsePanel>
            </MCollapse>
            <TaskCrud
              v-if="canViewTask(moduleName)"
              ref="manualCrudContainer"
              :resource-id="resourceId"
              :filters="crudFilters"
              :module-name="moduleName"
              :disabled="disabled || !canUpdateTask(moduleName)"
              :parent-in-stage="parentInStage"
              :is-resource-archived="isResourceArchived"
              :show-no-data="!totalStages"
              :allow-create="!disabled && canCreateTask(moduleName) && showEmptyStateCreate"
              @create="handleCreate"
              @edit="handleEdit"
              @refresh="refreshTicket"
              @update:total-count="handleManualTotalCount"
              @loaded="manualDataLoaded = true"
            />
          </div>
        </div>
      </FormRulesProvider>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useModulesStore } from '@state/modulesStore'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import Constants from '@constants'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import { getDetailLinkForModule } from '@/utils/get-module-detail-link'
import { getTaskStagesApi } from './api'
import Searchbox from './task-search-box.vue'
import TaskCrud from './task-crud.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewver.vue'
import constants from '@/constants'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useFormMethods } from '@/state/form/helpers'
import { useStatusMethods, useStatusComputed } from '@/state/status/helpers'
import { usePriorityMethods } from '@/state/priority/helpers'
import { useTaskMethods } from '@/state/task/helpers'

// Component name
defineOptions({
  name: 'TaskContainer',
})

// Props
const props = defineProps({
  resourceId: {
    type: Number,
    required: true,
  },
  moduleName: {
    type: String,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  parentInStage: {
    type: Boolean,
    default: false,
  },
  isResourceArchived: {
    type: Boolean,
    default: false,
  },
  hasStages: {
    type: Boolean,
    default: false,
  },
  stickySearch: {
    type: Boolean,
    default: false,
  },
  offsetTop: {
    type: Number,
    default: 0,
  },
})

// Emits
const emit = defineEmits(['refresh', 'update:total-count'])

// Composables
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()
const { canViewTask, canUpdateTask, canCreateTask } = useTaskPermissions()
const { fetchForm } = useFormMethods()
const { fetchTaskStatus } = useStatusMethods()
const { taskStatus } = useStatusComputed()
const { fetchPriorities } = usePriorityMethods()
const { fetchTaskType } = useTaskMethods()

// Refs
const stageCrudContainer = ref(null)
const manualCrudContainer = ref(null)
const totalStages = ref(null)
const stages = ref([])
const activeStage = ref(null)
// Kept per record across Edit / Create -> back (this tab remounts with its detail page);
// usePersistedSearch drops it once the user moves on elsewhere.
const searchKey = `${Constants.TASK}_${props.moduleName}_${props.resourceId}`
usePersistedSearch(Constants.TASK, { key: searchKey })
const { pages } = usePageComputed()
const { setPageListFilters } = usePageMethods()
const filters = ref({
  sortBy: 'createdTime',
  statusFilter: 'all',
  ...pages.value[searchKey]?.listFilters,
})

// The funnel's unresolved/closed choice becomes a server-side statusId
// qualification; "closed" means every terminal status (Resolved, Closed, Cancelled).
const TERMINAL_TASK_STATUSES = ['resolved', 'closed', 'cancelled']
const resolvedStatusIds = computed(() =>
  (taskStatus.value || [])
    .filter((s) => TERMINAL_TASK_STATUSES.includes((s.systemName || '').toLowerCase()))
    .map((s) => s.id)
)
const crudFilters = computed(() => {
  const { statusFilter, ...rest } = filters.value
  if (statusFilter === 'unresolved') {
    return { ...rest, statusIds: resolvedStatusIds.value, statusOperator: 'not_in' }
  }
  if (statusFilter === 'closed') {
    return { ...rest, statusIds: resolvedStatusIds.value, statusOperator: 'in' }
  }
  return rest
})
watch(filters, (value) => setPageListFilters(searchKey, value))
const searchAffixed = ref(false)
const isActive = ref(false)
const manualTaskCount = ref(0)
// True only for staged modules while their stage summary is still loading, so the
// whole staged area sits under one skeleton instead of popping the collapse in.
const stagesLoading = ref(props.hasStages)
// First-fetch flags so we reveal the fully-populated card only after its list
// data has loaded (not just the stage summary).
const stagedDataLoaded = ref(false)
const manualDataLoaded = ref(false)

// Computed
// The empty state carries the only Add Task button, so the header one stands
// down while it is on screen. Only the unstaged list renders that empty state
// (`show-no-data="!totalStages"`), hence the totalStages guard.
const showEmptyStateCreate = computed(() => !totalStages.value && manualTaskCount.value === 0)

const activeStageCountRenderer = computed(() => {
  return activeStage.value > totalStages.value ? totalStages.value : activeStage.value
})

// Keep the whole task area on a skeleton until stages AND the list's first data
// have loaded, so the fully-populated card is revealed at once (no collapse
// popping in half-filled then growing). The content stays mounted under the
// skeleton (v-show), so its fetch completes while hidden and reports `loaded`.
const areaLoading = computed(() => {
  if (!canViewTask(props.moduleName)) return false
  if (stagesLoading.value) return true
  return totalStages.value > 0 ? !stagedDataLoaded.value : !manualDataLoaded.value
})

// Methods
const emitTotalCount = () => {
  // Staged crud only fetches the selected stage, so overall staged count
  // comes from the stage summary instead of that container's fetch total.
  const stagedTotal = stages.value.reduce((sum, s) => sum + (s.total || 0), 0)
  emit('update:total-count', manualTaskCount.value + stagedTotal)
}

const handleManualTotalCount = (total) => {
  // Keyword- or status-filtered fetches would misreport the overall total
  if (filters.value.keyword || (filters.value.statusFilter || 'all') !== 'all') {
    return
  }
  manualTaskCount.value = total
  emitTotalCount()
}

const getTaskStages = () => {
  // Don't re-raise stagesLoading here: it's true only for the initial load
  // (ref init) so a later refresh-stages (e.g. after completing a subtask)
  // refreshes in place instead of blanking the whole card back to a skeleton.
  getTaskStagesApi(props.moduleName, props.resourceId)
    .then((data) => {
      totalStages.value = data.total
      stages.value = data.stages
      activeStage.value = data.activeStage
      emitTotalCount()
    })
    .finally(() => {
      stagesLoading.value = false
    })
}

const refreshList = () => {
  if (stageCrudContainer.value) {
    stageCrudContainer.value.refresh()
  }
  manualCrudContainer.value?.refresh()
}

const handleCreate = () => {
  const link = getDetailLinkForModule(
    props.moduleName,
    props.resourceId,
    modulesStore,
    props.moduleName,
    { activeTab: 'task' }
  )
  router.push(
    modulesStore.getModuleRoute('my-tasks', 'create', {
      state: {
        refModel: props.moduleName,
        refId: props.resourceId,
        backLink: JSON.stringify(link.link),
      },
    })
  )
}

const handleEdit = (task) => {
  const link = getDetailLinkForModule(
    props.moduleName,
    props.resourceId,
    modulesStore,
    props.moduleName,
    { activeTab: 'task' }
  )
  router.push(
    modulesStore.getModuleRoute('my-tasks', 'edit', {
      params: { id: task.id },
      state: {
        refModel: props.moduleName,
        refId: props.resourceId,
        backLink: JSON.stringify(link.link),
      },
    })
  )
}

const refreshTicket = () => {
  emit('refresh')
}

const handleCollapseChange = (keys) => {
  isActive.value = keys && keys.includes('service_catalog_task')
}

// Lifecycle
onMounted(() => {
  fetchForm(constants.TASK)
  // Task's own Status/Priority/Task Type option lists have no dedicated fetch trigger of their
  // own (the picker components only read from the store, never fetch) — they normally end up
  // loaded as an incidental side effect of visiting some other ticket-type page first (which
  // shares the same Priority store, and separately warms the Task-status cache). Asset/CI pages
  // have no such incidental trigger (assets have no Priority field at all, and this is the first
  // Task-related UI in the whole session), so this tab must be self-sufficient.
  fetchTaskStatus()
  fetchPriorities()
  fetchTaskType()
  if (props.hasStages) {
    getTaskStages()
  }
})

// Expose refs for parent component access
defineExpose({
  refreshList,
  getTaskStages,
})
</script>

<style lang="less">
.task-collapse-menu {
  .@{ant-prefix}-collapse-arrow {
    left: 98.5% !important;
    color: var(--neutral-regular) !important;
  }
  .@{ant-prefix}-tabs-bar {
    margin-bottom: 0 !important;
  }
  .@{ant-prefix}-collapse-header {
    padding-left: 10px !important;
  }
  .@{ant-prefix}-collapse-content-box {
    padding: 0px !important;
  }
}

/* V2 ticket detail only (detail-v2.vue's .detail-v2-root). Deliberately kept off the
   global .task-collapse-menu rules above so my-tasks, service-catalog and the
   support portal keep their current look.
   The `left: 98.5%` above was meant to push the arrow to the right edge, but
   Ant v4 renders the arrow as a flex child of .ant-collapse-header rather than
   absolutely positioning it, so that rule has no effect and the chevron sits
   on the left. `order` is what actually moves it. */
.detail-v2-root .task-collapse-menu {
  /* Ant paints its own 1px border on the collapse ROOT, and the rule below adds
     ours on the ITEM — which rendered as two concentric rules 1px apart, in two
     different greys (Ant's --border-color outside, --detail-border
     inside). The item owns the card edge here, so the root drops its own. */
  border: none;

  /* Prototype group card: explicit 1px border + 8px radius (Ant's default
     collapse chrome doesn't match). V2-only. overflow:hidden clips the content
     to the rounded corners during the expand/collapse motion — without it the
     square-cornered content flashes past the radius for a frame (the "glitch on
     open"). Verified nothing actually overflows the card (stage strip + rows sit
     inside), and Ant dropdowns/tooltips portal to <body>, so nothing is clipped. */
  .@{ant-prefix}-collapse-item {
    border: 1px solid var(--detail-border);
    border-radius: 10px;
    overflow: hidden;
  }

  /* !important to beat the base .task-collapse-menu rule above, which pins
     padding-left: 10px with its own !important. */
  .@{ant-prefix}-collapse-header {
    align-items: center;
    padding: 12px 16px !important;
  }

  /* This is an <h5>, which the global type scale renders at 16px/500 in the
     app's ink. The prototype's group title is a 14px/600 #364658 label. */
  .task-stage-title {
    font-size: var(--text-base);
    font-weight: 600;
    line-height: 21px;
  }

  /* Leading glyph — measured 16px, #3d8bd0, which --detail-accent carries. */
  .task-stage-icon {
    margin-right: 8px;
    font-size: var(--text-regular);
    line-height: 1;
  }

  /* The prototype seats the stages pill directly after the title (measured 8px
     gap), leaving only the chevron on the right; the element's own ml-auto
     utility flings it to the far edge. Overridden here — this file is unlayered
     and Tailwind's utilities are layered, so it wins without !important. */
  .task-stage-progress {
    margin-left: 8px;
    margin-right: 0;
  }

  .@{ant-prefix}-collapse-expand-icon {
    order: 1;
  }

  /* --neutral-lightest rather than the prototype's flat #F3F4F6: no token
     carries that exact grey, and a literal would not survive dark theme. */
  .task-stage-chip {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--neutral-lightest);
    color: var(--detail-text-muted);
    /* !important only on font-size: this chip is a <small>, and a global
       `small { font-size: 0.75rem !important }` beats any selector
       specificity. The other properties here need no such escape. */
    font-size: var(--text-caption) !important;
    font-weight: 500;
    line-height: 16.5px;
  }
}
</style>
