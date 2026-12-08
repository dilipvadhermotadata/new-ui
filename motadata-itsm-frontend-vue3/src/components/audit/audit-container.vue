<template>
  <MRow :gutter="0" class="flex-1 p-2">
    <MCol :size="12">
      <!-- Full-height column, so the empty state centres in the tab body. -->
      <div class="flex h-full min-h-0 flex-col">
        <FlotoCrudContainer
          ref="list"
          :fetch-fn="getAuditItems"
          :scrollable="false"
          :resource-name="t('audit_trail')"
          skeleton="audit"
        >
          <template #add-controls="{ refreshList, items }">
            <div class="audit-toolbar flex items-center justify-end" :gutter="0">
              <div class="flex-1 text-right">
                <span class="text-md text-light mr-2">
                  {{ datetime(startDate) }} -
                  {{ datetime(endDate) }}
                </span>
              </div>
              <div class="text-right">
                <MPopover
                  trigger="click"
                  placement="bottomRight"
                  transition-name="slide-up"
                  overlay-class-name="popover-overlay"
                  :open="showSearchRow"
                  @openChange="handleFilterOpenChange"
                >
                  <template #trigger>
                    <MTooltip>
                      <template #trigger>
                        <MButton
                          id="filter-btn"
                          shape="circle"
                          variant="neutral-lighter"
                          :shadow="false"
                        >
                          <MIcon name="lucide-filter" size="md" />
                        </MButton>
                      </template>
                      {{ tc('filter') }}
                    </MTooltip>
                  </template>
                  <template #content>
                    <div
                      class="audit-filter-panel w-[300px] p-3"
                      role="dialog"
                      :aria-label="tc('filter')"
                      aria-modal="true"
                    >
                      <div class="audit-filter-title">{{ tc('filter') }}</div>
                      <FlotoForm
                        ref="formRef"
                        layout="vertical"
                        class="min-h-0 flex flex-col"
                        @submit="applyFilter(refreshList)"
                      >
                        <FlotoFormItem
                          id="from-picker"
                          v-model="draftStartDate"
                          :label="t('from')"
                          :as-input="false"
                          :rules="{
                            max_date: draftEndDate,
                          }"
                        >
                          <FlotoDatePicker
                            v-model="draftStartDate"
                            :allow-clear="false"
                            :append-to-body="false"
                            :max-date="draftEndDate"
                          />
                        </FlotoFormItem>
                        <FlotoFormItem
                          id="to-picker"
                          v-model="draftEndDate"
                          :label="t('to')"
                          :as-input="false"
                          :rules="{
                            min_date: draftStartDate,
                          }"
                        >
                          <FlotoDatePicker
                            v-model="draftEndDate"
                            :allow-clear="false"
                            :append-to-body="false"
                            :min-date="draftStartDate"
                          />
                        </FlotoFormItem>
                        <template #submit>
                          <div class="audit-filter-actions">
                            <MButton
                              id="clear-btn"
                              variant="default"
                              size="small"
                              type="button"
                              @click="clearFilter(refreshList)"
                            >
                              {{ t('clear') }}
                            </MButton>
                            <MButton
                              id="apply-btn"
                              size="small"
                              type="submit"
                              :loading="searchLoading"
                            >
                              {{ t('apply') }}
                            </MButton>
                          </div>
                        </template>
                      </FlotoForm>
                    </div>
                  </template>
                </MPopover>
              </div>
              <div class="text-right">
                <ExportButton
                  v-if="items.length"
                  :button-text="t('download')"
                  class="!mx-1"
                  :header="`${t('download')}`"
                  :file-name="t('title_audit_trail', { title: tc(moduleName) })"
                  :options="[
                    { text: t('pdf'), value: 'pdf' },
                    { text: t('excel'), value: 'excel' },
                    { text: t('csv'), value: 'csv' },
                  ]"
                  :default-data="{ exportFormat: 'pdf' }"
                  :download-fn="handleDownload"
                >
                  <template #trigger>
                    <MTooltip>
                      <template #trigger>
                        <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                          <MIcon name="lucide-download" size="md" />
                        </MButton>
                      </template>
                      {{ tc('download') }}
                    </MTooltip>
                  </template>
                </ExportButton>
              </div>
            </div>
          </template>
          <template #no-data>
            <DetailEmptyState
              icon="lucide-history"
              :title="t('no_audit_trail_found')"
              :subtitle="t('no_audit_trail_found_subtitle')"
            />
          </template>
          <template #list-items="{ items }">
            <MRow>
              <MCol class="my-2">
                <MTimeline mode="left" class="!pl-2 audit-timeline">
                  <template v-for="group in groupItemsByDay(items)" :key="group.dayKey">
                    <li class="audit-day-divider">
                      <span class="audit-day-label">{{ group.label }}</span>
                      <span class="audit-day-line" />
                    </li>
                    <Audit
                      v-for="timeline in group.items"
                      :key="timeline.id"
                      :parent-id="resourceId"
                      :module-name="moduleName"
                      v-bind="timeline"
                    />
                  </template>
                </MTimeline>
              </MCol>
            </MRow>
          </template>
        </FlotoCrudContainer>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getAuditApi } from './api'
