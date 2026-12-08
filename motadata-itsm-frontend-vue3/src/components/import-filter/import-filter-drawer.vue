<template>
  <FlotoDrawer
    width="50%"
    :open="open"
    :mask-closable="false"
    :closable="false"
    @hide="emit('hide')"
  >
    <template #trigger>
      <span />
    </template>
    <template #title>
      <div class="flex flex-col">
        {{ t('import') }}
        <MSteps :active="currentStep" class="!my-2">
          <MStep :title="t('upload_type', { type: fileTypeLabel })" />
          <MStep :title="t('import_csv.map_fields')" />
        </MSteps>
      </div>
    </template>
    <div class="mx-2">
      <MAlert v-if="errorMessage" class="mb-4" type="error" banner :closable="false">
        <template #icon>
          <MIcon name="times-circle" class="text-(--page-text-color)!" />
        </template>
        <div id="import-filter-error">{{ errorMessage }}</div>
      </MAlert>
      <div v-if="currentStep === 0" id="import-filter-upload-step">
        <div class="mb-4">
          <div class="text-neutral-light mb-1">{{ t('import_file_type') }}</div>
          <MRadioGroup
            v-model="fileType"
            as-button
            :options="fileTypeOptions"
            @update:model-value="handleFileTypeChange"
          />
        </div>
        <MDivider />
        <h5 class="text-primary mb-1">{{ t('upload_type', { type: fileTypeLabel }) }}</h5>
        <div class="text-neutral-light mb-2">
          {{ t('import_csv.upload_instruction', { type: fileTypeLabel }) }}
        </div>
        <!-- On drop, the upload control silently discards extra files and unsupported types -->
        <div @drop.capture="handleDrop">
          <FlotoAttachment
            :key="fileType"
            :model-value="files"
            local-only
            :show-upload-list="false"
            ignore-preference-validation
            :multiple="false"
            :max-files="1"
            :allowed-extensions="[allowedExtension]"
            :button-text="t('select_type', { type: fileTypeLabel })"
            @update:model-value="handleFilesChange"
          />
        </div>
        <!-- Same file chip as the other import screens; the file stays local, so trash only -->
        <FileList local :file-list="fileItems" @remove="handleFilesChange([])" />
      </div>
      <div v-else id="import-filter-mapping-step">
        <h5 class="text-primary mb-1">{{ t('import_csv.map_fields') }}</h5>
        <div class="text-neutral-light mb-2">
          {{ t('import_filter_mapping_instruction') }}
        </div>
        <MDivider />
        <MRow>
          <MCol :size="4">
            <div class="text-neutral-light mb-1">{{ t('system_field') }}</div>
            <div id="import-filter-field">
              <FlotoDropdownPicker
                v-model="fieldKey"
                as-input
                :placeholder="t('select')"
                :options="fieldOptions"
              />
            </div>
          </MCol>
          <MCol :size="4">
            <div class="text-neutral-light mb-1">{{ t('operator') }}</div>
            <div id="import-filter-operator">
              <FlotoDropdownPicker
                v-model="operator"
                as-input
                :placeholder="t('select')"
                :options="operatorOptions"
              />
            </div>
          </MCol>
          <MCol :size="4">
            <div class="text-neutral-light mb-1">{{ t('file_column') }}</div>
            <div id="import-filter-column">
              <FlotoDropdownPicker
                v-model="columnKey"
                as-input
                searchable
                :placeholder="t('select')"
                :options="headers"
              />
            </div>
          </MCol>
        </MRow>
      </div>
    </div>
    <template #actions="{ hide }">
      <template v-if="currentStep === 0">
        <MButton
          id="import-filter-next"
          class="mx-1 !inline-flex items-center"
          :disabled="!files.length"
          :loading="processing"
          @click="handleNext"
        >
          {{ t('next') }}
          <MIcon :name="`chevron-${isRtl ? 'left' : 'right'}`" class="!mx-1" />
        </MButton>
      </template>
      <template v-else>
        <MButton
          id="import-filter-previous"
          class="mx-1 !inline-flex items-center"
          :disabled="processing"
          @click="handlePrevious"
        >
          <MIcon :name="`chevron-${isRtl ? 'right' : 'left'}`" class="mx-1" />
          {{ t('previous') }}
        </MButton>
        <MButton
          id="import-filter-submit"
          class="mx-1"
          :disabled="!canImport"
          :loading="processing"
          @click="handleImport(hide)"
        >
          {{ t('import') }}
        </MButton>
      </template>
      <MButton
        id="import-filter-cancel"
        variant="default"
        class="mx-1"
        :disabled="processing"
        @click="hide"
      >
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import { readSpreadsheetRows } from '@utils/spreadsheet-reader'
import FileList from '@components/file-list.vue'
import {
  IMPORT_FILTER_MAX_FILE_SIZE_MB,
  IMPORT_FILTER_OPERATORS,
  buildImportFilterQualification,
  collectColumnValues,
  findHeaderRow,
  findMatchingHeader,
  getImportFilterConfig,
  listHeaders,
} from './import-filter-config'

defineOptions({ name: 'ImportFilterDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  type: { type: String, required: true },
  // The applied import's choices, so changing an import starts from what was set
  initialState: { type: Object, default: undefined },
  // Applies the filter; the drawer stays open with Import loading until it resolves
  importFn: { type: Function, required: true },
})

