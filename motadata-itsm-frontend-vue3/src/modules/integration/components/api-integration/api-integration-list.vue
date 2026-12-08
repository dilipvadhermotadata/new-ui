<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getApiIntegration"
    :delete-fn="deleteApiIntegration"
    :create-fn="createApiIntegration"
    :update-fn="updateApiIntegration"
    :columns="tableColumns"
    :use-padding="false"
  >
    <template v-slot:add-controls="{ create, refreshList }">
      <MRow class="mb-4 mx-2" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @update:model-value="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_module', { module: tc('api_integration') }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', { module: tc('api_integration') })
          : t('add_module', { module: tc('api_integration') })
      }}
    </template>
    <template v-slot:form-items="{ item: integration, resetForm }">
      <ApiIntegrationForm :form-data="integration" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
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
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template v-slot:userId="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer :user-id="item.userId" />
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
            :message="
              t('confirm_delete_item', {
                item: tc('api_integration'),
              })
            "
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
import ApiIntegrationForm from './api-integration-form.vue'
import {
  getApiIntegrationApi,
  deleteApiIntegrationApi,
  updateApiIntegrationApi,
  createApiIntegrationApi,
} from '../../api-integration-api'

defineOptions({ name: 'ApiIntegrationList' })

const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: tc('user'),
    key: 'userId',
  },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('enabled'),
    key: 'enabled',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getApiIntegration(limit, offset) {
  return getApiIntegrationApi({ name: searchTerm.value }, limit, offset)
}

function deleteApiIntegration({ id }) {
  return deleteApiIntegrationApi(id)
}

function updateApiIntegration(data) {
  return updateApiIntegrationApi(data).then((data) => {
    return data
  })
}

function createApiIntegration(data) {
  const requestData = { ...data, disabled: false }
  return createApiIntegrationApi(requestData).then((data) => {
    return data
  })
}
</script>
