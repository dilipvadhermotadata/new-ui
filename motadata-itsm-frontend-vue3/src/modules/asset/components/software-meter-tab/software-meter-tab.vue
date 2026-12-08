<template>
  <FlotoContentLoader :loading="loading">
    <div class="flex flex-col flex-1 overflow-x-hidden">
      <!-- Title and actions share the reference's one heading row, which it
           titles "Usage metering" above the usage tiles. -->
      <div class="flex items-center gap-2 mb-4">
        <MIcon name="gauge" size="md" class="text-neutral-light shrink-0" />
        <h3 class="overview-card-title">{{ t('usage_metering') }}</h3>
        <span v-if="!disabled" class="ml-auto flex items-center gap-2">
          <StartStopSoftwareMeterBtn
            v-if="meterData"
            :is-running="!meterData.disabled"
            :handle-action="($event) => handleStartStopMeter({ disabled: !meterData.disabled })"
          />
          <ResetSoftwareMeterBtn v-if="meterData" :handle-reset="handleResetMeter" />
          <MTooltip placement="topLeft">
            <template #trigger>
              <MButton
                variant="neutral"
                :aria-label="`${meterData ? tc('re_configure') : tc('configure_meter')}`"
                class="!flex !justify-center button-primary rounded !items-center !p-2"
                @click="handleShowDrawer"
              >
                <MIcon name="plus" size="lg" />
              </MButton>
            </template>
            {{ meterData ? tc('re_configure') : tc('configure_meter') }}
          </MTooltip>
        </span>
      </div>
      <!-- The flat tinted tiles the reference uses here — same block the
           Overview tab's Software Meter card renders. -->
      <div v-if="usageTiles.length" class="overview-tiles mb-4">
        <BoxNode
          v-for="tile in usageTiles"
          :key="tile.label"
          variant="tile"
          :title="tile.label"
          :count="tile.value"
        />
      </div>
      <DiscoveryAgentsList
        v-if="meterData"
        :key="renderCount"
        class="mt-1"
        :hidden-columns="['lastRefreshCallTime']"
        hide-setting-btn
        has-actions
        searchable
        selectable
        :fetch-fn="getSoftwareMeterAgents"
        :bulk-delete-fn="handleBulkDelete"
      >
        <template #action="{ item, stickAction, unstickAction }">
          <div class="flex">
            <SoftwareMeterUsageDrawer
              :agent-id="item.id"
              :resource-id="resourceId"
              :resource="item"
              class="mx-2"
            />
            <FlotoDeleteBtn
              v-if="!disabled"
              :message="t('confirm_remove_item', { item: tc('meter') })"
              @trigger="stickAction"
              @cancel="unstickAction"
              @confirm="handleRemoveAgent(item)"
            >
              <MTooltip>
                <template #trigger>
                  <MIcon name="trash-alt" />
                </template>
                {{ t('remove') }}
              </MTooltip>
            </FlotoDeleteBtn>
          </div>
        </template>
      </DiscoveryAgentsList>
      <FlotoDrawer :open="showDrawer" width="65%" @hide="hideDrawer">
        <template #title>
          {{ meterData ? tc('re_configure') : tc('configure') }}
          {{ tc('meter') }}
        </template>
        <DiscoveryAgentsList
          selectable
          searchable
          hide-setting-btn
          :exclude-items-by-id="excludeItemsById"
          :has-actions="false"
          :fetch-fn="getAgentBasedSoftwareMeters"
          show-search-selector
          selectable-search
          @selection-change="setSelectedItems"
        />
        <template #actions="{ hide }">
          <MButton
            :disabled="selectedItems.length === 0"
            outline
            class="mx-1"
            :loading="processing"
            @click="handleConfigure"
          >
            {{ t('update') }}
          </MButton>
          <MButton variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoDrawer>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import duration from '@/filters/duration'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import BoxNode from '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue'
import DiscoveryAgentsList from '@/modules/asset-management/components/discovery-component/discovery-agents-list.vue'
import StartStopSoftwareMeterBtn from './start-stop-software-meter-btn.vue'
import ResetSoftwareMeterBtn from './reset-software-meter-btn.vue'
import SoftwareMeterUsageDrawer from './software-meter-usage-drawer.vue'
import {
  getSoftwareMeterAgentsApi,
  getSoftwareMeterApi,
  createSoftwareMeterApi,
  updateSoftwareMeterApi,
  toggleSoftwareMeterApi,
  resetSoftwareMeterApi,
  bulkDeleteSoftwareMeterAgentApi,
  getAgentBasedSoftwareMetersApi,
} from '../../software-meter-api'

