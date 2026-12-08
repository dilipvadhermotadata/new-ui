<template>
  <FlotoDrawer width="70%" :open="drawerOpen" :padded="false" @hide="emit('close')" @show="getTask">
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData"><span /></slot>
    </template>
    <template v-if="task" v-slot:title>
      <h5 class="mb-0 flex items-start">
        <span class="resource-name-pill"
          ><MIcon :name="'tasks'" size="lg" class="!mr-1" />{{ task.name }}</span
        >
        <span class="text-neutral font-medium">{{ task.subject }}</span>
      </h5>
      <div v-if="task.owner && task.createdAt" class="flex justify-between items-center !mt-2">
        <small class="text-neutral flex items-center font-normal">
          <FlotoUserDrawer :disabled="isPortalLogin" show-avatar :user-id="task.owner" />
          <FlotoDotSeparator class="mx-1" />
          <MIcon name="lucide-clock" size="lg" class="text-primary !mx-1" />
          {{ datetime(task.createdAt) }}
          ({{ timeago(task.createdAt) }})
        </small>
      </div>
    </template>

    <!-- A plain column, not MRow/MCol: Ant's row wraps, and a wrapped flex line
         sizes to its content, so a tall tab pushed the strip out of the drawer. -->
    <div v-if="task" class="flex min-h-0 min-w-0 flex-1 flex-col">
      <MTab
        v-model:activeKey="activeTabKey"
        size="small"
        class="detail-v2-tab-bar task-drawer-tabs flex flex-1 flex-col"
      >
        <MTabPane key="details">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="calendar-alt" size="lg" class="!mr-1" />
              <span>{{ t('details') }}</span>
            </div>
          </template>
          <Task
            layout="classic"
            :allow-edit="false"
            :allow-task-header="false"
            :allow-delete="false"
            :task="task"
            :disabled="disabled || detailsDisabled"
            :is-in-active-task="hideConversation"
            @update="(event) => emit('update', event)"
            v-on="taskListeners"
          >
            <template v-slot:task-actions>
              <span />
            </template>
          </Task>
          <AdditionalInfoWithExpand
            :resource="task"
            :module-name="Constants.TASK"
            :show-no-data="false"
            disabled
            :is-approval="false"
            :is-form-rules-available="false"
            :update-fn="(e) => e"
          />
          <div v-if="relatedResourceType" class="!my-2">
            <ResourceListTitleWithStatus
              :module-name="relatedResourceType"
              :use-link="!isPortalLogin"
              bordered
              use-bg
              :link="resourceLink"
              :resource="relatedResource"
            />
          </div>
          <div v-if="task.description && hasFieldViewPermission('description')" class="mt-4">
            <small class="text-neutral-light">{{ t('description') }}</small>
            <div
              class="mt-2 rounded border border-solid border-neutral-lighter p-2 max-height-enter h-[20vh] overflow-auto"
            >
              <FlotoRichEditor :model-value="task.description" disabled />
            </div>
          </div>
          <div v-if="(task.fileAttachments || {}).length">
            <FlotoAttachment :model-value="task.fileAttachments" as-link disabled />
          </div>
        </MTabPane>
        <MTabPane v-if="hideConversation === false" key="comments">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="lucide-message-square" size="lg" class="!mr-1" />
              <span>{{ t('comment', 2) }}</span>
            </div>
          </template>
          <!-- Same V2 thread the approval and KB review drawers host; `compact`
                 drops the audience tabs a single-type comment thread has no use for. -->
          <ConversationContainerV2
            :resource="task"
            :disabled="disabled || !taskPermissions.canUpdateTask(task.moduleName)"
            :allowed-types="['comment_on_task']"
            module-name="task"
            :resource-id="task.id"
            compact
            auto-open-editor
            :rich-box-rows="4"
            :empty-title="t('no_comments_yet')"
            :empty-subtitle="t('no_comments_yet_subtitle')"
          />
        </MTabPane>
        <MTabPane v-if="hideWork === false" key="worklog">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="file-exclamation-alt" size="lg" class="!mr-1" />
              <span>{{ t('work_log') }}</span>
            </div>
          </template>
          <WorkLogContainer
            scrollable
            :use-padding="false"
            :disabled="disabled || !taskPermissions.canUpdateTask(task.moduleName)"
            module-name="task"
            :resource-id="task.id"
            :custom-rules="
              task.moduleName === Constants.PROJECT
                ? { allowedWorklogAccess }
                : { isAllowedWorklogAccessForTask: true }
            "
            :resource="task"
            @refresh-worklog="getWorklogTotalTime"
          >
            <template v-if="task.moduleName === Constants.PROJECT" v-slot:before-add-controls>
              <MTooltip v-if="estimatedTime && estimatedTime !== '---'" class="mr-2">
                <template v-slot:trigger>
                  <MIcon name="hourglass" class="!mr-1 text-neutral-light md-text-base" />
                  <span> {{ estimatedTime }} </span>
                </template>
                {{ t('estimates') }}
              </MTooltip>
              <MTooltip v-if="worklogTotalTime && worklogTotalTime !== '---'" class="mr-2">
                <template v-slot:trigger>
                  <MIcon name="hourglass" class="!mr-1 text-neutral-light md-text-base" />
                  <span>
                    {{ worklogTotalTime }}
                  </span>
                </template>
                {{ t('worklog') }}
                {{ t('time', { type: t('total') }) }}
              </MTooltip>
              <MTooltip v-if="remainingTime && remainingTime !== '---'" class="mr-2">
                <template v-slot:trigger>
                  <MIcon name="lucide-clock" class="!mr-1 text-neutral-light md-text-base" />
                  <span>
                    {{ remainingTime }}
                  </span>
                </template>
                {{ t('remaining_time') }}
              </MTooltip>
            </template>
          </WorkLogContainer>
        </MTabPane>
        <MTabPane v-if="isChecklistSupportedModule(task.moduleName)" key="checklist">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="lucide-check" size="lg" class="!mr-1" />
              <span>{{ t('check_list') }}</span>
            </div>
          </template>
          <CheckListContainer
            scrollable
            :resource="task"
            :disabled="disabled"
            module-name="task"
            :resource-id="task.id"
          />
        </MTabPane>
        <MTabPane v-if="allowAuditContainer" key="audit">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="history" size="lg" class="!mr-1" />
              <span>{{ t('audit_trail') }}</span>
            </div>
          </template>
          <AuditContainer
            ref="auditContainer"
            module-name="task"
            :resource-id="task.id"
            :created-at="task.createdAt"
          />
        </MTabPane>
      </MTab>
    </div>
    <template v-slot:actions="{ hide }">
      <slot name="actions" :hide="hide">
        <MButton
          v-if="
            task.statusId === (taskFindStatus('closed') || {}).id &&
            taskPermissions.canReopenTask(task.moduleName)
          "
          id="reopen-btn"
          class="mr-2"
          :aria-label="`${t('reopen_task')}`"
          :disabled="
            isDisabledUserToReopenClosedTasks || !taskPermissions.canReopenTask(task.moduleName)
          "
          @click="handleChangeStatus('open')"
        >
          {{ t('reopen_task') }}
        </MButton>
        <FlotoDeleteBtn
          v-if="allowTaskDeleteAction && taskPermissions.canArchiveTask(task.moduleName)"
          :message="t('confirm_delete_item', { item: t('task') })"
          :show-tooltip="false"
          :disabled="!taskPermissions.canArchiveTask(task.moduleName)"
          @confirm="emit('remove')"
        >
          <MButton variant="error" outline>
            {{ t('delete') }}
          </MButton>
        </FlotoDeleteBtn>
        <MButton variant="default" class="!mx-1" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </slot>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch, onMounted, h } from 'vue'
