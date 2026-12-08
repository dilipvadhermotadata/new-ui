<template>
  <a-form-item
    :colon="props.colon"
    :hasFeedback="props.hasFeedback"
    :help="props.error"
    :label="props.label"
    :labelCol="labelSize"
    :required="props.required"
    :validateStatus="props.validateStatus"
    :wrapperCol="wrapperSize"
    v-bind="$slots.label ? {} : { label: props.label }"  >
    <template #label v-if="$slots.label">
      <slot name="label"/>
    </template>
    <slot />
  </a-form-item>
</template>

<script setup>
import { FormItem as AFormItem } from 'ant-design-vue'
import { computed, inject } from 'vue'
defineOptions({
  name: 'MFormItem',
})
const props = defineProps({
  value: {},
  validateStatus: {
    type: String,
  },
  error: {
    type: String,
  },
  label: {
    type: String,
  },
  colon: {
    type: Boolean,
    default: false,
  },
  hasFeedback: {
    type: Boolean,
    default: false,
  },
  labelCol: {
    type: Object,
    default() {
      return { span: 2 }
    },
  },
  wrapperCol: {
    type: Object,
    default() {
      return { span: 10 }
    },
  },
  required: {
    type: Boolean,
    default: true,
  },
})
const parentForm = inject('parentForm', null)
const labelSize = computed(() => {
  if (parentForm) {
    if (parentForm.layout === 'horizontal') {
      return { span: 6 } // Label takes 25% width for horizontal
    } else if (parentForm.layout === 'vertical') {
      return { span: 24 } // Label takes full width for vertical
    }
  }
  // Default to vertical layout (label on top) when no parent form
  // This matches Vue 2 behavior where FlotoFormItem always shows label on one row and field on another
  return { span: 24 }
})

const wrapperSize = computed(() => {
  if (parentForm) {
    if (parentForm.layout === 'horizontal') {
      return { span: 18 } // Field takes 75% width for horizontal
    } else if (parentForm.layout === 'vertical') {
      return { span: 24 } // Field takes full width for vertical
    }
  }
  // Default to vertical layout (field below label) when no parent form
  // This matches Vue 2 behavior where FlotoFormItem always shows label on one row and field on another
  return { span: 24 }
})

</script>
