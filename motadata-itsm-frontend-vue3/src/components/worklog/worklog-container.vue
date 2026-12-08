<template>
  <FlotoCrudContainer
    ref="crudContainerRef"
    :fetch-fn="getWorkLogs"
    :update-fn="updateWorkLog"
    :scrollable="scrollable"
    :use-padding="usePadding"
    :create-fn="addWorkLog"
    :delete-fn="removeWorkLog"
    :default-item="defaultWorklog"
    :columns="tableColumns"
    :show-no-data="true"
    as-table
  >
    <template v-slot:add-controls="{ create, refreshList }">
      <!-- This whole affix exists only to hold the heading, so hide-title drops
           it entirely rather than leaving an empty sticky wrapper. -->
      <MAffix v-if="!hideTitle && (disabled || (!disabled && !isAllowedWorklogAddAccess))">
        <div class="pb-1">
          <MCol class="flex items-center">
            <h6 class="px-1 font-semibold text-primary mb-0">
              {{ t('work_log') }}
            </h6>
          </MCol>
        </div>
      </MAffix>
      <Component
        :is="stickySearch ? 'MAffix' : 'div'"
        v-if="!disabled"
        :offset-top="offsetTop"
        @change="searchAffixed = $event"
      >
        <div
          v-if="isAllowedWorklogAddAccess"
          :class="{ 'pt-2': searchAffixed }"
          class="sticky-tab-header"
        >
          <MRow class="worklog-toolbar">
            <MCol v-if="!hideTitle" class="flex items-center">
              <h6 class="worklog-title text-primary">
                {{ t('work_log') }}
              </h6>
            </MCol>
            <MCol class="worklog-actions">
              <slot name="before-add-controls"></slot>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    class="!mr-2"
                    :aria-label="t('refresh')"
                    @click="refreshList"
                  >
                    <MIcon name="sync" size="md" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
              <MButton
                class="worklog-add-button button-primary"
                variant="neutral"
                :aria-label="t('add')"
                @click="create"
              >
                <MIcon name="plus" size="lg" />
              </MButton>
            </MCol>
          </MRow>
          <MDivider class="mb-0" />
        </div>
      </Component>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t(item.id ? 'edit_work_log' : 'add_work_log') }}
    </template>
    <template v-slot:form-items="{ item: worklog, resetForm }">
      <WorkLogForm
        :worklog="worklog"
        :group-id="groupId"
        :resource="resource"
        :technician="user"
        :custom-rules="customRules"
        :reset-form="resetForm"
      />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="add-update-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : item.timeBasedWorkLog ? 'start_timer' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:technicianId="{ item }">
      <td>
        <FlotoTechnicianPicker
          :model-value="item.technicianId"
          class="cursor-default"
          disabled
          placeholder="---"
          :additional-options="cxoUsers"
        />
      </td>
    </template>
    <template v-slot:startDate="{ item }">
      <td class="text-ellipsis">{{ datetime(item.timeRange.startTime) }}</td>
    </template>
    <template v-slot:endDate="{ item }">
      <td class="text-ellipsis">
        {{ !item.timeRange.endTime ? '---' : datetime(item.timeRange.endTime) }}
      </td>
    </template>
    <template v-slot:timeTaken="{ item, update }">
      <!-- Flex inside the cell: a flex <td> stops being a table cell and loses the ellipsis. -->
      <td>
        <div class="flex items-center">
          <span class="text-ellipsis min-w-0">{{ calculateTimeTaken(item) }}</span>
          <template
            v-if="
              !disabled &&
              item.timeBasedWorkLog &&
              (isUpdateable(item) || item.technicianId === user.id)
            "
          >
            <FlotoDeleteBtn
              v-if="item.workLogState === 'start' || item.workLogState === 'pause'"
              class="mx-1"
              :message="t('confirm_stop_item', { item: t('timer') })"
              @confirm="update({ ...item, workLogState: 'stop' })"
            >
              <template v-slot:trigger>
                <a href="javascript:;">
                  <MTooltip>
                    <template v-slot:trigger>
                      <button :aria-label="t('stop')" class="control-button stop">
                        <MIcon size="md" name="stop" />
                      </button>
                    </template>
                    {{ t('stop') }}
                  </MTooltip>
                </a>
              </template>
            </FlotoDeleteBtn>
            <FlotoDeleteBtn
              v-if="item.workLogState === 'pause'"
              class="!mx-1"
              :message="t('confirm_start_item', { item: t('timer') })"
              @confirm="update({ ...item, workLogState: 'start' })"
            >
              <template v-slot:trigger>
                <a href="javascript:;">
                  <MTooltip>
                    <template v-slot:trigger>
                      <button :aria-label="t('start')" class="control-button play">
                        <MIcon size="md" name="play" />
                      </button>
                    </template>
                    {{ t('start') }}
                  </MTooltip>
                </a>
              </template>
            </FlotoDeleteBtn>
            <FlotoDeleteBtn
              v-if="item.workLogState === 'start'"
              class="mx-1"
              :message="t('confirm_pause_item', { item: t('timer') })"
              @confirm="update({ ...item, workLogState: 'pause' })"
            >
              <template v-slot:trigger>
                <a href="javascript:;">
                  <MTooltip>
                    <template v-slot:trigger>
                      <button :aria-label="t('pause')" class="control-button pause">
                        <MIcon size="md" name="pause" />
                      </button>
                    </template>
                    {{ t('pause') }}
                  </MTooltip>
                </a>
              </template>
            </FlotoDeleteBtn>
          </template>
        </div>
      </td>
    </template>
    <template v-slot:description="{ item }">
      <MTooltip :disabled="item.description.length <= 20">
        <template v-slot:trigger>
          <td class="text-ellipsis">{{ item.description }}</td>
        </template>
        {{ item.description }}
      </MTooltip>
    </template>
    <template v-slot:actions="{ item, edit, remove, update }">
      <td>
        <div v-if="isUpdateable(item) || item.technicianId === user.id" class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                class="small-icon-button cursor-pointer"
                :aria-label="t('edit')"
                @click="edit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            class="!mx-1"
            size="lg"
            only-icon
            :message="t('confirm_remove_item', { item: t('work_log') })"
            @confirm="remove"
          >
          </FlotoDeleteBtn>
        </div>
        <div v-else>---</div>
      </td>
    </template>
    <template #no-data>
      <DetailEmptyState
        icon="lucide-clock"
        :title="t('no_work_log_yet')"
        :subtitle="t('no_work_log_yet_subtitle')"
      />
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import Moment from 'moment'
import Bus from '@/utils/emitter'
import { colors } from '@/utils/color'
import WorkLogForm from './worklog-form.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { isWorklogAddAllowed } from './worklog-access'
import {
  getWorklogApi,
  getProjectWorklogApi,
  createWorklogApi,
  updateWorklogApi,
  deleteWorklogApi,
} from './api'
import { transformTechnicianPickerOptions } from '@data/user'
import { useI18n } from '@/composables/useI18n'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import constants from '@/constants'
import { useLicenseComputed } from '@/state/license'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician'
import { getUsersApi } from '@/modules/users/users-api'
import duration from '@/filters/duration'
import datetime from '@/filters/datetime'

