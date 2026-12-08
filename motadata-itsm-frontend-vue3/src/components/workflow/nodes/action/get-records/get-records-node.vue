<template>
  <div>
    <AssetCiTypePickers
      v-model:asset-type-id="assetTypeId"
      v-model:ci-type-id="ciTypeId"
      :is-asset-module="isAssetModule"
      :is-cmdb-module="isCmdbModule"
      :available-asset-type="availableAssetType"
    />
    <div v-if="isServiceRequestModule" class="mb-4">
      <FlotoFormItem :label="t('service_catalog')" rules="required" :model-value="serviceCatalogId">
        <ServiceCatalogPicker
          v-model="serviceCatalogId"
          mandatory
          as-input
          status="published"
          :label="tc('service_catalog')"
        />
      </FlotoFormItem>
    </div>
    <GetRecordsInput
      v-model="formData"
      :sort-options="sortOptions"
      :qualification-options="qualificationOptions"
      :available-asset-type="availableAssetType"
      @description-change="handleDescriptionChange"
    />
  </div>
</template>

<script setup>
import { computed, watch, inject, onMounted } from 'vue'
import AssetCiTypePickers from '../asset-ci-type-pickers.vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import { useSupportedData } from '../../../composables/useSupportedData'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import {
  isAssetModuleName,
  isCmdbModuleName,
  toQualificationModule,
} from '../../../helpers/module-rules'
import { getSupportedQualificationDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import GetRecordsInput from './get-records-input.vue'

defineOptions({ name: 'GetRecordsNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  availableAssetType: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const node = computed(() => canvasContext?.selectedNode)

const isServiceRequestModule = computed(() => {
  return node.value?.attributes?.nodeActionPropKey === 'get_service_requests'
})

const serviceCatalogId = computed({
  get() {
    return props.modelValue.serviceCatalogId
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, serviceCatalogId: value })
  },
})

const assetTypeId = computed({
  get() {
    return props.modelValue.assetTypeId
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, assetTypeId: value })
  },
})

const ciTypeId = computed({
  get() {
    return props.modelValue.ciTypeId
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, ciTypeId: value })
  },
})

const formData = useActionFormData(props, emit, {
  actionType: 'get_records',
  serverActionType: 'GetRecordsAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
  extra: () => ({ model: node.value?.moduleName }),
  preserveModel: true,
})

const sortOptions = computed(() => {
  const fields =
    (canvasContext?.supportValueReferenceData?.models || {})[
      node.value?.attributes?.nodeActionCategory?.key
    ]?.fields || []
  return fields
    .filter((f) => f.sortable === true)
    .map((f) => ({ value: f.dbKey, label: f.columnName }))
})

const isAssetModule = computed(() => isAssetModuleName(canvasContext?.selectedNode?.moduleName))

const isCmdbModule = computed(() => isCmdbModuleName(canvasContext?.selectedNode?.moduleName))

// Qualification lists, one per record scope. useSupportedData sequences the
// responses so a slow earlier request can no longer overwrite a newer one, and
// keeps the failure visible instead of blanking the dropdown silently.
const { data: moduleQualificationOptions } = useSupportedData(
  () => (!isAssetModule.value && !isCmdbModule.value ? node.value?.moduleName : null),
  (moduleName) => getSupportedQualificationDataApi(toQualificationModule(moduleName))
)

const { data: serviceRequestQualificationOptions } = useSupportedData(
  () => (isServiceRequestModule.value ? serviceCatalogId.value : null),
  (catalogId) => getSupportedQualificationDataApi(constants.SERVICE_CATALOG, catalogId)
)

const { data: assetQualificationOptions } = useSupportedData(
  () => (isAssetModule.value ? assetTypeId.value : null),
  (typeId) =>
    getSupportedQualificationDataApi(node.value?.attributes?.nodeActionCategory?.key, null, {
      assetCiTypeId: typeId,
    })
)

const { data: ciQualificationOptions } = useSupportedData(
  () => (isCmdbModule.value ? ciTypeId.value : null),
  (typeId) => getSupportedQualificationDataApi(constants.CMDB, null, { assetCiTypeId: typeId })
)

const qualificationOptions = computed(() => {
  if (isAssetModule.value && assetTypeId.value) {
    return assetQualificationOptions.value
  }
  if (isCmdbModule.value && ciTypeId.value) {
    return ciQualificationOptions.value
  }
  if (isServiceRequestModule.value && serviceCatalogId.value) {
    return serviceRequestQualificationOptions.value
  }
  return moduleQualificationOptions.value || []
})

// The three type selectors also republished this node's output on change.
watch([assetTypeId, ciTypeId, serviceCatalogId], () => outputChange(), { immediate: true })

onMounted(() => {
  // On-demand: load picker data needed by this form
  if (canvasContext?.ensurePickerData) {
    if (isAssetModule.value) {
      canvasContext.ensurePickerData(['assetType'])
    }
    if (isCmdbModule.value) {
      canvasContext.ensurePickerData(['ciType'])
    }
  }
  outputChange()
  // Ensure reference data is loaded so sortOptions (and field pickers) have data
  const modelKey = node.value.attributes?.nodeActionCategory?.key
  if (modelKey && canvasContext.fetchReferenceData) {
    canvasContext.fetchReferenceData(modelKey)
  }
})

function outputChange() {
  emit('output-change', {
    model: node.value?.moduleName,
    isArray: true,
    ...(assetTypeId.value && { assetTypeId: assetTypeId.value }),
    ...(ciTypeId.value && { ciTypeId: ciTypeId.value }),
    ...(serviceCatalogId.value && { serviceCatalogId: serviceCatalogId.value }),
    type: 'record',
  })
}

function handleDescriptionChange(description) {
  emit('description-change', description)
}
</script>
