<template>
  <MRow :gutter="0">
    <MCol class="mx-2">
      <MRow>
        <MCol>
          <div class="text-neutral-light">
            {{ `${t('import_file_type')}` }}
          </div>
          <FlotoFormItem :validation-label="t('import_file_type')">
            <MRadioGroup
              v-model="currentImportFileType"
              as-button
              :options="currentImportFileTypeOptions"
              @update:model-value="resetFormData"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol v-if="moduleName === Constants.ASSET" :size="6">
          <div class="text-neutral-light">
            {{ t('asset_type') }}
          </div>
          <FlotoFormItem
            id="asset-type"
            :validation-label="`${t('asset_type')}`"
            v-model="currentAssetCiType"
          >
            <FlotoAssetTypePicker
              :key="assetTypePickerKey"
              v-model="currentAssetCiType"
              :system-name="getAssetTypeSystemName[subModuleName]"
              :available-asset-type="availableAssetType"
              mandatory
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.CMDB" :size="6">
          <div class="text-neutral-light">
            {{ t('ci_type') }}
          </div>
          <FlotoFormItem id="ci-type" :validation-label="`${t('ci_type')}`">
            <FlotoCITypePicker v-model="currentAssetCiType" mandatory as-input />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.ASSET || moduleName === Constants.CMDB" :size="6">
          <div class="text-neutral-light field-lable-required">
            {{ t('unique_identifier') }}
          </div>
          <FlotoFormItem
            id="unique-identifier"
            v-model="currentUniqueIdentifiers"
            rules="required"
            :validation-label="`${t('unique_identifier')}`"
          >
            <FlotoDropdownPicker
              v-model="currentUniqueIdentifiers"
              multiple
              searchable
              as-input
              :disabled="!currentAssetCiType"
              :options="uniqueIdentifierOptions"
            />
          </FlotoFormItem>
          <div class="text-neutral-light">
            {{
              t('import_csv.unique_identifier_count', {
                count: currentUniqueIdentifiers.length,
                max: MAX_UNIQUE_IDENTIFIERS,
              })
            }}
          </div>
          <div v-if="isMaxUniqueIdentifiersReached" class="text-secondary-orange">
            {{ t('import_csv.unique_identifier_max_reached') }}
          </div>
          <FlotoConfirmModal
            v-model="isAssetTypeChangeConfirmVisible"
            no-icon-shadow
            @confirm="confirmAssetTypeChange"
            @hide="revertAssetTypeChange"
          >
            <template #icon>
              <MIcon name="exclamation-circle" class="w-full text-secondary-orange" size="3x" />
            </template>
            <template #message>
              {{ t('import_csv.unique_identifier_reset_confirm') }}
            </template>
          </FlotoConfirmModal>
        </MCol>
        <MCol v-if="moduleName === Constants.CREDENTIAL" :size="6">
          <div class="text-neutral-light">
            {{ t('credential_type') }}
          </div>
          <FlotoFormItem id="credential-type" :validation-label="`${t('credential_type')}`">
            <FlotoDropdownPicker
              v-model="currentCredentialType"
              searchable
              :allow-clear="false"
              as-input
              :options="credentialTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.SERVICE_CATALOG" :size="6">
          <div class="text-neutral-light field-lable-required">
            {{ t('service_catalog') }}
          </div>
          <FlotoFormItem
            v-model="selectedServiceCatalog"
            id="service-catalog"
            rules="required"
            :validation-label="`${t('service_catalog')}`"
          >
            <ServiceCatalogPicker
              v-model="selectedServiceCatalog"
              as-input
              status="published"
              :label="t('service_catalog')"
              @click="handleServiceCatalogClick"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.IP_NETWORK" :size="6">
          <div class="text-neutral-light">
            {{ t('ip_range_type') }}
          </div>
          <FlotoFormItem id="ip-range-type" :validation-label="`${t('ip_range_type')}`">
            <FlotoDropdownPicker
              v-model="currentIpRangeType"
              searchable
              :allow-clear="false"
              as-input
              :options="ipRangeTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.CLOUD_NETWORK" :size="6">
          <div class="text-neutral-light">
            {{ t('cloud_type') }}
          </div>
          <FlotoFormItem id="cloud-type" :validation-label="`${t('cloud_type')}`">
            <FlotoDropdownPicker
              v-model="currentCloudType"
              searchable
              :allow-clear="false"
              as-input
              :options="cloudTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.PRIVATE_CLOUD_NETWORK" :size="6">
          <div class="text-neutral-light">
            {{ t('private_cloud_type') }}
          </div>
          <FlotoFormItem id="private-cloud-type" :validation-label="`${t('private_cloud_type')}`">
            <FlotoDropdownPicker
              v-model="currentPrivateCloudType"
              :disabled="Boolean(currentPrivateCloudType)"
              searchable
              :allow-clear="false"
              as-input
              :options="privateCloudTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.SNMP_PROPERTY" :size="6">
          <div class="text-neutral-light">
            {{ t('snmp_field_type') }}
          </div>
          <FlotoFormItem id="snmp-field-type" :validation-label="`${t('snmp_field_type')}`">
            <FlotoDropdownPicker
              v-model="currentSnmpFieldType"
              searchable
              :allow-clear="false"
              as-input
              :options="snmpFieldTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol
          v-if="
            [
              Constants.DEPARTMENT,
              Constants.LOCATION,
              Constants.MANUFACTURER,
              Constants.PRODUCTVENDOR,
              Constants.CATEGORY,
              Constants.DEPENDENT_VALUE,
              Constants.SINGLE_COLUMN,
              Constants.CREDENTIAL,
              Constants.IP_NETWORK,
              Constants.CLOUD_NETWORK,
              Constants.PRIVATE_CLOUD_NETWORK,
              Constants.SNMP_PROPERTY_DEVICE,
              Constants.SNMP_PROPERTY,
              Constants.DAY_OF_YEAR,
            ].indexOf(moduleName) === -1 && importFileType !== 'mpp'
          "
          :size="6"
        >
          <div class="text-neutral-light">
            {{ t('date_format') }}
          </div>
          <FlotoFormItem id="date-format" :validation-label="t('date_format')">
            <FlotoDropdownPicker
              v-model="currentDateFormat"
              searchable
              :allow-clear="false"
              as-input
              :options="dateTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="moduleName === Constants.DAY_OF_YEAR" :size="6">
          <div class="text-neutral-light">
            {{ t('years') }}
          </div>
          <FlotoFormItem id="year" :validation-label="`${t('years')}`">
            <FlotoDropdownPicker
              v-model="currentYear"
              searchable
              :allow-clear="false"
              as-input
              :options="yearOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MDivider
        v-if="
          [
            Constants.DEPARTMENT,
            Constants.LOCATION,
            Constants.MANUFACTURER,
            Constants.PRODUCTVENDOR,
            Constants.CATEGORY,
            Constants.DEPENDENT_VALUE,
            Constants.SINGLE_COLUMN,
            Constants.SNMP_PROPERTY_DEVICE,
          ].indexOf(moduleName) === -1 && importFileType !== 'mpp'
        "
      />
      <h5 class="text-primary">{{ t('upload_type', { type: t(importFileType) }) }}</h5>
      <div class="text-neutral-light">
        {{
          importFileType === 'mpp'
            ? t('import_csv.upload_instruction_mpp')
            : t('import_csv.upload_instruction', {
                type: t(importFileType),
              })
        }}
      </div>
      <div v-if="sampleFileLink && importFileType !== 'mpp'" class="my-2 text-neutral-light">
        <a
          :style="{
            pointerEvents: isLinkDisabled ? 'none' : 'auto',
          }"
          :class="{
            'text-neutral-light': isLinkDisabled,
          }"
          @click="handleDownloadSampleFile"
        >
          {{ t('import_csv.click_here') }}
        </a>
        {{
          t('import_csv.sample_file', {
            type: t(importFileType),
          })
        }}
      </div>
      <div
        v-if="
          (moduleName === Constants.DEPENDENT_VALUE || moduleName === Constants.SINGLE_COLUMN) &&
          fieldType !== 'ip_address'
        "
        class="mb-2 text-neutral-light"
      >
        {{
          t('import_csv.character_validation_csv_import', {
            noOfCharacters: moduleName === Constants.SINGLE_COLUMN ? 255 : 100,
          })
        }}
      </div>
      <div class="flex justify-start">
        <FlotoFormItem
          class="flex-1 !mb-0"
          :validation-label="`${t(importFileType)}`"
          rules="required"
          v-model="file"
        >
          <FlotoAttachment
            :key="importFileType"
            v-model="file"
            :max-files="1"
            :upload-api="`/api/internal/upload/file?event=data_import&model=${moduleName}`"
            :allowed-extensions="importFileType === 'excel' ? ['xlsx'] : [importFileType]"
            ignore-preference-validation
            :button-text="`${t('select_type', { type: t(importFileType) })}`"
            @file-list-updated="handleFileListUpdated"
          >
            <template v-slot:after-button>
              <div v-if="uploadHint" class="mt-2.5 flex items-center text-secondary-orange">
                <MIcon name="exclamation-triangle" size="sm" class="mr-1.5" />
                <span>{{ uploadHint }}</span>
              </div>
            </template>
          </FlotoAttachment>
        </FlotoFormItem>
      </div>
      <div
        v-if="importWarning && file.length"
        class="mt-2.5 flex items-start rounded border border-solid border-secondary-red/30 bg-secondary-red/10 px-3 py-2 text-secondary-red"
      >
        <MIcon name="exclamation-circle" class="mr-2 mt-0.5 text-secondary-red" />
        <span>{{ importWarning }}</span>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import moment from 'moment'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import { attachmentDownloadApi } from '@/data/attachment'
