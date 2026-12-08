<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :fetch-fn="getPluginList"
    :delete-fn="deletePluginRegister"
    :columns="tableColumns"
    :use-padding="false"
    @form-hide="testProcessing = false"
  >
    <template v-slot:add-controls>
      <MRow class="mb-4 mx-2" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <FlotoAttachment
            :max-files="1"
            upload-api="/api/analytics/pluginreports/upload"
            :show-upload-list="false"
            class="mr-2"
            ignore-preference-validation
            :allowed-max-files="1"
            @upload-start="uploading = true"
            @upload-end="uploading = false"
            @upload-done="uploading = false"
            @change="uploadDoneSuccess"
            @upload-error="uploadDoneError"
          >
            <MButton :loading="uploading" variant="neutral" class="!flex items-center">
              <MIcon v-if="!uploading" class="mx-1" name="upload" />
              {{ tc('upload_plugin') }}
            </MButton>
          </FlotoAttachment>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:actions="{ item, remove }">
      <td class="text-ellipsis">
        <FlotoDeleteBtn
          only-icon
          size="lg"
          :message="t('confirm_delete_item', { item: tc('plugin') })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'ReportPluginList' })

import { ref, useTemplateRef } from 'vue'
import { errorToast, successToast } from '@motadata/ui'
import { useI18n } from '@/composables/useI18n'
import { getReportPluginListApi, deleteReportPluginApi } from '../../report-plugin-api'

const { t, tc } = useI18n()

const listRef = useTemplateRef('listRef')
const uploading = ref(false)
const testProcessing = ref(false)

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getPluginList(limit, offset) {
  return getReportPluginListApi(limit, offset)
}

function deletePluginRegister({ name }) {
  return deleteReportPluginApi(name)
}

function uploadDoneError(errorMessage) {
  errorToast(errorMessage)
}

function uploadDoneSuccess() {
  successToast(t('file_uploaded', { fileName: tc('plugin') }))
  refresh()
}

function refresh() {
  listRef.value?.refresh()
}
</script>
