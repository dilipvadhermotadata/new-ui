<template>
  <FlotoFixedView>
    <FlotoPageHeader :use-padding="false">
      <template v-slot:after-title>
        <div class="inline-flex items-center">
          <small class="mx-2 text-light">
            {{ formatDateTime(dataFilter.startDate) }} -
            {{ formatDateTime(dataFilter.endDate) }}
          </small>
          <MTooltip>
            <template v-slot:trigger>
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
            <template v-slot:trigger>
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
            :header="t('download')"
            :file-name="__t('patch_audit')"
            :options="[
              { text: t('pdf'), value: 'pdf' },
              { text: t('excel'), value: 'excel' },
            ]"
            :default-data="{ exportFormat: 'pdf' }"
            :download-fn="handleDownload"
            :allow-password-protected="false"
          >
            <template v-slot:trigger>
              <MTooltip>
                <template v-slot:trigger>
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
      <template v-slot:additional-rows>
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
      <PatchAuditList ref="listRef" :fetch-fn="getPatchAuditItems" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import Moment from 'moment'
import { getPatchAuditApi } from '../../patch-management-api'
import { downloadAuditApi } from '@modules/organization/admin-audit-api'
import AuditFilterPicker from '@modules/organization/components/admin-audit/audit-filter-picker.vue'
import PatchAuditList from '@modules/organization/components/admin-audit/admin-audit-list.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import { getValueExistProperties } from '@utils/object-difference'
import Constants from '@/constants'
import datetimeFilter from '@/filters/datetime.js'

defineOptions({ name: 'PatchAudit' })

const { t, tc, __t } = useI18n()
const formatDateTime = (value) => datetimeFilter(value)
const auth = useAuthComputed()

const listRef = ref(null)
const showTimeFilter = ref(false)
let dataFilter = reactive({
  technicianIds: undefined,
  ipAddress: undefined,
  refModel: ['patch_db_settings'],
  event: undefined,
  startDate: Moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
})
const items = ref([])

function getPatchAuditItems(limit, offset) {
  return getPatchAuditApi(getValueExistProperties(dataFilter), limit, offset).then((data) => {
    items.value = data.items
    return data
  })
}

function filterChanged(data) {
  Object.assign(dataFilter, data)
  nextTick(() => {
    listRef.value.refresh()
  })
}

function refresh() {
  listRef.value.refresh()
}

function handleDownload(data) {
  const requestData = {}
  requestData.model = Constants.ADMIN_AUDIT
  requestData.exportFormat = data.exportFormat
  requestData.dataFilter = getValueExistProperties(dataFilter)
  return downloadAuditApi(requestData)
}
</script>
