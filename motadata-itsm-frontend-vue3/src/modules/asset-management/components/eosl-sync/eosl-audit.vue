<template>
  <FlotoFixedView>
    <FlotoPageHeader :use-padding="false">
      <template #after-title>
        <div class="inline-flex items-center">
          <small class="mx-2 text-light">
            {{ datetime(dataFilter.startDate) }} -
            {{ datetime(dataFilter.endDate) }}
          </small>
          <MTooltip>
            <template #trigger>
              <MButton
                variant="neutral-lighter"
                :shadow="false"
                shape="circle"
                class="mx-1"
                :aria-label="t('filter')"
                @click="showTimeFilter = !showTimeFilter"
              >
                <MIcon name="filter" />
              </MButton>
            </template>
            {{ tc('filter') }}
          </MTooltip>
          <MTooltip>
            <template #trigger>
              <MButton
                variant="neutral-lighter"
                :shadow="false"
                shape="circle"
                class="mx-1"
                :aria-label="t('refresh')"
                @click="refresh"
              >
                <MIcon name="sync" class="cursor-pointer text-neutral-light" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="t('download')"
            class="mx-1"
            :header="`${t('download')}`"
            :file-name="t('eosl_audit')"
            :options="[
              { text: t('pdf'), value: 'pdf' },
              { text: t('excel'), value: 'excel' },
            ]"
            :default-data="{ exportFormat: 'pdf' }"
            :download-fn="handleDownload"
            :allow-password-protected="false"
          >
            <template #trigger>
              <MTooltip>
                <template #trigger>
                  <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                    <MIcon name="download" />
                  </MButton>
                </template>
                {{ tc('download') }}
              </MTooltip>
            </template>
          </ExportButton>
          <slot name="actions" />
        </div>
      </template>
      <template #additional-rows>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-4">
            <AuditFilterPicker
              v-model="dataFilter"
              :allowed-fields="['technicianIds', 'displayName', 'ipAddress']"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <EoslAuditList ref="list" :fetch-fn="getEoslAuditItems" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import dayjs from 'dayjs'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import { getValueExistProperties } from '@/utils/object-difference'
import { downloadAuditApi, getEoslSyncAuditApi } from './eosl-management-api'
import AuditFilterPicker from '@/modules/organization/components/admin-audit/audit-filter-picker.vue'
import EoslAuditList from '@/modules/organization/components/admin-audit/admin-audit-list.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'

defineOptions({
  name: 'EoslAudit',
})

const { t, tc } = useI18n()

const list = ref(null)
const showTimeFilter = ref(false)
const items = ref([])
const dataFilter = ref({
  technicianIds: undefined,
  ipAddress: undefined,
  refModel: ['eosl_sync_settings'],
  event: undefined,
  startDate: dayjs().subtract(5, 'days').startOf('day').valueOf(),
  endDate: dayjs().endOf('day').valueOf(),
})

const getEoslAuditItems = (limit, offset) => {
  return getEoslSyncAuditApi(getValueExistProperties(dataFilter.value), limit, offset).then(
    (data) => {
      items.value = data.items
      return data
    }
  )
}

const filterChanged = (data) => {
  dataFilter.value = data
  nextTick(() => {
    refresh()
  })
}

const handleDownload = (data) => {
  const requestData = {}
  requestData.model = constants.ADMIN_AUDIT
  requestData.exportFormat = data.exportFormat
  requestData.dataFilter = getValueExistProperties(dataFilter.value)
  return downloadAuditApi(requestData)
}

const refresh = () => {
  list.value?.refresh()
}
</script>
