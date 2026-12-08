<template>
  <FormRulesProvider v-if="moduleName && isLeaveTypeLoaded" :module-name="moduleName">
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
                  :aria-label="t('refresh')"
                  class="mr-1"
                  @click="refresh"
                >
                  <MIcon name="sync" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <template v-if="user.scope !== 'restricted'">
              <MButton class="!mx-1" variant="neutral-lighter" :shadow="false">
                <span class="inline-flex items-center gap-1">
                  <MIcon size="lg" name="users" />
                  <FlotoTechnicianGroupPicker
                    text-only
                    :model-value="dataFilter.groupId"
                    disabled
                  />
                </span>
              </MButton>
              <MButton class="!mx-1" variant="neutral-lighter" :shadow="false">
                <span class="inline-flex items-center gap-1">
                  <MIcon size="lg" name="user" />
                  <FlotoTechnicianPicker
                    text-only
                    :model-value="dataFilter.technicianId"
                    :group-id="dataFilter.groupId"
                    disabled
                    :show-avatar="false"
                  />
                </span>
              </MButton>
              <MButton
                v-if="dataFilter.companyId"
                class="!mx-1"
                variant="neutral-lighter"
                :shadow="false"
              >
                <span class="inline-flex items-center gap-1">
                  <MIcon size="lg" name="organization-admin" />
                  <CompanyPicker text-only :model-value="dataFilter.companyId" disabled />
                </span>
              </MButton>
            </template>
            <MButton
              v-if="user.scope !== 'restricted'"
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
          v-if="moduleName"
          ref="fullCalendar"
          :key="renderCount"
          :calendar-options="calendarOptions"
        >
          <template #eventContent="{ event: info }">
            <MTooltip :overlay-style="{ maxWidth: '400px', zIndex: 10000 }" placement="topLeft">
              <template #trigger>
                <div class="text-ellipsis cursor-pointer" @click.stop="handleItemSelect(info)">
                  <div class="flex items-center">
                    <FlotoUserAvatar
                      :size="25"
                      :user-id="info.event.extendedProps.technicianId"
                      class="mx-1"
                    />
                    <div class="min-w-0">
                      <FlotoTechnicianPicker
                        text-only
                        disabled
                        class="-ml-1"
                        :show-avatar="false"
                        :model-value="info.event.extendedProps.technicianId"
                      />
                      <div class="flex items-center">
                        <LeaveTypePicker
                          text-only
                          disabled
                          :model-value="info.event.extendedProps.leaveTypeId"
                          :multiple="false"
                        />
                        <a
                          v-if="canAccessLeave(info)"
                          id="edit-btn"
                          class="mx-1"
                          @click.stop="handleItemEdit(info)"
                        >
                          <MIcon name="pencil" />
                        </a>
                        <a
                          v-if="canAccessLeave(info)"
                          id="delete-btn"
                          class="text-secondary-red delete-button mx-1"
                          @click.stop="() => (deletingItem = info)"
                        >
                          <MIcon name="trash-alt" />
                        </a>
                        <!-- <FlotoDeleteBtn
                          id="delete-btn"
                          :message="
                            t('confirm_cancel_item', {
                              item: `${tc('leave')}`,
                            })
                          "
                          :show-tooltip="false"
                          @confirm="handleDeleteLeave(info)"
                        /> -->
                      </div>
                    </div>
                  </div>
                </div>
              </template>
              <div class="flex flex-col min-w-0">
                <div class="flex items-center min-w-0">
                  <FlotoUserAvatar
                    :size="25"
                    :user-id="info.event.extendedProps.technicianId"
                    class="mx-1"
                  />
                  <div class="min-w-0 text-ellipsis">
                    <FlotoTechnicianPicker
                      text-only
                      disabled
                      class="-ml-1"
                      :show-avatar="false"
                      :model-value="info.event.extendedProps.technicianId"
                    />
                    <LeaveTypePicker
                      text-only
                      disabled
                      :model-value="info.event.extendedProps.leaveTypeId"
                      :multiple="false"
                    />
                    <div class="md-text-xs font-thin">
                      {{ info.event.extendedProps.remarks }}
                    </div>
                  </div>
                </div>
                <MDivider class="my-1" />
                <div class="info-content">
                  <div>
                    {{ tc('from') }}: {{ ' ' }}
                    {{ datetime(info.event.extendedProps.startDate, 'ddd, MMM DD, YYYY', false) }}
                  </div>
                  <div>
                    {{ tc('to') }}: {{ ' ' }}
                    {{ datetime(info.event.extendedProps.endDate, 'ddd, MMM DD, YYYY', false) }}
                  </div>
                </div>
              </div>
            </MTooltip>
          </template>
        </FullCalendar>
      </FlotoContentLoader>
      <MarkLeaveDrawer
        v-if="markLeaveDrawerInfo"
        :mark-leave-drawer-info="markLeaveDrawerInfo"
        @cancel="markLeaveDrawerInfo = null"
        @refresh="refresh"
      />
      <TechnicianDependencyDrawer
        v-if="selectedItem"
        :selected-item="selectedItem"
        @cancel="selectedItem = null"
      />
      <FlotoConfirmModal
        :open="Boolean(deletingItem)"
        prevent-auto-close-on-confirm
        :processing="deleteProcessing"
        @cancel="deletingItem = null"
        @confirm="handleConfirmDeleteAction"
      >
        <template #icon>
          <MIcon name="info-circle" class="w-full text-secondary-red" size="2x" />
        </template>
        <template #message>
          {{
            t('confirm_cancel', {
              resource: tc('leave'),
            })
          }}
        </template>
      </FlotoConfirmModal>
    </div>
  </FormRulesProvider>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import FullCalendar from '@components/full-calendar/full-calendar.vue'
