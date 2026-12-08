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
                <MIcon name="sync" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="t('download')"
            class="mx-1"
            :header="`${t('download')}`"
            :file-name="`${t('endpoint_audit')}`"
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
      <EndpointAuditList ref="listRef" :fetch-fn="getEndpointAuditItems" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import Moment from 'moment'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getEndpointAuditApi } from '../../api/discovery-agents-api'
import { downloadAuditApi } from '@modules/organization/admin-audit-api'
import AuditFilterPicker from '@modules/organization/components/admin-audit/audit-filter-picker.vue'
import EndpointAuditList from '@modules/organization/components/admin-audit/admin-audit-list.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import { getValueExistProperties } from '@utils/object-difference'

defineOptions({ name: 'EndpointAudit' })

const { t, tc } = useI18n()

const listRef = ref(null)
const showTimeFilter = ref(false)
let dataFilter = reactive({
  technicianIds: undefined,
  ipAddress: undefined,
  refModel: ['endpoint_scope'],
  event: undefined,
  startDate: Moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
})
const items = ref([])

function getEndpointAuditItems(limit, offset) {
  return getEndpointAuditApi(getValueExistProperties(dataFilter), limit, offset).then((data) => {
    items.value = data.items
    return data
  })
}

function filterChanged(data) {
  Object.assign(dataFilter, data)
  nextTick(() => {
    listRef.value?.refresh()
  })
}

function refresh() {
  listRef.value?.refresh()
}

function handleDownload(data) {
  const requestData = {}
  requestData.model = Constants.ADMIN_AUDIT
  requestData.exportFormat = data.exportFormat
  requestData.dataFilter = getValueExistProperties(dataFilter)
  return downloadAuditApi(requestData)
}
</script>
