<template>
  <div class="flex flex-col">
    <MMenu v-if="options.length > 1" class="dropdown-picker-menu">
      <MMenuItem v-for="option in options" :key="option.value">
        <MRadio
          :value="option.value"
          :checked="option.value === timeType"
          class="flex items-center"
          @click="handleValueChange(option)"
        >
          {{ option.text }}
        </MRadio>
      </MMenuItem>
    </MMenu>
    <FlotoFormItem
      v-if="timeType === 'custom' && durationOperators.indexOf(operator.value) >= 0"
      v-model="fromValue"
      rules="required|nonzero"
      vid="daytimepicker"
      :validation-label="t('value')"
    >
      <FlotoDaytimePicker
        :key="`${operator.value}-${timeType}`"
        ref="dayTimeRef"
        :model-value="fromValue"
        @update:model-value="
          (v) => {
            fromValue = v
          }
        "
        :allowed-units="['days', 'hours', 'minutes', 'months']"
        :placeholder="t('select')"
        as-input
        @timeUnit="handleDaytimeUnitChange"
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-else-if="timeType === 'custom'"
      v-model="fromValue"
      vid="fromDate"
      rules="required|nonzero"
      :validation-label="t('value')"
    >
      <FlotoDatePicker
        :model-value="fromValue"
        @change="
          (v) => {
            fromValue = v
          }
        "
        :allow-clear="false"
        :max-date="toSelectedValue"
        :show-time="allowTime"
        :get-popup-container="getPopupContainer"
        :placeholder="t('select')"
      />
    </FlotoFormItem>
    <template v-if="timeType === 'custom' && betweenOperators.indexOf(operator.value) >= 0">
      <div class="mt-1.5 mb-2 flex items-center justify-center">
        {{ t('to') }}
      </div>
      <FlotoFormItem
        v-if="timeType === 'custom' && durationOperators.indexOf(operator.value) >= 0"
        v-model="toSelectedValue"
        rules="required|nonzero"
        vid="todaytimepicker"
        :validation-label="t('value')"
      >
        <FlotoDaytimePicker
          :key="`${operator.value}-${timeType}`"
          ref="toDayTimeRef"
          :model-value="toSelectedValue"
          @update:model-value="
            (v) => {
              toSelectedValue = v
            }
          "
          :allowed-units="['days', 'hours', 'minutes', 'months']"
          :placeholder="t('select')"
          as-input
          @timeUnit="handleToDaytimeUnitChange"
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-else
        v-model="toSelectedValue"
        vid="toDate"
        rules="required|nonzero"
        :validation-label="t('value')"
      >
        <FlotoDatePicker
          :model-value="toSelectedValue"
          @change="
            (v) => {
              toSelectedValue = v
            }
          "
          :allow-clear="false"
          :min-date="fromValue"
          :show-time="allowTime"
          :get-popup-container="getPopupContainer"
          :placeholder="t('select')"
        />
      </FlotoFormItem>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { durationOperators, betweenOperators } from '@data/operator'
import Constants from '@constants'

defineOptions({ name: 'CreatedTime' })

// i18n
const { t } = useI18n()

