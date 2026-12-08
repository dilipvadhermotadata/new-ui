<template>
  <FlotoContentLoader :loading="loading" skeleton="workflow" class="flex flex-col">
    <WorkflowProvider>
      <WorkflowForm
        v-if="!loading"
        ref="workflowFormRef"
        :key="renderCount"
        :default-value="defaultWorkflow"
        :support-data="supportData"
        :support-node-action-data="supportNodeActionData"
        :processing="processing"
        :back-route="backRoute"
        periodic-supported
        :parent-id="props.parentId"
        @module-change="handleModuleChange"
        @asset-type-module-change="handleAssetTypeModuleChange"
        @save="handleSaveWorkflow"
      />
    </WorkflowProvider>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { generateId } from '@utils/id'
import { getModuleOptions } from '@utils/handle-modules-permissions'
import { findValueObject } from '@data/recursive'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { workflowAvailableModules } from '../helper/workflow-available-modules'
import {
  createWorkflowApi,
  getWorkflowApi,
  getSupportNodeActionDataApi,
  getSupportedTriggresDataApi,
} from '../advanced-workflow-api'
import WorkflowForm from '../components/workflow-form.vue'
import WorkflowProvider from '@components/workflow/WorkflowProvider.vue'

defineOptions({ name: 'CreateWorkflow' })

const props = defineProps({
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
})

const router = useRouter()
const { t } = useI18n()
const { getModuleRoute } = useModules()
const { assetTypes } = useAssetTypeComputed()

const availableModules = workflowAvailableModules

const historyState = window.history.state || {}

const initialModuleName = props.moduleName || historyState.moduleName || constants.REQUEST

const initialNodeModuleName =
  initialModuleName === constants.ASSET ? constants.ASSET_HARDWARE : initialModuleName

const currentDate = Date.now()
const initialType =
  props.moduleName === constants.ADMIN || historyState.moduleName === constants.ADMIN
    ? 'periodic'
    : 'event'

const loading = ref(true)
const processing = ref(false)
const renderCount = ref(1)
const supportData = ref({})
const supportNodeActionData = ref([])
const workflowFormRef = ref(null)

const internalDefaultWorkflow = ref({
  type: initialType,
  moduleName: initialModuleName,
  assetTypeModuleName: constants.ASSET_HARDWARE,
  nodes: [
    {
      id: `node-trigger-${currentDate}`,
      nodeIdentifier: `node-trigger-${currentDate}`,
      type: 'trigger',
      moduleName: initialNodeModuleName,
      title: 'Trigger',
      position: { x: 500, y: 300 },
      isConfigured: false,
      configuration: {
        triggers: [{ guid: generateId() }],
        type: initialType,
        unit:
          props.moduleName === constants.ADMIN || historyState.moduleName === constants.ADMIN
            ? 'hours'
            : undefined,
        ...(initialModuleName === constants.ASSET
          ? { assetModel: constants.ASSET_HARDWARE, assetTypeId: null }
          : {}),
        ...(initialModuleName === constants.CMDB ? { ciTypeId: null } : {}),
        ...(initialModuleName === constants.SERVICE_CATALOG
          ? { serviceCatalogId: props.parentId }
          : {}),
      },
      description: '',
      isDescriptionDirty: false,
      output: {
        model: initialModuleName,
        type: 'record',
        ...(initialModuleName === constants.ASSET
          ? { assetModel: constants.ASSET_HARDWARE, assetTypeId: null }
          : {}),
        ...(initialModuleName === constants.CMDB ? { ciTypeId: null } : {}),
        ...(initialModuleName === constants.SERVICE_CATALOG
          ? { serviceCatalogId: props.parentId }
          : {}),
      },
    },
  ],
  connections: [],
})

const assetTypesForAssetModule = computed(() =>
  defaultWorkflow.value.moduleName === constants.ASSET ? assetTypes.value : []
)

