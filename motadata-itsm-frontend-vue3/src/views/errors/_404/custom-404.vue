<template>
  <div>
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { onGoToHomeButtonClick } from '@/js/static-page-script'

defineOptions({
  name: 'CustomError404',
})

defineProps({
  pageContent: { type: String, default: undefined },
})

// Composables
const router = useRouter()
const { isPortalLogin } = useAuthComputed()
const modulesStore = useModulesStore()

// Computed properties
const homeRoute = computed(() => {
  if (isPortalLogin.value) {
    return modulesStore.getModuleRoute('support-portal')
  }
  return modulesStore.getModuleRoute('dashboard')
})

// Lifecycle hooks
onMounted(() => {
  setTimeout(() => {
    onGoToHomeButtonClick().then(() => {
      router.push(homeRoute.value)
    })
  }, 2000)
})
</script>
