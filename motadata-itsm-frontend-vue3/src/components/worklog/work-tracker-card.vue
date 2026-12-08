<template>
  <!-- One root: MDrawer renders a trigger <span> even while closed, so as a
       fragment each drawer became a flex item earning the panel stack's gap. -->
  <div>
    <!-- In-progress timers live here with pause / resume / stop; stopping one commits
         it to Work History. The header + is the manual path: a log with no timer. -->
    <DetailCard
      collapsible
      :divided="false"
      class="sidebar-card"
      icon="lucide-play"
      :title="t('work_tracker')"
    >
      <template v-if="!disabled && canAddWorklog" #header-extra>
        <MTooltip placement="top">
          <template #trigger>
            <!-- The shell clears header button fills with !important (.detail-v2-root .ant-collapse-header button). -->
            <MButton
              variant="default"
              shape="circle"
              :shadow="false"
              class="!border-transparent !bg-primary"
              :aria-label="t('add_work_log')"
              @click.stop="openManualLog"
            >
              <MIcon name="lucide-plus" class="text-inverse" size="md" />
            </MButton>
          </template>
          {{ t('add_work_log') }}
        </MTooltip>
      </template>

      <div v-if="!trackers.length" class="flex items-center gap-3 mb-2.5">
        <span class="text-display font-medium tabular-nums text-[var(--page-text-color)]">{{
          formatElapsed(0)
        }}</span>
        <MTooltip v-if="!disabled && canAddWorklog" placement="top">
          <template #trigger>
            <MButton
              variant="primary"
              shape="circle"
              :shadow="false"
              :loading="saving"
              :aria-label="t('start')"
              @click="openAddTracker"
            >
              <MIcon name="lucide-play" size="md" />
            </MButton>
          </template>
          {{ t('start') }}
        </MTooltip>
      </div>

      <div
        v-for="tk in trackers"
        :key="tk.id"
        class="mb-2 rounded-lg border px-3 py-2.5"
        :class="
          tk.isRunning
            ? 'border-[var(--primary-faded-bg)] bg-faded'
            : 'border-[var(--detail-border)] bg-page-bg'
        "
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-lg font-medium tabular-nums text-[var(--page-text-color)]">{{
            formatElapsed(tk.elapsed)
          }}</span>
          <span class="flex items-center gap-2">
            <MTooltip placement="top">
              <template #trigger>
                <MButton
                  variant="primary"
                  shape="circle"
                  :shadow="false"
                  :disabled="disabled || isBusy(tk)"
                  :aria-label="tk.isRunning ? t('pause') : t('start')"
                  @click="tk.isRunning ? pauseTracker(tk) : resumeTracker(tk)"
                >
                  <MIcon :name="tk.isRunning ? 'lucide-pause' : 'lucide-play'" size="md" />
                </MButton>
              </template>
              {{ tk.isRunning ? t('pause') : t('start') }}
            </MTooltip>
            <FlotoDeleteBtn
              :message="t('confirm_stop_item', { item: t('timer') })"
              @confirm="stopTracker(tk)"
            >
              <template #trigger>
                <MTooltip placement="top">
                  <template #trigger>
                    <MButton
                      variant="error"
                      shape="circle"
                      :shadow="false"
                      :disabled="disabled || isBusy(tk)"
                      :aria-label="t('stop')"
                    >
                      <MIcon name="lucide-square" size="md" />
                    </MButton>
                  </template>
                  {{ t('stop') }}
                </MTooltip>
              </template>
            </FlotoDeleteBtn>
          </span>
        </div>

        <div class="flex items-center gap-2 mt-2">
          <FlotoUserDrawer show-avatar :size="24" :user-id="tk.technicianId" :disabled="true" />
          <span
            class="text-caption"
            :class="tk.isRunning ? 'text-secondary-green' : 'detail-text-muted'"
          >
            {{ tk.isRunning ? t('running') : t('paused') }}
          </span>
        </div>

        <MTooltip v-if="tk.description" placement="top">
          <template #trigger>
            <div
              class="mt-2 flex min-w-0 items-center gap-1.5 rounded border border-line bg-neutral-lightest px-2.5 py-1.5"
            >
              <MIcon name="lucide-text-align-start" size="xs" />
              <span class="truncate text-sm text-detail">{{ tk.description }}</span>
            </div>
          </template>
          {{ tk.description }}
        </MTooltip>
      </div>

      <MButton
        v-if="trackers.length && !disabled && canAddWorklog"
        variant="primary"
        block
        :shadow="false"
        :loading="saving"
        class="mb-2"
        @click="openAddTracker"
      >
        <MIcon name="lucide-plus" size="sm" />
        {{ t('add_tracker') }}
      </MButton>

      <MButton variant="card-action" :shadow="false" @click="openHistory">
        <MIcon name="lucide-clock" />
        {{ t('work_history') }}
      </MButton>
    </DetailCard>

    <!-- Mounted after the slide-in: ResizableTable measures its width on mount. -->
    <FlotoDrawer
      v-model:open="workHistoryOpen"
      :title="t('work_history')"
      :subtitle="t('work_history_subtitle', { module: tc(moduleName) })"
      placement="right"
      :width="1000"
      :scrolled-content="false"
      @after-open-change="handleDrawerTransition"
    >
      <WorkLogContainer
        v-if="drawerSettled"
        :resource-id="resourceId"
        :module-name="moduleName"
        :resource="historyResource"
        :disabled="disabled"
        :custom-rules="customRules"
        :sticky-search="false"
        scrollable
        hide-title
        @refresh-worklog="refreshActiveWorklog"
      />
    </FlotoDrawer>

    <!-- FlotoForm.submit() validates before emitting, so the date rules still run. -->
    <FlotoDrawer v-model:open="addOpen" :title="t('add_work_log')" placement="right" :width="680">
      <FlotoForm ref="worklogFormRef" @submit="submitWorklog">
        <WorkLogForm
          :worklog="newWorklog"
          :group-id="resource.groupId || 0"
          :resource="resource"
          :reset-form="resetNewWorklog"
          hide-time-toggle
        />
        <template #submit><span /></template>
      </FlotoForm>
      <template #actions="{ hide }">
        <div class="flex justify-end w-full">
          <MButton :loading="saving" class="mx-2" @click="worklogFormRef?.submit()">
            {{ t('add') }}
          </MButton>
          <MButton variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </div>
      </template>
    </FlotoDrawer>

    <!-- Start Timer: technician + description only, a timer starts now. -->
    <MModal
      :open="timerOpen"
      :width="400"
      overlay-class-name="pa-timer-modal"
      @cancel="timerOpen = false"
    >
      <FlotoForm ref="timerFormRef" @submit="submitWorklog">
        <WorkLogForm
          :worklog="newWorklog"
          :group-id="resource.groupId || 0"
          :resource="resource"
          :reset-form="resetNewWorklog"
          hide-time-toggle
          full-width-technician
        />
        <template #submit><span /></template>
      </FlotoForm>
      <template #footer>
        <MButton block :loading="saving" @click="timerFormRef?.submit()">
          {{ t('start_timer') }}
        </MButton>
      </template>
    </MModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onActivated, onDeactivated, onUnmounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import DetailCard from '@/components/detail-card/detail-card.vue'
