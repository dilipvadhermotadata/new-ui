<template>
  <FlotoDrawerForm
    ref="drawer"
    width="40%"
    :open="isOpen"
    :scrolled-content="false"
    @cancel="onCancel"
    @show="onShow"
    @submit="onExport"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="{ ...slotData, open: handleOpen }">
        <MButton @click="handleOpen">
          {{ t('export') }}
        </MButton>
      </slot>
    </template>

    <template v-slot:header>
      <span>{{ t('export_name', { name: title ? t(title) : t(moduleName, 2) }) }}</span>
    </template>

    <div class="flex flex-col h-full overflow-hidden">
      <FlotoFormItem
        v-if="takeEmails"
        id="emails-picker"
        v-model="data.emails"
        :label="t('email_plural', 2)"
        rules="required|min:1"
      >
        <FlotoTagsPicker v-model="data.emails" type="email" />
      </FlotoFormItem>

      <FlotoFormItem id="export-format-input" :label="t('format', 2)">
        <ExportFormat
          :value="data.exportFormat"
          :options="formatOptions"
          @change="data.exportFormat = $event"
        />
      </FlotoFormItem>

      <MRow v-if="['pdf', 'excel', 'word'].indexOf(data.exportFormat) >= 0" :gutter="0">
        <MCol :span="24">
          <FlotoFormItem id="enabled-switch" :label="`${t('password_protected')}`">
            <MSwitch
              :checked="data.enabled"
              @change="data.enabled = $event"
              size="small"
              class="mr-2"
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="data.enabled" :span="12" style="padding-right: 9px" class="mb-2">
          <PasswordInput
            v-model="data.protectedPassword"
            :validation-label="`${t('attachment_password')}`"
            :rules="{
              required: !attachmentPassword,
            }"
            :label="`${t('attachment_password')}`"
            :placeholder="`${t('attachment_password')}`"
            :enabled-encryption="false"
            class="mb-1"
          >
            <template v-slot:prefix>
              <MIcon name="unlock-alt" />
            </template>
          </PasswordInput>
          <span v-if="attachmentPassword" class="md-text-xs mb-2">
            {{ t('attachment_password_info') }}
          </span>
        </MCol>
      </MRow>

      <div class="flex-1 min-h-0">
        <FlotoContentLoader :loading="loading">
          <FlotoFixedView>
            <MInput
              v-model="query"
              auto-focus
              class="search-box mt-2 mb-4"
              :placeholder="t('search')"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>

            <div
              :class="collapsibleColumnSelection ? 'ml-1' : 'ml-1 mb-2'"
              :style="isRtl ? { paddingRight: '20px', paddingLeft: '20px' } : {}"
            >
              <MCheckbox
                :checked="data.columns.length === availableColumns.length"
                @change="handleSelectAll"
              >
                <strong>
                  {{ t('select_all_field', 2) }}
                </strong>
              </MCheckbox>
            </div>

            <FlotoScrollView ref="scrollViewRef" class="flex-1 min-h-0 mb-4">
              <MRow v-if="!collapsibleColumnSelection" :gutter="0" class="pr-4">
                <MCol :span="24">
                  <ColumnSelectionList
                    :model-value="data.columns"
                    :columns="availableColumns"
                    :query="query"
                    @update:model-value="(value) => (data.columns = value)"
                  />
                </MCol>
              </MRow>
              <MRow v-else class="pr-4" :gutter="0">
                <MCol :span="24">
                  <MCollapse
                    v-if="Object.keys(columnGroups).length"
                    :accordion="false"
                    class="my-4"
                    :default-active-key="Object.keys(columnGroups)[0]"
                  >
                    <MCollapsePanel
                      v-for="(c, group) in columnGroups"
                      :key="group"
                      :header="t(group)"
                    >
                      <ColumnSelectionList
                        :model-value="data.columns"
                        :collapsible-column-selection="collapsibleColumnSelection"
                        class="w-full -my-4"
                        :columns="c"
                        :all-columns="availableColumns"
                        :query="query"
                        @update:model-value="(value) => (data.columns = value)"
                      />
                    </MCollapsePanel>
                  </MCollapse>
                </MCol>
              </MRow>
            </FlotoScrollView>
          </FlotoFixedView>
        </FlotoContentLoader>
      </div>
    </div>

    <template v-slot:actions="{ submit, hide }">
      <div class="flex justify-end gap-2">
        <MButton
          id="export-btn"
          type="primary"
          :loading="processing"
          :aria-label="t('export')"
          @click="submit"
        >
          {{ t('export') }}
        </MButton>
        <MButton id="cancel-btn" :aria-label="t('cancel')" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </div>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import PasswordInput from '@/components/password-input.vue'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@/utils/arr'
