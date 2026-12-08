<template>
  <!-- Carries its own gap rather than borrowing the host row's: the compact
       field row (field-row.vue) sets none, which left the dot touching its label. -->
  <span v-if="text" class="inline-flex min-w-0 items-center gap-1.5">
    <FlotoDot :size="8" :bg="color" />
    <span class="truncate">{{ text }}</span>
  </span>
  <span v-else class="sidebar-v2-field-row-empty">---</span>
</template>

<script setup>
defineOptions({ name: 'ReadonlyDotValue' })

defineProps({
  text: { type: String, default: undefined },
  color: { type: String, default: undefined },
})
</script>
