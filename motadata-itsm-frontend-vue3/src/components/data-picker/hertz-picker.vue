<template>
  <div class="flex w-full">
    <span v-if="textOnly">
      {{ convertedValue.toFixed(2) }}
    </span>
    <MInputGroup v-else compact class="!flex w-full">
      <div class="flex-1 flex">
        <MInputNumber
          :model-value="convertedValue"
          :min="min"
          :max="max"
          :precision="2"
          v-bind="$attrs"
          @update:model-value="handleChange"
          class="!w-full flex-1 !rounded-r-none !border-r-0"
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
  name: 'HertzPicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: Number,
    default: 0,
  },
  hideUnitSelection: {
    type: Boolean,
    default: false,
  },
  unit: {
    type: String,
    default: 'ghz',
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: undefined,
  },
  textOnly: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

const { tc } = useI18n()

// Computed
const valueInHertz = computed(() => {
  if (props.unit === 'ghz') {
    return 1000000000 // hz
  }
  if (props.unit === 'mhz') {
    return 1000000 // hz
  }
  return 1
})

const convertedValue = computed(() => {
  const v = parseFloat(props.modelValue)
  if (isNaN(v)) {
    return 0
  }
  return v / valueInHertz.value
})

// Methods
const handleChange = (value) => {
  const v = parseFloat(value)
  if (isNaN(v)) {
    return
  }
  const hertzValue = v * valueInHertz.value
  emit('update:modelValue', hertzValue)
  emit('change', hertzValue)
}
</script>
