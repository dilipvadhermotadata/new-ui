<template>
  <MRow>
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
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import Moment from 'moment'
import TimeInput from './time-input.vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'DailyInput',
})

// Props
const props = defineProps({
  modelValue: { type: Object, default: undefined },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()

// Computed for v-model
const schedule = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})

// Helper function to format datetime (replacing Vue 2 filter)
const formatDatetime = (value) => {
  return datetime(value)
}
</script>
