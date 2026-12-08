<template>
  <div class="!flex flex-1 flex-col">
    <TablePropertyForm :type="type" :device-id="deviceId" @refresh="refresh" />
    <div class="!flex flex-col flex-1 mt-3">
      <FlotoCrudContainer
        ref="listRef"
        :as-table="false"
        prepend-new-item
        :fetch-fn="getSnmpProperties"
        :create-fn="addSnmpProperty"
        :delete-fn="deleteSnmpProperty"
        :update-fn="updateSnmpProperty"
      >
        <template v-slot:add-controls> </template>
        <template v-slot:form-header="{ item }">
          {{ t('value_table_property', { value: t(item.id ? 'edit' : 'add') }) }}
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
        <template v-slot:list-items="listSlotData">
          <div class="w-full !flex flex-col flex-1">
            <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
              <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
                <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                  <FlotoScrollView>
                    <div
                      class="flex flex-col min-w-0"
                      :class="{
                        'flex-1': listSlotData.items.length === 0,
                      }"
                    >
                      <TabularPropertyTable
                        :device-id="deviceId"
                        :items="listSlotData.items"
                        :edit="listSlotData.edit"
                        :remove="listSlotData.remove"
                        :bulk-remove="handleBulkRemove"
                        v-bind="listSlotData"
                        @refresh="refresh"
                      />
                    </div>
                  </FlotoScrollView>
                </FlotoFixedView>
              </MCol>
            </MRow>
          </div>
        </template>
      </FlotoCrudContainer>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ScalarPropertyForm from './scalar-property-form.vue'
import TablePropertyForm from './table-property-form.vue'
import TabularPropertyTable from './tabular-property-table.vue'
import {
  getSnmpPropertyApi,
  deleteSnmpPropertyApi,
  updateSnmpPropertyApi,
  createSnmpPropertyApi,
  bulkDeleteSnmpPropertiesApi,
} from '../../../api/snmp-properties-api'

defineOptions({ name: 'TablePropertyList' })

const { t, __tc } = useI18n()

const props = defineProps({
  deviceId: { type: Number, required: true },
  type: { type: String, required: true },
})

const listRef = ref(null)

function getSnmpProperties(limit, offset) {
  return getSnmpPropertyApi(props.deviceId, { type: 'tabular' }, limit, offset)
}

function deleteSnmpProperty({ id }) {
  return deleteSnmpPropertyApi(id)
}

function updateSnmpProperty(data) {
  return updateSnmpPropertyApi(data)
}

function addSnmpProperty(data) {
  const requestData = { ...data, fieldType: 'tabular' }
  return createSnmpPropertyApi(props.deviceId, requestData)
}

function handleBulkRemove(items) {
  const ids = items.map((i) => i.id)
  return bulkDeleteSnmpPropertiesApi(ids).then(() => {
    refresh()
  })
}

function refresh() {
  listRef.value?.refresh()
}
</script>
