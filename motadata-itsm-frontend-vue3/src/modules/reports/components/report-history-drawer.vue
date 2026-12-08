<template>
  <FlotoAnchorLink :aria-label="`${tc('history')}`" @click="triggerAction">
    <slot name="trigger">
      <MTooltip>
        <template #trigger>
          <MIcon name="history" class="mx-1" />
        </template>
        {{ tc('history') }}
      </MTooltip>
    </slot>
    <FlotoDrawer width="55%" :open="showDrawer" @hide="showDrawer = false">
      <template #title>{{ reportName }} </template>
      <FlotoForm
        ref="formRef"
        :show-notification="false"
        :validate-on-mount="false"
        @submit="filterChanged"
      >
        <template #submit><span /></template>
        <MRow class="flex items-center" :gutter="0">
          <MCol :size="3" class="flex items-center">
            <FlotoFormItem
              v-model="dataFilter.startDate"
              name="startDate"
              :label="`${t('from')}`"
              :rules="{
                required: true,
                max_date: dataFilter.endDate,
              }"
            >
              <FlotoDatePicker
                v-model="dataFilter.startDate"
                :allow-clear="false"
                :max-date="dataFilter.endDate"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="3" class="flex items-center">
            <FlotoFormItem
              v-model="dataFilter.endDate"
              name="endDate"
              :label="`${t('to')}`"
              :rules="{
                required: true,
                min_date: dataFilter.startDate,
              }"
            >
              <FlotoDatePicker
                v-model="dataFilter.endDate"
                :allow-clear="false"
                :min-date="dataFilter.startDate"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="3" class="flex items-end !mt-4">
            <MButton type="submit" @click="handleSubmit">
              {{ tc('search') }}
            </MButton>
          </MCol>
        </MRow>
      </FlotoForm>
      <MTab v-model:activeKey="activeTab" size="small" class="flex flex-1 flex-col min-h-0">
        <MTabPane key="report_history" :tab="tc('report_history')">
          <ReportExecutionLogList ref="executionLogListRef" :fetch-fn="getExecutionLogItems" />
        </MTabPane>
        <MTabPane key="activity_log" :tab="t('activity_log')">
          <AdminAuditList
            ref="auditListRef"
            :fetch-fn="getReportHistoryAuditItems"
            :hidden-columns="['moduleName', 'ipAddress']"
          />
        </MTabPane>
      </MTab>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'
import { getReportHistoryApi, getReportAuditApi } from '../reports-api'
import { buildRelationalQualificationStructure } from '@data/qualification'
import AdminAuditList from '@/modules/organization/components/admin-audit/admin-audit-list.vue'
import ReportExecutionLogList from './report-execution-log-list.vue'

defineOptions({
  name: 'ReportHistoryDrawer',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  reportName: { type: String, default: '' },
  defaultRangeDays: { type: Number, default: 7 },
})

// Template refs
const formRef = ref(null)
const auditListRef = ref(null)
const executionLogListRef = ref(null)

// Reactive data
const showDrawer = ref(false)
const activeTab = ref('report_history')
const { t, tc } = useI18n()
const dataFilter = reactive({
  startDate: moment().subtract(props.defaultRangeDays, 'days').startOf('day').unix() * 1000,
  endDate: moment().endOf('day').unix() * 1000,
})

// Methods
const triggerAction = () => {
  activeTab.value = 'report_history'
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

const getReportHistoryAuditItems = (limit, offset) => {
  const quals = [
    buildRelationalQualificationStructure(
      'createdTime',
      'between',
      [dataFilter.startDate, dataFilter.endDate],
      'long',
      'db'
    ),
  ]
  return getReportAuditApi(props.resourceId, { quals }, limit, offset)
}

const getExecutionLogItems = (limit, offset) => {
  const quals = [
    buildRelationalQualificationStructure('refId', 'in', [props.resourceId], 'long', 'db'),
    buildRelationalQualificationStructure(
      'createdTime',
      'between',
      [dataFilter.startDate, dataFilter.endDate],
      'long',
      'db'
    ),
  ]
  return getReportHistoryApi(props.moduleName, { quals }, limit, offset)
}

const handleSubmit = () => {
  formRef.value?.submit()
}

const filterChanged = (data) => {
  Object.assign(dataFilter, data)
  setTimeout(() => {
    refresh()
  })
}

const refresh = () => {
  auditListRef.value?.refresh()
  executionLogListRef.value?.refresh()
}

// For hosts that open the drawer from elsewhere (a dropdown row) instead of the anchor.
defineExpose({ open: triggerAction })
</script>

<style lang="less" scoped>
// antd tabs don't propagate height to the panel; the list inside needs a bounded parent
:deep(.ant-tabs-content-holder),
:deep(.ant-tabs-content),
:deep(.ant-tabs-tabpane) {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
</style>