import { getSupportDataApi, MAX_UNIQUE_IDENTIFIERS } from './import-csv-api'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { useAssetTypeMethods } from '@state/asset-type'
import { useCiTypeMethods } from '@state/ci-type'

defineOptions({
  name: 'UploadStep',
})

// Props
const props = defineProps({
  modelValue: { type: Object, default: null },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  sampleFileLink: { type: String, default: undefined },
  dateFormat: { type: String, default: 'dd-MM-yyyy HH:mm' },
  year: { type: Number, default: undefined },
  credentialType: { type: String, default: undefined },
  ipRangeType: { type: String, default: undefined },
  cloudType: { type: String, default: undefined },
  privateCloudType: { type: String, default: undefined },
  snmpFieldType: { type: String, default: undefined },
  assetCiType: { type: [String, Number], default: undefined },
  uniqueIdentifiers: { type: Array, default: () => [] },
  serviceCatalogId: { type: [String, Number], default: undefined },
  fieldType: { type: String, default: undefined },
  importFileType: { type: String, default: 'csv' },
  uploadHint: { type: String, default: undefined },
  importWarning: { type: String, default: undefined },
})

// Emits
const emit = defineEmits([
  'update:modelValue',
  'update:dateFormat',
  'update:year',
  'update:credentialType',
  'update:ipRangeType',
  'update:cloudType',
  'update:privateCloudType',
  'update:snmpFieldType',
  'update:assetCiType',
  'update:uniqueIdentifiers',
  'update:serviceCatalogId',
  'update:importFileType',
  'change',
  'file-uploaded',
])

