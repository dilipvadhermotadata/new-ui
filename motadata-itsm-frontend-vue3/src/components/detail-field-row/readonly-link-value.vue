<template>
  <!-- A URL has no space or hyphen to wrap at, so it overflows the sidebar's
       value column unless truncated; the tooltip keeps the full URL readable. -->
  <MTooltip v-if="href" placement="top">
    <template #trigger>
      <a :href="href" target="_blank" rel="noopener noreferrer" class="block min-w-0 truncate">{{
        text
      }}</a>
    </template>
    {{ text }}
  </MTooltip>
  <span v-else class="sidebar-v2-field-row-empty">---</span>
</template>

<script setup>
defineOptions({ name: 'ReadonlyLinkValue' })

defineProps({
  href: { type: String, default: undefined },
  text: { type: String, default: undefined },
})
</script>
