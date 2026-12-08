<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <ScenarioForm
      :default-value="defaultScenario"
      :support-data="supportData"
      :back-route="backRoute"
      :processing="processing"
      @module-change="handleModuleChange"
      @save="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { getSupportDataApi, createScenarioApi, getScenarioApi } from '../scenario-api'
import ScenarioForm from '../components/scenario-form.vue'

defineOptions({ name: 'CreateScenario' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const props = defineProps({
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
})

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultScenario = ref({
  type: 'event',
  workflowType: 'scenario',
  moduleName:
    props.moduleName || route.query.moduleName || route.params.moduleName || constants.REQUEST,
  qualifications: {
    groups: [],
    operators: [],
  },
  actions: [],
})

const backRoute = computed(() => {
  if (defaultScenario.value.moduleName === constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: props.parentId },
      // tabName must be a query param — the catalog edit route is `:id` only, so
      // vue-router 4 discards it from params and the page falls back to its first tab.
      query: { tabName: 'scenario' },
    })
  }
  return getModuleRoute('scenario', '', {
    query: { moduleName: defaultScenario.value.moduleName },
  })
})

function getCloningItemData() {
  return getScenarioApi(
    defaultScenario.value.moduleName,
    route.query.cloningId || route.params.cloningId
  ).then((data) => {
    defaultScenario.value = {
      ...data,
      id: undefined,
      name: t('copy_of_name', { name: data.name }),
    }
  })
}

function getSupportData(moduleName, parentId) {
  getSupportDataApi(moduleName, parentId).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function handleModuleChange(moduleName) {
  defaultScenario.value = {
    ...defaultScenario.value,
    moduleName,
  }
  getSupportData(moduleName)
}

function handleSave(scenario) {
  processing.value = true
  return createScenarioApi({ ...scenario, parentId: props.parentId })
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}

// created logic
let p = Promise.resolve()
if (route.query.cloningId || route.params.cloningId) {
  p = getCloningItemData()
}
p.then(() => {
  getSupportData(defaultScenario.value.moduleName, props.parentId)
})
</script>