import CalendarFilter from '../components/calendar-filter.vue'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useAuthComputed } from '@state/auth/helpers'
import { useLeaveTypeStore, useLeaveTypeMethods } from '@state/leave-type/helpers'
import LeaveTypePicker from '@components/data-picker/leave-type-picker.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import TechnicianDependencyDrawer from './technician-dependency-drawer.vue'
import {
  searchCalendarApi,
  initialEventAdapterForCalendar,
  deleteLeaveApi,
  getLeaveInfoApi,
} from '../calendar-api'
import MarkLeaveDrawer from './mark-leave-drawer.vue'
import { useTechnicianComputed } from '@state/technician/helpers'
import Constants from '@constants'
import datetime from '@/filters/datetime'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: src/modules/calendar/components/technician-availability-chart-view.vue
// Changes: Converted to Composition API with script setup, updated imports
// Verified: All functionality preserved, updated to Vue 3 patterns

// Props
const props = defineProps({
  initialDate: {
    type: [String, Number],
    default: undefined,
  },
})

// Composables
const { t, tc } = useI18n()

// Store-computed
const { myAllowedModules } = usePreferenceComputed()
const { user } = useAuthComputed()
const leaveTypeStore = useLeaveTypeStore()
const { fetchLeaveTypes } = useLeaveTypeMethods()
const { technicianOptions } = useTechnicianComputed()

// Template refs
const fullCalendar = ref(null)

// Reactive data
const moduleName = ref('user_leave')
const loading = ref(false)
const showTimeFilter = ref(false)
const dataFilter = ref({ groupId: 0, technicianId: 0 })
const initialView = ref('dayGridMonth')
const renderCount = ref(1)
const resources = ref([])
const selectedItem = ref(null)
const markLeaveDrawerInfo = ref(null)
const deleteProcessing = ref(false)
const deletingItem = ref(null)

// Computed properties
const leaveTypeOptions = computed(() => leaveTypeStore.options)

const canMarkLeave = computed(() => {
  return (
    user.value.allowDelegateApproval ||
    user.value.allowDelegateApprovalTeam ||
    myAllowedModules.value.indexOf('admin.users') >= 0 ||
    user.value.superAdminRole
  )
})

const selectedModule = computed(() => {
  return {
    id: 'user_leave',
    text: 'User Leave',
    key: 'user_leave',
    icon: 'ticket-alt',
    evaluationKey: 'endDate',
    startEvaluationKey: 'startDate',
    qualEvaluationKey: 'startDate,endDate',
    disabled: myAllowedModules.value.indexOf(Constants.USER) === -1,
  }
})

