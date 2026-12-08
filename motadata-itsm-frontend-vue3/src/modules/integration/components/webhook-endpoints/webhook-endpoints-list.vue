<template>
  <FlotoCrudContainer
    ref="webhookEndpointsListRef"
    as-table
    :default-item="defaultData"
    :fetch-fn="getWebhookEndpoints"
    :delete-fn="deleteWebhookEndpoint"
    :create-fn="addWebhookEndpoint"
    :update-fn="updateWebhookEndpoint"
    form-width="55%"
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
            @enterKey="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_module', { module: tc('webhook_endpoint') }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', { module: tc('webhook_endpoint') })
          : t('add_module', { module: tc('webhook_endpoint') })
      }}
    </template>
    <template v-slot:form-items="{ item: WebhookEndpoint }">
      <WebhookEndpointForm :form-data="WebhookEndpoint" />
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
    <template v-slot:enabled="{ item, update }">
      <td>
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
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('webhook_endpoint') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'WebhookEndpointsList' })

import { ref, useTemplateRef } from 'vue'
import { useI18n } from '@/composables/useI18n'
import WebhookEndpointForm from './webhook-endpoint-form.vue'
import {
  searchWebhookEndpointApi,
  deleteWebhookEndpointApi,
  updateWebhookEndpointApi,
  createWebhookEndpointApi,
} from '../../webhook-endpointa-api'

const { t, tc } = useI18n()

const webhookEndpointsListRef = useTemplateRef('webhookEndpointsListRef')
const searchTerm = ref('')

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: tc('description'), key: 'description' },
  { name: t('enabled'), key: 'enabled' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

const defaultData = {
  enabled: true,
}

function refresh() {
  webhookEndpointsListRef.value?.refresh()
}

function getWebhookEndpoints(limit, offset) {
  return searchWebhookEndpointApi({ name: searchTerm.value }, limit, offset)
}

function deleteWebhookEndpoint({ id }) {
  return deleteWebhookEndpointApi(id).then(() => {
    refresh()
  })
}

function updateWebhookEndpoint(data) {
  return updateWebhookEndpointApi(data).then(() => {
    refresh()
  })
}

function addWebhookEndpoint(data) {
  const requestData = { ...data }
  return createWebhookEndpointApi(requestData).then(() => {
    refresh()
  })
}
</script>
