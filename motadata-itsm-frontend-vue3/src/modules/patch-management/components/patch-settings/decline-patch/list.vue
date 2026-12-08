<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :default-item="defaultItem"
    :fetch-fn="getDeclinePatch"
    :create-fn="createDeclinePatch"
    :update-fn="updateDeclinePatch"
    :delete-fn="deleteDeclinePatch"
    :columns="tableColumns"
    form-width="55%"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <MButton id="create-patch-decline-policy-btn" variant="primary" @click="create">
            {{ tc('create_patch_decline_policy') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ item.id ? tc('edit_patch_decline_policy') : tc('create_patch_decline_policy') }}
    </template>
    <template v-slot:form-items="{ item: declinePolicy, resetForm }">
      <DeclinePatchForm :form-data="declinePolicy" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="create-update-btn" :loading="processing" @click="submit">{{
        t(item.id ? 'update' : 'create')
      }}</MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
    </template>
    <template v-slot:computerGroupIds="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.includeAllComuters">{{ tc('all_computer', 2) }}</span>
        <span v-else>{{ __tc('specific_group') }}</span>
      </td>
    </template>
    <template v-slot:actions="{ remove, edit }">
      <td class="text-ellipsis">
        <div class="flex flex-1">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" :shadow="false" class="small-icon-button" @click="edit"
                ><MIcon name="pencil" size="lg"
              /></MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="t('confirm_delete_item', { item: __tc('decline_policy') })"
            @confirm="remove"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>
<script setup>
import { useI18n } from '@/composables/useI18n'
import {
  getDeclinePatchApi,
  createDeclinePatchApi,
  updateDeclinePatchApi,
  deleteDeclinePatchApi,
} from '@modules/patch-management/api/decline-patch-api'
import DeclinePatchForm from './decline-patch-form.vue'

defineOptions({ name: 'DeclinePatch' })

const { t, tc, __t, __tc } = useI18n()

const defaultItem = {
  includeAllComuters: true,
  platform: 'windows',
  patchApplicationAndSeverityInfo: [],
}

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('description'), key: 'description' },
  { name: tc('endpoint_group', 2), key: 'computerGroupIds' },
  { name: tc('action'), key: 'actions', width: '120px' },
]

function getDeclinePatch(limit, offset) {
  return getDeclinePatchApi({}, limit, offset)
}
function deleteDeclinePatch({ id }) {
  return deleteDeclinePatchApi(id)
}
function updateDeclinePatch(data) {
  return updateDeclinePatchApi(data)
}
function createDeclinePatch(data) {
  return createDeclinePatchApi({ ...data, enabled: true })
}
</script>
