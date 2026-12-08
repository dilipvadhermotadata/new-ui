<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePageMethods } from '@state/page/helpers'
import { useAuthComputed } from '@state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'

defineOptions({
  name: 'KnowledgeModule',
})

// Composables
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const pageMethods = usePageMethods()
const { user } = useAuthComputed()
const modulesStore = useModulesStore()
const { initUserGroups } = useUserGroupMethods()
const { initTechnicians } = useTechnicianMethods()
// Computed properties
const pageTitle = computed(() => {
  return t('knowledge')
})

// Route guards
onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  setTimeout(() => {
    if (pageMethods.knowledgePageReset) {
      pageMethods.knowledgePageReset()
    }
  }, 400)
  next()
})

// Check access on mount
onMounted(async () => {
  // Set current module when knowledge module is accessed
  modulesStore.setCurrentModule('knowledge')
  await initUserGroups()
  await initTechnicians()
  // Check access - redirect CXO users to 404 (Vue 2 beforeRouteEnter logic)
  if (user && user.value && user.value.cxoUser) {
    router.replace({ name: '404' })
  }
})
</script>

<style scoped>
.knowledge-module-container {
  width: 100%;
  height: 100%;
}
</style>