// Props
const props = defineProps({
  type: { type: String, required: true },
  moduleName: { type: String, required: true },
  value: { type: [Number, String], default: undefined },
  toValue: { type: [Number, String], default: undefined },
  operator: { type: [Object, String], required: true },
  // Date-only fields must keep emitting a start-of-day timestamp, so time is opt-in per field.
  allowTime: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:value', 'update:toValue'])

// Local state
const timeType = ref('custom')
const fromValue = ref(props.value)
const toSelectedValue = ref(props.toValue)

// Template refs for daytime pickers
const dayTimeRef = ref(null)
const toDayTimeRef = ref(null)

// Initialize options and timeType
const getOverDueOptions = () => [
  { text: t('overdue'), value: 'overdue' },
  { text: t('today'), value: 'today' },
  { text: t('tomorrow'), value: 'tomorrow' },
  { text: t('this_week'), value: 'this_week' },
  { text: t('this_month'), value: 'this_month' },
  { text: t('custom'), value: 'custom' },
]

const getCreatedAtOptions = () => {
  if (props.moduleName === Constants.CONTRACT) {
    return [
      { text: t('this_week'), value: 'this_week' },
      { text: t('this_month'), value: 'this_month' },
      { text: t('last_week'), value: 'last_week' },
      { text: t('last_month'), value: 'last_month' },
      { text: t('custom'), value: 'custom' },
    ]
  }
  return [
    ...(props.moduleName !== Constants.PURCHASE &&
    props.moduleName !== Constants.SOFTWARE_LICENSE &&
    props.type === 'createdTime'
      ? [
          { text: t('last_1_hours'), value: 'last_1_hours' },
          { text: t('last_8_hours'), value: 'last_8_hours' },
          { text: t('last_24_hours'), value: 'last_24_hours' },
        ]
      : []),
    { text: t('today'), value: 'today' },
    { text: t('this_week'), value: 'this_week' },
    { text: t('this_month'), value: 'this_month' },
    { text: t('last_week'), value: 'last_week' },
    { text: t('last_month'), value: 'last_month' },
    { text: t('custom'), value: 'custom' },
  ]
}

// Picking a preset under these operators swaps the operator to Equals (value-input), so they
// list Custom only.
const options = computed(() => {
  if (['between', ...durationOperators].indexOf(props.operator?.value) >= 0) {
    return [{ text: t('custom'), value: 'custom' }]
  }
  return props.type === 'dueBy' ? getOverDueOptions() : getCreatedAtOptions()
})

if (props.value) {
  timeType.value = /^[a-z]/.test(props.value) ? props.value : 'custom'
} else {
  timeType.value =
    (options.value[0] || {}).value || (props.type === 'dueBy' ? 'overdue' : 'last_1_hours')
  // 'custom' is not a filter value; emitting it would trigger the same swap.
  if (timeType.value !== 'custom') {
    emit('update:value', timeType.value)
  }
}

// Methods
function handleDaytimeUnitChange(unit) {
  if (toDayTimeRef.value && typeof toDayTimeRef.value.setTimeUnit === 'function') {
    toDayTimeRef.value.setTimeUnit(unit)
  }
}
function handleToDaytimeUnitChange(unit) {
  if (dayTimeRef.value && typeof dayTimeRef.value.setTimeUnit === 'function') {
    dayTimeRef.value.setTimeUnit(unit)
  }
}
function getPopupContainer() {
  return document.body
}
function handleValueChange($event) {
  timeType.value = $event.value
  if (timeType.value !== 'custom') {
    emit('update:value', timeType.value)
  } else {
    const v = fromValue.value || undefined
    if (/^[a-z]/.test(v)) {
      fromValue.value = undefined
    }
    emit('update:value', /^[a-z]/.test(v) ? undefined : v)
  }
}

watch(
  () => fromValue.value,
  (newValue) => {
    emit('update:value', newValue)
  }
)
watch(
  () => toSelectedValue.value,
  (newValue) => {
    emit('update:toValue', newValue)
  }
)
watch(
  () => timeType.value,
  (newValue, prevValue) => {
    if (newValue !== prevValue && newValue === 'custom') {
      fromValue.value = undefined
      toSelectedValue.value = undefined
    }
  }
)
watch(
  () => props.operator?.value,
  (newValue, prevValue) => {
    if (['between', ...durationOperators].indexOf(newValue) >= 0) {
      timeType.value = 'custom'
      fromValue.value = undefined
      toSelectedValue.value = undefined
    }
    if (newValue !== prevValue && timeType.value === 'custom') {
      fromValue.value = undefined
      toSelectedValue.value = undefined
    }
  }
)
</script>