import Pick from 'lodash/pick'
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import WorkLogContainer from '@/components/worklog/worklog-container.vue'
import CheckListContainer from '@/components/check-list/check-list-container.vue'
import { isChecklistSupportedModule } from '@/components/check-list/checklist-supported-modules'
import { getTaskResourceDetailApi } from '@/modules/ticket/ticket-api'
import ResourceListTitleWithStatus from '@/components/resource/resource-list-title-with-status.vue'
import Task from './task.vue'
import { getTaskApi, getWorklogTotalTimeApi } from './api'
import AdditionalInfoWithExpand from '@/components/additional-information/additional-info-expandable.vue'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import { useAuthComputed } from '@/state/auth/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useStatusComputed, useStatusMethods } from '@/state/status/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import AuditContainer from '../audit/audit-container.vue'
import { useModulesStore } from '@/state/modulesStore'
import { getDetailLinkForModule } from '@/utils/get-module-detail-link'
import Constants from '@/constants'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()
const modules = useModulesStore()

const props = defineProps({
  defaultTask: { type: Object, default: undefined },
  taskId: { type: Number, required: false, default: undefined },
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  detailsDisabled: { type: Boolean, default: false },
  hideConversation: { type: Boolean, default: false },
  hideWork: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
  isResourceArchived: { type: Boolean, default: false },
})

defineOptions({
  name: 'FlotoTaskDrawer',
})

const emit = defineEmits(['close', 'update', 'remove', 'update:open'])

// Open state handling (proxy to inner drawer, allow external control when provided)
const drawerOpen = ref(props.open)

// watch(
//   () => props.open,
//   (val) => {
//     if (val !== drawerOpen.value) drawerOpen.value = val
//   }
// )

// watch(
//   () => drawerOpen.value,
//   (val) => {
//     if (val !== props.open) emit('update:open', val)
//   }
// )

// Composables
const authComputed = useAuthComputed()
const customRulesComputed = useCustomRulesComputed()
const statusComputed = useStatusComputed()
const statusMethods = useStatusMethods()
const formComputed = useFormComputed()
const preferenceComputed = usePreferenceComputed()
const taskPermissions = useTaskPermissions()

// Helper function for finding task status
const taskFindStatus = (statusName) => statusMethods.findTaskStatus(statusName)

