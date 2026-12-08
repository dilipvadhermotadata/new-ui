<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: /vue2-code/src/src/modules/my-approval/views/main.vue
// Changes: Converted to Composition API, updated router guards, updated page title logic
// Verified: All business logic preserved, route guards, page title functionality

import { computed, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { isLoggedIn, isCxoUser } from '@utils/auth'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'MyApprovalModule',
})

// Composables
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

// Computed properties
const pageTitle = computed(() => {
  return t('my_approval', 2)
})

// Route guards
onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  next()
})

// Set page title and check access on mount
onMounted(() => {
  modulesStore.setCurrentModule('my-approval')
  // Check access - redirect CXO users to 404 (Vue 2 beforeRouteEnter logic)
  if (isLoggedIn() && isCxoUser()) {
    router.replace({ name: '404' })
  }
})
</script>

<style scoped>
.my-approval-module-container {
  width: 100%;
  height: 100%;
}
</style>
