<template>
  <div class="flex flex-col flex-1 min-h-0">
    <FlotoCrudContainer
      ref="listRef"
      as-table
      prepend-new-item
      selectable
      :max-allowed-selection="2"
      :scrollable="false"
      :fetch-fn="getBaselineHistory"
      :columns="tableColumns"
      :show-no-data="true"
    >
      <template #no-data>
        <DetailEmptyState
          icon="baseline"
          :title="t('no_baseline_history_found')"
          :subtitle="t('no_baseline_history_found_subtitle')"
        />
      </template>
      <template v-slot:bulk-actions="slotData">
        <BulkActions v-bind="slotData" />
      </template>
      <template v-slot:createdById="{ item }">
        <td class="text-ellipsis">
          <FlotoUserDrawer :user-id="item.createdById" disabled />
        </td>
      </template>
      <template v-slot:createdTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.createdTime">
            {{ datetime(item.createdTime) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:latest="{ item }">
        <td class="text-ellipsis">
          {{ item.latest === true ? tc('yes') : tc('no') }}
        </td>
      </template>
      <template v-slot:changeName="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.changeName">
            <ResourceListTitle
              :name="item.changeName"
              open-in-new-tab
              :link="
                modulesStore.getModuleRoute('ticket', 'view', {
                  params: { id: item.changeId, ticketType: Constants.CHANGE },
                })
              "
            />
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:changeStatusId="{ item }">
        <td class="text-ellipsis">
          <FlotoStatusPicker
            disabled
            :model-value="item.changeStatusId"
            placeholder="---"
            :module-name="Constants.CHANGE"
          />
        </td>
      </template>
      <template v-slot:incidentName="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.incidentName">
            <ResourceListTitle
              :name="item.incidentName"
              open-in-new-tab
              :link="
                modulesStore.getModuleRoute('ticket', 'view', {
                  params: {
                    id: item.incidentId,
                    ticketType: Constants.REQUEST,
                  },
                })
              "
            />
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:incidentStatusId="{ item }">
        <td class="text-ellipsis">
          <FlotoStatusPicker
            disabled
            :model-value="item.incidentStatusId"
            placeholder="---"
            :module-name="Constants.REQUEST"
          />
        </td>
      </template>
      <template v-slot:actions="{ item }">
        <td>
          <div class="flex flex-1 items-censter">
            <BaselineHistoryDrawer :attributes="item.rules" :item="item" />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>
<script setup>
import { computed, ref } from 'vue'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import BulkActions from './bulk-actions.vue'
import { getBaselineHistoryApi } from '../../../asset-api'
import BaselineHistoryDrawer from './baseline-history-drawer.vue'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import datetime from '@/filters/datetime'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'BaselineHistoryTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  // Created-date window, driven by the History tab's shared toolbar.
  startDate: { type: Number, default: undefined },
  endDate: { type: Number, default: undefined },
})
const listRef = ref(null)
const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const tableColumns = computed(() => [
  { name: `${tc('id')}`, key: 'name', minWidth: '100px', width: '100px' },
  { name: `${tc('created_by')}`, key: 'createdById' },
  { name: `${tc('created_on')}`, key: 'createdTime' },
  { name: `${tc('reason')}`, key: 'reason' },
  { name: `${t('change_id')}`, key: 'changeName' },
  { name: `${t('change_status')}`, key: 'changeStatusId', width: '150px', minWidth: '150px' },
  { name: `${t('request_id')}`, key: 'incidentName' },
  { name: `${t('request_status')}`, key: 'incidentStatusId' },
  { name: `${tc('latest')}`, key: 'latest' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '120px' },
])

function getBaselineHistory(limit, offset) {
  const hasDateRange = props.startDate && props.endDate
  return getBaselineHistoryApi(
    {
      qualDetails: buildFlatQualificationStructure(
        [
          buildRelationalQualificationStructure('assetId', 'equal', props.resourceId, 'long', 'db'),
          hasDateRange &&
            buildRelationalQualificationStructure(
              'createdTime',
              'between',
              [props.startDate, props.endDate],
              'long',
              'db'
            ),
        ].filter(Boolean)
      ),
    },
    limit,
    offset
  )
}

function refresh() {
  listRef.value?.refresh()
}

defineExpose({ refresh })
</script>
