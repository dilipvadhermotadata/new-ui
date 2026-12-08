<template>
  <div class="flex flex-1 flex-col">
    <MRow class="mb-2" :gutter="0">
      <MCol :size="12" class="m-align-button">
        <MButton
          id="req-log-btn"
          class="mr-2"
          variant="primary"
          @click="requestForLog(resource.id, type)"
        >
          {{ tc('request') }}
        </MButton>
      </MCol>
    </MRow>
    <FlotoCrudContainer
      ref="listRef"
      as-table
      prepend-new-item
      :columns="tableColumns"
      :fetch-fn="getAgentLogHistory"
    >
      <template v-slot:createdTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.createdTime">{{ formatDateTime(item.createdTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:updatedTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.updatedTime">{{ formatDateTime(item.updatedTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:state="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.state">{{ tc(item.state) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:actions="{ item, currentOffset }">
        <td>
          <slot name="action" :item="item">
            <MTooltip v-if="item.fileExists === true && currentOffset === 0">
              <template v-slot:trigger>
                <FlotoDownloadLink
                  :file-name="`${resource.name}_${type}_log_${moment().format(
                    'D-M-YYYY_H-m-s_a'
                  )}.zip`"
                  :url="downloadLog"
                  class="mx-2"
                >
                  <template v-slot="{ downloading }">
                    <MIcon v-if="!downloading" name="download" />
                  </template>
                </FlotoDownloadLink>
              </template>
              {{ t('download') }}
            </MTooltip>
          </slot>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'
import datetime from '@/filters/datetime'
import { getAgentsLogApi, requestLogApi } from '../../../api/discovery-agents-api'
import { useAuthStore } from '@/state/auth/authStore'

defineOptions({
  name: 'AgentLogRequestDrawer',
})

const props = defineProps({
  resource: { type: Object, required: true },
  type: {
    type: String,
    default() {
      return 'agent'
    },
  },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()
const authStore = useAuthStore()

const listRef = ref(null)

const formatDateTime = (value) => datetime(value)

const tableColumns = [
  {
    name: `${t('requested_time')}`,
    key: 'createdTime',
  },
  {
    name: `${t('updated_time')}`,
    key: 'updatedTime',
  },
  {
    name: `${t('request_status')}`,
    key: 'state',
  },
  {
    name: `${tc('action')}`,
    key: 'actions',
    minWidth: '200px',
  },
]

const downloadLog = computed(() => {
  if (authStore.accessToken && props.type === 'agent') {
    return `/agent/log/download/${props.resource.id}`
  } else if (authStore.accessToken && props.type === 'rdp_agent') {
    return `/rdpagent/log/download/${props.resource.id}`
  } else if (authStore.accessToken && props.type === 'integration_connector') {
    return `/integration_connector/log/download/${props.resource.id}`
  } else if (authStore.accessToken && props.type === 'poller') {
    return `/poller/log/download/${props.resource.id}`
  } else {
    return undefined
  }
})

const refresh = () => {
  if (listRef.value) {
    listRef.value.refresh()
  }
}

const getAgentLogHistory = (limit, offset) => {
  return getAgentsLogApi(props.type, props.resource.id, limit, offset)
}

const requestForLog = (id, type) => {
  requestLogApi(id, type).then(() => {
    refresh()
  })
}

defineExpose({ refresh })
</script>
