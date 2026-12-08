<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :searchable="searchable"
    :options="options"
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
defineOptions({
  name: 'UsbConfigurationTypePicker',
  inheritAttrs: false,
})

defineProps({
  searchable: { type: Boolean, default: true },
  options: { type: Array, default: () => [] },
  modelValue: [Number, String, Object, Array, Boolean],
})

defineEmits(['update:modelValue'])
</script>
