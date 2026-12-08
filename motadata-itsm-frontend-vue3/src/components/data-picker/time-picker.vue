<template>
  <div class="flex w-full">
    <MInputGroup compact class="!flex w-full">
      <div class="flex-1">
        <MInputNumber
          :value="convertedValue"
          :min="min"
          :max="max"
          :precision="0"
          v-bind="$attrs"
          class="!w-full flex-1 !rounded-r-none !border-r-0"
          @update="handleChange"
        />
      </div>
      <div
        v-if="!hideUnitSelection"
        class="!flex px-2 bg-neutral-lightest items-center justify-center text-neutral rounded rounded-tl-none rounded-bl-none"
      >
        {{ tc(unit) }}
      </div>
    </MInputGroup>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { computed } from 'vue'

defineOptions({
  name: 'TimePicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  hideUnitSelection: { type: Boolean, default: false },
  unit: {
    type: String,
    default: 'minutes',
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { tc } = useI18n()

const valueInMillisecond = computed(() => {
  if (props.unit === 'minutes') {
    return 60 * 1000
  }
  if (props.unit === 'hours') {
    return 60 * 60 * 1000
  }
  return 1
})

const convertedValue = computed(() => {
  const v = parseFloat(props.modelValue)
  if (isNaN(v)) {
    return
  }
  return v / valueInMillisecond.value
})

const handleChange = (value) => {
  const v = parseFloat(value)
  if (isNaN(v)) {
    return
  }
  emit('update:modelValue', v * valueInMillisecond.value)
  emit('change', v * valueInMillisecond.value)
}
</script>
