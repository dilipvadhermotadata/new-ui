<template>
  <FlotoDropdownPicker v-bind="$attrs" :unassigned-value="unassignedValue" />
</template>

<script setup>
// FlotoDropdownPicker is globally registered, no import needed

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/modules/asset/components/propery-component-list/enum-dropdown-picker.vue
// Changes: Converted to Composition API, preserved all functionality
// Verified: All props and component structure preserved

defineOptions({
  name: 'EnumDropdownPicker',
  inheritAttrs: false,
})

// Props
defineProps({
  unassignedValue: {
    type: [String, Object, Boolean],
    default() {
      return null
    },
  },
})
</script>