// Composables
const { t } = useI18n()
const assetTypeMethods = useAssetTypeMethods()
const ciTypeMethods = useCiTypeMethods()
// Constants
const extension = {
  excel: 'xlsx',
  csv: 'csv',
  mpp: 'mpp',
}

const dateTypeOptions = [
  { text: 'dd-MM-yyyy HH:mm', key: 'dd-MM-yyyy HH:mm' },
  { text: 'yyyy-MM-dd HH:mm', key: 'yyyy-MM-dd HH:mm' },
  { text: 'MM-dd-yyyy HH:mm', key: 'MM-dd-yyyy HH:mm' },
  { text: 'dd/MM/yyyy HH:mm', key: 'dd/MM/yyyy HH:mm' },
  { text: 'MM/dd/yyyy HH:mm', key: 'MM/dd/yyyy HH:mm' },
  { text: 'yyyy/MM/dd HH:mm', key: 'yyyy/MM/dd HH:mm' },
]

const credentialTypeOptions = [
  { text: t('wmi'), key: 'wmi' },
  { text: t('ssh'), key: 'ssh' },
  { text: t('snmp'), key: 'snmp' },
  { text: t('snmp_v3'), key: 'snmp_v3' },
  { text: t('vmware'), key: 'vmware' },
  { text: t('aws'), key: 'aws' },
  { text: t('azure'), key: 'azure' },
  { text: t('nutanix'), key: 'nutanix' },
]

