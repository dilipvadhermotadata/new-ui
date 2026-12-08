<template>
  <div class="numbered-section">
    <div class="flex items-center mb-3">
      <span class="numbered-section__title">{{ title }}</span>
    </div>
    <slot />
  </div>
</template>

<script setup>
defineOptions({ name: 'NumberedSection' })

defineProps({
  title: { type: String, required: true },
})
</script>

<style scoped>
.numbered-section {
  margin-bottom: 1.25rem;
}
.numbered-section__title {
  font-weight: 600;
  font-size: 14px;
}
</style>
