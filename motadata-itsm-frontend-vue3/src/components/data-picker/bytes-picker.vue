<template>
  <div class="flex w-full">
    <MInputGroup compact class="!flex w-full">
      <div class="flex-1 flex">
        <MInputNumber
          :model-value="convertedValue"
          :min="min"
          :max="max ?? 2100000000"
          :precision="2"
          v-bind="attrs"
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
import { computed, toRefs, useAttrs, defineEmits } from 'vue'
const { tc } = useI18n()

defineOptions({
  name: 'BytesPicker',
})

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  hideUnitSelection: { type: Boolean, default: false },
  unit: { type: String, default: 'gb' },
  min: { type: Number, default: 0 },
  max: { type: Number, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const attrs = useAttrs()
const { unit, modelValue, max } = toRefs(props)

const valueInBytes = computed(() => {
  switch (unit.value) {
    case 'gb':
      return 1024 * 1024 * 1024
    case 'mb':
      return 1024 * 1024
    default:
      return 1
  }
})

const convertedValue = computed(() => {
  const v = parseFloat(modelValue.value)
  return isNaN(v) ? undefined : v / valueInBytes.value
})

function handleChange(val) {
  const v = parseFloat(val)
  if (!isNaN(v)) {
    emit('update:modelValue', v * valueInBytes.value)
  }
}
</script>
