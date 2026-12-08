<template>
  <FlotoCrudContainer
    ref="crudContainerRef"
    as-table
    :fetch-fn="getQRCodeLabelTemplates"
    :delete-fn="deleteQRCodeLabelTemplate"
    :create-fn="addQRCodeLabelTemplate"
    :update-fn="updateQRCodeLabelTemplate"
    :columns="tableColumns"
    :default-item="defaultItem"
    form-width="70%"
  >
    <template #add-controls="{ create, refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @update:model-value="refreshList"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_label_templates') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow>
        <MCol>
          <MTab
            v-model:activeKey="currentModule"
            class="-mt-4 email-server-tabs"
            @change="refreshList"
          >
            <MTabPane v-for="tab in availableModuleTabs" :key="tab.value" :tab="tab.name" />
          </MTab>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ t('value_label_templates', { value: t(item.id ? 'edit' : 'add') }) }}
    </template>
    <template #form-items="{ item: qrLabel, resetForm }">
      <QRCodeLabelTemplateForm
        v-if="currentModule"
        ref="formRef"
        :form-data="qrLabel"
        :reset-form="resetForm"
        :module-name="currentModule"
      />
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="handleSubmit(submit)">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #name="{ item, edit }">
      <td class="resource-link">
        <a @click="edit">
          {{ item.name }}
        </a>
      </td>
    </template>
    <template #assetTypeId="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
          <FlotoAssetTypePicker v-model="item.assetTypeId" disabled />
        </div>
      </td>
    </template>
    <template #enable="{ item, update }">
      <td>
        <MSwitch
          id="is-default"
          :disabled="item.default && item.enabled"
          :checked="item.enabled"
          class="mx-1"
          size="small"
          @change="update({ ...item, enabled: $event })"
        />
      </td>
    </template>
    <template #defaultSwitch="{ item, update }">
      <td>
        <MSwitch
          id="is-default"
          :disabled="item.default"
          :checked="item.default"
          class="mx-1"
          size="small"
          @change="update({ ...item, default: $event })"
        />
      </td>
    </template>
    <template #actions="{ item, remove, edit, update, create }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template #trigger>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="handleClone(create, item)"
              >
                <MIcon name="copy" size="lg" />
              </MButton>
            </template>
            {{ t('duplicate') }}
          </MTooltip>
          <MTooltip>
            <template #trigger>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="edit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete || item.default }"
            :message="t('confirm_delete_item', { item: tc('label_template') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'

import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import QRCodeLabelTemplateForm from '../components/qr-code-label-template-form.vue'
import {
  getQRCodeLabelTemplatesApi,
  deleteQRCodeLabelTemplateApi,
  updateQRCodeLabelTemplateApi,
  createQRCodeLabelTemplateApi,
} from '../api/qr-code-label-template.api'

defineOptions({ name: 'QRCodeLabelTemplateList' })

const { t, tc } = useI18n()

const defaultItem = {
  noOfLabelsPerRow: 1,
}

const availableModuleTabs = [
  {
    name: tc('asset_hardware'),
    value: constants.ASSET_HARDWARE,
  },
  {
    name: tc('asset_software'),
    value: constants.ASSET_SOFTWARE,
  },
  { name: tc('asset_non_it'), value: constants.ASSET_NON_IT },
]

const searchTerm = ref('')
const crudContainerRef = ref(null)
const formRef = ref(null)

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: t('asset_type'),
    key: 'assetTypeId',
  },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: t('enable'),
    key: 'enable',
    width: '100px',
  },
  {
    name: t('default'),
    key: 'defaultSwitch',
    width: '100px',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '200px',
  },
]

const currentModule = ref(constants.ASSET_HARDWARE)

function handleSubmit(submitFn) {
  formRef.value.handleSave()
  setTimeout(() => {
    submitFn()
  })
}

function getQRCodeLabelTemplates(limit, offset) {
  return getQRCodeLabelTemplatesApi({ name: searchTerm.value }, currentModule.value, limit, offset)
}

function deleteQRCodeLabelTemplate({ id }) {
  return deleteQRCodeLabelTemplateApi(currentModule.value, id).then((item) => {
    refresh()
    return item
  })
}

function updateQRCodeLabelTemplate(data) {
  return updateQRCodeLabelTemplateApi(currentModule.value, data).then((item) => {
    refresh()
    return item
  })
}

function addQRCodeLabelTemplate(data) {
  const requestData = { ...data, enabled: true }
  return createQRCodeLabelTemplateApi(currentModule.value, requestData)
}

function refresh() {
  crudContainerRef.value.refresh()
}

function handleClone(createFn, item) {
  const cloneItem = { ...item }
  delete cloneItem.id
  delete cloneItem.default
  cloneItem.cloneId = item.id
  cloneItem.name = `${tc('copy_of')} ${item.name}`
  createFn(cloneItem)
}
</script>
