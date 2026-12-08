<template>
  <div>
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { elementIDs, onGoToHomeButtonClick, displayMessage } from '@/js/static-page-script'

// Props definition
defineProps({
  pageContent: { type: String, default: undefined },
})

const router = useRouter()
const route = useRoute()
const { isPortalLogin } = useAuthComputed()
const modulesStore = useModulesStore()

const homeRoute = computed(() => {
  if (isPortalLogin.value) {
    return modulesStore.getModuleRoute('support-portal')
  }
  return modulesStore.getModuleRoute('dashboard')
})

onMounted(() => {
  setTimeout(() => {
    onGoToHomeButtonClick().then(() => {
      router.push(homeRoute.value)
    })
    if (route.query.message) {
      displayMessage(route.query.message, elementIDs.API_SUCESS_MSG)
    }
  }, 2000)
})
</script>