defineOptions({ name: 'WorkLogContainer' })

const { t, tc } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  groupId: { type: Number, default: 0 },
  moduleName: { type: String, required: true },
  stickySearch: { type: Boolean, default: false },
  /**
   * On when this list owns its own scrolling — inside a drawer, where nothing
   * else bounds the height. Off (the default) keeps the legacy work_log tab
   * scrolling with the page, as it always has.
   */
  scrollable: { type: Boolean, default: false },
  usePadding: { type: Boolean, default: true },
  /** Drops the internal "Work Log" heading when the host already titles it. */
  hideTitle: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
  customRules: {
    type: Object,
    default: () => ({}),
  },
  resource: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['refresh-worklog'])

const license = useLicenseComputed()
const { hasProjectRequesterLicense } = license
const { user } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()
const taskPermissions = useTaskPermissions()

const searchAffixed = ref(false)
const cxoUsers = ref([])
const crudContainerRef = ref(null)

const hasRequesterAccessToProject = computed(
  () =>
    [constants.PROJECT, constants.TASK].includes(props.moduleName) &&
    hasProjectRequesterLicense.value
)

const tableColumns = computed(() => [
  { name: `${t('technician')}`, key: 'technicianId' },
  { name: `${t('start_date')}`, key: 'startDate' },
  { name: `${t('end_date')}`, key: 'endDate' },
  { name: `${t('time_taken')}`, key: 'timeTaken' },
  { name: `${t('description')}`, key: 'description' },
  ...(props.disabled ? [] : [{ name: tc('action', 2), key: 'actions', width: '10rem' }]),
])

const defaultWorklog = computed(() => ({
  technicianId:
    props.customRules.allowedWorklogAccess === 'technicianId'
      ? props.resource.technicianId
      : user.value.id,
  timeRange: {
    startTime: undefined,
    endTime: undefined,
  },
  timeBasedWorkLog: false,
}))

// Per-mode flags — still needed by isUpdateable() below, which evaluates the
// same rule against an individual worklog's technician rather than the viewer.
const isOnlyAssigneeWorklogAccess = computed(
  () =>
    props.customRules?.allowedWorklogAccess === 'technicianId' &&
    props.resource.technicianId > 0 &&
    props.resource.technicianId === user.value.id
)

const isOnlyTechnicianGroupWorklogAccess = computed(
  () =>
    props.customRules?.allowedWorklogAccess === 'groupId' &&
    props.resource.groupId > 0 &&
    [...(user.value.groups || []), ...(user.value.requesterGroupId || [])].includes(
      props.resource.groupId
    )
)

const isAllTechnicianWorklogAccess = computed(
  () =>
    props.customRules?.allowedWorklogAccess === 'all_technician' &&
    user.value.userType === 'technician'
)

