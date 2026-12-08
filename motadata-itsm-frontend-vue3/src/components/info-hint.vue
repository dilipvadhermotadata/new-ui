<template>
  <p
    class="inline-flex items-center gap-1.5 m-0 mb-3 px-2.5 py-1.5 rounded-md bg-(--neutral-lightest-faded) text-sm text-(--neutral-regular)"
  >
    <MIcon name="info-circle" size="md" class="shrink-0" />
    <slot />
  </p>
</template>

<script setup>
defineOptions({ name: 'InfoHint' })
</script>
