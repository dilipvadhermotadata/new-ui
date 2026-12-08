<template>
  <FlotoForm ref="form" class="inline-block" layout="horizontal" @submit="moveToNextStep">
    <FlotoDrawer
      ref="drawer"
      width="50%"
      :open="isDrawerOpen"
      :mask-closable="false"
      :closable="false"
      @show="handleShow"
      @hide="handleHide"
    >
      <template #trigger="triggerSlotData">
        <slot name="trigger" v-bind="{ ...triggerSlotData, open: openDrawer }" />
      </template>
      <template #title>
        <div class="flex flex-col">
          <slot name="title" />
          <MSteps :active="currentStep" :status="stepsProcess" class="!my-2">
            <MStep :title="t('upload_type', { type: importFileTypeLabel })" />
            <MStep :title="t('import_csv.map_fields')" />
            <MStep v-if="allowThirdStep" :title="t('preview')" />
          </MSteps>
        </div>
      </template>
      <MRow class="flex flex-col flex-1 min-h-0">
        <MCol class="w-full flex flex-col flex-1 min-h-0">
          <MAlert v-if="data.error" class="my-2" type="error" banner :closable="false">
            <template #icon>
              <MIcon name="times-circle" class="text-(--page-text-color)!" />
            </template>
            <div v-for="m in data.error" :key="m" v-text="m" />
          </MAlert>
          <UploadStep
            v-if="currentStep === 0"
            v-model="data.file"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :sample-file-link="sampleFileLink"
            :date-format="data.dateFormat"
            :year="data.year"
            :credential-type="data.discoveryType"
            :ip-range-type="data.ipRangeType"
            :cloud-type="data.cloudType"
            :private-cloud-type="data.privateCloudType"
            :snmp-field-type="data.snmpFieldType"
            :asset-ci-type="data.assetCiType"
            :unique-identifiers="data.uniqueIdentifiers"
            :service-catalog-id="data.serviceCatalogId"
            :field-type="fieldType"
            :upload-hint="uploadHint"
            :import-warning="importWarning"
            :import-file-type="data.importFileType"
            @update:date-format="data.dateFormat = $event"
            @update:year="data.year = $event"
            @update:credential-type="data.discoveryType = $event"
            @update:ip-range-type="data.ipRangeType = $event"
            @update:cloud-type="data.cloudType = $event"
            @update:private-cloud-type="data.privateCloudType = $event"
            @update:snmp-field-type="data.snmpFieldType = $event"
            @update:asset-ci-type="data.assetCiType = $event"
            @update:unique-identifiers="data.uniqueIdentifiers = $event"
            @update:service-catalog-id="data.serviceCatalogId = $event"
            @update:import-file-type="data.importFileType = $event"
            @change="isDirty = true"
            @file-uploaded="emit('file-uploaded', $event)"
          />
          <MappingStep
            v-if="currentStep === 1"
            v-model="data.columnMappings"
            :file-columns="data.headers"
            :resource-columns="availableColumns"
            :module-name="moduleName"
            :unique-identifiers="data.uniqueIdentifiers"
            @change="isDirty = true"
          />
          <PreviewStep
            v-if="currentStep === 2 && allowThirdStep"
            :preview-data="previewData"
            :preview-columns="previewColumns"
          />
        </MCol>
      </MRow>
      <template #actions="{ hide }">
        <MButton
          v-if="currentStep > 0"
          :disabled="processing"
          class="mx-1 !inline-flex items-center"
          @click="moveToPreviousStep"
        >
          <MIcon :name="`chevron-${isRtl ? 'right' : 'left'}`" class="mx-1" />
          {{ t('previous') }}
        </MButton>
        <MButton
          :disabled="!isCurrentStepValid"
          class="mx-1 !inline-flex items-center"
          :loading="processing"
          @click="handleFormSubmit(hide)"
        >
          {{
            currentStep === 0 && data.importFileType !== 'mpp'
              ? t('next')
              : currentStep === 1 && allowThirdStep
                ? t('next')
                : computedSubmitText
          }}
          <MIcon
            v-if="
              (currentStep === 0 && data.importFileType !== 'mpp') ||
              (currentStep < 2 && allowThirdStep)
            "
            :name="`chevron-${isRtl ? 'left' : 'right'}`"
            class="!mx-1"
          />
        </MButton>
        <MButton class="!mx-1" variant="default" :disabled="processing" @click="handleClose(hide)">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import moment from 'moment'
