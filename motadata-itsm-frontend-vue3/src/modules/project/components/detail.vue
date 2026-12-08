<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ description: true }"
  >
    <ProjectDetailV2
      v-if="project.id"
      :resource="project"
      :module-name="moduleName"
      :disabled="isProjectDisabled"
      :update-api="update"
      :allowed-tabs="enabledTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      :available-fields="availableFields"
      :disabled-fields="disabledFields"
      :is-portal="isPortalLogin"
      v-bind="{ ...$attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @relation-added="handleRelationCount"
      @relation-removed="handleRelationRemoved"
      @refresh="refreshProject"
    >
      <template #before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="
            backLink ||
            modulesStore.getModuleRoute(
              isPortalLogin ? 'support-portal' : 'project',
              isPortalLogin ? 'project' : ''
            )
          "
          class="text-neutral-light mr-2 mt-1"
        />
        <span v-else><slot /></span>
      </template>
      <template #actions>
        <slot name="actions">
          <slot name="action-before" />
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshProject([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <MButton
            v-if="project.projectStatus === 'implementation'"
            id="close-btn"
            @click="handleCloseProject"
          >
            {{ t('close_module', { module: tc(moduleName) }) }}
          </MButton>
          <MButton
            v-if="
              (hasProjectRequesterLicense || canManagePlanning) && project.projectStatus === 'open'
            "
            id="start-planning-btn"
            @click="handleStartPlanning"
          >
            {{ t('start_planning') }}
          </MButton>
          <MButton
            v-if="
              (hasProjectRequesterLicense || canManagePlanning) &&
              project.projectStatus === 'planning'
            "
            id="start-implementation-btn"
            @click="handleStartImplementation"
          >
            {{ t('start_implementation') }}
          </MButton>
          <ActionMenu
            :project="project"
            :module-name="moduleName"
            :disabled="isProjectDisabled"
            :update-api="update"
            @archive="handleArchiveProject"
            @update="update"
            @refresh="refreshProject"
          />
          <slot name="action-after" />
        </slot>
      </template>
    </ProjectDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <ConfirmCloseModal
      v-if="showConfirmCloseModal"
      :module-name="moduleName"
      @confirm="handleConfirmClose"
      @cancel="showConfirmCloseModal = false"
    >
      <template #message>
        {{
          t('confirm_close', {
            resource: tc(moduleName),
            resources: tc(moduleName, 2),
          })
        }}
      </template>
    </ConfirmCloseModal>
    <ConfirmCloseModal
      v-if="showConfirmStartPlanningModal"
      :module-name="moduleName"
      @confirm="handleConfirmStartPlanning"
      @cancel="showConfirmStartPlanningModal = false"
    >
      <template #message>
        {{ t('confirm_start_planning') }}
      </template>
    </ConfirmCloseModal>
    <ConfirmCloseModal
      v-if="showConfirmStartImplementationModal"
      :module-name="moduleName"
      @confirm="handleConfirmStartImplementation"
      @cancel="showConfirmStartImplementationModal = false"
    >
      <template #message>
        {{ t('confirm_start_implementation') }}
      </template>
    </ConfirmCloseModal>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    <DialogRulesConfirmModal
      ref="dialogRulesConfirmModalRef"
      :module-name="moduleName"
      @confirm="handleConfirmDialogRule"
    />
  </FlotoContentLoader>
</template>

<script setup>
/**
 * Project Detail Container Component
 * Main container for project detail view with tabs
 */
import { defineAsyncComponent, ref, computed, watch, onMounted, onBeforeUnmount, h } from 'vue'
import { useRouter } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import Intersection from 'lodash/intersection'
import Bus from '@/utils/emitter'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import { getRelationCountApi } from '@/components/relation/relation-api'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
const RelationContainer = defineAsyncComponent(
  () => import('@/components/relation/relation-container.vue')
)
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import NoteRules from '@/components/note-rules/note-rules.vue'
import DialogRulesConfirmModal from '@/components/dialog-rules/dialog-rules.vue'
import { getApi, updateApi, deleteApi } from '../project-api'
import ActionMenu from './action-menu.vue'
import ProjectDetailV2 from './detail/detail-v2.vue'
import ConfirmCloseModal from './confirm-close-modal.vue'
const PlanningTab = defineAsyncComponent(() => import('./planning/planning-tab.vue'))
const MemberContainer = defineAsyncComponent(() => import('./member/member-container-tab.vue'))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import projectStatus from '@/modules/project/helpers/status'

defineOptions({
  name: 'ProjectDetail',
  inheritAttrs: false,
})

const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  // false inside the shared list+detail split panel, whose own tab strip already
  // carries a close action — a page-level back button would conflict with it.
  isPage: { type: Boolean, default: true },
})

const emit = defineEmits(['delete'])

const router = useRouter()
const { t, tc } = useI18n()
const { isPortalLogin, user } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()
const { projectForm } = useFormComputed()
const { fetchForm } = useFormMethods()
const { hasProjectRequesterLicense } = useLicenseComputed()
const customRulesComputed = useCustomRulesComputed()
const modulesStore = useModulesStore()
const { canViewTask } = useTaskPermissions()

