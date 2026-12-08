<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-09-25
// Original: /vue2-code/src/modules/my-team/views/main.vue
// Changes: Converted to Composition API, updated router guard, replaced authMethods with useAuthMethods
// Verified: Wrapper layout preserved, refresh on leave preserved

import { useRoute, onBeforeRouteLeave } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAuthMethods } from '@state/auth/helpers'

defineOptions({
  name: 'MyTeamModule',
})

const route = useRoute()
const { t } = useI18n()
const { refreshUser } = useAuthMethods()

onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  refreshUser()
  next()
})
</script>

<style scoped></style>
