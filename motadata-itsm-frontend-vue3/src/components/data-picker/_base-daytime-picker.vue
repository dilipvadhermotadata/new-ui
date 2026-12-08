<template>
  <div>
    <FlotoForm layout="vertical" class="flex items-center">
      <div class="flex w-full">
        <MInputGroup compact class="!flex w-full">
          <MInputNumber
            id="day-time-picker-input"
            v-model:value="textValue"
            :disabled="disabled"
            :precision="0"
            :min="0"
            :max="maxValue"
            :placeholder="tc(currentType, 3)"
          />
          <MSelect
            v-if="durationOptions.length > 1 || allowedUnits.length"
            v-model:value="currentType"
            :placeholder="t('select')"
            :options="durationOptions"
            as-input
            :disabled="durationOptions.length === 1"
            :dropdown-match-select-width="false"
            :allow-clear="false"
            class="!flex-shrink-0 min-w-[100px] !h-8"
            :class="dayTimeTriggerStyle"
            input-classes="rounded-tl-none rounded-bl-none"
            dropdown-class-name="daytime-picker-dropdown"
            @change="handleTimeUnitChange"
          >
          </MSelect>
        </MInputGroup>
      </div>
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUpdated } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoDaytimePicker',
})

const props = defineProps({
  disabled: { type: Boolean, default: false },
  value: { type: Number, default: 0 },
  modelValue: { type: Number, default: 0 },
  dayTimeTriggerStyle: {
    type: Object,
    default() {
      return {}
    },
  },
  allowedUnits: {
    type: Array,
    default() {
      return []
    },
  },
  maxDays: {
    type: Number,
    default: 365,
  },
})

const emit = defineEmits(['change', 'timeUnit', 'descriptionValue', 'update:modelValue'])

const { tc, t } = useI18n()

const textValue = ref(undefined)
const currentType = ref((props.allowedUnits || []).length ? props.allowedUnits[0] : 'hours')
const timeUnit = ref(0)
const isUnitChanging = ref(false)

// Use modelValue if provided, otherwise fallback to value (Vue 2 compatibility)
const currentValue = computed(() => {
  return props.modelValue !== undefined ? props.modelValue : props.value
})

const maxValue = computed(() => {
  if (currentType.value === 'hours') {
    return 720
  }
  if (currentType.value === 'days') {
    return props.maxDays
  }
  if (currentType.value === 'minutes') {
    return 43200
  }
  if (currentType.value === 'months') {
    return 12
  }
  return undefined
})

const durationOptions = computed(() => {
  let allOptions = [
    { text: tc('minutes', 3), value: 'minutes', key: 'minutes' },
    { text: tc('hours', 3), value: 'hours', key: 'hours' },
    { text: tc('days', 3), value: 'days', key: 'days' },
    { text: tc('months', 3), value: 'months', key: 'months' },
  ]
  if (props.allowedUnits.length) {
    allOptions = allOptions.filter(({ value }) => props.allowedUnits.indexOf(value) >= 0)
  }
  return allOptions
})

watch(
  currentValue,
  (newValue) => {
    // Don't update textValue if unit is being changed
    if (!isUnitChanging.value) {
      // If the new value matches value of the current textValue, don't re-convert
      if (textValue.value !== undefined && textValue.value !== null && currentType.value) {
        const currentVal = parseInt(textValue.value)
        if (!isNaN(currentVal)) {
          const currentInputMs = Moment.duration(currentVal, currentType.value).asMilliseconds()
          // If incoming value is effectively the same as what inputs represent, skip
          if (Math.abs(newValue - currentInputMs) < 100) {
            return
          }
        }
      }
      textValue.value = convertValueForText()
    }
  },
  { immediate: true }
)

watch(
  textValue,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      nextTick(() => update())
    }
  },
  { immediate: true }
)

watch(currentType, (newType, oldType) => {
  if (isUnitChanging.value && oldType && newType !== oldType) {
    if (textValue.value !== undefined && textValue.value !== null) {
      const val = parseInt(textValue.value)
      if (!isNaN(val)) {
        const max = maxValue.value
        if (max !== undefined && val > max) {
          textValue.value = max
        }
      }
    }
  }
})

onMounted(() => {
  isUnitChanging.value = false
})

onUpdated(() => {
  isUnitChanging.value = false
  timeUnit.value = `${textValue.value} ${tc(currentType.value, 3)}`
  emit('descriptionValue', timeUnit.value)
})

function setTimeUnit(unit) {
  currentType.value = unit
  isUnitChanging.value = true
  nextTick(() => {
    update()
  })
}

function handleTimeUnitChange($event) {
  isUnitChanging.value = true
  emit('timeUnit', $event)
  nextTick(() => {
    update()
  })
}

function formatedValue(value) {
  return value && value >= 0 ? +value : 0
}

function update() {
  const v = parseInt(textValue.value)
  if (v === 0 || isNaN(v)) {
    emit('change', 0)
    emit('update:modelValue', 0)
  } else {
    const m = Moment.duration(v, currentType.value)
    emit('change', m.asMilliseconds())
    emit('update:modelValue', m.asMilliseconds())
  }
}

function convertValueForText() {
  const formattedVal = formatedValue(currentValue.value)
  if (formattedVal) {
    const m = Moment.duration(formattedVal, 'milliseconds')
    const hierarchy = ['months', 'days', 'hours', 'minutes']

    // Helper to check if a value is effectively an integer
    const isInteger = (val) => Math.abs(val - Math.round(val)) < 0.02

    for (const unit of hierarchy) {
      // If allowedUnits is set, restrict to only those units
      if (props.allowedUnits.length && !props.allowedUnits.includes(unit)) {
        continue
      }

      const val = m.as(unit)
      // strict check: value must be effectively an integer and at least 1 (to avoid rounding 0.9 to 1 if we want to be strict, but here roughly >=1 is fine)
      if (Math.round(val) >= 1 && isInteger(val)) {
        currentType.value = unit
        return Math.round(val)
      }
    }

    // Fallback: If no integer match found in hierarchy
    let fallbackUnit = 'minutes'
    if (props.allowedUnits.length) {
      if (props.allowedUnits.includes('minutes')) {
        fallbackUnit = 'minutes'
      } else if (props.allowedUnits.includes('hours')) {
        fallbackUnit = 'hours'
      } else {
        // Pick the smallest granular unit available (last in allowed list assuming they might be ordered, or just safe fallback)
        // Ideally we'd pick the one that gives best precision, but simple fallback is safe.
        fallbackUnit = props.allowedUnits[props.allowedUnits.length - 1]
      }
    }

    currentType.value = fallbackUnit
    // Return rounded value for the fallback unit to ensure display is clean
    return Math.round(m.as(fallbackUnit))
  }
}
</script>
