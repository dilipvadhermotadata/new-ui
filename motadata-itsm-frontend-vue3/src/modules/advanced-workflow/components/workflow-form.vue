<template>
  <FlotoFixedView class="workflow" :gutter="0">
    <MRow :gutter="0" class="heading-container">
      <div class="pb-0 flex flex-col flex-1">
        <FlotoPageHeader
          class="px-3"
          :back-link="backRoute"
          :title="isViewingVersion ? headerTitle : ''"
        >
          <!-- Create + edit pages: inline-editable title, bound to the same
               workflow.name as the Flow Details drawer. A version-view is read-only,
               so it shows the plain title instead. -->
          <template v-if="!isViewingVersion" #title>
            <InlineEdit
              ref="titleInlineRef"
              v-model="workflowNameProxy"
              :field="__t('untitled_workflow')"
              :can-delete="false"
              class="wf-title-inline"
            >
              <template #item-renderer="{ edit, item }">
                <div
                  class="flex items-center cursor-pointer wf-title-inline__display"
                  @click="edit"
                >
                  <span
                    :class="['wf-title-inline__text', { 'wf-title-inline__text--empty': !item }]"
                  >
                    {{ item || __t('untitled_workflow') }}
                  </span>
                  <MIcon name="pencil" size="sm" class="ml-2 wf-title-inline__pencil" />
                </div>
              </template>
            </InlineEdit>
          </template>
          <template #after-title>
            <div class="flex items-center">
              <MButton
                v-if="isViewingVersion"
                :loading="restoring"
                class="mx-1"
                @click="showRestoreConfirm = true"
              >
                {{ t('restore') }}
              </MButton>
              <MButton
                v-if="showPublishButton"
                :loading="publishing"
                class="mx-1"
                :disabled="publishButtonDisabled"
                @click="publishWorkflow"
              >
                {{ t('publish') }}
              </MButton>
              <!-- Save as Draft validates the nodes FIRST, then saves in Draft status
                   without publishing. -->
              <MButton
                v-if="!isViewingVersion"
                :loading="processing"
                class="mx-1"
                @click="handleUpdateClick"
              >
                {{ t('save_as_draft') }}
              </MButton>
              <FlotoLink class="mx-1" :to="backRoute" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
              <VersionHistoryDrawer
                :workflow="workflow"
                @view-version="handleViewingVersion"
                @restore-version="handleRestoringVersionData"
              />
              <!-- 3-dot action menu: Flow Details / Duplicate / Delete. -->
              <!-- Only the edit page has menu items (Duplicate / Delete both need an id);
                   on create the menu would be empty, so hide the 3-dots entirely. -->
              <MDropdown v-if="workflow.id && !isViewingVersion" class="mx-1">
                <template #trigger>
                  <MButton variant="neutral-lighter" :shadow="false" shape="circle">
                    <MIcon name="ellipsis-v" />
                  </MButton>
                </template>
                <template #menu>
                  <MMenu class="p-1-5" :selectable="false">
                    <MMenuItem v-if="workflow.id" @click="duplicateWorkflow">
                      <MIcon name="copy" class="mr-2" />
                      {{ __t('duplicate_workflow') }}
                    </MMenuItem>
                    <MMenuItem
                      v-if="workflow.id"
                      class="text-secondary-red"
                      @click="showDeleteConfirm = true"
                    >
                      <MIcon name="trash-alt" class="mr-2 text-secondary-red" />
                      {{ __t('delete_workflow') }}
                    </MMenuItem>
                  </MMenu>
                </template>
              </MDropdown>
            </div>
          </template>
        </FlotoPageHeader>

        <FlotoForm
          ref="workflowFormRef"
          class="flex-1 flex"
          layout="vertical"
          @submit="handleSaveWorkflow"
        >
          <!-- Workflow Name / Type / Module now live in the trigger's
               "Workflow Module Configuration" drawer (Figma). -->
          <template #submit>
            <span />
          </template>
        </FlotoForm>
      </div>
    </MRow>
    <div class="flex-1 overflow-hidden flex">
      <MRow :gutter="0" class="flex-1 flex-col min-w-0">
        <WorkflowBuilder
          ref="workflowBuilderRef"
          :view-mode="isViewingVersion"
          @asset-type-module-change="handleAssetTypeChange"
        />
      </MRow>
    </div>
    <FlotoConfirmModal
      :open="showRestoreConfirm"
      @cancel="showRestoreConfirm = false"
      @confirm="handleRestoreFromView"
    >
      <template #icon>
        <MIcon name="undo-alt" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{ __t('confirm_restore_version') }}
      </template>
    </FlotoConfirmModal>
    <FlotoConfirmModal
      :open="showDeleteConfirm"
      @cancel="showDeleteConfirm = false"
      @confirm="deleteWorkflow"
    >
      <template #icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_delete_item', {
            item: `${tc('workflow')}`,
          })
        }}
      </template>
    </FlotoConfirmModal>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted, provide, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Omit from 'lodash/omit'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useNotifications } from '@/composables/useNotifications'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { workflowAvailableModules } from '../helper/workflow-available-modules'