const ipRangeTypeOptions = [
  { text: t('entire_network'), key: 'entire_network' },
  { text: t('specific_ip_range'), key: 'specific_range' },
  { text: t('specific_set_of_ips'), key: 'comma_separated_ips' },
]

const cloudTypeOptions = [
  { text: t('aws'), key: 'aws' },
  { text: t('azure'), key: 'azure' },
]

const privateCloudTypeOptions = [{ text: t('nutanix'), key: 'nutanix' }]

const snmpFieldTypeOptions = [
  { text: t('scalar'), key: 'scalar' },
  { text: t('tabular'), key: 'tabular' },
]

const yearOptions = Array.from({ length: 11 }, (_, i) => {
  const year = moment().year() + i
  return { text: year, key: year }
})

// Computed properties with getters/setters (matching Vue 2 pattern)
// This ensures the component always reflects the parent's prop values
const currentImportFileType = computed({
  get: () => props.importFileType,
  set: (value) => emit('update:importFileType', value),
})

const currentDateFormat = computed({
  get: () => props.dateFormat,
  set: (value) => emit('update:dateFormat', value),
})

const currentYear = computed({
  get: () => props.year || moment().year(),
  set: (value) => emit('update:year', value),
})

const currentCredentialType = computed({
  get: () => props.credentialType,
  set: (value) => emit('update:credentialType', value),
})

const currentIpRangeType = computed({
  get: () => props.ipRangeType,
  set: (value) => emit('update:ipRangeType', value),
})

const currentCloudType = computed({
  get: () => props.cloudType,
  set: (value) => emit('update:cloudType', value),
})

const currentPrivateCloudType = computed({
  get: () => props.privateCloudType,
  set: (value) => emit('update:privateCloudType', value),
})

const currentSnmpFieldType = computed({
  get: () => props.snmpFieldType,
  set: (value) => emit('update:snmpFieldType', value),
})

const currentUniqueIdentifiers = computed({
  get: () => props.uniqueIdentifiers,
  set: (value) => emit('update:uniqueIdentifiers', value),
})

const pendingAssetCiType = ref(null)
const isAssetTypeChangeConfirmVisible = ref(false)
const assetTypePickerKey = ref(0)
const eligibleUniqueIdentifiers = ref([])

// Identifiers are specific to an asset type, so switching type after choosing needs confirmation.
const currentAssetCiType = computed({
  get: () => props.assetCiType,
  set: (value) => {
    if (
      (props.moduleName === Constants.ASSET || props.moduleName === Constants.CMDB) &&
      props.assetCiType &&
      value !== props.assetCiType &&
      currentUniqueIdentifiers.value.length
    ) {
      pendingAssetCiType.value = value
      isAssetTypeChangeConfirmVisible.value = true
      return
    }
    emit('update:assetCiType', value)
  },
})

const selectedServiceCatalog = computed({
  get: () => props.serviceCatalogId,
  set: (value) => emit('update:serviceCatalogId', value),
})

// Computed
const currentImportFileTypeOptions = computed(() => [
  {
    text: t('csv'),
    value: 'csv',
  },
  {
    text: t('excel'),
    value: 'excel',
  },
  ...(props.moduleName === Constants.PROJECT
    ? [
        {
          text: t('mpp'),
          value: 'mpp',
        },
      ]
    : []),
])

const isMaxUniqueIdentifiersReached = computed(
  () => currentUniqueIdentifiers.value.length >= MAX_UNIQUE_IDENTIFIERS
)

const uniqueIdentifierOptions = computed(() =>
  eligibleUniqueIdentifiers.value.map((option) => ({
    ...option,
    disabled:
      isMaxUniqueIdentifiersReached.value && !currentUniqueIdentifiers.value.includes(option.key),
  }))
)

const availableAssetType = computed(() => [
  getAssetTypeSystemName.hardware,
  getAssetTypeSystemName.software,
  getAssetTypeSystemName.non_it_asset,
])