const emit = defineEmits(['hide'])
const { t } = useI18n()
const { isRtl } = useAuthComputed()

const config = computed(() => getImportFilterConfig(props.type))

const currentStep = ref(0)
const fileType = ref('csv')
const files = ref([])
const rows = shallowRef([])
const headerRow = ref(0)
const headers = ref([])
const columnKey = ref(undefined)
const operator = ref(undefined)
const fieldKey = ref(undefined)
const errorMessage = ref(null)
const processing = ref(false)

const fileTypeOptions = computed(() => [
  { text: t('csv'), value: 'csv' },
  { text: t('excel'), value: 'excel' },
])
const fileTypeLabel = computed(() => t(fileType.value))
const fileItems = computed(() =>
  files.value.map((file) => ({ refFileName: file.name, realName: file.name }))
)
const allowedExtension = computed(() => (fileType.value === 'excel' ? 'xlsx' : 'csv'))
const operatorOptions = computed(() =>
  IMPORT_FILTER_OPERATORS.map(({ key, labelKey }) => ({ key, text: t(labelKey) }))
)
const fieldOptions = computed(() =>
  config.value.fields.map(({ key, labelKey }) => ({ key, text: t(labelKey) }))
)
const fieldLabels = computed(() => fieldOptions.value.map(({ text }) => text))
const canImport = computed(() =>
  Boolean(headerOf(columnKey.value) && operator.value && fieldKey.value)
)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      resetState()
    }
  },
  { immediate: true }
)

function resetState() {
  const state = props.initialState || {}
  currentStep.value = 0
  fileType.value = state.fileType || 'csv'
  files.value = state.file ? [state.file] : []
  rows.value = []
  headers.value = []
  columnKey.value = undefined
  operator.value = state.operator ?? operatorOptions.value[0]?.key
  fieldKey.value = state.fieldKey ?? fieldOptions.value[0]?.key
  errorMessage.value = null
}

function handleFileTypeChange() {
  files.value = []
  errorMessage.value = null
}

function handleFilesChange(selected) {
  errorMessage.value = null
  const file = selected[0]
  if (file && file.size > IMPORT_FILTER_MAX_FILE_SIZE_MB * 1024 * 1024) {
    errorMessage.value = t('only_supported_file_size', {
      fileSize: `${IMPORT_FILTER_MAX_FILE_SIZE_MB} MB`,
    })
    files.value = []
    return
  }
  files.value = selected
}

function handleDrop(event) {
  const dropped = Array.from(event.dataTransfer?.files || [])
  let error = null
  if (dropped.length > 1) {
    error = t('import_filter_one_file_only')
  } else if (
    dropped.length &&
    !dropped[0].name.toLowerCase().endsWith(`.${allowedExtension.value}`)
  ) {
    error = t('unsupported_file_type')
  }
  if (error) {
    event.preventDefault()
    event.stopPropagation()
    errorMessage.value = error
  }
}

async function readRows() {
  processing.value = true
  try {
    return await readSpreadsheetRows(files.value[0])
  } catch {
    errorMessage.value = t('import_filter_unreadable_file')
    return null
  } finally {
    processing.value = false
  }
}

async function handleNext() {
  errorMessage.value = null
  const fileRows = await readRows()
  if (!fileRows) {
    return
  }
  // A header row alone leaves nothing to filter by
  if (fileRows.length < 2) {
    errorMessage.value = t('import_filter_empty_file')
    return
  }
  rows.value = fileRows
  headerRow.value = findHeaderRow(fileRows, fieldLabels.value)
  headers.value = listHeaders(fileRows[headerRow.value])
  // Re-selects the applied column while the file still has it, else the first column
  const previousColumn = props.initialState?.columnName
  const previousKey = previousColumn
    ? headers.value[findMatchingHeader(headerTexts(), previousColumn)]?.key
    : undefined
  columnKey.value = previousKey ?? headers.value[0]?.key
  currentStep.value = 1
}

function handlePrevious() {
  errorMessage.value = null
  currentStep.value = 0
}

const headerOf = (key) => headers.value.find((header) => header.key === key)
const headerTexts = () => headers.value.map(({ text }) => text)

async function handleImport(hide) {
  errorMessage.value = null
  processing.value = true
  // Lets the loader paint before reading a large column blocks the page
  await new Promise((resolve) => setTimeout(resolve))
  try {
    const column = headerOf(columnKey.value)
    const values = collectColumnValues(rows.value, {
      headerRow: headerRow.value,
      columnIndex: column.columnIndex,
    })
    if (!values.length) {
      errorMessage.value = t('import_filter_no_values')
      return
    }
    const file = files.value[0]
    await props.importFn({
      fileName: file.name,
      qualifications: [
        buildImportFilterQualification(props.type, {
          fieldKey: fieldKey.value,
          operator: operator.value,
          values,
        }),
      ],
      state: {
        file,
        fileType: fileType.value,
        columnName: column.text,
        operator: operator.value,
        fieldKey: fieldKey.value,
      },
    })
    hide()
  } finally {
    processing.value = false
  }
}
</script>
