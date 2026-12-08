<template>
  <a-button
    :block="props.block"
    :class="{
      [`button-${props.variant}`]:
        ['primary', 'dashed', 'danger', 'ghost', 'default'].indexOf(props.variant) < 0,
      'button-shadow': props.shadow,
      rounded: props.rounded,
    }"
    :disabled="props.disabled"
    :ghost="props.outline"
    :loading="props.loading"
    :shape="props.shape"
    :size="props.size"
    :danger="props.danger"
    :type="
      ['primary', 'dashed', 'link', 'text', 'ghost', 'default'].indexOf(props.variant) >= 0
        ? props.variant
        : 'primary'
    "
    :html-type="props.type"
    v-bind="$attrs"
  >
    <template #icon v-if="$slots.icon">
      <slot name="icon"></slot>
    </template>
    <slot></slot>
  </a-button>
</template>

<script setup>
import { Button as AButton } from 'ant-design-vue'
import { useSlots } from 'vue'

defineOptions({
  name: 'MButton',
  __ANT_BUTTON: true,
})

const $slots = useSlots()

const props = defineProps({
  variant: {
    default: 'primary',
    required: false,
    type: String,
  },
  type: {
    default: 'button',
    required: false,
    type: String,
  },
    size: {
      default: 'default',
      required: false,
      type: String,
    },
    block: {
      default: false,
      required: false,
      type: Boolean,
    },
    danger: {
      default: false,
      required: false,
      type: Boolean,
    },
    outline: {
      default: false,
      required: false,
      type: Boolean,
    },
    loading: {
      default: false,
      required: false,
      type: [Boolean, Object],
    },
    shape: {
      required: false,
      type: String,
    },
    shadow: {
      required: false,
      type: Boolean,
      default: true,
    },
    disabled: {
      type: Boolean,
    },
    rounded: {
      type: Boolean,
      default: true,
    },
  })
</script>