import WorkflowBuilder from '@components/workflow/WorkflowBuilder.vue'
import VersionHistoryDrawer from './version-history-drawer.vue'
import { useModulesStore } from '@/state/modulesStore'
import {
  publishWorkflowApi,
  createWorkflowApi,
  restoreWorkflowVersionApi,
  deleteWorkflowApi,
} from '../advanced-workflow-api'
import { NODE_TYPES } from '@constants/workflowTypes'
import { generateId } from '@utils/id'
// import { useVueFlow } from '@vue-flow/core'

defineOptions({ name: 'WorkflowForm' })

const props = defineProps({
  supportData: { type: Object, required: true },
  supportNodeActionData: { type: Array, required: true },
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
  periodicSupported: { type: Boolean, default: false },
  parentId: { type: Number, default: undefined },
})

const emit = defineEmits(['save', 'asset-type-module-change', 'module-change'])

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()
const { t, __t, tc } = useI18n()
const { errorNotification } = useNotifications()

const canvasContext = inject('canvasContext', () => ({}))

// Provide workflowContext for child components
const workflow = ref({
  ...Omit(props.defaultValue || {}, ['nodes', 'connections']),
})
// Name at load — editing it counts as a change that re-enables Publish on an
// already-published workflow (see showPublishButton). Edit page mounts this form
// only after the workflow is fetched, so the name is present here.
const initialName = props.defaultValue?.name || ''
const viewingVersion = ref('')
const validationAttempted = ref(false)
const showRestoreConfirm = ref(false)
const publishing = ref(false)
const restoring = ref(false)
const workflowBuilderRef = ref(null)
const workflowFormRef = ref(null)
const showDeleteConfirm = ref(false)
const titleInlineRef = ref(null)

// Edit page shows the WORKFLOW NAME as the title (falls back to "Untitled Workflow"
// when unnamed); create page uses the inline-edit field instead.
const isCreatePage = computed(() => !workflow.value.id && !isViewingVersion.value)
const headerTitle = computed(() => {
  if (isViewingVersion.value) return `${__t('viewing_version')} ${viewingVersion.value}`
  if (workflow.value.id) return workflow.value.name || __t('untitled_workflow')
  return t('value_workflow', { value: t('create') })
})

// The workflow name is edited via the inline header title. Two-way bound to the workflow
// ref so it saves.
const workflowNameProxy = computed({
  get: () => workflow.value.name || '',
  set: (v) => {
    workflow.value.name = typeof v === 'string' ? v : v?.target?.value || ''
  },
})

const moduleNameForApi = computed(() =>
  workflow.value.moduleName === constants.ASSET
    ? workflow.value.assetTypeModuleName
    : workflow.value.moduleName
)

// Duplicate opens the create page pre-filled with a copy of this workflow —
// create.vue's `cloningId` flow loads it and applies the "Copy of" name. No API
// call here; the user saves the copy themselves via Update. Mirrors the
// list-page duplicate so both entry points behave identically.
function duplicateWorkflow() {
  router.push(
    modulesStore.getModuleRoute(
      props.parentId ? 'service-catalog' : 'advanced-workflow',
      props.parentId ? 'create-workflow' : 'create',
      {
        state: {
          cloningId: workflow.value.id,
          moduleName: workflow.value.moduleName,
        },
      }
    )
  )
}