const showConfirmCloseModal = ref(false)
const showConfirmStartPlanningModal = ref(false)
const showConfirmStartImplementationModal = ref(false)
const pendingChanges = ref(null)
const project = ref({})

// Labels this record's split-view tab and fills its hover card with status,
// priority and owner. Without it the panel opens before any fetch resolves and
// the tab keeps its loading shimmer forever.
const PROJECT_STATUS = Object.fromEntries(projectStatus().map((s) => [s.key, s]))
const { priorities } = usePriorityComputed()
const { technician } = useTechnicianComputed()
// Priority and owner are form fields, so the same requester-access list the
// meta bar and sidebar read gates them here too.
function mapPanelTabInfo(r) {
  const status = PROJECT_STATUS[r.projectStatus]
  const priority =
    availableFields.value.includes('priorityId') &&
    (priorities.value || []).find((p) => p.id === r.priorityId)
  const entries = []
  if (status) entries.push({ key: 'status', label: status.text, color: status.color })
  if (priority) entries.push({ key: 'priority', label: priority.name, color: priority.color })
  if (!availableFields.value.includes('technicianId')) return { meta: { entries } }
  if (!r.technicianId) entries.push({ key: 'owner', label: t('unassigned'), user: true })
  else {
    const owner = technician.value(r.technicianId)?.name
    if (owner) entries.push({ key: 'owner', label: owner, user: true })
  }
  return { meta: { entries } }
}

const activeTabKey = ref('planning')
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
// Per-module counts; the sum is the Relations tab badge.
const relationCountByModule = ref({})
const relationCount = computed(() =>
  Object.values(relationCountByModule.value).reduce((sum, count) => sum + Number(count), 0)
)
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)

const canManagePlanning = computed(() => {
  return myAllowedModules.value.indexOf('project.task.view') >= 0
})

const allFields = computed(() => {
  return [...((projectForm.value || {}).fields || [])]
})

const availableFields = computed(() => {
  let fields = allFields.value
  if (isPortalLogin.value) {
    fields = getFieldByRequesterAccess(
      allFields.value.filter((a) => {
        return a.useOnPortal
      }),
      user.value
    )
  }
  return fields.map((a) => {
    return a.paramName || a.id
  })
})

const disabledFields = computed(() => {
  let fields = []
  if (isPortalLogin.value) {
    fields = getFieldByRequesterAccess(
      allFields.value.filter((a) => {
        return !a.requesterCanEdit
      }),
      user.value
    )
  }
  return fields.map((a) => {
    return a.paramName || a.id
  })
})

// After availableFields: the immediate watch runs the mapper straight away.
usePanelTabInfo(() => props.moduleName, project, mapPanelTabInfo)

const isProjectDisabled = computed(() => {
  return (
    props.disabled ||
    project.value.projectStatus === 'closed' ||
    project.value.projectStatus === 'cancelled'
  )
})

const enabledTabs = computed(() => allowedTabs.value.filter((tab) => !tab?.disabled))

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

const getRelationModuleCount = () => {
  return getRelationCountApi(props.moduleName, props.resourceId).then((data) => {
    relationCountByModule.value = data || {}
    setTabs()
  })
}

// Adding from the header: land the user on the result. The tab is hidden while
// the count is zero, so this waits for the refetch that rebuilds the tab list.
const handleRelationCount = () => {
  return getRelationModuleCount().then(() => {
    if (!enabledTabs.value.some((t) => t.id === 'relation')) return
    activeTabKey.value = 'relation'
    // Remounts the tab body too, in case the user was already on Relations.
    tabsRerenderCount.value = tabsRerenderCount.value + 1
  })
}

const handleRelationRemoved = () => {
  getRelationModuleCount()
}