import ExportFormat from '@/components/export-format.vue'
import { getExportAvailableColumnsApi } from '@/modules/ticket/ticket-api'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import ColumnSelectionList from '@/modules/reports/components/form-components/column-selection-list.vue'

defineOptions({
  name: 'ExportDrawer',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  createFn: { type: Function, required: true },
  supportedDataFn: { type: Function, default: undefined },
  takeEmails: { type: Boolean, default: false },
  allowPdf: { type: Boolean, default: false },
  defaultSelectedColumns: { type: Array, default: () => [] },
  collapsibleColumnSelection: { type: Boolean, default: false },
  additionalParams: { type: Object, default: () => ({}) },
  title: { type: String, default: '' },
  open: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:open'])

// Composables
const { t } = useI18n()
const { isRtl } = useAuthComputed()
const { attachmentPassword } = usePreferenceComputed()
const { errorNotification } = useNotifications()

// Reactive data
const isOpen = ref(false)
const availableColumns = ref([])
const loading = ref(false)
const query = ref('')
const processing = ref(false)
const scrollViewRef = ref(null)
const data = ref({
  exportFormat: 'csv',
  columns: [],
  enabled: false,
  protectedPassword: '',
  emails: [],
})

// Computed
const options = computed(() => [
  { text: t('csv'), value: 'csv' },
  { text: t('excel'), value: 'excel' },
])

const formatOptions = computed(() => {
  return [...options.value, ...(props.allowPdf ? [{ text: t('pdf'), value: 'pdf' }] : [])]
})

const columnGroups = computed(() => {
  if (props.collapsibleColumnSelection) {
    let col = availableColumns.value
    if (query.value) {
      col = searchList(availableColumns.value, query.value, 'text')
    }
    return GroupBy(col, 'groupName')
  }
  return {}
})

// Methods
const handleOpen = () => {
  isOpen.value = true
}

const handleSelectAll = (event) => {
  if (event === true) {
    const availableColumnsList = availableColumns.value
    const selected = availableColumnsList
      .map((a) => a.key)
      .filter((c) => {
        const keys = c.split('.')
        const key = keys[keys.length - 1]
        return key
      })
    data.value = { ...data.value, columns: selected }
  } else {
    data.value = { ...data.value, columns: [] }
  }
}

const getSupportData = async () => {
  loading.value = true
  try {
    let fetchFn = getExportAvailableColumnsApi
    if (props.supportedDataFn) {
      fetchFn = props.supportedDataFn
    }
    const response = await fetchFn(props.moduleName, props.additionalParams)
    if (response && Array.isArray(response.exportColumns)) {
      availableColumns.value = response.exportColumns
      getDefaultSelection(props.defaultSelectedColumns)
    } else {
      availableColumns.value = []
    }
  } catch (error) {
    console.error('Failed to fetch export data:', error)
    availableColumns.value = []
  } finally {
    loading.value = false
  }
}

const onShow = () => {
  getSupportData()
}

// Watch for open prop changes
watch(
  () => props.open,
  (newValue) => {
    isOpen.value = newValue
    if (newValue) {
      getSupportData()
    }
  },
  { immediate: true }
)

// Watch for internal isOpen changes
watch(
  () => isOpen.value,
  (newValue) => {
    emit('update:open', newValue)
    if (newValue) {
      getSupportData()
    }
  }
)

// Watch for query changes to reset scroll position
watch(
  () => query.value,
  () => {
    if (scrollViewRef.value) {
      const el = scrollViewRef.value.$el || scrollViewRef.value
      if (el) {
        el.scrollTop = 0
      }
    }
  }
)

const onCancel = () => {
  data.value = {
    exportFormat: 'csv',
    columns: [],
    enabled: false,
    protectedPassword: '',
    emails: [],
  }
  query.value = ''
  isOpen.value = false
  emit('update:open', false)
}

const onExport = async () => {
  if (!data.value.columns.length) {
    errorNotification({
      message: t('error'),
      description: t('expoert_data_validation_message'),
    })
    return
  }
  processing.value = true
  try {
    await props.createFn(data.value)
    onCancel()
  } catch (error) {
    console.error('Export failed:', error)
  } finally {
    processing.value = false
  }
}

const getDefaultSelection = (columns) => {
  const availableColumnsList = availableColumns.value
  const selected = availableColumnsList
    .map((a) => a.key)
    .filter((c) => {
      const keys = c.split('.')
      const key = keys[keys.length - 1]
      return columns.indexOf(key) >= 0
    })
  data.value = { ...data.value, columns: selected }
}
</script>
