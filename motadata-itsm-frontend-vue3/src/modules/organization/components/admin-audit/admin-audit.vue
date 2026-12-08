<template>
  <FlotoFixedView>
    <FlotoPageHeader :use-divider="!hideTitle" :title="hideTitle ? undefined : auditTitle">
      <template #after-title>
        <div class="inline-flex items-center">
          <small class="mx-1 text-light">
            {{ formatDate(dataFilter.startDate) }} -
            {{ formatDate(dataFilter.endDate) }}
          </small>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            class="mx-1"
            @click="showTimeFilter = !showTimeFilter"
          >
            <MIcon name="filter" size="md" />
          </MButton>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            class="mx-1"
            @click="refresh"
          >
            <MIcon name="sync" size="md" />
          </MButton>
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="t('download')"
            class="mx-1"
            :header="`${t('download')}`"
            :file-name="auditFileName"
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
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 pl-2 pr-2 tags-row">
            <AuditFilterPicker
              v-model="dataFilter"
              :allowed-fields="['technicianIds', 'displayName', 'ipAddress', 'auditString']"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <AdminAuditList ref="listRef" :fetch-fn="getAdminAuditItems" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { getAdminAuditApi, downloadAuditApi } from '../../admin-audit-api'
import { getValueExistProperties } from '@utils/object-difference'
import datetime from '@/filters/datetime'
import Moment from 'moment'
import AuditFilterPicker from './audit-filter-picker.vue'
import AdminAuditList from './admin-audit-list.vue'
import ExportButton from '@modules/reports/components/export-button.vue'

defineOptions({ name: 'AdminAudit' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  // Security page surfaces this tab as a sidebar item whose AdminPageHeader already
  // shows the title, so hide the in-component one to avoid a duplicate header.
  hideTitle: { type: Boolean, default: false },
})

const { t, tc, __t } = useI18n()

const listRef = ref(null)
const showTimeFilter = ref(false)
const items = ref([])
let dataFilter = reactive({
  technicianIds: undefined,
  ipAddress: undefined,
  refModel:
    props.moduleName === Constants.AGENT
      ? ['agent', 'endpoint_scope', 'remote_agent_actions']
      : props.moduleName === Constants.INTEGRATION_CONNECTOR
        ? ['integration_connector']
        : undefined,
  event: undefined,
  auditString: undefined,
  startDate: Moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
  excludedModels:
    [Constants.AGENT, Constants.INTEGRATION_CONNECTOR].indexOf(props.moduleName) !== -1
      ? []
      : [
          'patch_db_settings',
          'agent',
          'endpoint_scope',
          'integration_connector',
          'remote_agent_actions',
          'vuln_settings',
        ],
})

const auditTitle = computed(() => {
  return props.moduleName === Constants.AGENT
    ? tc('agent_audit')
    : props.moduleName === Constants.INTEGRATION_CONNECTOR
      ? tc('integration_connector_audit')
      : tc('configuration_activity')
})

const auditFileName = computed(() => {
  return props.moduleName === Constants.AGENT
    ? __t('agent_audit')
    : props.moduleName === Constants.INTEGRATION_CONNECTOR
      ? tc('integration_connector_audit')
      : __t('configuration_audit')
})

function formatDate(timestamp) {
  return datetime(timestamp)
}

function getAdminAuditItems(limit, offset) {
  return getAdminAuditApi(getValueExistProperties(dataFilter), limit, offset).then((data) => {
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
  requestData.refModel = dataFilter.refModel
  requestData.dataFilter = getValueExistProperties({
    ...dataFilter,
    ...([Constants.INTEGRATION_CONNECTOR, Constants.AGENT].indexOf(props.moduleName) === -1
      ? {
          excludedModels: [
            'patch_db_settings',
            'agent',
            'endpoint_scope',
            'integration_connector',
            'remote_agent_actions',
            'vuln_settings',
          ],
        }
      : {}),
  })
  return downloadAuditApi(requestData)
}
</script>
