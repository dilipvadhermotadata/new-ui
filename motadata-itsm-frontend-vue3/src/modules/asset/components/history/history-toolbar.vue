<template>
  <div class="history-toolbar flex items-center mb-3">
    <FlotoDropdownPicker
      v-if="tabOptions.length"
      id="history-type-picker"
      :model-value="type"
      :options="tabOptions"
      :allow-clear="false"
      as-input
      class="history-type-picker w-[200px]"
      @update:model-value="emit('update:type', $event)"
    />
    <span class="flex-1" />
    <span class="text-md text-light mr-2">
      {{ datetime(startDate) }} -
      {{ datetime(endDate) }}
    </span>
    <MPopover trigger="click" placement="bottomRight" :overlay-style="{ width: '300px' }">
      <template v-slot:trigger>
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              id="filter-btn"
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              class="mr-1"
            >
              <MIcon name="filter" />
            </MButton>
          </template>
          {{ tc('filter') }}
        </MTooltip>
      </template>
      <template v-slot:content="{ hide }">
        <!-- Calendars must stay inside the overlay: a body-portalled panel counts
             as an outside click and closes the popover mid-edit. -->
        <FlotoForm ref="formRef" @submit="applyFilter(hide)">
          <FlotoFormItem
            id="from-picker"
            :model-value="startDate"
            :label="t('from')"
            :rules="{
              // eslint-disable-next-line
              max_date: endDate,
            }"
            @update:model-value="emit('update:startDate', $event)"
          >
            <FlotoDatePicker
              :model-value="startDate"
              :allow-clear="false"
              :append-to-body="false"
              :max-date="endDate"
              @update:model-value="emit('update:startDate', $event)"
            />
          </FlotoFormItem>
          <FlotoFormItem
            id="to-picker"
            :model-value="endDate"
            :label="t('to')"
            :rules="{
              // eslint-disable-next-line
              min_date: startDate,
            }"
            @update:model-value="emit('update:endDate', $event)"
          >
            <FlotoDatePicker
              :model-value="endDate"
              :allow-clear="false"
              :append-to-body="false"
              :min-date="startDate"
              @update:model-value="emit('update:endDate', $event)"
            />
          </FlotoFormItem>
          <slot name="filters" />
          <template v-slot:submit>
            <span />
          </template>
        </FlotoForm>
        <div class="flex justify-end gap-2">
          <MButton id="clear-btn" variant="default" @click="clearFilter(hide)">
            {{ t('clear') }}
          </MButton>
          <MButton id="search-btn" :loading="loading" @click="submitForm">
            {{ t('apply') }}
          </MButton>
        </div>
      </template>
    </MPopover>
    <slot name="actions" />
  </div>
</template>

<script>
import Moment from 'moment'

// Movement and repair records can be dated ahead, so those windows straddle
// today; every other history type looks back six months.
export function getDefaultHistoryDateRange(type) {
  const forwardLooking = ['repair_history', 'movement_history'].includes(type)
  return {
    startDate:
      Moment()
        .subtract(forwardLooking ? 3 : 6, 'months')
        .startOf('day')
        .unix() * 1000,
    endDate: (forwardLooking ? Moment().add(3, 'months') : Moment()).endOf('day').unix() * 1000,
  }
}
</script>

<script setup>
import { ref } from 'vue'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'HistoryToolbar' })

const props = defineProps({
  type: { type: String, required: true },
  tabOptions: { type: Array, default: () => [] },
  startDate: { type: Number, default: undefined },
  endDate: { type: Number, default: undefined },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:type', 'update:startDate', 'update:endDate', 'apply', 'clear'])

const { t, tc } = useI18n()
const formRef = ref(null)

function submitForm() {
  if (props.loading) {
    return
  }
  formRef.value?.submit()
}

function applyFilter(hide) {
  hide()
  emit('apply')
}

function clearFilter(hide) {
  const { startDate, endDate } = getDefaultHistoryDateRange(props.type)
  emit('update:startDate', startDate)
  emit('update:endDate', endDate)
  emit('clear')
  applyFilter(hide)
}
</script>
