<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="start-at-picker"
        v-model="schedule.startAt"
        rules="required"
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
      <FlotoFormItem
        id="time-interval-picker"
        v-model="schedule.timeInterval"
        v-model:time-unit="schedule.timeIntervalUnit"
        :rules="validationRules"
        :label="t('interval')"
      >
        <FlotoEstimatedTimePicker
          v-if="!disabled"
          v-model="schedule.timeInterval"
          v-model:time-unit="schedule.timeIntervalUnit"
          :allowed-units="allowedUnits"
          :validation="validation"
          as-input
        />
        <template v-else>
          {{ schedule.timeInterval }} {{ tc(schedule.timeIntervalUnit, 2) }}
        </template>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getValidationRulesForIntervalTime } from './utils'

defineOptions({
  name: 'IntervalInput',
})

// Props
const props = defineProps({
  modelValue: { type: Object, default: undefined },
  disabled: { type: Boolean, required: false },
  allowedUnits: {
    type: Array,
    default() {
      return ['hours', 'days']
    },
  },
  validation: {
    type: Object,
    default() {
      return {}
    },
  },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t, tc } = useI18n()

// Computed for v-model
const schedule = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})

// Computed validation rules
const validationRules = computed(() => {
  const unit = schedule.value?.timeIntervalUnit
  const base = getValidationRulesForIntervalTime(unit)
  const { min, max } = props.validation[unit] || props.validation || {}

  return {
    required: true,
    nonzero: true,
    ...base,
    ...(min !== undefined && { min_value: min }),
    ...(max !== undefined && { max_value: max }),
  }
})

// Helper function to format datetime (replacing Vue 2 filter)
const formatDatetime = (value) => {
  return datetime(value)
}
</script>