import WorkLogContainer from './worklog-container.vue'
import WorkLogForm from './worklog-form.vue'
import { isWorklogAddAllowed } from './worklog-access'
import { getWorklogApi, createWorklogApi, updateWorklogApi } from './api'
import Bus from '@/utils/emitter'

defineOptions({ name: 'WorkTrackerCard' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  /** `allowedWorklogAccess` scopes who may add, same gate as worklog-container. */
  customRules: { type: Object, default: () => ({}) },
  /** Record the history list checks row access and default technician against;
   *  ticket's list has never been given one, so it stays opt-in per host. */
  historyResource: { type: Object, default: undefined },
})

const { t, tc } = useI18n()
const { user } = useAuthComputed()

const canAddWorklog = computed(() =>
  isWorklogAddAllowed(props.customRules, props.resource, user.value)
)

// In-progress worklogs only; a stopped one is history and drops off the card.
const trackers = ref([])
// Per tracker, so a write on one doesn't silently block clicks on another.
const busyIds = ref(new Set())
let tickTimer = null

const isBusy = (tk) => busyIds.value.has(tk.id)
const IN_PROGRESS = ['start', 'pause']

async function refreshActiveWorklog() {
  try {
    const { items } = await getWorklogApi(props.moduleName, props.resourceId, 100, 0)
    trackers.value = (items || [])
      .filter((w) => w.timeBasedWorkLog && IN_PROGRESS.includes(w.workLogState))
      .map((w) => ({
        id: w.id,
        raw: w,
        technicianId: w.technicianId,
        description: w.description,
        isRunning: w.workLogState === 'start',
        elapsed: w.timeTaken || 0,
      }))
  } catch {
    trackers.value = []
  }
}

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000))
  const h = String(Math.floor(total / 3600)).padStart(2, '0')
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

