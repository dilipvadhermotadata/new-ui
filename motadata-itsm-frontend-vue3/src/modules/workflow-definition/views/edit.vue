<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <WorkflowDefinitionForm
      v-if="defaultValue.id"
      :default-value="defaultValue"
      :processing="processing"
      :parent-id="defaultValue.parentId"
      :back-route="backRoute"
      :disabled="!defaultValue.canEdit"
      @submit="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { getWorkflowDefinitionApi, updateWorkflowDefinitionApi } from '../workflow-definition-api'
import WorkflowDefinitionForm from '../components/workflow-definition-form.vue'

defineOptions({ name: 'EditWorkflow' })

const { getModuleRoute } = useModules()
const route = useRoute()
const router = useRouter()

const loading = ref(true)
const processing = ref(false)
const defaultValue = ref({})

const backRoute = computed(() => {
  return getModuleRoute('workflow-definition', '')
})

function getWorkflow(id) {
  return getWorkflowDefinitionApi(id).then(
    (workflow) => {
      defaultValue.value = { ...defaultValue.value, ...workflow }
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
}

function handleSave(workflow) {
  processing.value = true
  return updateWorkflowDefinitionApi(workflow)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}

// created logic (top-level)
getWorkflow(route.params.id)
</script>
