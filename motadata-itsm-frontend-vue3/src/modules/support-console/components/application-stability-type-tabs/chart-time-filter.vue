<template>
  <FlotoForm ref="formRef" @submit="applyChanges">
    <MRow
      class="bg-gradient py-1 items-center border border-solid border-neutral-light px-3"
      :gutter="0"
    >
      <MCol auto-size class="mr-2">
        <FlotoFormItem id="time-filter-picker" :label="t('only_time_filter')">
          <FlotoDropdownPicker
            v-model="data.timeType"
            as-input
            :options="dateTimeOptions"
            :allow-clear="false"
            :get-popup-container="getPopupContainer"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="data.timeType === 'custom'" auto-size class="mr-2">
        <FlotoFormItem
          id="start-date-picker"
          v-model="data.startDate"
          :label="t('start_date')"
          hide-message
          :rules="{
            required: true,
            max_date: data.endDate,
          }"
        >
          <FlotoDatePicker v-model="data.startDate" :allow-clear="false" :max-date="data.endDate" />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="data.timeType === 'custom'" auto-size class="mr-2">
        <FlotoFormItem
          id="end-date-picker"
          v-model="data.endDate"
          hide-message
          :label="t('end_date')"
          :rules="{
            required: true,
            min_date: data.startDate,
          }"
        >
          <FlotoDatePicker v-model="data.endDate" :allow-clear="false" :min-date="data.startDate" />
        </FlotoFormItem>
      </MCol>
      <MCol auto-size class="mt-2 mr-2">
        <MButton id="apply-btn" @click="submitForm">{{ t('apply') }}</MButton>
      </MCol>
    </MRow>
    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, watch, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getDateRangeFromOption } from '@modules/dashboard/helpers/data-filters'

defineOptions({ name: 'ChartTimeFilter' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'change', 'close'])

const formRef = ref(null)

const dateTimeOptions = [
  { text: tc('today'), key: 'today' },
  { text: tc('last7days'), key: 'last_7_days' },
  { text: tc('last15days'), key: 'last_15_days' },
  { text: tc('last30days'), key: 'last_30_days' },
  { text: tc('thisweek'), key: 'this_week' },
  { text: tc('thismonth'), key: 'this_month' },
  { text: tc('last_week'), key: 'last_week' },
  { text: tc('last_month'), key: 'last_month' },
  { text: tc('custom'), key: 'custom' },
]

const data = ref({
  ...props.modelValue,
})

watch(
  () => props.modelValue,
  () => {
    data.value = { ...props.modelValue }
  }
)

function submitForm() {
  formRef.value.submit()
}

function applyChanges() {
  let result = {
    ...data.value,
  }
  if (result.timeType !== 'custom') {
    const timeRange = getDateRangeFromOption(result.timeType)
    result = {
      ...result,
      ...(timeRange || {}),
    }
  }
  emit('change', result)
  emit('close')
}

function getPopupContainer() {
  const instance = getCurrentInstance()
  const element = instance?.proxy?.$el?.closest('.ant-modal-body')
  if (element) {
    return element
  }
  return document.body
}
</script>