// State
const task = ref({ ...(props.defaultTask || {}) })
const relatedResource = ref({})
const relatedResourceType = ref(undefined)
const worklogTotalTime = ref(undefined)
const remainingTime = ref(undefined)
const estimatedTime = ref(undefined)
const allowedWorklogAccess = ref('')
const auditContainer = ref(null)
const activeTabKey = ref('details')

// Methods
const hide = () => {
  drawerOpen.value = false
}

// Computed
const { allowUserToDeleteTasks, allowUserToReopenClosedTasks } = usePreferenceComputed()

const allowTaskDeleteAction = computed(() => {
  if (allowUserToDeleteTasks.value) {
    return !props.disabled && task.value.moduleName !== Constants.PROJECT && !props.detailsDisabled
  }
  return false
})

const taskListeners = computed(() => {
  // In Vue 3, we don't have $attrs. We need to handle events differently
  return {}
})

const resourceLink = computed(() => {
  const parentModuleName = props.moduleName || (props.defaultTask || {}).moduleName
  if (!parentModuleName || !task.value.parentId) {
    return undefined
  }
  return getDetailLinkForModule(parentModuleName, task.value.parentId, modules).link
})

const allowAuditContainer = computed(() => {
  if (task.value.moduleName === Constants.CHANGE && authComputed.isPortalLogin.value) {
    return false
  }
  return true
})

const isDisabledUserToReopenClosedTasks = computed(() => {
  const currentTask = statusComputed.taskStatus.value.find((f) => f.key === task.value.statusId)
  if (props.disabled) {
    return true
  }
  if (props.detailsDisabled) {
    return true
  }
  if (
    currentTask &&
    !allowUserToReopenClosedTasks.value &&
    (currentTask.systemName || '').toLowerCase() === 'closed'
  ) {
    return true
  }
  return false
})

// Methods
const hasFieldViewPermission = (field) => {
  if (!authComputed.isPortalLogin.value) {
    return true
  }
  const fields = formComputed.getPortalFields(Constants.TASK).filter((f) => {
    return f.paramName === field || f.key === field
  })
  if (fields.length === 0) {
    return false
  }
  return getFieldByRequesterAccess(fields, authComputed.user.value).length > 0
}

const handleChange = (change) => {
  emit('update', { ...task.value, ...change })
}

const handleChangeStatus = (status) => {
  const change = {
    statusId: taskFindStatus(status).id,
  }
  handleChange(change)
}

const getTask = () => {
  if (task.value.id) {
    getRelatedResource()
    if (task.value.moduleName === Constants.PROJECT) {
      getWorklogTotalTime()
    }
    return
  }
  getTaskApi(props.moduleName, props.parentId, props.taskId).then((data) => {
    task.value = data
    getRelatedResource()
  })
}

const getRelatedResource = () => {
  if (
    task.value.parentId &&
    task.value.moduleName !== Constants.SERVICE_CATALOG &&
    !props.isResourceArchived
  ) {
    getTaskResourceDetailApi(task.value.moduleName, task.value.parentId).then((data) => {
      relatedResource.value = data
      relatedResourceType.value = task.value.moduleName || props.moduleName || Constants.REQUEST
    })
  }
}

const getWorklogTotalTime = () => {
  getWorklogTotalTimeApi(task.value.id).then((data) => {
    worklogTotalTime.value = data.worklogTotalTime
    estimatedTime.value = data.estimatedTime
    remainingTime.value = data.remainingTime
  })
}

const getProjectCustomRules = () => {
  allowedWorklogAccess.value = customRulesComputed.getWorklogAccess(Constants.PROJECT) || ''
}

// Watchers
watch(
  () => props.defaultTask,
  (newValue) => {
    if ((newValue || {}).id) {
      task.value = { ...newValue }
    }
  }
)

// Lifecycle
onMounted(() => {
  getProjectCustomRules()
})
</script>

<style lang="less">
.text-neutral {
  color: var(--page-text-color) !important;
}

// The drawer body is unpadded so the tab underline meets the drawer edges like
// the header divider; the strip and panes carry the 12px body inset themselves.
.task-drawer-tabs.detail-v2-tab-bar > .@{ant-prefix}-tabs-nav {
  padding-inline: 12px;
}

// The drawer body is the fixed box; each pane scrolls inside it so the tab
// strip and the drawer footer stay put. Ant v4 nests holder > content > pane.
.task-drawer-tabs.@{ant-prefix}-tabs {
  height: 100%;
}
.task-drawer-tabs > .@{ant-prefix}-tabs-content-holder,
.task-drawer-tabs > .@{ant-prefix}-tabs-content-holder > .@{ant-prefix}-tabs-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
.task-drawer-tabs [role='tabpanel'].@{ant-prefix}-tabs-tabpane-active {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  padding: var(--dv2-tab-body-inset) 12px 0;
}
// The comment thread scrolls itself, so size it to the pane instead of letting
// its own 100% bound resolve against an auto-height holder.
.task-drawer-tabs .cv2-root--compact {
  height: auto;
  flex: 1 1 0;
  min-height: 0;
}
</style>