function deleteWorkflow() {
  showDeleteConfirm.value = false
  if (!workflow.value.id) return
  return deleteWorkflowApi(moduleNameForApi.value, workflow.value.id).then(() => {
    router.push(props.backRoute)
  })
}

const workflowContext = {
  setActiveItem: () => {},
  clearActiveItem: () => {},
  // Drive the workflow-level config (name/type/module) from the trigger's
  // "Workflow Module Configuration" drawer, reusing the exact reset logic.
  setModule: (newModule) => handleModuleSelect(newModule),
  setWorkflowType: () => handleTriggerTypeChange(),
  get periodicSupported() {
    return props.periodicSupported
  },
  get showModuleSelection() {
    return showModuleSelection.value
  },
  get workflowAvailableModules() {
    return workflowAvailableModules
  },
  get parentId() {
    return props.parentId
  },
  get workflow() {
    return workflow.value
  },
  get availableAssetType() {
    return getAssetTypeSystemName[workflow.value.assetTypeModuleName]
  },
  get validationAttempted() {
    return validationAttempted.value
  },
}
provide('workflowContext', workflowContext)

// Publish is directly clickable — it persists the current canvas on publish, so it no
// longer waits for an intermediate Save. Only disabled while viewing a past version.
const publishButtonDisabled = computed(() => isViewingVersion.value)

const showPublishButton = computed(() => {
  if (isViewingVersion.value) return false
  if (workflow.value.workflowVersionStatus !== 'published') return true
  const nameChanged = (workflow.value.name || '') !== initialName
  return !!canvasContext?.hasWorkflowChanged || nameChanged
})

const isEditMode = computed(() => {
  if (!workflow.value.id) return false
  const nodes = props.defaultValue.nodes || []
  if (nodes.length === 0) return false
  const nodesWithPositions = nodes.filter(
    (node) =>
      node.position && typeof node.position.x === 'number' && typeof node.position.y === 'number'
  )
  return nodesWithPositions.length > nodes.length * 0.5
})

const showModuleSelection = computed(() => {
  if (workflow.value.moduleName === constants.SERVICE_CATALOG) return false
  return true
})

const isViewingVersion = computed(() => !!viewingVersion.value)

watch(
  () => props.defaultValue.moduleName,
  (newValue, oldValue) => {
    try {
      if (!newValue || !workflow.value || newValue === oldValue) return
      workflow.value = {
        moduleName: newValue,
        ...Omit(workflow.value || {}, ['nodes', 'connections']),
      }
      buildCanvasData()
    } catch (error) {
      console.error('defaultValue.moduleName watcher error:', error)
    }
  }
)

watch(
  () => props.supportData,
  (newSupportData) => {
    if (canvasContext?.setSupportData) {
      canvasContext.setSupportData(newSupportData)
    }
  },
  { deep: true }
)

watch(
  () => props.supportNodeActionData,
  (newData) => {
    if (canvasContext?.setSupportNodeActionData) {
      canvasContext.setSupportNodeActionData(newData)
    }
  },
  { deep: true }
)

onMounted(() => {
  buildCanvasData()
  nextTick(() => {
    if (canvasContext && workflow.value.id && canvasContext.resetChangeFlags) {
      canvasContext.resetChangeFlags()
    }
    // New workflow: open the trigger node's config panel by default so the user
    // lands on the trigger setup instead of a blank canvas.
    if (isCreatePage.value) {
      const trigger = (canvasContext.nodes || []).find((n) => n.type === NODE_TYPES.trigger)
      if (trigger) canvasContext.setSelectedNode(trigger)
      canvasContext.openEditPanel?.()
    }
  })
})