defineOptions({
  name: 'SoftwareMeterTab',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

// Formatter functions
const formatDuration = (value) => duration(value)
const formatDateTime = (value) => datetime(value)
const formatTimeago = (value) => timeago(value)

// Reactive data
const loading = ref(true)
const meterData = ref(null)
const showDrawer = ref(false)
const selectedItems = ref([])
const processing = ref(false)
const renderCount = ref(1)
const usageInfo = ref({})

const usageTiles = computed(() => {
  const info = usageInfo.value || {}
  return [
    info.usageDuration && {
      label: t('total_usage_duration'),
      value: formatDuration(info.usageDuration),
    },
    info.lastUsedTime && {
      label: tc('last_used'),
      value: `${formatDateTime(info.lastUsedTime)} (${formatTimeago(info.lastUsedTime)})`,
    },
  ].filter(Boolean)
})

// Computed properties
const excludeItemsById = computed(() => {
  if (meterData.value) {
    return meterData.value.agentIds || []
  }
  return []
})

// Methods
const getMeterData = () => {
  getSoftwareMeterApi(props.resourceId)
    .then((data) => {
      meterData.value = data
      loading.value = false
      nextTick(() => {
        renderCount.value += 1
      })
    })
    .catch(() => {
      meterData.value = null
      showDrawer.value = false
      selectedItems.value = []
      processing.value = false
      loading.value = false
      usageInfo.value = {}
      nextTick(() => {
        renderCount.value += 1
      })
    })
}

const getSoftwareMeterAgents = (searchCriterias, filters, limit, offset) => {
  return getSoftwareMeterAgentsApi(searchCriterias, props.resourceId, limit, offset).then(
    (data) => {
      usageInfo.value = {
        usageCount: data.usageCount,
        usageDuration: data.usageDuration,
        lastUsedTime: data.lastUsedTime,
      }
      return {
        items: data.items,
        total: data.total,
      }
    }
  )
}

const getAgentBasedSoftwareMeters = (
  searchCriterias = {},
  filters,
  limit,
  offset,
  additionalParams = {}
) => {
  return getAgentBasedSoftwareMetersApi(props.resourceId, searchCriterias, limit, offset, {
    ...additionalParams,
  })
}

const handleResetMeter = () => {
  return resetSoftwareMeterApi(props.resourceId).then(() => {
    getMeterData()
  })
}

const handleStartStopMeter = (data) => {
  return toggleSoftwareMeterApi(props.resourceId, data).then((response) => {
    meterData.value = response
  })
}

const handleBulkDelete = (selectedItemIds) => {
  return bulkDeleteSoftwareMeterAgentApi(props.resourceId, selectedItemIds).then(() => {
    getMeterData()
  })
}

const handleShowDrawer = () => {
  setTimeout(() => {
    showDrawer.value = true
  }, 250)
}

const hideDrawer = () => {
  showDrawer.value = false
}

const setSelectedItems = (items) => {
  selectedItems.value = items
}

const handleConfigure = () => {
  if (processing.value) {
    return
  }
  processing.value = true
  const selectedIds = selectedItems.value.map(({ id }) => id)
  const requestData = {
    agentIds: meterData.value ? [...(meterData.value.agentIds || []), ...selectedIds] : selectedIds,
  }
  const apiCall = meterData.value ? updateSoftwareMeterApi : createSoftwareMeterApi
  apiCall(props.resourceId, requestData)
    .then((data) => {
      hideDrawer()
      meterData.value = data
      nextTick(() => {
        renderCount.value += 1
      })
    })
    .finally(() => {
      setTimeout(() => {
        processing.value = false
      }, 250)
    })
}

const handleRemoveAgent = (item) => {
  return bulkDeleteSoftwareMeterAgentApi(props.resourceId, [item.id]).then(() => {
    getMeterData()
  })
}

// Lifecycle
onMounted(() => {
  getMeterData()
})
</script>
