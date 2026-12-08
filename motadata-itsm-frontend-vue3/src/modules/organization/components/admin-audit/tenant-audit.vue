<template>
  <FlotoFixedView>
    <FlotoPageHeader>
      <template #after-title>
        <div class="inline-flex items-center">
          <small class="text-light mx-1">
            {{ formatDate(dataFilter.startDate) }} -
            {{ formatDate(dataFilter.endDate) }}
          </small>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            class="mx-1"
            :shadow="false"
            @click="showTimeFilter = !showTimeFilter"
          >
            <MIcon name="filter" />
          </MButton>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            class="mx-1"
            @click="refresh"
          >
            <MIcon name="sync" class="cursor-pointer" />
          </MButton>
          <slot name="actions" />
        </div>
      </template>
      <template #additional-rows>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-2">
            <AuditFilterPicker
              v-model="dataFilter"
              :allowed-fields="[]"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :scrollable="true"
        :fetch-fn="getTenantAuditItems"
        :columns="tableColumns"
      >
        <template #form><span /></template>
        <template #eventName="{ item }">
          <td class="text-ellipsis" :title="item.eventName">
            {{ item.eventName }}
          </td>
        </template>
        <template #createdAt="{ item }">
          <td class="text-ellipsis" :title="formatDate(item.createdAt)">
            {{ formatDate(item.createdAt) }}
          </td>
        </template>
        <template #userName="{ item }">
          <td class="text-ellipsis">
            <FlotoUserDrawer v-if="item.technicianId" :user-id="item.technicianId" />
          </td>
        </template>
        <template #text="{ item }">
          <td class="break-all" :style="{ 'word-break': 'break-all' }">
            {{ item.text }}
          </td>
        </template>
      </FlotoCrudContainer>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getTenantAuditApi } from '../../admin-audit-api'
import datetime from '@/filters/datetime'
import AuditFilterPicker from './audit-filter-picker.vue'
import Moment from 'moment'

defineOptions({ name: 'TenantAudit' })

const { tc, __t } = useI18n()

const tableColumns = [
  { name: __t('event'), key: 'eventName', width: '180px' },
  { name: __t('event_time'), key: 'createdAt', width: '230px' },
  { name: tc('user'), key: 'userName', width: '150px' },
  { name: __t('change_summary'), key: 'text', minWidth: '550px' },
]

const listRef = ref(null)
const showTimeFilter = ref(false)
const dataFilter = ref({
  refModel: undefined,
  startDate: Moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
})

function formatDate(timestamp) {
  return datetime(timestamp)
}

function getTenantAuditItems(limit, offset) {
  return getTenantAuditApi(dataFilter.value, limit, offset)
}

function filterChanged(data) {
  dataFilter.value = data
  nextTick(() => {
    listRef.value?.refresh()
  })
}

function refresh() {
  listRef.value?.refresh()
}
</script>
