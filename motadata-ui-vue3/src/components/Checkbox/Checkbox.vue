<template>
  <a-checkbox
    :autoFocus="autoFocus"
    :checked="checked"
    :class="{ 'checkbox-info': variant === 'info' }"
    :defaultChecked="defaultChecked"
    :disabled="disabled"
    :indeterminate="indeterminate"
    :value="value"
    @change="handleCheckboxChange"
    v-bind="attrs"
  >
    <slot />
  </a-checkbox>
</template>

<script setup>
import { Checkbox as ACheckbox } from 'ant-design-vue'
import { useAttrs } from 'vue'
defineOptions({
  name: 'MCheckbox',
  inheritAttrs: false,
})

const props = defineProps({
  // For standalone checkbox usage
  modelValue: {
    type: Boolean,
  },
  // For checkbox within a group - the group manages checked state
  checked: {
    type: Boolean,
  },
  value: {},
  variant: {
    type: String,
    required: false,
  },
  autoFocus: {
    type: Boolean,
    default: false,
  },
  defaultChecked: {
    type: Boolean,
  },
  disabled: {
    type: Boolean,
  },
  indeterminate: {
    type: Boolean,
  },
})

const emit = defineEmits(['update:modelValue', 'change', 'blur'])

const handleCheckboxChange = (event) => {
  // For standalone checkbox, emit the checked state
  if (props.modelValue !== undefined) {
    emit('update:modelValue', event.target.checked)
  }
  emit('change', event.target.checked)
}

const attrs = useAttrs()
</script>
