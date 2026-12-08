<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getSnmpProperties"
    :create-fn="addSnmpProperty"
    :delete-fn="deleteSnmpProperty"
    :update-fn="updateSnmpProperty"
    :columns="tableColumns"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_scalar_property') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t('value_scalar_property', { value: t(item.id ? 'edit' : 'add') }) }}
    </template>
    <template v-slot:form-items="{ item: property }">
      <ScalarPropertyForm :form-data="property" />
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
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="edit"
              >
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ tc('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: __tc('scalar_property') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import ScalarPropertyForm from './scalar-property-form.vue'
import {
  getSnmpPropertyApi,
  deleteSnmpPropertyApi,
  updateSnmpPropertyApi,
  createSnmpPropertyApi,
} from '../../../api/snmp-properties-api'

defineOptions({ name: 'SnmpPropertyList' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  deviceId: { type: Number, required: true },
})

const tableColumns = [
  {
    name: __tc('display_name'),
    key: 'oidLablel',
  },
  {
    name: __tc('oid'),
    key: 'oid',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getSnmpProperties(limit, offset) {
  return getSnmpPropertyApi(props.deviceId, { type: 'scalar' }, limit, offset)
}

function deleteSnmpProperty({ id }) {
  return deleteSnmpPropertyApi(id)
}

function updateSnmpProperty(data) {
  return updateSnmpPropertyApi(data)
}

function addSnmpProperty(data) {
  const requestData = { ...data, fieldType: 'scalar' }
  return createSnmpPropertyApi(props.deviceId, requestData)
}
</script>
