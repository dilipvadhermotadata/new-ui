<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
  >
    <MyTaskDetailV2
      v-if="task && task.id"
      :disabled="isTaskClosed"
      :resource="task"
      :module-name="moduleName"
      :update-api="update"
      :allowed-system-fields="allowedSystemFields"
      :single-field-rules-state-fn="singleFieldRulesStateFn"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      v-bind="{ ...$attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @refresh="refreshTask"
    >
      <template #before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="
            backLink ||
            modulesStore.getModuleRoute(
              isPortalLogin ? 'support-portal' : 'my-tasks',
              isPortalLogin ? 'my-tasks' : ''
            )
          "
          class="text-neutral-light mr-2"
        />
        <span v-else><slot /></span>
      </template>

      <template #actions>
        <MButton
          v-if="isTaskClosed && canReopenTask(moduleName)"
          id="reopen-btn"
          class="mx-1"
          :aria-label="t('reopen_module', { module: tc(moduleName) })"
          @click="handleReopenTask"
        >
          {{ t('reopen_module', { module: tc(moduleName) }) }}
        </MButton>
      </template>
    </MyTaskDetailV2>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter } from 'vue-router'
import MyTaskDetailV2 from './detail/detail-v2.vue'
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import AuditContainer from '@/components/audit/audit-container.vue'
import CheckListContainer from '@/components/check-list/check-list-container.vue'
import { isChecklistSupportedModule } from '@/components/check-list/checklist-supported-modules'
import { useStatusComputed } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { getMyTaskApi, getMyTaskupdateApi } from '../my-tasks-api'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import Constants from '@/constants'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useModulesStore } from '@/state/modulesStore'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'

defineOptions({ name: 'TasksDetailV2', inheritAttrs: false })

const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const { fetchForm } = useFormMethods()

// Props
const props = defineProps({
  backLink: { type: Object, default: undefined },
  onChange: { type: Function, default: undefined },
  resourceId: { type: [String, Number], required: true },
  useTransition: { type: Boolean, default: false },
  isPage: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

// State
const task = ref({})

// Names the split-view tab and fills its hover card with the same status /
// priority / assignee the meta bar shows; the router guard opens the tab with
// only an id, so without this it stays on its loading shimmer.
const { taskStatus } = useStatusComputed()
const { priorities } = usePriorityComputed()
const { technician } = useTechnicianComputed()
// Same field-access gate the meta bar and sidebar apply (requester access on
// the portal; the full form for a technician).
function mapPanelTabInfo(r) {
  const allowed = (paramName) => allowedSystemFields.value.includes(paramName)
  const status = allowed('statusId') && (taskStatus.value || []).find((s) => s.id === r.statusId)
  const priority =
    allowed('priorityId') && (priorities.value || []).find((p) => p.id === r.priorityId)
  const entries = []
  if (status) entries.push({ key: 'status', label: status.name, color: status.color })
  if (priority) entries.push({ key: 'priority', label: priority.name, color: priority.color })
  if (!allowed('technicianId')) return { meta: { entries } }
  if (!r.technicianId) entries.push({ key: 'assignee', label: t('unassigned'), user: true })
  else {
    const assignee = technician.value(r.technicianId)?.name
    if (assignee) entries.push({ key: 'assignee', label: assignee, user: true })
  }
  return { meta: { entries } }
}

const tabsRerenderCount = ref(1)
const activeTabKey = ref('checklist')
const allowedTabs = ref([])
const loading = ref(true)

// Stores / Computed
const statusComputed = useStatusComputed()
const formComputed = useFormComputed()
const { isPortalLogin, user } = useAuthComputed()
const { canUpdateTask } = useTaskPermissions()
const taskFindStatus = computed(() => statusComputed.taskFindStatus?.value)

const formRulesContext = inject('formRulesContext', { fieldRulesState: {} })

const allowedSystemFields = computed(() => {
  let fields = formComputed.taskFields({ exclude: [] }) || []
  if (isPortalLogin.value) {
    const portalFields = formComputed.getPortalFields?.(Constants.TASK) || []
    fields = getFieldByRequesterAccess(portalFields, user.value)
  }
  return fields.filter((f) => f.isSystemField).map((f) => f.paramName)
})

// After allowedSystemFields: the immediate watch runs the mapper straight away.
usePanelTabInfo(() => props.moduleName, task, mapPanelTabInfo)

const tabComponent = computed(
  () => (allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}).component
)
const tabComponentProps = computed(
  () => (allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}).componentProps || {}
)

