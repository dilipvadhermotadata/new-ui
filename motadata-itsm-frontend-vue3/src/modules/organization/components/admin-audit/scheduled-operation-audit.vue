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
          <slot name="actions" />
        </div>
      </template>
      <template #additional-rows>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mt-1 px-2">
            <AuditFilterPicker
              v-model="dataFilter"
              :available-modules="availableModules"
              :allowed-fields="['refModel']"
              @change="filterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>
    <ScheduledOperationAuditList ref="listRef" :fetch-fn="getScheduledOperationAuditItems" />
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { getScheduledOperationAuditListApi } from '../../admin-audit-api'
import datetime from '@/filters/datetime'
import isEqual from 'lodash/isEqual'
import Moment from 'moment'
import AuditFilterPicker from './audit-filter-picker.vue'
import ScheduledOperationAuditList from './scheduled-operation-audit-list.vue'

defineOptions({ name: 'ScheduledOperationAudit' })

const { tc } = useI18n()

const { availableModules: availableModulesInLicense } = useLicenseComputed()

const listRef = ref(null)
const showTimeFilter = ref(false)
let dataFilter = reactive({
  refModel: undefined,
  startDate: Moment().subtract(4, 'days').startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
})

const availableModules = computed(() => {
  const module = [
    ...(availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0
      ? [
          {
            text: tc('request'),
            value: Constants.REQUEST,
            key: Constants.REQUEST,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.PROBLEM) >= 0
      ? [
          {
            text: tc('problem'),
            value: Constants.PROBLEM,
            key: Constants.PROBLEM,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.CHANGE) >= 0
      ? [
          {
            text: tc('change'),
            value: Constants.CHANGE,
            key: Constants.CHANGE,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.RELEASE) >= 0
      ? [
          {
            text: tc('release'),
            value: Constants.RELEASE,
            key: Constants.RELEASE,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.PROJECT) >= 0
      ? [
          {
            text: tc('project'),
            value: Constants.PROJECT,
            key: Constants.PROJECT,
          },
        ]
      : []),
    ...(availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0
      ? [
          {
            text: tc('email_incoming_admin_audit'),
            value: Constants.EMAIL_INCOMING_ADMIN_AUDIT,
            key: Constants.EMAIL_INCOMING_ADMIN_AUDIT,
          },
          {
            text: tc('email_outgoing_admin_audit'),
            value: Constants.EMAIL_OUTGOING_ADMIN_AUDIT,
            key: Constants.EMAIL_OUTGOING_ADMIN_AUDIT,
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

function getScheduledOperationAuditItems(limit, offset) {
  const filteredData = {
    ...dataFilter,
    refModel: [dataFilter.refModel],
  }
  return getScheduledOperationAuditListApi(filteredData, limit, offset)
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
