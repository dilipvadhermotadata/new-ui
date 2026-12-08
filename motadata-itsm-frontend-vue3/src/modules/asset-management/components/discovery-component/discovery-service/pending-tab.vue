<template>
  <div class="flex flex-col flex-1">
    <div class="mb-3 flex items-center">
      <MButton id="refresh-btn" variant="default" class="mr-2" @click="handleRefresh">
        <MIcon class="mx-1" name="sync"></MIcon> {{ tc('refresh') }}
      </MButton>
      <StopDiscoveryServiceBtn
        message="asset_scan_process"
        :handle-stop-discovery-service="handleStop"
        :disabled="!Object.keys(details).length"
      />
    </div>
    <div
      v-if="Object.keys(details).length > 0"
      class="p-3 bg-gradient rounded bordered border-neutral-light"
    >
      <MRow>
        <MCol :size="3">
          <FlotoFormItemReadOnly :label="t('scan_name')">
            {{ details.networkName || '---' }}
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :size="3">
          <FlotoFormItemReadOnly :label="t('scan_type')">
            {{ details.networkScanType ? __tc(details.networkScanType) : '---' }}
            ({{ details.scanPurpose ? __tc(details.scanPurpose) : '---' }})
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :size="3">
          <FlotoFormItemReadOnly :label="t('start_date')">
            <template v-if="details.networkScanStartDate">
              {{ datetime(details.networkScanStartDate, undefined, true) }}
            </template>
            <template v-else>---</template>
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :size="3">
          <FlotoFormItemReadOnly :label="t('submitted_by')">
            <FlotoTechnicianPicker
              v-if="details.networkScanSubmittedBy"
              :model-value="details.networkScanSubmittedBy"
              disabled
            />
            <template v-else>---</template>
          </FlotoFormItemReadOnly>
        </MCol>
      </MRow>
    </div>
    <div v-if="Object.keys(details).length > 0" class="flex flex-col flex-1 mt-4">
      <ProgressHistory :key="refreshCount" :parent-id="parentId" :item="details" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { errorToast, successToast } from '@ui'
import {
  getDiscoveryProgressApi,
  stopPollerDiscoveryServiceApi,
} from '@/modules/asset-management/api/discovery-progress-api'
import ProgressHistory from './progress-history.vue'
import StopDiscoveryServiceBtn from './stop-discovery-service-btn.vue'
import datetime from '@/filters/datetime.js'

defineOptions({ name: 'PendingTab' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  parentId: { type: Number, default: undefined },
})

const details = ref({})
const refreshCount = ref(1)

function getDiscoveryProgress(limit, offset) {
  return getDiscoveryProgressApi(
    {
      statuses: ['pending'],
      pollerId: props.parentId > 0 ? [props.parentId] : [0],
    },
    limit,
    offset
  ).then((data) => {
    details.value = data.items[0] || {}
  })
}

function handleRefresh() {
  getDiscoveryProgress()
  refreshCount.value = refreshCount.value + 1
}

function handleStop() {
  return stopPollerDiscoveryServiceApi(details.value.id).then((data) => {
    if (data) {
      successToast(__tc('scan_stop_successfully'))
    } else {
      errorToast(__tc('no_running_process'))
    }
  })
}

onMounted(() => {
  getDiscoveryProgress()
})
</script>
