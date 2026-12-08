<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getResponseTemplates"
      :delete-fn="deleteResponseTemplate"
      :create-fn="addResponseTemplate"
      :update-fn="updateResponseTemplate"
      :columns="tableColumns"
      class="px-4"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton variant="primary" @click="create">
              {{ t('create_response_template') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_response_template', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template v-slot:form-items="{ item: template }">
        <ResponseTemplateForm :template-data="template" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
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
      <template v-slot:createdBy="{ item }">
        <td class="text-ellipsis">
          <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
          <small class="text-neutral pl-8">
            {{ datetime(item.createdAt, undefined, true) }}
          </small>
        </td>
      </template>
      <template v-slot:updatedBy="{ item }">
        <td class="text-ellipsis">
          <FlotoTechnicianPicker :model-value="item.updatedBy" disabled />
          <small class="text-neutral pl-8">
            {{ datetime(item.updatedAt, undefined, true) }}
          </small>
        </td>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td class="text-ellipsis">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, enabled: $event })"
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <div class="flex items-center">
            <MTooltip :class="{ invisible: !item.canEdit }">
              <template v-slot:trigger>
                <MButton variant="transparent" class="small-icon-button" @click="edit">
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('response_template') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import ResponseTemplateForm from '../components/response-template-form.vue'
import {
  getResponseTemplatesApi,
  deleteResponseTemplateApi,
  updateResponseTemplateApi,
  createResponseTemplateApi,
} from '../response-template-api'

defineOptions({ name: 'ResponseTemplateList' })

const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('created_by')}`, key: 'createdBy' },
  { name: `${t('updated_by')}`, key: 'updatedBy' },
  { name: `${t('enabled')}`, key: 'enabled', width: '100px' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '120px' },
]

function getResponseTemplates(limit, offset) {
  return getResponseTemplatesApi({ name: searchTerm.value }, limit, offset)
}

function deleteResponseTemplate({ id }) {
  return deleteResponseTemplateApi(id)
}

function updateResponseTemplate(data) {
  return updateResponseTemplateApi(data)
}

function addResponseTemplate(data) {
  const requestData = { ...data, enabled: true }
  return createResponseTemplateApi(requestData)
}
</script>