const isAllRequestersWorklogAccess = computed(
  () =>
    props.customRules?.allowedWorklogAccess === 'all_requesters' &&
    (user.value?.requesterRoles || []).length > 0
)

const isAllUsersWorklogAccess = computed(
  () =>
    props.customRules?.allowedWorklogAccess === 'all_users' &&
    (user.value.userType === 'technician' || (user.value?.requesterRoles || []).length > 0)
)

const isAssigneeOrTechnicianGroupWorklogAccess = computed(
  () => props.customRules?.allowedWorklogAccess === 'technician_or_technician_group'
)

// Add access itself lives in worklog-access.js — the detail sidebar's Work
// Tracker card is a second add surface and must apply the identical rule.
const isAllowedWorklogAddAccess = computed(() =>
  isWorklogAddAllowed(props.customRules, props.resource, user.value)
)

const refresh = () => {
  crudContainerRef.value?.refresh()
}

const getWorkLogs = (limit, offset) => {
  const api = props.moduleName === constants.PROJECT ? getProjectWorklogApi : getWorklogApi
  return api(props.moduleName, props.resourceId, limit, offset)
}

const addWorkLog = (data) => {
  return createWorklogApi(props.moduleName, props.resourceId, { ...data }).then(() => {
    refresh()
    setTimeout(() => emit('refresh-worklog'))
  })
}

const updateWorkLog = (data) => {
  return updateWorklogApi(props.moduleName, props.resourceId, data).then(() => {
    refresh()
    setTimeout(() => emit('refresh-worklog'))
  })
}

const removeWorkLog = (data) => {
  return deleteWorklogApi(props.moduleName, props.resourceId, data).then(() => {
    refresh()
    setTimeout(() => emit('refresh-worklog'))
  })
}

const getUsers = async () => {
  const filter = { onlyCxoUser: true }
  const data = await getUsersApi('technician', filter, {}, undefined, undefined)
  cxoUsers.value = (data.items || []).map(transformTechnicianPickerOptions)
}

const calculateTimeTaken = (item) => {
  if (item.timeTaken) {
    if (item.workLogState === 'start' || item.workLogState === 'pause') {
      return Moment.utc(item.timeTaken).format('HH:mm:ss')
    }
    const timeTaken = duration(item.timeTaken, undefined, false)
    return `${timeTaken}`
  }
  return 0
}

const isUpdateable = (item) => {
  if (props.customRules.isAllowedWorklogAccessForTask) {
    return true
  } else {
    const technicianData = technicianOptions.value.find((f) => f.id === item.technicianId)
    if (props.customRules?.allowedWorklogAccess !== '') {
      if (
        (isOnlyAssigneeWorklogAccess.value && item.technicianId === user.value.id) ||
        isAllTechnicianWorklogAccess.value ||
        isAllRequestersWorklogAccess.value ||
        isAllUsersWorklogAccess.value ||
        (isOnlyTechnicianGroupWorklogAccess.value &&
          [
            ...((technicianData || {}).groups || []),
            ...((technicianData || {}).requesterGroups || []),
          ].includes(props.resource.groupId))
      ) {
        return true
      }
      if (
        isAssigneeOrTechnicianGroupWorklogAccess.value &&
        ((props.resource.technicianId > 0 &&
          item.technicianId === props.resource.technicianId &&
          item.technicianId === user.value.id) ||
          ([...(user.value.groups || []), ...(user.value.requesterGroupId || [])].includes(
            props.resource.groupId
          ) &&
            [
              ...((technicianData || {}).groups || []),
              ...((technicianData || {}).requesterGroups || []),
            ].includes(props.groupId)))
      ) {
        return true
      }
      return false
    }
    return false
  }
}

// Watch for changes in hasRequesterAccessToProject to fetch users
watch(
  hasRequesterAccessToProject,
  (newVal) => {
    if (newVal) {
      getUsers()
    }
  },
  { immediate: true }
)

onMounted(() => {
  const createWorklogHandler = () => {
    crudContainerRef.value?.showCreateForm()
  }
  // Fired when a worklog is created outside this list (the sidebar's Add Work Log
  // modal), so an already-open list picks it up without being reopened.
  const refreshListHandler = () => {
    refresh()
  }
  Bus.on('create-worklog', createWorklogHandler)
  Bus.on('refresh-worklog-list', refreshListHandler)
  onUnmounted(() => {
    Bus.off('create-worklog', createWorklogHandler)
    Bus.off('refresh-worklog-list', refreshListHandler)
  })
})
</script>

<style lang="less" scoped>
/* "Work Log" section heading. Colour stays on the .text-primary global. */
.worklog-title {
  padding: 0 4px;
  margin-bottom: 0;
  font-weight: 600;
}

.worklog-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.worklog-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

/* "Add work log" action. display kept !important: MButton's .ant-btn rules set
   it with !important, so a plain declaration would lose. */
.worklog-add-button {
  display: flex !important;
  justify-content: center;
  align-items: center;
  padding: 8px;
  border-radius: 8px;
}
</style>
