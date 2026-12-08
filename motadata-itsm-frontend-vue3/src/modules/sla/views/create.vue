<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <SlaForm
      v-if="!loading"
      :default-value="defaultSla"
      :support-data="supportData"
      :processing="processing"
      :back-route="backRoute"
      :parent-id="parentId"
      @module-change="handleModuleChange"
      @save="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { getSupportDataApi, createSlaApi, getSlaApi } from '../sla-api'
import SlaForm from '../components/sla-form.vue'

defineOptions({ name: 'CreateSla' })

const { t } = useI18n()
const { getModuleRoute } = useModules()
const route = useRoute()
const router = useRouter()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const props = defineProps({
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
})

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultSla = ref({
  moduleName: props.moduleName || (window?.history?.state || {}).moduleName || Constants.REQUEST,
  slaType: 'sla_and_ola',
  responseTimeUnit: 'days',
  resolutionTimeUnit: 'days',
  operational_hours_type: 'calendar_hours',
  qualifications: {
    groups: [],
    operators: [],
  },
  resolutionEscalations: [],
  resolutionPenalty: [],
  responseEscalations: [],
  responsePenalty: [],
  olaConfigs: [],
  olaEnabled: false,
  olaEscalations: [],
  olaPenalty: [],
})

const backRoute = computed(() => {
  if (defaultSla.value.moduleName === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: props.parentId },
      query: { tabName: 'sla' },
    })
  }

  return getModuleRoute('sla', '', {
    state: { moduleName: defaultSla.value.moduleName },
  })
})

// License check (equivalent of created())
if (availableModulesInLicense.value.indexOf('customSLA') === -1 && !props.parentId) {
  router.replace({ name: 'upgrade-plan' })
}

// Cloning support
const cloningId = computed(() => window.history.state?.cloningId)
let p = Promise.resolve()
if (cloningId.value) {
  p = getCloningItemData()
}
p.then(() => {
  getSupportData(defaultSla.value.moduleName, props.parentId)
})

function getCloningItemData() {
  return getSlaApi(defaultSla.value.moduleName, cloningId.value).then((data) => {
    defaultSla.value = {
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
  defaultSla.value = {
    ...defaultSla.value,
    moduleName,
  }
  getSupportData(moduleName, props.parentId)
}

function handleSave(sla) {
  processing.value = true
  return createSlaApi({ ...sla, parentId: props.parentId })
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}
</script>
