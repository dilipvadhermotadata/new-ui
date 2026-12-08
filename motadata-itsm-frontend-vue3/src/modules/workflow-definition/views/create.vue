<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <WorkflowDefinitionForm
      v-if="!loading"
      :key="renderCount"
      :default-value="defaultData"
      :processing="processing"
      :back-route="backRoute"
      @submit="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { createWorkflowDefinitionApi, getWorkflowDefinitionApi } from '../workflow-definition-api'
import WorkflowDefinitionForm from '../components/workflow-definition-form.vue'

defineOptions({ name: 'CreateWorkflowDefinition' })

const { t } = useI18n()
const { getModuleRoute } = useModules()
const route = useRoute()
const router = useRouter()

const loading = ref(true)
const processing = ref(false)
const renderCount = ref(1)
const defaultData = ref({
  type: 'classification',
  discoveryPatternType: 'infrastructure',
  canEdit: true,
  qualifications: {
    groups: [],
    operators: [],
  },
})

const backRoute = computed(() => {
  return getModuleRoute('workflow-definition', '')
})

function getCloningItemData() {
  return getWorkflowDefinitionApi(route.query.cloningId).then((data) => {
    defaultData.value = {
      ...data,
      id: undefined,
      canEdit: true,
      name: `${t('copy_of')} ${data.name}`,
      ...(data.discoveryPatternType
        ? { discoveryPatternType: data.discoveryPatternType }
        : { discoveryPatternType: 'infrastructure' }),
    }
    renderCount.value++
  })
}

function handleSave(workflow) {
  processing.value = true
  return createWorkflowDefinitionApi(workflow)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}

// created logic (top-level)
let p = Promise.resolve()
if (route.query.cloningId) {
  p = getCloningItemData()
}
p.then(() => {
  loading.value = false
})
</script>
