<template>
  <FlotoFixedView>
    <FlotoPageHeader>
      <template #after-title>
        <div class="inline-flex items-center">
          <small>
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
          <MButton shape="circle" variant="neutral-lighter" :shadow="false" @click="refresh">
            <MIcon name="sync" size="md" />
          </MButton>
          <slot name="actions" />
        </div>
      </template>
      <template #additional-rows>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-2">
            <AuditFilterPicker
              v-model="dataFilter"
              :available-modules="availableModules"
              :allowed-fields="['technicianIds', 'displayName', 'refModel']"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <FlotoScrollView class="h-full">
      <AdminAuditList ref="listRef" :fetch-fn="getPiiAuditItems" :hidden-columns="['ipAddress']" />
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { getPiiAuditApi } from '../../admin-audit-api'
import datetime from '@/filters/datetime'
import isEqual from 'lodash/isEqual'
import Moment from 'moment'
import AuditFilterPicker from './audit-filter-picker.vue'
import AdminAuditList from './admin-audit-list.vue'

defineOptions({ name: 'PiiAudit' })

const { tc } = useI18n()

const { availableModules: availableModulesInLicense } = useLicenseComputed()

const listRef = ref(null)
const showTimeFilter = ref(false)
let dataFilter = reactive({
  technicianIds: undefined,
  refModel: undefined,
  event: undefined,
  startDate: Moment().subtract(5, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
  excludedModels: [
    'patch_db_settings',
    'agent',
    'endpoint_scope',
    'remote_agent_actions',
    'vuln_settings',
  ],
})

const availableModules = computed(() => {
  const module = [
    {
      text: tc('user'),
      value: Constants.USER,
      key: Constants.USER,
    },
    ...(availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0
      ? [
          {
            text: tc('request'),
            value: Constants.REQUEST,
            key: Constants.REQUEST,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.SERVICE_CATALOG) >= 0
      ? [
          {
            text: tc('service_catalog'),
            value: Constants.SERVICE_CATALOG,
            key: Constants.SERVICE_CATALOG,
          },
        ]
      : []),
  ]
  return module
})

watch(
  availableModules,
  (newValue, prevValue) => {
    if (!isEqual(newValue, prevValue)) {
      dataFilter.refModel = newValue[0].key
    }
  },
  { immediate: true }
)

function formatDate(timestamp) {
  return datetime(timestamp)
}

function getPiiAuditItems(limit, offset) {
  const filteredData = {
    ...dataFilter,
    refModel: [dataFilter.refModel],
  }
  return getPiiAuditApi(filteredData, limit, offset)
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
</script>
