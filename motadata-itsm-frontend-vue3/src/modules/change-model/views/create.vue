<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <ChangeModelForm
      v-if="!loading"
      :default-value="defaultData"
      :support-data="supportData"
      :processing="processing"
      :back-route="backRoute"
      @module-change="handleModuleChange"
      @save="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useI18n } from '@/composables/useI18n'
import { getSupportDataApi, createChangeModelApi, getChangeModelApi } from '../change-model-api'
import ChangeModelForm from '../components/change-model-form.vue'

defineOptions({ name: 'CreateChangeModel' })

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
const defaultData = ref({
  moduleName: props.moduleName || route.params.moduleName || Constants.REQUEST,
  states: [],
  enabled: true,
})

const backRoute = computed(() => {
  if (defaultData.value.moduleName === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: props.parentId, tabName: 'request_model' },
    })
  }

  return getModuleRoute('change-model', '', {
    params: { moduleName: defaultData.value.moduleName },
  })
})

// created() equivalent
let p = Promise.resolve()
if (route.query.cloningId) {
  p = getCloningItemData()
}
p.then(() => {
  getSupportData(defaultData.value.moduleName, props.parentId)
})

function getCloningItemData() {
  return getChangeModelApi(route.query.cloningId).then((data) => {
    defaultData.value = {
      ...data,
      id: undefined,
      name: `${t('copy_of')} ${data.name}`,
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
  defaultData.value = {
    ...defaultData.value,
    moduleName,
  }
  getSupportData(moduleName)
}

function handleSave(data) {
  processing.value = true
  return createChangeModelApi({ ...data, parentId: props.parentId })
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}
</script>
