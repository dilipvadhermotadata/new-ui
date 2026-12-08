<template>
  <component
    :autoFocus="autoFocus"
    :checked="checked"
    :class="{ 'radio-info': variant === 'info' }"
    :defaultChecked="defaultChecked"
    :disabled="disabled"
    :is="componentDefinition"
    :value="value"
    @click="handleClick"
  >
    <slot />
  </component>
</template>

<script setup>
import { computed } from 'vue'
import { Radio } from 'ant-design-vue'

const ARadio = Radio
const ARadioButton = Radio.Button

defineOptions({
  name: 'MRadio',
})

const props = defineProps({
  variant: {
    type: String,
    required: false,
  },
  type: {
    type: String,
    default: 'checkbox',
  },
  value: {},
  autoFocus: {
    type: Boolean,
    default: false,
  },
  checked: {
    type: Boolean,
  },
  defaultChecked: {
    type: Boolean,
  },
  disabled: {
    type: Boolean,
  },
})

const emit = defineEmits(['click', 'update:modelValue'])

const componentDefinition = computed(() => {
  return props.type === 'button' ? ARadioButton : ARadio
})

const handleClick = (event) => {
  emit('click', event) // Emit the click event with the event object
  emit('update:modelValue', props.value) // Emit the value change
}
</script>