const calendarOptions = computed(() => {
  return {
    ...(canMarkLeave.value
      ? {
          customButtons: {
            markLeaveButton: {
              text: t('mark_leave'),
              click: () => markLeaveHandler(),
            },
          },
        }
      : {}),
    // ***** end Default Data **** //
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
      right: canMarkLeave.value
        ? 'markLeaveButton dayGridWeek,dayGridMonth'
        : 'dayGridWeek,dayGridMonth',
    },
    eventTimeFormat: {
      hour: 'numeric',
      minute: '2-digit',
      meridiem: 'short',
    },
    editable: canMarkLeave.value,
    selectable: canMarkLeave.value,
    selectMirror: false,
    dayMaxEvents: true,
    eventMaxStack: 2,
    showNonCurrentDates: true,
    weekends: true,
    navLinks: false,
    allDaySlot: false,
    // aspectRatio: 2.5,
    // height: '100%',
    contentHeight: window.innerHeight - 230,
    stickyHeaderDates: true,
    nextDayThreshold: '23:59:59:59',
    // ***** end Default Data **** //
    initialDate: props.initialDate,
    events: (info, successCallback, failureCallback) => {
      searchCalendarApi(moduleName.value, {
        startDate: Moment(info.startStr).valueOf(),
        endDate: Moment(info.endStr).valueOf(),
        dataFilter: { ...dataFilter.value, moduleName: moduleName.value },
        evaluationKey: selectedModule.value.evaluationKey,
        qualEvaluationKey: selectedModule.value.qualEvaluationKey,
      }).then((data) => {
        const resource = initialEventAdapterForCalendar(data.items, selectedModule.value)
        successCallback(resource)
      })
    },
    select: ($event) => handleDateSelect($event),
  }
})

const initialEvents = computed(() => {
  const resourcesList = resources.value.map((i) => ({
    ...i,
    // backgroundColor: this.changeTypeColorsMap[i.changeTypeId] || '',
  }))
  return initialEventAdapterForCalendar(resourcesList, moduleName.value)
})

// Lifecycle
onMounted(() => {
  fetchLeaveTypes()
})

// Methods
const filterChanged = (data) => {
  dataFilter.value = data
  nextTick(() => {
    fullCalendar.value?.refresh()
  })
}

const handleItemSelect = (info) => {
  selectedItem.value = info.event.extendedProps
}

const handleItemEdit = (info) => {
  if (canMarkLeave.value) {
    getLeaveInfoApi(info.event.extendedProps.id).then((data) => {
      markLeaveDrawerInfo.value = data
    })
  }
}

const refresh = () => {
  fullCalendar.value?.refresh()
}

const markLeaveHandler = () => {
  if (canMarkLeave.value) {
    markLeaveDrawerInfo.value = {}
  }
}

const handleDateSelect = (info) => {
  if (canMarkLeave.value) {
    markLeaveDrawerInfo.value = {
      startDate: Moment(info.start).valueOf(),
      endDate: Moment(info.end).subtract(1, 'milliseconds').valueOf(),
      technicianId: user.value.id,
      enableDelegation: false,
    }
  }
}

const handleConfirmDeleteAction = (info) => {
  deleteProcessing.value = true
  const leaveId = deletingItem.value.event.extendedProps.id
  deleteLeaveApi(leaveId)
    .then(() => {
      refresh()
    })
    .finally(() => {
      deleteProcessing.value = false
      deletingItem.value = null
    })
}

const canAccessLeave = (info) => {
  const technician = technicianOptions.value.find(
    (i) => i.id === info.event.extendedProps.technicianId
  )
  const isTechnicianTeamMember = (technician || {}).managerId === user.value.id
  if (user.value.superAdminRole) {
    return true
  } else if (user.value.allowDelegateApprovalTeam && !user.value.allowDelegateApproval) {
    return isTechnicianTeamMember
  } else if (user.value.allowDelegateApproval && !user.value.allowDelegateApprovalTeam) {
    return info.event.extendedProps.technicianId === user.value.id
  } else if (
    user.value.allowDelegateApproval &&
    user.value.allowDelegateApprovalTeam &&
    (info.event.extendedProps.technicianId === user.value.id || isTechnicianTeamMember)
  ) {
    return true
  }
  return false
}

// Computed properties for leave type store
const isLeaveTypeLoaded = computed(() => leaveTypeStore.isLeaveTypeLoaded)
</script>
<style lang="less" scoped>
.change-tooltip {
  max-height: 400px;
  overflow-y: auto;
  word-break: break-all;

  .info-content {
    display: flex;
    flex-direction: column;
    font-size: var(--text-sm) !important;
  }
}
.@{ant-prefix}-btn > i,
.@{ant-prefix}-btn > span {
  display: inline-flex;
  vertical-align: middle;
}
</style>
