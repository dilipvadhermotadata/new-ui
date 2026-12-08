<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :fetch-fn="getAppConfirugarions"
    :delete-fn="deleteAppConfirugarions"
    :columns="tableColumns"
    form-width="75%"
    :use-padding="false"
  >
    <template v-slot:add-controls>
      <MRow class="mb-4 mx-2" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <FlotoAttachment
            :max-files="1"
            upload-api="/api/app-configuration/upload"
            :show-upload-list="false"
            class="mr-2"
            ignore-preference-validation
            :allowed-max-files="1"
            :allowed-extensions="['ma']"
            @upload-start="uploading = true"
            @upload-end="uploading = false"
            @upload-done="uploading = false"
            @change="uploadDoneSuccess"
            @upload-error="uploadDoneError"
          >
            <MButton :loading="uploading" variant="neutral" class="!flex items-center">
              <MIcon v-if="!uploading" class="mx-1" name="upload" />
              {{ tc('upload_app') }}
            </MButton>
          </FlotoAttachment>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ item.name }}
    </template>
    <template v-slot:form-items="{ item: appConfig, resetForm }">
      <AppConfigurationForm :form-data="appConfig" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('done') }}
      </MButton>
    </template>
    <template v-slot:name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ item.name }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button cursor-pointer" @click="edit">
                <MIcon name="cog" size="lg" />
              </MButton>
            </template>
            {{ t('manage') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('app') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'AppConfigurationList' })

import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getAppConfigurationSearchByQualApi,
  deleteAppConfigurationApi,
} from '../../app-configuration-api'
import AppConfigurationForm from './app-configuration-form.vue'
import { errorToast, successToast } from '@motadata/ui'

const { t, tc } = useI18n()

const listRef = ref(null)
const uploading = ref(false)

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getAppConfirugarions(limit, offset) {
  return getAppConfigurationSearchByQualApi({}, limit, offset)
}

function deleteAppConfirugarions(item) {
  return deleteAppConfigurationApi(item.id)
}

function uploadDoneError(errorMessage) {
  errorToast(errorMessage)
}

function uploadDoneSuccess() {
  successToast(t('file_uploaded', { fileName: tc('app') }))
  refresh()
}

function refresh() {
  listRef.value?.refresh()
}
</script>