import Audit from './audit.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import Moment from 'moment'
import ExportButton from '@/modules/reports/components/export-button.vue'
import { getEncryptedPassword } from '@/utils/password'
import { downloadApi } from '@/modules/reports/reports-api'
import { pick } from 'lodash-es'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import constants from '@/constants'

defineOptions({ name: 'AuditContainer' })

const { tc, t } = useI18n()

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  // Long-lived records open empty under the 6-month default despite having a
  // full trail, so callers that expect them pass a wider window.
  defaultRangeMonths: { type: Number, default: 6 },
  // Service Desk modules pass the ticket creation time so the audit trail defaults
  // to the full ticket history instead of the generic last-6-months window.
  createdAt: { type: Number, default: undefined },
})

// Data
const defaultStartDate = () =>
  (props.createdAt
    ? Moment(props.createdAt)
    : Moment().subtract(props.defaultRangeMonths, 'months')
  )
    .startOf('day')
    .unix() * 1000
const defaultEndDate = () => Moment().endOf('day').unix() * 1000

const searchLoading = ref(false)
// Committed range — what the list is actually fetched/exported with.
const startDate = ref(defaultStartDate())
const endDate = ref(defaultEndDate())
// Draft range — edited inside the filter popover until Apply commits it.
const draftStartDate = ref(startDate.value)
const draftEndDate = ref(endDate.value)
const showSearchRow = ref(false)
const list = ref(null)
const formRef = ref(null)

const { attachmentPassword } = usePreferenceComputed()

// Methods
const getAuditItems = async (limit, offset) => {
  searchLoading.value = true
  try {
    return await getAuditApi(
      {
        startDate: startDate.value,
        endDate: endDate.value,
      },
      props.moduleName,
      props.resourceId,
      limit,
      offset
    )
  } finally {
    searchLoading.value = false
  }
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleDownload = (data) => {
  const requestData = {
    model: constants.AUDIT,
    exportFormat: data.exportFormat,
    enabled: data.enabled,
    attachmentPassword: getAvailableAttachmentPassword(data),
    auditExportDataRest: {
      refModel: props.moduleName,
      refId: props.resourceId,
      startDate: startDate.value,
      endDate: endDate.value,
    },
  }
  return downloadApi(props.moduleName, requestData)
}

// Reseed the draft from the committed range on open so an abandoned edit
// (closing via outside-click / Esc) never leaks into the next open.
const handleFilterOpenChange = (open) => {
  if (open) {
    draftStartDate.value = startDate.value
    draftEndDate.value = endDate.value
  }
  showSearchRow.value = open
}

const applyFilter = (refreshList) => {
  startDate.value = draftStartDate.value
  endDate.value = draftEndDate.value
  showSearchRow.value = false
  refreshList()
}

const clearFilter = (refreshList) => {
  draftStartDate.value = defaultStartDate()
  draftEndDate.value = defaultEndDate()
  startDate.value = draftStartDate.value
  endDate.value = draftEndDate.value
  showSearchRow.value = false
  refreshList()
}

const DAY_DIVIDER_FORMAT = 'ddd, MMM DD, YYYY'

// Groups consecutive entries that fall on the same calendar day, mirroring the
// day-divider grouping used by the AI chatbot message list (MessageList.vue).
const groupItemsByDay = (items) => {
  const groups = []
  ;(items || []).forEach((item) => {
    const dayKey = Moment(item.createdAt).format('YYYY-MM-DD')
    const lastGroup = groups[groups.length - 1]
    if (lastGroup && lastGroup.dayKey === dayKey) {
      lastGroup.items.push(item)
    } else {
      groups.push({
        dayKey,
        // Fixed format on purpose: datetime() would override it with the
        // org/user dateFormat preference (e.g. DD/MM/YYYY).
        label: Moment(item.createdAt).format(DAY_DIVIDER_FORMAT),
        items: [item],
      })
    }
  })
  return groups
}
</script>

<style lang="less" scoped>
.close-icon {
  position: absolute;
  top: 6px;
  right: 0;
}

/* Date-range label + filter/export actions, aligned right above the trail. */
/* Date-range filter popover, matching the prototype's 300px panel. */
.audit-filter-title {
  margin-bottom: 12px;
  font-size: var(--text-title);
  font-weight: 600;
  color: var(--primary);
}

.audit-filter-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.audit-day-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 0 24px;

  &:first-child {
    padding-top: 0;
  }
}
.audit-day-label {
  flex-shrink: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--neutral-regular);
  white-space: nowrap;
}
.audit-day-line {
  flex: 1;
  height: 1px;
  background: var(--border-color);
}

// The app-wide timeline style (src/design/general.less) forces a dashed
// connecting line on every ant-design Timeline; the prototype's audit trail
// uses a solid line, so override it scoped to just this timeline instead of
// changing that global rule.
.audit-timeline {
  :deep(.ant-timeline-item-tail) {
    border-left-style: solid !important;
  }
}
</style>
