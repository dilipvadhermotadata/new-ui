<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: Calendar module main view
// Changes: Converted to Composition API with script setup
// Verified: RouterView and FlotoModule usage

const route = useRoute()
const { t } = useI18n()

// Page title for the calendar module
const pageTitle = computed(() => t('calendar'))
</script>

<style scoped>
.calendar-module-container {
  width: 100%;
  height: 100%;
}
</style>
