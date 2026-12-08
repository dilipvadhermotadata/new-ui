<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getAppInstances"
    :delete-fn="deleteAppInstance"
    :create-fn="addAppInstance"
    :update-fn="updateAppInstance"
    :default-item="{ instanceData: {} }"
    :columns="tableColumns"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4 mx-2" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_module', { module: tc('app_instance') }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', { module: tc('app_instance') })
          : t('add_module', { module: tc('app_instance') })
      }}
    </template>
    <template v-slot:form-items="{ item: appInstance, resetForm }">
      <AppInstanceForm :form-data="appInstance" :reset-form="resetForm" :resource="resource" />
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
        <MTooltip>
          <template v-slot:trigger>
            <MIcon name="pencil" class="cursor-pointer text-primary" @click="edit" />
          </template>
          {{ t('edit') }}
        </MTooltip>
        <FlotoDeleteBtn
          only-icon
          class="mx-2"
          :message="t('confirm_delete_item', { item: tc('app_instance') })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
defineOptions({ name: 'AppInstanceList' })

import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AppInstanceForm from './app-instance-form.vue'
import {
  getAppInstancesApi,
  deleteAppInstanceApi,
  updateAppInstanceApi,
  createAppInstanceApi,
} from '../../../app-instance-api'

const { t, tc } = useI18n()

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
})

const dynamicColums = computed(() => {
  return (props.resource.dynamicProperties || [])
    .filter((p) => p.previewInList)
    .map((i) => ({ name: i.displayName, key: i.name }))
})

const tableColumns = computed(() => {
  return [
    { name: t('name'), key: 'name' },
    {
      name: t('description'),
      key: 'description',
    },
    // ...(dynamicColums.value || []),
    {
      name: tc('action', 2),
      key: 'actions',
      width: '120px',
    },
  ]
})

function getAppInstances(limit, offset) {
  return getAppInstancesApi({}, props.resourceId, limit, offset)
}

function deleteAppInstance({ id }) {
  return deleteAppInstanceApi(id)
}

function updateAppInstance(data) {
  return updateAppInstanceApi({ ...data })
}

function addAppInstance(data) {
  return createAppInstanceApi(data, props.resourceId)
}
</script>
