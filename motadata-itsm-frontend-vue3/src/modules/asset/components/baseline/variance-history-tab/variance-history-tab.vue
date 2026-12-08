<template>
  <div class="flex flex-col flex-1 min-h-0">
    <FlotoCrudContainer
      ref="historyListRef"
      as-table
      prepend-new-item
      :scrollable="false"
      :fetch-fn="getVarianceHistory"
      :columns="tableColumns"
      :show-no-data="true"
    >
      <template #no-data>
        <DetailEmptyState
          icon="baseline"
          :title="t('no_variance_history_found')"
          :subtitle="t('no_variance_history_found_subtitle')"
        />
      </template>
      <template v-slot:createdTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.createdTime">
            {{ datetime(item.createdTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:componentModel="{ item }">
        <td class="text-ellipsis">
          {{ item.componentModel ? __tc(item.componentModel) : '---' }}
          {{ item.componentName ? `(${item.componentName})` : '' }}
        </td>
      </template>
      <template v-slot:fieldName="{ item }">
        <td class="text-ellipsis">
          {{ (availableColumns.find((c) => c.key === item.fieldName) || {}).text }}
        </td>
      </template>
      <template v-slot:fromValue="{ item }">
        <td class="text-ellipsis">
          <AttributeFieldElement
            disabled
            :column="availableColumns.find((c) => c.key === item.fieldName)"
            :item="prepareItem(item, item.fromValue)"
          />
        </td>
      </template>
      <template v-slot:toValue="{ item }">
        <td class="text-ellipsis">
          <AttributeFieldElement
            disabled
            :column="availableColumns.find((c) => c.key === item.fieldName)"
            :item="prepareItem(item, item.toValue)"
          />
        </td>
      </template>
      <template v-slot:status="{ item }">
        <td class="text-ellipsis">
          {{
            item.status
              ? (varianceHistoryStatusOptionsValue.find((i) => i.key === item.status) || {}).text
              : ''
          }}
        </td>
      </template>
      <template v-slot:actionUserId="{ item }">
        <td class="text-ellipsis">
          <FlotoTechnicianPicker :model-value="item.actionUserId" disabled />
        </td>
      </template>
      <template v-slot:actionDate="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.actionDate">
            {{ datetime(item.actionDate) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:changeName="{ item }">
        <td class="text-ellipsis">
          <ResourceListTitle
            v-if="item.changeId"
            :name="item.changeName"
            open-in-new-tab
            :link="
              modulesStore.getModuleRoute('ticket', 'view', {
                params: { id: item.changeId, ticketType: Constants.CHANGE },
              })
            "
          />
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:requestName="{ item }">
        <td class="text-ellipsis">
          <ResourceListTitle
            v-if="item.requestId"
            :name="item.requestName"
            open-in-new-tab
            :link="
              modulesStore.getModuleRoute('ticket', 'view', {
                params: {
                  id: item.requestId,
                  ticketType: Constants.REQUEST,
                },
              })
            "
          />
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:rejectChangeName="{ item }">
        <td class="text-ellipsis">
          <ResourceListTitle
            v-if="item.rejectChangeId"
            :name="item.rejectChangeName"
            open-in-new-tab
            :link="
              modulesStore.getModuleRoute('ticket', 'view', {
                params: {
                  id: item.rejectChangeId,
                  ticketType: Constants.CHANGE,
                },
              })
            "
          />
          <span v-else>---</span>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import Constants from '@/constants'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import AttributeFieldElement from '@components/baseline-attribute-component/baseline-attribute-field-element.vue'
import { getSupportedDataApi } from '@modules/asset-management/api/manage-baseline-api'
import { transformRuleValue } from '@data/baseline'
import { getVarianceHistoryApi } from '../../../asset-api'
import { varianceHistoryStatusOptions } from '../../../helpers/option-map'

defineOptions({ name: 'VarianceHistoryTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  // Detection-date window, driven by the History tab's shared toolbar.
  startDate: { type: Number, default: undefined },
  endDate: { type: Number, default: undefined },
})

const { t, tc, __tc } = useI18n()
const modulesStore = useModulesStore()

const historyListRef = ref(null)
const availableColumns = ref([])

const varianceHistoryStatusOptionsValue = varianceHistoryStatusOptions()

const tableColumns = computed(() => [
  { name: `${t('history_id')}`, key: 'name' },
  { name: `${tc('detected_date')}`, key: 'createdTime' },
  { name: `${tc('asset_component')}`, key: 'componentModel' },
  { name: `${tc('attribute_name')}`, key: 'fieldName' },
  { name: `${tc('expected_value')}`, key: 'fromValue' },
  { name: `${tc('current_value')}`, key: 'toValue' },
  { name: `${tc('approval_status')}`, key: 'status' },
  { name: `${tc('approval_by')}`, key: 'actionUserId' },
  { name: `${tc('approval_date')}`, key: 'actionDate' },
  { name: `${tc('change_id')}`, key: 'changeName' },
  { name: `${tc('request_id')}`, key: 'requestName' },
  { name: `${tc('reference_rollback_request')}`, key: 'rejectChangeName' },
])

onMounted(() => {
  getSupportData()
})

function getSupportData() {
  getSupportedDataApi().then((data) => {
    availableColumns.value = data.items
  })
}

function getVarianceHistory(limit, offset) {
  return getVarianceHistoryApi(
    props.resourceId,
    { fromValue: props.startDate, toValue: props.endDate },
    limit,
    offset
  )
}

function prepareItem(item, value) {
  let itemData = {
    ...(availableColumns.value.find((c) => c.key === item.fieldName) || {}),
    value: transformRuleValue(value, item.fieldName),
  }
  return itemData
}

function refresh() {
  historyListRef.value?.refresh()
}

defineExpose({ refresh })
</script>
