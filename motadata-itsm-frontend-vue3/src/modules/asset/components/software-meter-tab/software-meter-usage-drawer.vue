<template>
  <FlotoAnchorLink :aria-label="`${t('meter_info')}`" @click="triggerDrawer">
    <slot>
      <MTooltip>
        <template #trigger>
          <a class="mr-2">
            <MIcon name="gauge" />
          </a>
        </template>
        {{ t('meter_info') }}
      </MTooltip>
    </slot>
    <FlotoDrawer v-model:open="isDrawerOpen" class="flex" @hide="handleHide">
      <template #title> {{ t('meter_info') }}: {{ resource.name }} </template>
      <MRow class="items-center px-4" :gutter="0">
        <div class="flex flex-1 items-center">
          <FlotoForm ref="formRef" class="flex items-center" @submit="handleSearchSubmit">
            <MCol auto-size class="pr-2">
              <FlotoFormItem
                v-model="startDate"
                :label="t('from')"
                :rules="{
                  required: true,
                  nonzero: true,
                  // eslint-disable-next-line
                  max_date: endDate,
                }"
              >
                <FlotoDatePicker
                  v-model="startDate"
                  :allow-clear="false"
                  :max-date="endDate"
                  :show-time="false"
                />
              </FlotoFormItem>
            </MCol>
            <MCol auto-size class="pr-2">
              <FlotoFormItem
                v-model="endDate"
                :rules="{
                  required: true,
                  nonzero: true,
                  // eslint-disable-next-line
                  min_date: startDate,
                }"
                :label="t('to')"
              >
                <FlotoDatePicker
                  v-model="endDate"
                  :allow-clear="false"
                  :min-date="startDate"
                  :show-time="false"
                  end-of-day
                />
              </FlotoFormItem>
            </MCol>
            <template #submit>
              <span />
            </template>
          </FlotoForm>
          <MButton class="mt-2 ml-3" :loading="processing" @click="submitForm">
            {{ t('search') }}
          </MButton>
        </div>
      </MRow>
      <MDivider />
      <MRow>
        <MCol v-if="usageInfo.usageDuration" :size="12">
          <BoxNode
            :title="`${t('total_usage_duration')}`"
            :shadow="false"
            :count="formatDuration(usageInfo.usageDuration)"
          />
        </MCol>
      </MRow>
      <MDivider v-if="usageInfo.usageDuration" />
      <PaginatedCrud
        :key="renderCount"
        ref="listRef"
        as-table
        :scrollable="false"
        immediate
        :fetch-fn="getSoftwareUsage"
        :columns="tableColumns"
        :selectable="false"
        :show-no-data="false"
      >
        <template #form>
          <span />
        </template>
        <template #dayWiseUsage="{ item }">
          <td class="text-ellipsis">
            {{ formatDateTime(item.dayWiseUsage, false) }}
          </td>
        </template>
        <template #usageDuration="{ item }">
          <td class="text-ellipsis">
            {{ formatDuration(item.usageDuration) }}
          </td>
        </template>
        <!-- <template #lastUsedTime="{ item }">
          <td class="text-ellipsis">
            <template v-if="item.lastUsedTime">
              {{ formatDateTime(item.lastUsedTime) }}
            </template>
            <template v-else>---</template>
          </td>
        </template> -->
        <template #default="slotData">
          <slot v-bind="slotData"></slot>
        </template>
      </PaginatedCrud>
      <template #trigger>
        <span />
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BoxNode from '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue'
import Moment from 'moment'
import PaginatedCrud from '@/components/paginated-crud.vue'
import { getSoftwareUsageApi } from '../../software-meter-api'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  agentId: { type: Number, required: true },
  resource: {
    type: Object,
    default: () => ({}),
  },
})

// Composables
const { t, tc } = useI18n()

// Refs
const formRef = ref(null)
const listRef = ref(null)
const isDrawerOpen = ref(false)
const processing = ref(false)
const getDefaultStartDate = () => Moment().subtract(7, 'days').startOf('day').unix() * 1000
const getDefaultEndDate = () => Moment().endOf('day').unix() * 1000
const startDate = ref(getDefaultStartDate())
const endDate = ref(getDefaultEndDate())
const renderCount = ref(1)
const usageInfo = ref({})

// Computed
const tableColumns = computed(() => [
  // {
  //   name: tc('start_time'),
  //   key: 'startTime',
  // },
  // {
  //   name: tc('end_time'),
  //   key: 'endTime',
  // },
  // {
  //   name: tc('usage_count'),
  //   key: 'usageCount',
  // },
  {
    name: tc('date'),
    key: 'dayWiseUsage',
  },
  {
    name: tc('usage_duration'),
    key: 'usageDuration',
  },
  // {
  //   name: tc('last_used'),
  //   key: 'lastUsedTime',
  // },
])

// Methods
const submitForm = () => {
  if (processing.value) {
    return
  }
  formRef.value?.submit()
}

const handleSearchSubmit = () => {
  renderCount.value += 1
}

function formatDateTime(value) {
  return datetime(value, false)
}

function formatDuration(value) {
  return duration(value)
}

const getSoftwareUsage = () => {
  processing.value = true
  return getSoftwareUsageApi(props.resourceId, props.agentId, {
    startDate: startDate.value,
    endDate: endDate.value,
  })
    .then((data) => {
      processing.value = false
      usageInfo.value = { usageDuration: data.usageDuration }
      return data.items || []
    })
    .catch(() => {
      processing.value = false
      usageInfo.value = {}
    })
}

const triggerDrawer = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 200)
}

const handleHide = () => {
  setTimeout(() => {
    isDrawerOpen.value = false
    // Reset after the close animation; this component instance is reused for the next open.
    startDate.value = getDefaultStartDate()
    endDate.value = getDefaultEndDate()
  }, 400)
}
</script>