const file = computed({
  get() {
    if (props.modelValue) {
      return [props.modelValue]
    }
    return []
  },
  set(file) {
    // Handle cases where file might be undefined, null, or not an array
    if (!file || !Array.isArray(file) || file.length === 0) {
      emit('update:modelValue', null)
    } else {
      emit('update:modelValue', file[0])
    }
  },
})

const isLinkDisabled = computed(() => {
  return props.moduleName === Constants.SERVICE_CATALOG && !selectedServiceCatalog.value
})

// Methods
const resetFormData = () => {
  file.value = []
}

const handleDownloadSampleFile = () => {
  attachmentDownloadApi(
    props.sampleFileLink,
    `${t(props.moduleName)}_${moment().format('D-M-YYYY_H-m-s_a')}.${
      extension[props.importFileType]
    }`
  )
}

const handleServiceCatalogClick = () => {}

// Hands the raw File up so the caller can inspect contents before the wizard runs.
const handleFileListUpdated = (fileList) => {
  const uploaded = fileList.find((f) => f.status === 'done' && f.originFileObj)
  if (uploaded) emit('file-uploaded', uploaded.originFileObj)
}

const loadUniqueIdentifierOptions = async () => {
  const assetCiType = props.assetCiType
  if (
    (props.moduleName !== Constants.ASSET && props.moduleName !== Constants.CMDB) ||
    !assetCiType
  ) {
    eligibleUniqueIdentifiers.value = []
    return
  }
  try {
    const columns = await getSupportDataApi(props.moduleName, { assetCiType })
    if (assetCiType !== props.assetCiType) {
      return
    }
    eligibleUniqueIdentifiers.value = columns
      .filter((column) => column.uniqueIdentifierSupported)
      .map((column) => ({
        key: column.columnKey,
        text:
          column.groupName && column.groupName !== props.subModuleName
            ? `${t(column.groupName)} - ${column.columnName}`
            : column.columnName,
        isDefault: column.defaultUniqueIdentifier,
      }))
    const defaultOption = eligibleUniqueIdentifiers.value.find((option) => option.isDefault)
    if (!currentUniqueIdentifiers.value.length && defaultOption) {
      currentUniqueIdentifiers.value = [defaultOption.key]
    }
  } catch (e) {
    eligibleUniqueIdentifiers.value = []
  }
}

const confirmAssetTypeChange = () => {
  const newAssetCiType = pendingAssetCiType.value
  pendingAssetCiType.value = null
  emit('update:uniqueIdentifiers', [])
  emit('update:assetCiType', newAssetCiType)
}

// Fires for Yes as well; only a still-pending change means the user declined.
const revertAssetTypeChange = () => {
  if (pendingAssetCiType.value === null) {
    return
  }
  pendingAssetCiType.value = null
  assetTypePickerKey.value += 1
}

// Lifecycle
// The asset-type/ci-type stores are normally warmed by the Asset/CMDB module's own
// init flow, but this wizard has its own top-level route (/csv-batch/:moduleName)
// that a user can land on directly (e.g. a page refresh), bypassing that init and
// leaving the picker's options empty. Both init calls are no-ops if their store is
// already populated.
onMounted(() => {
  if (props.moduleName === Constants.ASSET) {
    assetTypeMethods.initAssetTypes()
  } else if (props.moduleName === Constants.CMDB) {
    ciTypeMethods.initCiTypes()
  }
})

// Watchers - Watch for changes to emit 'change' event
// The update:* events are already emitted by the computed setters
watch(currentDateFormat, () => emit('change'))
watch(currentYear, () => emit('change'))
watch(currentCredentialType, () => emit('change'))
watch(currentIpRangeType, () => emit('change'))
watch(currentCloudType, () => emit('change'))
watch(currentPrivateCloudType, () => emit('change'))
watch(currentSnmpFieldType, () => emit('change'))
watch(currentAssetCiType, () => emit('change'))
watch(currentUniqueIdentifiers, () => emit('change'))
watch(() => props.assetCiType, loadUniqueIdentifierOptions, { immediate: true })
watch(selectedServiceCatalog, () => emit('change'))
watch(currentImportFileType, () => emit('change'))
</script>