import {
  getSupportDataApi,
  processStageApi,
  transformHolidayData,
  MAX_UNIQUE_IDENTIFIERS,
} from './import-csv-api'
import UploadStep from './step-1.vue'
import MappingStep from './step-2.vue'
import PreviewStep from './preview-step.vue'
import Constants from '@constants'
import { useAuthStore } from '@/state/auth/authStore'
import { useI18n } from '@/composables/useI18n'
import { successToast } from '@ui'

defineOptions({
  name: 'ImportCsvContainer',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  userType: { type: String, default: undefined },
  refModel: { type: String, default: undefined },
  fieldId: { type: [Number, String], default: undefined },
  projectId: { type: [Number, String], default: undefined },
  submitButtonText: {
    type: String,
    default: () => 'import_csv.save_batch',
  },
  additionalParams: {
    type: Object,
    default: () => ({}),
  },
  fieldType: { type: [String], default: undefined },
  uploadHint: { type: String, default: undefined },
  importWarning: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['imported', 'file-uploaded', 'update:modelValue', 'trigger', 'done'])

// Composables
const { t } = useI18n()
const route = useRoute()
const authStore = useAuthStore()

// Refs
const form = ref(null)
const drawer = ref(null)
const processing = ref(false)
const currentStep = ref(0)
const selectedRows = ref([])
const isDirty = ref(false)
const availableColumns = ref([])
const previewData = ref([])
const previewColumns = ref([])
const isDrawerOpen = ref(false)

// Discovery type mapping
const discoveryTypeMap = {
  wmi: 'wmi_credential',
  ssh: 'ssh_credential',
  snmp: 'snmp_credential',
  snmp_v3: 'snmp_credential',
  vmware: 'vmware_credential',
  aws: 'aws_credential',
  azure: 'azure_credential',
  nutanix: 'nutanix_credential',
}

// Reactive data
const data = ref({
  file: null,
  dateFormat: 'dd-MM-yyyy HH:mm',
  year: moment().year(),
  discoveryType: route.query.discoveryType,
  ipRangeType: route.query.ipRangeType,
  cloudType: route.query.cloudType,
  privateCloudType: route.query.privateCloudType,
  snmpFieldType: route.query.snmpFieldType,
  assetCiType: null,
  uniqueIdentifiers: [],
  userType: null,
  refModel: null,
  fieldId: null,
  error: null,
  success: null,
  serviceCatalogId: null,
  importFileType: route.query.importFileType || 'csv',
})

// Watchers
watch(
  () => data.value.file,
  () => {
    selectedRows.value = []
  }
)

// Computed
const isRtl = computed(() => authStore.isRtl)

const allowThirdStep = computed(() => {
  if (props.moduleName === Constants.DAY_OF_YEAR) {
    return true
  }
  return false
})

// Some backends may send unexpected values for importFileType.
// Build a safe, translated label with fallback to raw or 'csv'.
const importFileTypeLabel = computed(() => {
  const key = data.value.importFileType
  if (typeof key === 'string' && key.trim()) {
    try {
      return t(key)
    } catch (e) {
      return key
    }
  }
  return 'csv'
})

const stepMap = computed(() => {
  if (data.value.importFileType === 'mpp') {
    return {
      0: 'save_batch',
    }
  }
  if (props.moduleName === Constants.DAY_OF_YEAR) {
    return {
      0: 'column_mapping',
      1: 'review',
    }
  }
  return {
    0: 'column_mapping',
    1: 'save_batch',
  }
})

const getCurrentModuleName = computed(() => {
  if (props.moduleName === Constants.CREDENTIAL) {
    return discoveryTypeMap[data.value.discoveryType]
  }
  return props.moduleName
})

const sampleFileLink = computed(() => {
  let additionalParams = ''
  if (data.value.assetCiType) {
    additionalParams = `&assetCiType=${data.value.assetCiType}`
  }
  if (data.value.ipRangeType && props.moduleName === Constants.IP_NETWORK) {
    additionalParams = `&ipRangeType=${data.value.ipRangeType}`
  }
  if (data.value.cloudType && props.moduleName === Constants.CLOUD_NETWORK) {
    additionalParams = `&cloudType=${data.value.cloudType}`
  }
  if (data.value.privateCloudType && props.moduleName === Constants.PRIVATE_CLOUD_NETWORK) {
    additionalParams = `&privateCloudType=${data.value.privateCloudType}`
  }
  if (data.value.discoveryType && props.moduleName === Constants.CREDENTIAL) {
    additionalParams = `&discoveryType=${data.value.discoveryType}`
  }
  if (data.value.snmpFieldType && props.moduleName === Constants.SNMP_PROPERTY) {
    additionalParams = `&fieldType=${data.value.snmpFieldType}`
  }
  if (props.userType) {
    additionalParams = `&userType=${props.userType}`
  }
  if (props.refModel) {
    additionalParams = `&refModel=${props.refModel}`
  }
  if (data.value.serviceCatalogId && props.refModel === 'service_catalog') {
    additionalParams = `&serviceCatalogId=${data.value.serviceCatalogId}`
  }
  let additionalParamsStr = ''
  if (Object.keys(props.additionalParams).length) {
    additionalParamsStr = Object.keys(props.additionalParams).reduce((str, key) => {
      str += `&${key}=${props.additionalParams[key]}`
      return str
    }, '')
  }
  if (authStore.accessToken) {
    const module = getCurrentModuleName.value
    return `${authStore.isPortalLogin ? '/cportal' : ''}/download/${
      data.value.importFileType
    }/demo/${module}?dummy=true&${additionalParams}${additionalParamsStr}`
  }
  return undefined
})

const isCurrentStepValid = computed(() => {
  if (isDirty.value) {
    if (
      currentStep.value === 0 &&
      props.moduleName === Constants.SERVICE_CATALOG &&
      !data.value.serviceCatalogId
    ) {
      return false
    } else if (
      currentStep.value === 0 &&
      (props.moduleName === Constants.ASSET || props.moduleName === Constants.CMDB) &&
      !hasValidUniqueIdentifierCount()
    ) {
      return false
    } else {
      return true
    }
  }
  if (data.value.error) {
    return false
  }
  if (currentStep.value === 0) {
    return validateUploadStep()
  }
  if (currentStep.value === 1) {
    return validateMappingStep()
  }
  if (currentStep.value === 2) {
    return validatePreviewStep()
  }
  return false
})

const stepsProcess = computed(() => {
  if (data.value.error) {
    return 'error'
  }
  if (data.value.success) {
    return 'finish'
  }
  return 'process'
})

// Mirror Vue 2: submitButtonText is an i18n key by default
const computedSubmitText = computed(() => {
  const key = props.submitButtonText
  if (typeof key === 'string' && key.trim()) {
    try {
      return t(key)
    } catch (e) {
      return key
    }
  }
  return ''
})

// Methods
const openDrawer = () => {
  handleShow()
  isDrawerOpen.value = true
}

const hasValidUniqueIdentifierCount = () => {
  const count = (data.value.uniqueIdentifiers || []).length
  return count >= 1 && count <= MAX_UNIQUE_IDENTIFIERS
}

const validateUploadStep = () => {
  if (props.moduleName === Constants.ASSET || props.moduleName === Constants.CMDB) {
    if (data.value.file && data.value.assetCiType && hasValidUniqueIdentifierCount()) {
      return true
    }
    return false
  }
  if (props.moduleName === Constants.SERVICE_CATALOG) {
    if (data.value.file && data.value.serviceCatalogId) {
      return true
    }
    return false
  } else {
    if (data.value.file) {
      return true
    }
    return false
  }
}

const validateMappingStep = () => {
  return true
}

const validatePreviewStep = () => {
  return true
}

const handleShow = () => {
  currentStep.value = 0
  isDirty.value = false
  selectedRows.value = []
  availableColumns.value = []
  previewData.value = []
  previewColumns.value = []
  data.value = {
    file: null,
    dateFormat: 'dd-MM-yyyy HH:mm',
    year: moment().year(),
    discoveryType: route.query.discoveryType,
    ipRangeType: route.query.ipRangeType,
    cloudType: route.query.cloudType,
    privateCloudType: route.query.privateCloudType,
    snmpFieldType: route.query.snmpFieldType,
    importFileType: route.query.importFileType || 'csv',
    error: null,
    success: null,
  }
  emit('trigger')
}

const handleHide = () => {
  isDrawerOpen.value = false
}

const handleClose = (hide) => {
  if (data.value.success) {
    emit('done')
  } else {
  }
  currentStep.value = 0
  isDirty.value = false
  selectedRows.value = []
  availableColumns.value = []
  previewData.value = []
  previewColumns.value = []
  data.value = {
    file: null,
    dateFormat: 'dd-MM-yyyy HH:mm',
    year: moment().year(),
    discoveryType: route.query.discoveryType,
    ipRangeType: route.query.ipRangeType,
    cloudType: route.query.cloudType,
    privateCloudType: route.query.privateCloudType,
    snmpFieldType: route.query.snmpFieldType,
    importFileType: route.query.importFileType || 'csv',
    error: null,
    success: null,
  }
  hide()
}

const moveToNextStep = async (hide) => {
  let requestData = data.value

  if (props.userType) {
    requestData = {
      ...data.value,
      userType: props.userType,
    }
  }
  if (props.refModel) {
    requestData = {
      ...data.value,
      refModel: props.refModel,
    }
  }
  if (props.fieldId) {
    requestData = {
      ...data.value,
      fieldId: props.fieldId,
      refModel: props.refModel,
    }
  }
  if (props.fieldType) {
    requestData = {
      ...data.value,
      fieldType: props.fieldType,
    }
  }
  if (props.projectId) {
    requestData = {
      ...data.value,
      projectId: props.projectId,
    }
  }

  processing.value = true
  try {
    const response = await processStageApi(
      props.moduleName === Constants.CREDENTIAL
        ? discoveryTypeMap[data.value.discoveryType]
        : props.moduleName === Constants.ASSET
          ? props.subModuleName
          : props.moduleName,
      stepMap.value[currentStep.value],
      requestData,
      selectedRows.value
    )

    data.value = response

    if (!response.error && !response.success) {
      currentStep.value += 1
      isDirty.value = false
    }

    if (response.batchId) {
      currentStep.value = null
      emit('imported', response)
      // Show success toast
      successToast(
        t('import_csv.save_batch_instruction', {
          batchNumber: response.batchNumber,
        })
      )
      isDrawerOpen.value = false
    } else if (props.moduleName === Constants.DEPENDENT_VALUE && response.tree) {
      currentStep.value = null
      emit('imported', response)
      isDrawerOpen.value = false
    } else if (props.moduleName === Constants.SINGLE_COLUMN && response.options) {
      currentStep.value = null
      emit('imported', response)
      isDrawerOpen.value = false
    } else if (props.moduleName === Constants.DAY_OF_YEAR && response.processedCsvData) {
      // Get headers from first row
      const headers = response.processedCsvData[0]
      // Get data rows (skip header row)
      const rows = response.processedCsvData.slice(1)

      // Format columns for table - use header name as both key and name
      const columns = headers.map((header) => ({
        name: header,
        key: header,
      }))

      // Format rows for table - use header names as keys
      const formattedRows = rows.map((row) => {
        const item = {}
        row.forEach((value, index) => {
          item[headers[index]] = value
        })
        return item
      })

      previewData.value = formattedRows
      previewColumns.value = columns
    }
  } catch (error) {
    data.value.error = [error.message || 'An error occurred']
  } finally {
    processing.value = false
  }
}

const moveToPreviousStep = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

const handleFormSubmit = async (hide) => {
  if (currentStep.value === 0) {
    const additionalUrlParams = {}
    if (data.value.assetCiType) {
      additionalUrlParams.assetCiType = data.value.assetCiType
    }
    if (data.value.ipRangeType && props.moduleName === Constants.IP_NETWORK) {
      additionalUrlParams.ipRangeType = data.value.ipRangeType
    }
    if (data.value.cloudType && props.moduleName === Constants.CLOUD_NETWORK) {
      additionalUrlParams.cloudType = data.value.cloudType
    }
    if (data.value.privateCloudType && props.moduleName === Constants.PRIVATE_CLOUD_NETWORK) {
      additionalUrlParams.privateCloudType = data.value.privateCloudType
    }
    if (data.value.discoveryType && props.moduleName === Constants.CREDENTIAL) {
      additionalUrlParams.discoveryType = data.value.discoveryType
    }
    if (data.value.snmpFieldType && props.moduleName === Constants.SNMP_PROPERTY) {
      additionalUrlParams.fieldType = data.value.snmpFieldType
    }
    if (props.userType) {
      additionalUrlParams.userType = props.userType
    }
    if (props.refModel) {
      additionalUrlParams.refModel = props.refModel
    }
    if (data.value.serviceCatalogId && props.refModel === 'service_catalog') {
      additionalUrlParams.serviceCatalogId = data.value.serviceCatalogId
    }

    if (data.value.importFileType !== 'mpp') {
      try {
        const supportData = await getSupportDataApi(getCurrentModuleName.value, additionalUrlParams)
        availableColumns.value = supportData
      } catch (error) {
      } finally {
        processing.value = false
      }
    }
  }

  if (
    currentStep.value === 1 &&
    (props.moduleName === Constants.ASSET || props.moduleName === Constants.CMDB)
  ) {
    data.value.error = null
    const columnMappings = data.value.columnMappings || {}
    const unmappedLabels = (data.value.uniqueIdentifiers || [])
      .filter((key) => !columnMappings[key])
      .map((key) => availableColumns.value.find((c) => c.columnKey === key)?.columnName || key)
    if (unmappedLabels.length) {
      data.value.error = [
        t('import_csv.unique_identifier_not_mapped', { fields: unmappedLabels.join(', ') }),
      ]
      return
    }
  }

  if (props.moduleName === Constants.DAY_OF_YEAR && currentStep.value === 2) {
    const transformedData = transformHolidayData(previewData.value, data.value.year)

    emit('imported', {
      processedCsvData: transformedData,
      headers: previewColumns.value.map((col) => col.name),
    })
    isDrawerOpen.value = false
    return
  }

  if (allowThirdStep.value) {
    form.value.submit()
  } else {
    form.value.submit()
  }
}

// Expose methods and properties for parent component access
defineExpose({
  // Form methods
  submit: () => form.value?.submit(),

  // Drawer methods
  show: () => {
    isDrawerOpen.value = true
  },
  hide: () => {
    isDrawerOpen.value = false
  },
  openDrawer,

  // Component state
  currentStep,
  processing,
  data,
  isDirty,
  isDrawerOpen,

  // Component methods
  handleShow,
  handleHide,
  handleClose,
  moveToNextStep,
  moveToPreviousStep,
  handleFormSubmit,

  // Validation methods
  validateUploadStep,
  validateMappingStep,
  validatePreviewStep,

  // Computed properties
  isCurrentStepValid,
  stepsProcess,
  allowThirdStep,
  stepMap,
  getCurrentModuleName,
  sampleFileLink,

  // Refs
  form,
  drawer,
})
</script>

<style scoped>
.text-color {
  color: var(--text-color);
}
</style>