const defaultWorkflow = computed({
  get() {
    return internalDefaultWorkflow.value
  },
  set(incomingWorkflow) {
    try {
      const updatedWorkflow = { ...(incomingWorkflow || {}) }

      if (!updatedWorkflow || !constants) {
        internalDefaultWorkflow.value = updatedWorkflow
        return
      }

      if (
        updatedWorkflow &&
        updatedWorkflow.moduleName === constants.ASSET &&
        Array.isArray(updatedWorkflow.nodes)
      ) {
        const triggerNode = updatedWorkflow.nodes.find((n) => n && n.type === 'trigger') || {}

        const systemName = getAssetTypeSystemName[constants.ASSET_HARDWARE]
        const assetTypesCollection = assetTypesForAssetModule.value || []
        const assetTypeItem =
          findValueObject(assetTypesCollection, systemName, 'children', 'systemName') || {}
        const resolvedAssetTypeId = assetTypeItem.id || null

        if (triggerNode && (triggerNode.configuration || triggerNode.output)) {
          triggerNode.moduleName = constants.ASSET
          triggerNode.configuration = {
            ...(triggerNode.configuration || {}),
            ...(!historyState.cloningId
              ? {
                  assetModel: constants.ASSET_HARDWARE,
                  assetTypeId: resolvedAssetTypeId,
                }
              : {}),
          }
          triggerNode.output = {
            ...(triggerNode.output || {}),
            model: constants.ASSET,
            ...(!historyState.cloningId
              ? {
                  assetModel: constants.ASSET_HARDWARE,
                  assetTypeId: resolvedAssetTypeId,
                }
              : {}),
          }
        }
      } else if (updatedWorkflow && Array.isArray(updatedWorkflow.nodes)) {
        const triggerNode = updatedWorkflow.nodes.find((n) => n && n.type === 'trigger') || {}
        if (triggerNode && (triggerNode.configuration || triggerNode.output)) {
          triggerNode.moduleName = updatedWorkflow.moduleName
          if (triggerNode.configuration) {
            const { assetModel, assetTypeId, ...restConfig } = triggerNode.configuration
            triggerNode.configuration = { ...restConfig }
          }
          if (triggerNode.output) {
            const { assetModel, assetTypeId, ...restOutput } = triggerNode.output
            triggerNode.output = {
              ...restOutput,
              model: updatedWorkflow.moduleName,
              ...(props.moduleName === constants.SERVICE_CATALOG
                ? { serviceCatalogId: props.parentId }
                : {}),
            }
          }
        }
      }
      internalDefaultWorkflow.value = updatedWorkflow
    } catch (error) {
      internalDefaultWorkflow.value = incomingWorkflow || {}
    }
  },
})

const availalbeModulesBasedOnLicense = computed(() => getModuleOptions(availableModules))

const backRoute = computed(() => {
  if (defaultWorkflow.value.moduleName === constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: props.parentId },
      // tabName must be a query param — the catalog edit route is `:id` only, so
      // vue-router 4 discards it from params and the page falls back to its first tab.
      query: { tabName: 'workflow' },
    })
  }
  return getModuleRoute('advanced-workflow', '', {
    state: { moduleName: defaultWorkflow.value.moduleName },
  })
})

watch(
  () => defaultWorkflow.value.moduleName,
  (newValue) => {
    if (newValue !== constants.ASSET) return
    handleAssetTypeModuleChange(constants.ASSET_HARDWARE)
  },
  { immediate: true }
)

// created() logic (top-level)
let p = Promise.resolve()
if (historyState.cloningId) {
  p = getCloningItemData()
}
if (!(props.moduleName || historyState.moduleName)) {
  defaultWorkflow.value = {
    ...defaultWorkflow.value,
    moduleName: availalbeModulesBasedOnLicense.value[0].value,
  }
}

p.then(() => {
  const mn =
    defaultWorkflow.value.moduleName === constants.ASSET
      ? defaultWorkflow.value.assetTypeModuleName
      : defaultWorkflow.value.moduleName
  getSupportData(mn, props.parentId)
})

