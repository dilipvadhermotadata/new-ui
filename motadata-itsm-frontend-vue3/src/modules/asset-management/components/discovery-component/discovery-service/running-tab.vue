<template>
  <div class="flex flex-col flex-1">
    <div class="flex items-center mb-3">
      <MButton
        id="refresh-btn"
        variant="default"
        class="mr-2 !flex items-center"
        @click="handleRefresh"
      >
        <MIcon name="sync"></MIcon> {{ tc('refresh') }}
      </MButton>
      <StopDiscoveryServiceBtn
        v-if="!parentId"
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
    <div v-if="Object.keys(details).length > 0" class="!flex flex-col flex-1 mt-4">
      <ProgressHistory
        :key="refreshCount"
        :parent-id="parentId"
        :item="details"
        :asset-ci-title="assetCiTitleValue"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { errorToast, successToast } from '@ui'
import {
  getDiscoveryProgressApi,
  stopDiscoveryServiceApi,
} from '@/modules/asset-management/api/discovery-progress-api'
import ProgressHistory from './progress-history.vue'
import StopDiscoveryServiceBtn from './stop-discovery-service-btn.vue'
import { assetCiTitle } from '../../../helpers/asset-ci-label'
import datetime from '@/filters/datetime.js'

defineOptions({ name: 'RunningTab' })

const { t, tc, __tc } = useI18n()
const { availableModules } = useLicenseComputed()

const props = defineProps({
  parentId: { type: Number, default: undefined },
})

const details = ref({})
const refreshCount = ref(1)

const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(Constants.CMDB) >= 0
})

const assetCiTitleValue = computed(() => {
  return assetCiTitle(hasAssetModule.value, hasCmdbModule.value)
})

function getDiscoveryProgress(limit, offset) {
  return getDiscoveryProgressApi(
    {
      statuses: ['running'],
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
  return stopDiscoveryServiceApi().then((data) => {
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
