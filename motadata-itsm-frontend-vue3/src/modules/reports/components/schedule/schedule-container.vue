<template>
  <FlotoCrudContainer
    :columns="columns"
    as-table
    :fetch-fn="getReportSchedules"
    :create-fn="createReportSchdule"
    :update-fn="updateReportSchedule"
    :delete-fn="deleteReportSchedule"
    :default-item="defaultItem"
  >
    <template #add-controls="{ create, refreshList }">
      <MRow :gutter="0" class="my-2">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="!flex !justify-end">
          <MButton @click="create">{{ t('create_schedule') }}</MButton>
        </MCol>
      </MRow>
    </template>

    <template #form-header="{ item }">
      {{ t(item.id ? 'update_schedule' : 'create_schedule') }}
    </template>
    <template #form-items="{ item: schedule, resetForm }">
      <ScheduleForm
        :model-value="schedule"
        :report="report"
        :module-name="moduleName"
        :reset-form="resetForm"
      />
    </template>
    <template #form-actions="{ submit, cancel, processing, item }">
      <MButton id="create-update-btn" :loading="processing" @click="submit">{{
        t(item.id ? 'update' : 'create')
      }}</MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
    </template>

    <template #name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">{{ item.name }}</FlotoAnchorLink>
      </td>
    </template>
    <template #frequency="{ item }">
      <td class="text-ellipsis">{{ tc(item.frequency) }}</td>
    </template>
    <template #dateFilterType="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.dateFilterType === 'custom' && item.startTime">
          {{ formatDate(item.startTime) }} -
          {{ !item.endTime ? t('schedule_execution_date') : formatDate(item.endTime) }}
        </span>
        <span v-else-if="item.dateFilterType === 'last_x_days'">{{
          `${t('last_count_days', { count: item.lastOfDays })}`
        }}</span>
        <span v-else-if="item.dateFilterType === 'last_x_hours'">{{
          `${t('last_count_hours', { count: item.lastOfDays })}`
        }}</span>
        <span v-else>{{ t(item.dateFilterType) }}</span>
      </td>
    </template>
    <template #enabled="{ item, update }">
      <td align="center">
        <MSwitch
          :checked="item.enabled"
          size="small"
          class="mr-2"
          :disabled="!item.canEdit"
          @change="update({ ...item, enabled: $event })"
        />
      </td>
    </template>
    <template #actions="{ item, remove, edit }">
      <td align="right">
        <FlotoAnchorLink
          :aria-label="t('edit')"
          :class="{ invisible: !item.canEdit }"
          class="mr-2"
          @click="edit"
        >
          <MTooltip>
            <template #trigger>
              <MIcon name="pencil" />
            </template>
            {{ t('edit') }}
          </MTooltip>
        </FlotoAnchorLink>
        <FlotoDeleteBtn
          only-icon
          :class="{ invisible: !item.canDelete }"
          :message="t('confirm_delete_item', { item: tc('schedule') })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  getReportSchedulesApi,
  updateReportScheduleApi,
  deleteReportScheduleApi,
  createReportScheduleApi,
} from '@/modules/reports/reports-api'
import ScheduleForm from './schedule-form.vue'

defineOptions({ name: 'ScheduleContainer' })

const props = defineProps({
  moduleName: { type: String, default: 'report' },
  report: { type: Object, required: true },
  scrollable: { type: Boolean, default: true },
  fetchFn: { type: Function, default: undefined },
  createFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
})

const { t, tc } = useI18n()

const defaultItem = ref({ exportFormat: 'pdf', type: 'attachment' })
const searchTerm = ref('')

const columns = ref([
  { name: t('name'), key: 'name' },
  { name: t('schedule_type'), key: 'frequency' },
  { name: `${t('time_filter')}`, key: 'dateFilterType' },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
    align: 'right',
  },
])

function formatDate(val) {
  return datetime(val)
}

function getReportSchedules(limit, offset) {
  if (props.fetchFn) {
    return props.fetchFn({ name: searchTerm.value }, limit, offset)
  }
  return getReportSchedulesApi({ name: searchTerm.value }, props.report, limit, offset)
}

function updateReportSchedule(data) {
  if (props.updateFn) {
    return props.updateFn(data)
  }
  return updateReportScheduleApi(props.report, data)
}

function deleteReportSchedule(data) {
  if (props.deleteFn) {
    return props.deleteFn(data)
  }
  return deleteReportScheduleApi(props.report, data.id)
}

function createReportSchdule(data) {
  if (props.createFn) {
    return props.createFn(data)
  }
  return createReportScheduleApi(props.report, data)
}
</script>