function getCloningItemData() {
  const mn =
    defaultWorkflow.value.moduleName === constants.ASSET
      ? defaultWorkflow.value.assetTypeModuleName
      : defaultWorkflow.value.moduleName
  return getWorkflowApi(mn, historyState.cloningId).then((data) => {
    if (
      [
        constants.ASSET_HARDWARE,
        constants.ASSET_SOFTWARE,
        constants.ASSET_NON_IT,
        constants.ASSET_CONSUMABLE,
      ].indexOf(data.moduleName) >= 0
    ) {
      data.assetTypeModuleName = data.moduleName
      data.moduleName = constants.ASSET
    }
    defaultWorkflow.value = {
      ...data,
      id: undefined,
      uuid: undefined,
      // A clone is a fresh draft — inheriting the source's 'published' status hid the
      // Publish button and would have created the copy already-published.
      workflowVersionStatus: 'draft',
      name: `${t('copy_of')} ${data.name}`,
    }
    renderCount.value++
  })
}

function getSupportData(mn, parentId) {
  return Promise.all([
    getSupportNodeActionDataApi(mn, parentId),
    getSupportedTriggresDataApi(mn, parentId),
  ])
    .then(([nodeActionData, triggersData]) => {
      supportNodeActionData.value = Object.freeze(nodeActionData || [])
      supportData.value = Object.freeze({ triggers: triggersData || [] })
      if (workflowFormRef.value && workflowFormRef.value.canvasContext) {
        workflowFormRef.value.canvasContext.setSupportData(supportData.value)
      }
    })
    .finally(() => {
      loading.value = false
    })
}

function handleAssetTypeModuleChange(assetTypeModuleName) {
  defaultWorkflow.value = {
    ...defaultWorkflow.value,
    assetTypeModuleName,
  }
  getSupportData(assetTypeModuleName, props.parentId)
}

function handleModuleChange(mn) {
  if (!mn) return

  try {
    historyState.cloningId = null
    historyState.moduleName = mn

    const currentDate = Date.now()
    const type = mn === constants.ADMIN ? 'periodic' : 'event'
    const nodeModuleName = mn === constants.ASSET ? constants.ASSET_HARDWARE : mn

    const basicTriggerNode = {
      id: `node-trigger-${currentDate}`,
      nodeIdentifier: `node-trigger-${currentDate}`,
      type: 'trigger',
      moduleName: nodeModuleName,
      title: 'Trigger',
      position: { x: 500, y: 300 },
      isConfigured: false,
      configuration: {
        triggers: [{ guid: generateId() }],
        type,
        unit: type === 'periodic' ? 'hours' : undefined,
        ...(mn === constants.CMDB ? { ciTypeId: null } : {}),
      },
      description: '',
      isDescriptionDirty: false,
      output: {
        type: 'record',
        ...(mn === constants.CMDB ? { ciTypeId: null } : {}),
      },
    }

    defaultWorkflow.value = {
      type,
      moduleName: mn,
      assetTypeModuleName: constants.ASSET_HARDWARE || 'asset_hardware',
      nodes: [basicTriggerNode],
      connections: [],
    }

    const targetModuleName =
      mn !== constants.ASSET
        ? mn
        : defaultWorkflow.value.assetTypeModuleName || constants.ASSET_HARDWARE

    getSupportData(targetModuleName, props.parentId)
  } catch (error) {
    console.error('handleModuleChange error:', error)
    defaultWorkflow.value = {
      type: 'event',
      moduleName: mn || constants.REQUEST,
      assetTypeModuleName: constants.ASSET_HARDWARE,
      nodes: [],
      connections: [],
    }
  }
}

function handleSaveWorkflow(workflow) {
  processing.value = true
  const mn =
    workflow.moduleName === constants.ASSET
      ? defaultWorkflow.value.assetTypeModuleName
      : workflow.moduleName
  return createWorkflowApi(mn, {
    ...workflow,
    parentId: props.parentId,
  })
    .then((data) => {
      loading.value = true
      router.push(
        getModuleRoute('advanced-workflow', 'edit', {
          params: {
            id: data.id,
            moduleName: data.refModel,
          },
          // Scope rides in the query — the edit path has no :parentId segment, so
          // vue-router 4 discards it from params. Read from props, not the API
          // response, which does not echo parentId back.
          ...(props.parentId ? { query: { parentId: props.parentId } } : {}),
        })
      )
    })
    .catch(() => (processing.value = false))
}
</script>
