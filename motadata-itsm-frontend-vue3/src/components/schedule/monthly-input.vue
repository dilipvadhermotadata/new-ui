<template>
  <MRow>
    <MCol :size="12">
      <FlotoFormItem
        v-model="schedule.monthlyScheduleType"
        :label="t('monthly_schedule_type')"
        rules="required"
      >
        <MRadioGroup
          v-model="schedule.monthlyScheduleType"
          as-button
          :options="monthlyScheduleTypeOptions"
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="start-at-picker"
        v-model="schedule.startAt"
        rules="required|nonzero"
        :label="t('start_at', { type: '' })"
      >
        <FlotoDatePicker
          v-if="!disabled"
          v-model="schedule.startAt"
          :min-date="Moment().valueOf()"
        />
        <template v-else>
          <span v-if="schedule.startAt">
            {{ formatDatetime(schedule.startAt) }}
          </span>
          <span v-else>---</span>
        </template>
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem id="recurring-hour-input" :label="t('time', { type: '' })">
        <TimeInput
          v-model:hour="schedule.recurringHour"
          v-model:minute="schedule.recurringStartMinute"
          :disabled="disabled"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="schedule.monthlyScheduleType === 'date'" :size="6">
      <FlotoFormItem
        id="recurring-date-picker"
        v-model="schedule.recurringDate"
        rules="required"
        :label="tc('date')"
      >
        <FlotoDropdownPicker
          v-if="!disabled"
          v-model="schedule.recurringDate"
          as-input
          :options="dateOptions"
        />
        <template v-else>
          {{
            schedule.recurringDate
              ? (dateOptions.find((o) => o.key === schedule.recurringDate) || {}).text
              : '---'
          }}
        </template>
      </FlotoFormItem>
    </MCol>
    <MCol v-if="schedule.monthlyScheduleType === 'day'" :size="6">
      <FlotoFormItem
        id="recurring-occurrence-picker"
        v-model="schedule.weekOfMonth"
        rules="required"
        :label="tc('occurrence')"
      >
        <FlotoDropdownPicker
          v-if="!disabled"
          v-model="schedule.weekOfMonth"
          as-input
          :options="occurrenceOptions"
        />
        <template v-else>
          {{
            schedule.weekOfMonth
              ? (occurrenceOptions.find((o) => o.key === schedule.weekOfMonth) || {}).text
              : '---'
          }}
        </template>
      </FlotoFormItem>
    </MCol>
    <MCol v-if="schedule.monthlyScheduleType === 'day'" :size="6">
      <FlotoFormItem
        id="recurring-day-of-week-picker"
        v-model="schedule.dayOfWeek"
        rules="required"
        :label="tc('weekday')"
      >
        <FlotoDropdownPicker
          v-if="!disabled"
          v-model="schedule.dayOfWeek"
          as-input
          :options="dayOfWeekOptions"
        />
        <template v-else>
          {{
            schedule.dayOfWeek
              ? (dayOfWeekOptions.find((o) => o.key === schedule.dayOfWeek) || {}).text
              : '---'
          }}
        </template>
      </FlotoFormItem>
    </MCol>
  </MRow>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="recurrong-month-input"
        v-model="schedule.recurringMonth"
        rules="required"
        :label="tc('months')"
      >
        <MonthInput v-model="schedule.recurringMonth" :disabled="disabled" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import Moment from 'moment'
import Range from 'lodash/range'
import TimeInput from './time-input.vue'
import MonthInput from './month-input.vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'MonthlyInput',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, required: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t, tc } = useI18n()

// Computed properties
const dateOptions = computed(() => {
  return Range(1, 32).map((d) => ({ text: d, key: d }))
})

const monthOptions = computed(() => {
  return Range(1, 13).map((d) => ({ text: d, key: d }))
})

const schedule = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})

const monthlyScheduleTypeOptions = computed(() => {
  return [
    { text: t('on_specific_date'), value: 'date' },
    { text: t('on_specific_day'), value: 'day' },
  ]
})

const occurrenceOptions = computed(() => [
  { text: t('first'), key: 'first' },
  { text: t('second'), key: 'second' },
  { text: t('third'), key: 'third' },
  { text: t('fourth'), key: 'fourth' },
  { text: t('last'), key: 'last' },
])

const dayOfWeekOptions = computed(() => [
  { text: t('monday'), key: 1 },
  { text: t('tuesday'), key: 2 },
  { text: t('wednesday'), key: 3 },
  { text: t('thursday'), key: 4 },
  { text: t('friday'), key: 5 },
  { text: t('saturday'), key: 6 },
  { text: t('sunday'), key: 7 },
])
// Helper function to format datetime (replacing Vue 2 filter)
const formatDatetime = (value) => {
  return datetime(value)
}

onMounted(() => {
  if (!schedule.value.monthlyScheduleType) {
    schedule.value.monthlyScheduleType = 'date'
  }
})
</script>
