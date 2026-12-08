<template>
  <FlotoCrudContainer ref="crudContainerRef" as-table :fetch-fn="fetchFn" :columns="tableColumns">
    <template #add-controls="slotProps">
      <slot name="add-controls" v-bind="slotProps" />
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        {{ item.name }}
      </td>
    </template>
    <template #eventTime="{ item }">
      <td class="text-ellipsis">
        {{ item.eventTime === 0 ? '---' : datetime(item.eventTime) }}
      </td>
    </template>
    <template #dateFilter="{ item }">
      <td class="text-ellipsis">
        {{ item.dateFilter }}
      </td>
    </template>
    <template #startTime="{ item }">
      <td class="text-ellipsis">
        {{ item.startTime === 0 ? '---' : datetime(item.startTime) }}
      </td>
    </template>
    <template #endTime="{ item }">
      <td class="text-ellipsis">
        {{ item.endTime === 0 ? '---' : datetime(item.endTime) }}
      </td>
    </template>
    <template #eventType="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.eventType) }}
      </td>
    </template>
    <template #status="{ item }">
      <td class="text-ellipsis">
        <MTag v-if="item.status === 'success'" variant="success" :closable="false">
          {{ tc(item.status) }}
        </MTag>
        <MTag v-else-if="item.status === 'in_progress'" variant="warning" :closable="false">
          {{ tc(item.status) }}
        </MTag>
        <span v-else-if="item.status === 'failed'">
          <MTag variant="error" :closable="false">
            {{ tc(item.status) }}
          </MTag>
          <MTooltip placement="top">
            <template #trigger>
              <MIcon name="exclamation-triangle" class="ml-1 text-secondary-red" />
            </template>
            {{ item.errorMessage || t('no_additional_failure_details_available') }}
          </MTooltip>
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #createdBy="{ item }">
      <td class="resource-link">
        <FlotoUserDrawer :user-id="item.createdBy" disabled />
      </td>
    </template>
    <template #reportFormat="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.reportFormat) }}
      </td>
    </template>
    <template #emailAddresses="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.emailAddresses || []).length">
          {{ item.emailAddresses.join(', ') }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #technicians="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.technicians || []).length">
          <UsersAvatarList :users="item.technicians" :max-users="item.technicians.length" />
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #groups="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.groups || []).length">
          <FlotoTechnicianGroupPicker as-tag :model-value="item.groups" multiple disabled />
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #actions="{ item }">
      <td>
        <FlotoDownloadLink
          :file-name="handleDownloadReport(item)['fileName']"
          :url="handleDownloadReport(item)['url']"
        >
          <template #default="{ downloading }">
            <MIcon v-if="!downloading" name="download" class="mr-2 cursor-pointer"></MIcon>
          </template>
        </FlotoDownloadLink>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import UsersAvatarList from '@components/users-avatar-list.vue'

defineOptions({ name: 'ReportExecutionLogList' })

defineProps({
  fetchFn: { type: Function, required: true },
})

const { t, tc } = useI18n()
const crudContainerRef = ref(null)

const tableColumns = ref([
  {
    name: `${tc('name')}`,
    key: 'name',
    width: '130px',
  },
  {
    name: `${t('event_time')}`,
    key: 'eventTime',
    width: '130px',
  },
  {
    name: `${t('date_filter')}`,
    key: 'dateFilter',
    width: '150px',
  },
  {
    name: `${t('from_time')}`,
    key: 'startTime',
    width: '200px',
  },
  {
    name: `${t('to_time')}`,
    key: 'endTime',
    width: '200px',
  },
  {
    name: `${t('event_type')}`,
    key: 'eventType',
    width: '150px',
  },
  {
    name: `${tc('status')}`,
    key: 'status',
    width: '150px',
  },
  {
    name: `${tc('user')}`,
    key: 'createdBy',
    width: '120px',
  },
  {
    name: `${t('report_format')}`,
    key: 'reportFormat',
    width: '150px',
  },
  {
    name: `${tc('exported_to_email', 2)}`,
    key: 'emailAddresses',
    minWidth: '140px',
  },
  {
    name: `${tc('exported_to_technician', 2)}`,
    key: 'technicians',
    width: '120px',
  },
  {
    name: `${tc('exported_to_group', 2)}`,
    key: 'groups',
    width: '120px',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '50px',
  },
])

function handleDownloadReport(item) {
  return {
    url: `/analytics/reporthistory/download/${item.id}`,
    fileName: `${item.name}_${Moment().format('D-M-YYYY_H-m-s_a')}.xlsx`,
  }
}

function refresh() {
  crudContainerRef.value && crudContainerRef.value.refresh && crudContainerRef.value.refresh()
}

defineExpose({ refresh })
</script>
