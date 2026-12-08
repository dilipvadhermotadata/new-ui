<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <ScenarioForm
      v-if="defaultScenario.id"
      :default-value="defaultScenario"
      :support-data="supportData"
      :back-route="backRoute"
      :processing="processing"
      @save="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { updateScenarioApi, getScenarioApi, getSupportDataApi } from '../scenario-api'
import ScenarioForm from '../components/scenario-form.vue'

defineOptions({ name: 'EditScenario' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultScenario = ref({})

const backRoute = computed(() => {
  if (defaultScenario.value.moduleName === constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: defaultScenario.value.parentId },
      // tabName must be a query param — the catalog edit route is `:id` only, so
      // vue-router 4 discards it from params and the page falls back to its first tab.
      query: { tabName: 'scenario' },
    })
  }
  return getModuleRoute('scenario', '', {
    query: { moduleName: defaultScenario.value.moduleName },
  })
})

function getScenario(moduleName, id) {
  return getScenarioApi(moduleName, id).then(
    (response) => {
      defaultScenario.value = response
      return getSupportData(defaultScenario.value.moduleName, response.parentId)
    },
    () => router.replace({ name: '404' })
  )
}

function getSupportData(moduleName, parentId) {
  getSupportDataApi(moduleName, parentId).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function handleSave(scenario) {
  processing.value = true
  return updateScenarioApi(scenario.moduleName, scenario)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}

// created logic
getScenario(route.params.moduleName, route.params.id)
</script>
