<template>
  <div v-if="!dataFilter" class="p-4 text-center">
    <div class="text-gray-500">Loading calendar...</div>
  </div>
  <FormRulesProvider
    v-else-if="dataFilter && dataFilter.moduleName"
    :module-name="dataFilter.moduleName"
  >
    <div class="flex flex-col px-2">
      <FlotoPageHeader use-divider :title="''">
        <template #after-title>
          <div class="inline-flex items-center">
            <MTooltip>
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mr-1"
                  :aria-label="t('refresh')"
                  @click="refresh"
                >
                  <MIcon name="sync" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <MButton class="!mx-1" variant="neutral-lighter" :shadow="false">
              <MIcon size="lg" :name="selectedModule.icon" />
              {{
                selectedModule.text ||
                (dataFilter && dataFilter.moduleName ? t(dataFilter.moduleName) : '')
              }}
            </MButton>
            <template v-if="user.scope !== 'restricted'">
              <MButton class="!mx-1" variant="neutral-lighter" :shadow="false">
                <MIcon size="lg" name="users" />
                <FlotoTechnicianGroupPicker text-only :model-value="dataFilter.groupId" disabled />
              </MButton>
              <MButton class="!mx-1" variant="neutral-lighter" :shadow="false">
                <MIcon size="lg" name="user" />
                <FlotoTechnicianPicker
                  text-only
                  :model-value="dataFilter.technicianId"
                  :group-id="dataFilter.groupId"
                  disabled
                  :show-avatar="false"
                />
              </MButton>
              <MButton
                v-if="dataFilter.companyId"
                class="!mx-1"
                variant="neutral-lighter"
                :shadow="false"
              >
                <MIcon size="lg" name="organization-admin" />
                <CompanyPicker text-only :model-value="dataFilter.companyId" disabled />
              </MButton>
            </template>
            <MButton
              shape="circle"
              class="!mx-1"
              variant="neutral-lighter"
              :shadow="false"
              @click="showTimeFilter = !showTimeFilter"
            >
              <MIcon name="filter" class="mt-2" />
            </MButton>
          </div>
        </template>
        <template #additional-rows>
          <FlotoExpand>
            <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-4">
              <CalendarFilter
                v-model:value="dataFilter"
                :available-modules="availableModules"
                @change="filterChanged"
                @close="showTimeFilter = false"
              />
            </MCol>
          </FlotoExpand>
        </template>
      </FlotoPageHeader>
      <FlotoContentLoader :loading="loading">
        <FullCalendar
          v-if="dataFilter && dataFilter.moduleName"
          ref="fullCalendar"
          :key="dataFilter.moduleName"
          :calendar-options="calendarOptions"
        >
          <template #eventContent="{ event: info }">
            <MTooltip :overlay-style="{ maxWidth: '800px', zIndex: 10000 }" placement="topLeft">
              <template #trigger>
                <div
                  class="md-text-base text-ellipsis cursor-pointer"
                  @click="handleItemSelect(info)"
                >
                  <b>{{ info.timeText }}</b>
                  {{ info.event.title }}
                </div>
              </template>
              <div class="change-tooltip">
                <a class="!text-white hover:text-white" @click="handleItemSelect(info)">
                  <b>{{ info.event.title }}</b>
                </a>
                <MDivider class="my-1" />
                <div class="info-content">
                  {{ t('due_date') }}: {{ ' ' }}
                  {{
                    dateTime(
                      info.event.extendedProps[selectedModule.evaluationKey],
                      'ddd, MMM DD, YYYY',
                      false
                    )
                  }}
                </div>
              </div>
            </MTooltip>
          </template>
        </FullCalendar>
      </FlotoContentLoader>
      <KanbanEditModal
        v-if="editingItem && dataFilter && dataFilter.moduleName"
        :module-name="dataFilter.moduleName"
        :editing-item="editingItem"
        @cancel="editingItem = null"
        @submit="handleSubmit"
      />
      <MarkLeaveDrawer
        v-if="markLeaveDrawerInfo && dataFilter && dataFilter.moduleName === 'user_leave'"
        :mark-leave-drawer-info="markLeaveDrawerInfo"
        @cancel="markLeaveDrawerInfo = null"
        @refresh="refresh"
      />
    </div>
  </FormRulesProvider>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import CalendarFilter from '../components/calendar-filter.vue'
import FullCalendar from '@components/full-calendar/full-calendar.vue'
import KanbanEditModal from '@components/kanban-view/kanban-edit-modal.vue'
import MarkLeaveDrawer from './mark-leave-drawer.vue'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import { useAuthComputed } from '@state/auth/helpers'
import Constants from '@constants'
import { useFilters } from '@filters'
import { searchCalendarApi, initialEventAdapterForCalendar } from '../calendar-api'

// Composables
import { useInitTicketModule } from '@/modules/ticket/composables/useInitTicketModule'
import { useInitProjectModule } from '@/modules/project/composables/useInitProjectModule'
import { useInitTaskModule } from '@/modules/my-tasks/composables/useInitTaskModule'

// Props
const props = defineProps({
  initialDate: {
    type: [String, Number],
    default: undefined,
  },
})

// Composables
const { t } = useI18n()
const { dateTime } = useFilters()

// Store-computed
const { user } = useAuthComputed()

// Template refs
const fullCalendar = ref(null)

// Reactive data
const loading = ref(false)
const showTimeFilter = ref(false)
const dataFilter = ref({ groupId: 0, technicianId: 0, moduleName: null })
const editingItem = ref(null)
const markLeaveDrawerInfo = ref(null)