async function setState(tk, workLogState) {
  if (isBusy(tk)) return
  busyIds.value.add(tk.id)
  try {
    await updateWorklogApi(props.moduleName, props.resourceId, { ...tk.raw, workLogState })
    await refreshActiveWorklog()
    Bus.emit('refresh-worklog-list')
  } finally {
    busyIds.value.delete(tk.id)
  }
}

const pauseTracker = (tk) => setState(tk, 'pause')
const stopTracker = (tk) => setState(tk, 'stop')

// Running is exclusive; pausing the others sits inside this tracker's busy window
// so a double click can't pause the same tracker twice.
async function resumeTracker(tk) {
  if (isBusy(tk)) return
  busyIds.value.add(tk.id)
  try {
    await pauseRunningTrackers(tk.id)
  } finally {
    busyIds.value.delete(tk.id)
  }
  await setState(tk, 'start')
}

async function pauseRunningTrackers(except) {
  const running = trackers.value.filter((tk) => tk.isRunning && tk.id !== except)
  for (const tk of running) {
    await updateWorklogApi(props.moduleName, props.resourceId, { ...tk.raw, workLogState: 'pause' })
  }
}

const workHistoryOpen = ref(false)
const drawerSettled = ref(false)

function openHistory() {
  workHistoryOpen.value = true
}

function handleDrawerTransition(open) {
  drawerSettled.value = open
}

const addOpen = ref(false)
const timerOpen = ref(false)
const worklogFormRef = ref(null)
const timerFormRef = ref(null)
const saving = ref(false)

const blankWorklog = (timeBased) => ({
  technicianId: user.value.id,
  description: '',
  timeRange: { startTime: undefined, endTime: undefined },
  timeBasedWorkLog: timeBased,
  ...(timeBased ? { workLogState: 'start' } : {}),
})

const newWorklog = ref(blankWorklog(true))

// WorkLogForm hands back a whole new model instead of mutating in place.
function resetNewWorklog(next) {
  newWorklog.value = { ...newWorklog.value, ...next }
}

function openManualLog() {
  newWorklog.value = blankWorklog(false)
  addOpen.value = true
}

function openAddTracker() {
  newWorklog.value = blankWorklog(true)
  timerOpen.value = true
}

// MModal hardcodes maskClosable:false with no attrs passthrough, so this
// reproduces Ant's own test: target === the wrap means the click hit the mask.
function handleTimerMaskClick(event) {
  if (event.target instanceof Element && event.target.classList.contains('pa-timer-modal')) {
    timerOpen.value = false
  }
}

watch(timerOpen, (open) => {
  if (open) document.addEventListener('click', handleTimerMaskClick)
  else document.removeEventListener('click', handleTimerMaskClick)
})

async function submitWorklog() {
  if (saving.value) return
  saving.value = true
  try {
    if (newWorklog.value.timeBasedWorkLog) {
      await pauseRunningTrackers()
    }
    await createWorklogApi(props.moduleName, props.resourceId, newWorklog.value)
    addOpen.value = false
    timerOpen.value = false
    await refreshActiveWorklog()
    Bus.emit('refresh-worklog-list')
  } finally {
    saving.value = false
  }
}

// Gated to activate/deactivate: a detail parked under the split-view KeepAlive
// stays mounted and would otherwise keep ticking.
function tickRunning() {
  trackers.value.forEach((tk) => {
    if (tk.isRunning) tk.elapsed += 1000
  })
}
function startTick() {
  if (tickTimer) return
  tickTimer = setInterval(tickRunning, 1000)
}
function stopTick() {
  clearInterval(tickTimer)
  tickTimer = null
}

onMounted(() => {
  refreshActiveWorklog()
  startTick()
})
onActivated(startTick)
onDeactivated(stopTick)
onUnmounted(() => {
  stopTick()
  document.removeEventListener('click', handleTimerMaskClick)
})
</script>
