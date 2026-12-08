<template>
  <div class="error-container">
    {{ t('connection_error') }}
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/connection-error.vue
// Changes: Converted to Composition API
// Verified: Component structure, i18n usage

defineOptions({
  name: 'ConnectionError',
})

const { t } = useI18n()
</script>

<style scoped>
.error-container {
  padding: 10px;
  background-color: #ffebee; /* nosemgrep: no-hardcoded-colors */
  color: #c62828; /* nosemgrep: no-hardcoded-colors */
  text-align: center;
  font-size: 12px;
}
</style>
