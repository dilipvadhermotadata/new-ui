<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getIntegrations"
    :delete-fn="deleteIntegration"
    :create-fn="addIntegration"
    :update-fn="updateIntegration"
    :columns="tableColumns"
    :use-padding="false"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4 mx-2" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_module', { module: tc('integration') }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', { module: tc('integration') })
          : t('add_module', { module: tc('integration') })
      }}
    </template>
    <template v-slot:form-items="{ item: integration, resetForm }">
      <AppIntegrationForm :form-data="integration" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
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
            :message="t('confirm_delete_item', { item: tc('integration') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'RestIntegrationList' })

import { useI18n } from '@/composables/useI18n'
import AppIntegrationForm from './app-integration-form.vue'
import {
  getAppIntegrationsApi,
  deleteAppIntegrationApi,
  updateAppIntegrationApi,
  createAppIntegrationApi,
} from '../../integration-api'

const { t, tc } = useI18n()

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

function getIntegrations(limit, offset) {
  return getAppIntegrationsApi({}, limit, offset)
}

function deleteIntegration({ id }) {
  return deleteAppIntegrationApi(id)
}

function updateIntegration(data) {
  return updateAppIntegrationApi(data)
}

function addIntegration(data) {
  return createAppIntegrationApi(data)
}
</script>
