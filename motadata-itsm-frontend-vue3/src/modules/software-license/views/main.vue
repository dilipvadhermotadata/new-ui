<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useInitSoftwareLicenseModule } from '../composables/useInitSoftwareLicenseModule'
import { usePageStore } from '@state/page'

defineOptions({ name: 'SoftwareLicenseModule' })

// Store instances
const route = useRoute()
const router = useRouter()
const pageStore = usePageStore()
const initSoftwareLicenseModule = useInitSoftwareLicenseModule()

onBeforeRouteLeave((to, from, next) => {
  setTimeout(() => {
    pageStore.destroy(Constants.SOFTWARE_LICENSE)
  }, 400)
  next()
})

onMounted(async () => {
  await initSoftwareLicenseModule(Constants.SOFTWARE_LICENSE)
})
</script>