function buildCanvasData() {
  canvasContext.setSupportData(props.supportData)
  canvasContext.setSupportNodeActionData(props.supportNodeActionData)
  canvasContext.setWorkflow({
    nodes: props.defaultValue.nodes,
    connections: props.defaultValue.connections,
    isEditMode: isEditMode.value,
    newUiLayout: props.defaultValue.newUiLayout,
  })
}

function handleTriggerTypeChange() {
  const nodes = props.defaultValue.nodes
    .map((node) => {
      if (node.type === NODE_TYPES.trigger) {
        return {
          ...node,
          description: '',
          isDescriptionDirty: false,
          isConfigured: false,
          configuration: {
            ...node.configuration,
            triggers: [{ guid: generateId() }],
            type: workflow.value.type === 'periodic' ? 'periodic' : 'event',
            flotoSchedule: {},
          },
        }
      }
      return {}
    })
    .filter((node) => Object.keys(node).length > 0)

  canvasContext.setWorkflow({ nodes, connections: [] })
}

function handleModuleSelect(newModule) {
  workflow.value = { ...workflow.value, moduleName: newModule }
  resetFormData()
}

function handleAssetTypeChange(assetTypeModuleName) {
  const changed =
    !!workflow.value.assetTypeModuleName &&
    workflow.value.assetTypeModuleName !== assetTypeModuleName
  // Bubble up first so the parent reloads support data for the new asset type.
  emit('asset-type-module-change', assetTypeModuleName)
  workflow.value = { ...workflow.value, assetTypeModuleName }
  if (!changed) return
  const triggerNode = (canvasContext.nodes || []).find((n) => n.type === NODE_TYPES.trigger)
  if (!triggerNode) return
  canvasContext.setWorkflow({
    nodes: [
      {
        ...triggerNode,
        description: '',
        isDescriptionDirty: false,
        isConfigured: false,
        configuration: {
          ...triggerNode.configuration,
          assetModel: assetTypeModuleName,
          assetTypeId: undefined,
          triggers: [{ guid: generateId() }],
          flotoSchedule: {},
        },
      },
    ],
    connections: [],
  })
}

function resetFormData() {
  workflow.value = {
    ...workflow.value,
    type: workflow.value.moduleName === constants.ADMIN ? 'periodic' : 'event',
    trigger: {
      guid: generateId(),
      type: 'trigger',
      triggers: [{ guid: generateId() }],
      unit: workflow.value.moduleName === constants.ADMIN ? 'hours' : undefined,
    },
    workflowBlocks: [],
  }
  handleTriggerTypeChange()
  emit('module-change', workflow.value.moduleName)
}

// Validate that every node is configured. On failure, scroll the first offending
// node into view at the CURRENT zoom (via WorkflowBuilder's connected Vue Flow
// instance on canvasContext — a direct useVueFlow() here is a disconnected store;
// the helper clamps min/max zoom so it pans without jumping to max zoom) and
// surface the error. Returns whether the workflow is save-ready.
async function validateNodesForSave(cannotKey = 'cannot_save_workflow') {
  const validation = await canvasContext.validateAllNodesConfigured()
  validationAttempted.value = true

  if (!validation.isValid) {
    const { unconfiguredNodes = [] } = validation
    if (unconfiguredNodes[0]?.id) {
      canvasContext.scrollNodeIntoView?.(unconfiguredNodes[0].id)
    }
    errorNotification({
      message: t(cannotKey),
      description: t('missing_configuration'),
    })
    return false
  }

  validationAttempted.value = false
  return true
}

// Workflow name is required to save OR publish. When missing, surface the "required"
// error on the header's inline title (create + edit) so the user fixes it in-context.
function requireName() {
  if ((workflow.value.name || '').trim()) return true
  titleInlineRef.value?.editWithError(
    t('veevalidaion_messages.required', { field: __t('workflow_name') })
  )
  return false
}

