<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <ChangeModelForm
      v-if="defaultData.id && !loading"
      :default-value="defaultData"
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
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { getSupportDataApi, getChangeModelApi, updateChangeModelApi } from '../change-model-api'
import ChangeModelForm from '../components/change-model-form.vue'

defineOptions({ name: 'EditChangeModel' })
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultData = ref({})

const backRoute = computed(() => {
  if (defaultData.value.moduleName === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: defaultData.value.parentId, tabName: 'request_model' },
    })
  }

  return getModuleRoute('change-model', '', {
    params: { moduleName: defaultData.value.moduleName },
  })
})

// created() equivalent
getSla(route.params.moduleName, route.params.id)

function getSla(moduleName, id) {
  return getChangeModelApi(id).then(
    (response) => {
      defaultData.value = response
      if (
        availableModulesInLicense.value.indexOf('customSLA') === -1 &&
        response.canEdit &&
        !response.parentId
      ) {
        return router.replace({ name: 'upgrade-plan' })
      }
      return getSupportData(defaultData.value.moduleName, response.parentId)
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

function handleSave(sla) {
  processing.value = true
  return updateChangeModelApi(sla.moduleName, sla)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}
</script>
