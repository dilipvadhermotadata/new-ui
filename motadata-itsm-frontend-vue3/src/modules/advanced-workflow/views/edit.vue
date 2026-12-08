<template>
  <FlotoContentLoader :loading="loading" skeleton="workflow" class="flex flex-col">
    <WorkflowProvider>
      <WorkflowForm
        v-if="defaultWorkflow.id"
        :default-value="defaultWorkflow"
        :support-data="supportData"
        :support-node-action-data="supportNodeActionData"
        :processing="processing"
        :parent-id="defaultWorkflow.parentId"
        :back-route="backRoute"
        periodic-supported
        @save="handleSaveWorkflow"
      />
    </WorkflowProvider>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import {
  getSupportedTriggresDataApi,
  getWorkflowApi,
  updateWorkflowApi,
  getSupportNodeActionDataApi,
} from '../advanced-workflow-api'
import WorkflowForm from '../components/workflow-form.vue'
import WorkflowProvider from '@components/workflow/WorkflowProvider.vue'

defineOptions({ name: 'EditWorkflow' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const defaultWorkflow = ref({
  assetTypeModuleName: route.params.moduleName,
})
const supportData = ref({})
const supportNodeActionData = ref([])

const backRoute = computed(() => {
  if (defaultWorkflow.value.moduleName === constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: defaultWorkflow.value.parentId },
      // tabName must be a query param — the catalog edit route is `:id` only, so
      // vue-router 4 discards it from params and the page falls back to its first tab.
      query: { tabName: 'workflow' },
    })
  }
  return getModuleRoute('advanced-workflow', '', {
    state: { moduleName: defaultWorkflow.value.moduleName },
  })
})

// created() logic
getWorkflow(route.params.id)

function getWorkflow(id) {
  getWorkflowApi(route.params.moduleName, id).then(
    (workflow) => {
      if (
        [
          constants.ASSET_HARDWARE,
          constants.ASSET_SOFTWARE,
          constants.ASSET_NON_IT,
          constants.ASSET_CONSUMABLE,
        ].indexOf(route.params.moduleName) >= 0
      ) {
        workflow.moduleName = constants.ASSET
      }
      defaultWorkflow.value = { ...defaultWorkflow.value, ...workflow }
      return getSupportData(route.params.moduleName, workflow.parentId)
    },
    () => router.replace({ name: '404' })
  )
}

function getSupportData(moduleName, parentId) {
  return Promise.all([
    getSupportNodeActionDataApi(moduleName, parentId),
    getSupportedTriggresDataApi(moduleName, parentId),
  ])
    .then(([nodeActionData, triggersData]) => {
      supportNodeActionData.value = Object.freeze(nodeActionData || [])
      supportData.value = Object.freeze({ triggers: triggersData || [] })
    })
    .finally(() => {
      loading.value = false
    })
}

function handleSaveWorkflow(workflow) {
  processing.value = true
  const moduleName =
    workflow.moduleName === constants.ASSET ? workflow.assetTypeModuleName : workflow.moduleName
  return updateWorkflowApi(moduleName, workflow)
    .then(() => {
      processing.value = false
      loading.value = true
      getWorkflow(route.params.id)
    })
    .catch(() => (processing.value = false))
}
</script>
