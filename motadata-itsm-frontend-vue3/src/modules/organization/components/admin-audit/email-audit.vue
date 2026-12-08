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
            <MIcon name="filter" size="md" />
          </MButton>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            class="mx-1"
            :shadow="false"
            @click="refresh"
          >
            <MIcon name="sync" size="md" />
          </MButton>
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="t('download')"
            class="mx-1"
            :header="`${t('download')}`"
            :file-name="t('email_configuration_audit')"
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
                    <MIcon name="download" size="md" />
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
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-2">
            <AuditFilterPicker
              v-model="dataFilter"
              :allowed-fields="[
                'event',
                'emailServerName',
                'emailStatus',
                'auditString',
                'emailSubject',
                'emails',
              ]"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <EmailAuditList ref="listRef" :fetch-fn="getEmailAuditItems" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { getEmailAuditApi, downloadAuditApi } from '../../admin-audit-api'
import { getValueExistProperties } from '@utils/object-difference'
import datetime from '@/filters/datetime'
import Moment from 'moment'
import AuditFilterPicker from './audit-filter-picker.vue'
import EmailAuditList from './email-audit-list.vue'
import ExportButton from '@modules/reports/components/export-button.vue'

defineOptions({ name: 'EmailAudit' })

const { t, tc, __t } = useI18n()

const listRef = ref(null)
const showTimeFilter = ref(false)
const items = ref([])
let dataFilter = reactive({
  emailStatus: undefined,
  emailServerName: undefined,
  event: undefined,
  auditString: undefined,
  emailSubject: undefined,
  startDate: Moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
})

function formatDate(timestamp) {
  return datetime(timestamp)
}

function getEmailAuditItems(limit, offset) {
  return getEmailAuditApi(getValueExistProperties(dataFilter), limit, offset).then((data) => {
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
  requestData.model = Constants.EMAIL_ADMIN_AUDIT
  requestData.exportFormat = data.exportFormat
  requestData.dataFilter = getValueExistProperties(dataFilter)
  return downloadAuditApi(requestData)
}
</script>
