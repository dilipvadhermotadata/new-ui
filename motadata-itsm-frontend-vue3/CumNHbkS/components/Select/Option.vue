<template>
  <a-select-option
    :disabled="props.disabled"
    :title="props.title"
    :value="props.value"
    v-bind="$attrs"
  >
    <slot />
  </a-select-option>
</template>

<script setup>
import { SelectOption as ASelectOption } from 'ant-design-vue'

defineOptions({ name: 'MSelectOption' })

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false
  },
  value: {
    type: [String, Number],
    required: true
  },
  title: {
    type: String
  }
})

const emit = defineEmits(['update:value'])

</script>