// Work Log and Notifications left the tab strip for the sidebar rail (see sidebar-v2/index.vue).
const setTabs = () => {
  const tabs = [
    ...(canViewTask(props.moduleName)
      ? [
          {
            id: 'planning',
            name: tc('planning'),
            component: PlanningTab,
          },
        ]
      : []),
    {
      id: 'member',
      name: tc('member'),
      component: MemberContainer,
      componentProps: {
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'work',
      name: tc('conversation'),
      component: ConversationContainerV2,
      componentProps: {
        stickySearch: true,
        alwaysEditable: true,
        offsetTop: 38,
        isDeletable: !isProjectDisabled.value,
        usePrivateIndicator: false,
        richBoxRows: 8,
        // A project has no requester to split the thread by.
        audienceFilter: false,
        // The container's defaults talk about "this ticket".
        emptyTitle: t('no_conversations_yet'),
        emptySubtitle: t('no_conversations_yet_subtitle'),
      },
    },
    ...(isPortalLogin.value
      ? []
      : [
          {
            id: 'relation',
            name: t('relations_count', { count: relationCount.value }),
            // The V2 container hides empty module chips, so at zero this would
            // render a blank panel; adding is driven from the header's Add Relation.
            disabled: relationCount.value === 0,
            component: RelationContainer,
            componentProps: {
              stickySearch: true,
              offsetTop: 38,
              relationCountByModule: relationCountByModule.value,
            },
          },
        ]),
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
  ]
  allowedTabs.value = Object.freeze(tabs)
  // A tab can drop out of the rebuilt set (Relations after its last link is
  // removed), which would strand the user on an empty tab.
  const tabIds = tabs.filter((tab) => !tab.disabled).map((tab) => tab.id)
  if (!tabIds.includes(activeTabKey.value)) {
    activeTabKey.value = tabIds[0]
  }
}

const getProject = () => {
  loading.value = true
  project.value = {}
  return getApi(props.resourceId, isPortalLogin.value)
    .then((projectData) => {
      loading.value = false
      project.value = projectData
      setTabs()
      return projectData
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(modulesStore.getModuleRoute('project', ''))
    })
}

const refreshProject = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getApi(props.resourceId, isPortalLogin.value)
    .then((projectData) => {
      project.value = projectData
      setTabs()
      getRelationModuleCount()
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      return projectData
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const update = (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    const noteRequiredFields = CloneDeep(
      (customRulesComputed.getFields(props.moduleName) || []).map((i) => `${i}`)
    )
    if (Intersection(noteRequiredFields, Object.keys(change)).length && forceUpdate === false) {
      pendingChanges.value = change
      noteDrawer.value.openForm()
      return Promise.resolve()
    } else if (
      !forceUpdate &&
      dialogRulesConfirmModalRef.value?.showIfQualified(change, undefined, undefined, project.value)
    ) {
      pendingChanges.value = change
      return Promise.resolve()
    }
    if (forceUpdate !== true && 'projectStatus' in change && change.projectStatus === 'closed') {
      showConfirmCloseModal.value = true
      return Promise.resolve()
    }
    if (forceUpdate !== true && 'projectStatus' in change && change.projectStatus === 'planning') {
      pendingChanges.value = change
      showConfirmStartPlanningModal.value = true
      return Promise.resolve()
    }
    if (
      forceUpdate !== true &&
      'projectStatus' in change &&
      change.projectStatus === 'implementation'
    ) {
      showConfirmStartImplementationModal.value = true
      return Promise.resolve()
    }
    return updateApi({
      id: project.value.id,
      ...change,
    })
      .then((data) => {
        pendingChanges.value = null
        project.value = { ...project.value, ...data }
        if (props.onChange) {
          props.onChange(data)
        }
        if ('projectStatus' in change) {
          refreshProject(['planning'])
        }
        return data
      })
      .catch(() => {
        if (dialogRulesConfirmModalRef.value) {
          dialogRulesConfirmModalRef.value.handleHide()
        }
      })
  }
  return refreshProject(['planning'])
}

const handleNoteAdded = (data) => {
  const changes = { ...data, ...pendingChanges.value }
  if (
    dialogRulesConfirmModalRef.value?.showIfQualified(changes, undefined, undefined, project.value)
  ) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return Promise.resolve()
  }
  return update(changes, true).then(() => {
    noteDrawer.value.closeForm()
    refreshProject(['work'])
  })
}

const handleConfirmDialogRule = () => {
  const changes = { ...pendingChanges.value }
  return update(changes, true).then(() => {
    dialogRulesConfirmModalRef.value.handleHide()
    if ('notes' in changes) refreshProject(['work'])
  })
}

const handleArchiveProject = (archiveTask) => {
  deleteApi(project.value.id, {
    archiveTask: archiveTask,
  }).then(() => emit('delete'))
}

const handleCloseProject = () => {
  update({
    id: project.value.id,
    projectStatus: 'closed',
  })
}

const handleConfirmClose = (changeData) => {
  update(changeData, true)
    .then(() => {
      showConfirmCloseModal.value = false
    })
    .catch(() => {
      // Keep modal open on error
    })
}

const handleConfirmStartPlanning = () => {
  update({ ...pendingChanges.value, projectStatus: 'planning' }, true)
    .then(() => {
      showConfirmStartPlanningModal.value = false
    })
    .catch(() => {
      // Keep modal open on error
    })
}

const handleConfirmStartImplementation = () => {
  update({ projectStatus: 'implementation' }, true)
    .then(() => {
      showConfirmStartImplementationModal.value = false
    })
    .catch(() => {
      // Keep modal open on error
    })
}

const handleStartPlanning = () => {
  update({
    id: project.value.id,
    projectStatus: 'planning',
  })
}

const handleStartImplementation = () => {
  update({
    id: project.value.id,
    projectStatus: 'implementation',
  })
}

const conversationHandler = (e, k, command, nextCommand) => {
  const availableCommands = ['collaborate', 'note']
  if (availableCommands.indexOf(nextCommand) >= 0 && activeTabKey.value !== 'work') {
    activeTabKey.value = 'work'
  }
}

onMounted(() => {
  setTabs()
  Bus.on('conversation', conversationHandler)
  fetchForm(props.moduleName)
  getRelationModuleCount()
})

onBeforeUnmount(() => {
  Bus.off('conversation', conversationHandler)
})

watch(() => props.resourceId, getProject, { immediate: true })
</script>