// "Update / Save Workflow" button: validate the nodes FIRST. Then, instead of always
// opening the Flow Details drawer, gate on the NAME inline — if it's already set, save
// straight away; if it's empty, surface the "required" error on the header's inline title
// (create or edit page) so the user fixes it in-context. The Flow Details drawer stays
// reachable from the 3-dot menu for editing name + description.
async function handleUpdateClick() {
  if (!(await validateNodesForSave())) return

  // No name → surface the "required" error on the inline title and stop. The user types a
  // name and clicks again. We deliberately do NOT auto-save when the name is committed —
  // that made the inline "tick" silently re-trigger the whole update, which felt wrong.
  if (!requireName()) return

  handleSaveWorkflow()
}

async function handleSaveWorkflow() {
  if (!(await validateNodesForSave())) return

  emit('save', {
    ...workflow.value,
    workflowVersionStatus: 'draft',
    nodes: canvasContext.nodes,
    connections: canvasContext.connections,
  })
}

async function publishWorkflow() {
  // Same gates as Save — all nodes configured AND a name is set — before publishing.
  if (!(await validateNodesForSave('cannot_publish_workflow'))) return
  if (!requireName()) return

  publishing.value = true
  const moduleName = moduleNameForApi.value
  const payload = {
    ...workflow.value,
    workflowVersionStatus: 'published',
    nodes: canvasContext.nodes,
    connections: canvasContext.connections,
  }

  const publish = workflow.value.id
    ? publishWorkflowApi(moduleName, payload)
    : createWorkflowApi(moduleName, { ...payload, parentId: props.parentId })

  return publish
    .then(() => {
      router.push(props.backRoute)
    })
    .catch(() => (publishing.value = false))
}

function handleViewingVersion(versionData) {
  const { version } = versionData
  if (canvasContext) {
    const useSmartLayout = versionData.newUiLayout !== true
    canvasContext.setWorkflow({
      nodes: versionData.nodes,
      connections: versionData.connections,
      isEditMode: true,
      newUiLayout: versionData.newUiLayout,
    })
    // Either way, focus the trigger at the left-centre so a version lands like a normal open.
    nextTick(() => {
      if (useSmartLayout) {
        canvasContext.applySmartLayoutOnCurrent?.()
        canvasContext.saveToHistory?.()
      }
      canvasContext.focusTrigger?.()
    })
  }
  viewingVersion.value = version
}

function handleRestoringVersionData(versionData) {
  if (canvasContext) {
    // Same flag rule as view/open: no newUiLayout → old-UI version → smart-lay-out;
    // a new-UI version keeps its saved positions.
    const useSmartLayout = versionData.newUiLayout !== true
    canvasContext.setWorkflow({
      nodes: versionData.nodes,
      connections: versionData.connections,
      isEditMode: true,
      newUiLayout: versionData.newUiLayout,
    })
    // Either way, focus the trigger at the left-centre.
    nextTick(() => {
      if (useSmartLayout) {
        canvasContext.applySmartLayoutOnCurrent?.()
        canvasContext.saveToHistory?.()
      }
      canvasContext.focusTrigger?.()
    })
    nextTick(() => {
      canvasContext.enableChangeTracking()
    })
  }
  viewingVersion.value = null
  const { name, moduleName, assetTypeModuleName, id, ...rest } = versionData
  workflow.value = {
    ...workflow.value,
    ...rest,
  }
}

function handleRestoreFromView() {
  if (!viewingVersion.value) {
    showRestoreConfirm.value = false
    return
  }
  restoring.value = true
  showRestoreConfirm.value = false
  restoreWorkflowVersionApi(workflow.value, viewingVersion.value)
    .then((res) => {
      handleRestoringVersionData(res)
    })
    .finally(() => {
      restoring.value = false
    })
}
</script>

<style lang="less" scoped>
// Create-page inline title: looks like the page title (no input border), with a
// muted "Untitled Workflow" placeholder and a pencil to edit.
.wf-title-inline :deep(.inline-form) {
  display: inline-flex;
}

.wf-title-inline__text {
  // Normal weight — the page-header context already supplies font-semibold, and
  // that reads too bold here, so force a regular weight.
  font-size: var(--font-size-lg);
  font-weight: 400 !important;
  color: var(--text-color-common-primery);

  &--empty {
    color: var(--neutral-light);
  }
}

.wf-title-inline__pencil {
  color: var(--neutral-light);
}
</style>
