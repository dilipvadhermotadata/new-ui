<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getPluginRegisters"
    :delete-fn="deletePluginRegister"
    :create-fn="addPluginRegister"
    :update-fn="updatePluginRegister"
    :columns="tableColumns"
    :default-item="defaultPluginRegister"
    :use-padding="false"
    @form-hide="testProcessing = false"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="!flex justify-end">
          <FlotoAttachment
            :max-files="1"
            upload-api="/api/plugin/upload/file"
            :show-upload-list="false"
            ignore-preference-validation
            :allowed-max-files="1"
            class="mr-2"
            @upload-start="uploading = true"
            @upload-end="uploading = false"
            @upload-done="uploading = false"
            @change="uploadDoneSuccess"
            @upload-error="uploadDoneError"
          >
            <MButton class="mx-2 !flex items-center" :loading="uploading" variant="neutral">
              <MIcon v-if="!uploading" class="mx-1" name="upload" />
              {{ tc('upload_plugin') }}
            </MButton>
          </FlotoAttachment>
          <MButton variant="primary" @click="create">
            {{ __tc('register_plugin') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header>
      {{ __tc('register_plugin') }}
    </template>
    <template v-slot:form-items="{ item: plugin, resetForm }">
      <PluginRegisterForm :form-data="plugin" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing, validate }">
      <MButton
        v-if="item.id && item.identifier"
        id="test-configuration-btn"
        variant="primary"
        :loading="testProcessing"
        @click="() => validate().then((response) => response && testConnection(item))"
      >
        {{ __t('test_configuration') }}
      </MButton>
      <MButton id="add-update-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ item.name }}
        </FlotoAnchorLink>
      </td>
    </template>
    <!-- <template v-slot:type="{ item }">
        <td align="text-ellipsis">
          {{ __tc(item.type) }}
        </td>
      </template> -->
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button cursor-pointer" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('plugin') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'PluginRegisterList' })

import { ref } from 'vue'
import { errorToast, successToast } from '@motadata/ui'
import { useI18n } from '@/composables/useI18n'
import PluginRegisterForm from '../components/plugin-register-form.vue'
import {
  getPluginRegistersApi,
  deletePluginRegisterApi,
  updatePluginRegisterApi,
  createPluginRegisterApi,
  testPluginConfigurationApi,
} from '../plugin-server-api'

const { t, tc, __t, __tc } = useI18n()

const uploading = ref(false)
const testProcessing = ref(false)

const defaultPluginRegister = {
  type: 'workflow_plugin',
  configuration: [],
}

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: t('identifier'),
    key: 'identifier',
  },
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

function getPluginRegisters(limit, offset) {
  return getPluginRegistersApi({}, limit, offset)
}

function deletePluginRegister({ id }) {
  return deletePluginRegisterApi(id)
}

function updatePluginRegister(data) {
  return updatePluginRegisterApi(data)
}

function addPluginRegister(data) {
  const requestData = { ...data, enabled: true }
  return createPluginRegisterApi(requestData)
}

function testConnection(item) {
  testProcessing.value = true
  return testPluginConfigurationApi(item.identifier).finally(() => (testProcessing.value = false))
}

function uploadDoneError(errorMessage) {
  errorToast(errorMessage)
}

function uploadDoneSuccess() {
  successToast(t('file_uploaded', { fileName: tc('plugin') }))
}
</script>