// Initialize module composables
const initTicketModule = useInitTicketModule()
const initProjectModule = useInitProjectModule()
const initTaskModule = useInitTaskModule()

// Computed properties

const availableModules = computed(() => {
  const options = [
    {
      id: Constants.REQUEST,
      text: t(Constants.REQUEST),
      key: Constants.REQUEST,
      icon: 'ticket-alt',
      evaluationKey: 'dueBy',
      qualEvaluationKey: 'dueBy',
      disabled: false,
    },
    {
      id: Constants.TASK,
      text: t(Constants.TASK),
      icon: 'tasks',
      evaluationKey: 'endTime',
      startEvaluationKey: 'startTime',
      qualEvaluationKey: 'startTime,endTime',
      key: Constants.TASK,
    },
    {
      id: Constants.PROBLEM,
      text: t(Constants.PROBLEM),
      key: Constants.PROBLEM,
      icon: 'problem',
      evaluationKey: 'dueBy',
      qualEvaluationKey: 'dueBy',
      disabled: false,
    },
    {
      id: Constants.CHANGE,
      text: t(Constants.CHANGE),
      key: Constants.CHANGE,
      icon: 'change',
      evaluationKey: 'endDate',
      qualEvaluationKey: 'endDate',
      disabled: false,
    },
    {
      id: Constants.RELEASE,
      text: t(Constants.RELEASE),
      key: Constants.RELEASE,
      icon: 'box-full',
      evaluationKey: 'endDate',
      qualEvaluationKey: 'endDate',
      disabled: false,
    },
    {
      id: Constants.PROJECT,
      text: t(Constants.PROJECT),
      key: Constants.PROJECT,
      icon: 'project-diagram',
      evaluationKey: 'endDate',
      qualEvaluationKey: 'endDate',
      disabled: false,
    },
  ]
  return options.filter((o) => !o.disabled)
})

const selectedModule = computed(() => {
  if (dataFilter.value.moduleName) {
    return availableModules.value.find((m) => m.key === dataFilter.value.moduleName)
  }
  return {}
})

const initialView = computed(() => {
  return selectedModule.value.key === Constants.TASK ? 'dayGridMonth' : 'timeGridWeek'
})

const calendarOptions = computed(() => ({
  buttonText: {
    today: t('today'),
    month: t('months'),
    week: t('weeks'),
    day: t('days'),
  },
  initialView: initialView.value,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    ...(selectedModule.value.key !== Constants.TASK
      ? {
          right: 'timeGridDay,timeGridWeek,dayGridMonth',
        }
      : { right: 'dayGridMonth' }),
  },
  eventTimeFormat: {
    hour: 'numeric',
    minute: '2-digit',
    meridiem: 'short',
  },
  editable: false,
  selectable: false,
  selectMirror: false,
  dayMaxEvents: true,
  eventMaxStack: 2,
  showNonCurrentDates: false,
  weekends: true,
  navLinks: selectedModule.value.key !== Constants.TASK,
  allDaySlot: false,
  contentHeight: window.innerHeight - 230,
  stickyHeaderDates: true,
  nextDayThreshold: '23:59:59:59',
  initialDate: props.initialDate,
  events: (info, successCallback, failureCallback) => {
    searchCalendarApi(dataFilter.value.moduleName, {
      startDate: Moment(info.startStr).valueOf(),
      endDate: Moment(info.endStr).valueOf(),
      dataFilter: dataFilter.value,
      evaluationKey: selectedModule.value.evaluationKey,
      qualEvaluationKey: selectedModule.value.qualEvaluationKey,
    }).then((data) => {
      const resource = initialEventAdapterForCalendar(data.items, selectedModule.value)
      successCallback(resource)
    })
  },
}))

// Watchers
watch(
  availableModules,
  (newValue) => {
    if (newValue.length > 0 && !dataFilter.value.moduleName) {
      dataFilter.value.moduleName = newValue[0].key
    }
  },
  { immediate: true }
)

watch(
  () => dataFilter.value.moduleName,
  async (newModule) => {
    if (!newModule) return

    loading.value = true
    try {
      if (newModule === Constants.PROJECT) {
        await initProjectModule()
      } else if (newModule === Constants.TASK) {
        await initTaskModule(newModule, false)
      } else {
        // Request, Problem, Change, Release
        await initTicketModule(newModule, false)
      }
    } catch (error) {
    } finally {
      loading.value = false
      nextTick(() => {
        fullCalendar.value?.refresh()
      })
    }
  },
  { immediate: true }
)

// Methods
const filterChanged = (data) => {
  dataFilter.value = data
  nextTick(() => {
    fullCalendar.value?.refresh()
  })
}

const handleItemSelect = (info) => {
  editingItem.value = info.event.extendedProps
}

const handleSubmit = () => {
  editingItem.value = null
  fullCalendar.value?.refresh()
}

const refresh = () => {
  fullCalendar.value?.refresh()
}

// No priority store usage needed in Vue 3 version to match Vue 2 structure
</script>

<style scoped>
.change-tooltip {
  max-height: 400px;
  overflow-y: auto;
  word-break: break-all;
}

.info-content {
  display: flex;
  font-size: var(--text-sm) !important;
}

:deep(.ant-btn > i),
:deep(.ant-btn > span) {
  display: inline-flex;
  vertical-align: middle;
}
</style>