const isTaskClosed = computed(() => {
  const finder = taskFindStatus.value
  if (!finder) return false
  const closedStatus = finder('closed')
  return closedStatus ? closedStatus.id === (task.value || {}).statusId : false
})

// Watch resourceId
watch(
  () => props.resourceId,
  () => getTask(),
  { immediate: true }
)

function getTask() {
  loading.value = true
  return getMyTaskApi(props.resourceId)
    .then((data) => {
      loading.value = false
      task.value = data
      setTabs(data)
      return data
    })
    .catch(() => {
      loading.value = false
      router.replace({ name: 'my-tasks' })
    })
}

function singleFieldRulesStateFn(paramName) {
  if (!paramName) return {}
  const fields = (formComputed.taskForm?.value || {}).fields || []
  const currentField = (fields || []).find((f) => f.paramName === paramName)
  if (isPortalLogin.value) {
    const prepairedRuleState = {
      ...(formRulesContext?.fieldRulesState || {}),
      [paramName]: {
        ...((formRulesContext?.fieldRulesState || {})[paramName] || {}),
        disable:
          !(currentField || {}).requesterCanEdit ||
          ((formRulesContext?.fieldRulesState || {})[paramName] || {}).disable,
      },
    }
    return (prepairedRuleState || {})[paramName] || {}
  }
  return (formRulesContext?.fieldRulesState || {})[paramName] || {}
}

function setTabs(info) {
  const excluded = getExcludedTabs(info)
  const tabs = [
    {
      id: 'checklist',
      name: tc('check_list'),
      disabled: excluded && excluded.indexOf('checklist') >= 0,
      component: CheckListContainer,
      componentProps: { showProgress: true },
    },
    {
      id: 'comment',
      name: tc('comment', 2),
      component: ConversationContainerV2,
      componentProps: {
        compact: true,
        stickySearch: true,
        alwaysEditable: isEditable(),
        offsetTop: 36,
        disabled: !isEditable(),
      },
    },
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
  ]
  allowedTabs.value = Object.freeze(tabs)
  if (tabs.find((tab) => tab.id === activeTabKey.value)?.disabled) {
    activeTabKey.value = tabs.find((tab) => !tab.disabled).id
  }
}

function getExcludedTabs(taskInfo) {
  const excluded = []
  if (taskInfo && !isChecklistSupportedModule(taskInfo.moduleName)) excluded.push('checklist')
  return excluded
}

function refreshTask(reRenderTabs = undefined, showLoader = false) {
  if (showLoader) loading.value = true
  return getMyTaskApi(props.resourceId)
    .then((data) => {
      task.value = data
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      setTabs(data)
      return data
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

function update(change) {
  if (change && Object.keys(change).length) {
    return getMyTaskupdateApi({ id: task.value.id, ...change }).then((data) => {
      task.value = { ...task.value, ...data }
      if (props.onChange) props.onChange(data)
      return data
    })
  }
  return refreshTask(['comment'])
}

function handleReopenTask() {
  const finder = taskFindStatus.value
  if (!finder) return
  const open = finder('open')
  if (open) update({ statusId: open.id })
}

function isEditable() {
  return canUpdateTask(props.moduleName)
}

onMounted(() => {
  fetchForm(props.moduleName)
})
</script>
