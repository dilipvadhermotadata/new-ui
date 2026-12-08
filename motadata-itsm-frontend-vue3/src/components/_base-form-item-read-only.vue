<template>
  <div class="ant-row ant-form-item ant-form-item-no-colon read-only-item">
    <div class="ant-form-item-label !leading-[26px]">
      <label :title="label">
        <slot name="label">{{ label }}</slot>
      </label>
    </div>
    <div class="ant-form-item-control-wrapper text-ellipsis break-all">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
defineOptions({
  name: 'FlotoFormItemReadOnly',
})

const props = defineProps({
  label: {
    type: String,
    default: undefined,
  },
})
</script>
