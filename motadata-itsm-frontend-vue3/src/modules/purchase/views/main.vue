<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useRoute, onBeforeRouteLeave } from 'vue-router'
import { usePageStore } from '@state/page'
import { useInitPurchaseModule } from '../composables/useInitPurchaseModule'
import { onMounted } from 'vue'
import constants from '@/constants'

const route = useRoute()
const pageStore = usePageStore()
const initPurchaseModule = useInitPurchaseModule()

onBeforeRouteLeave((to, from, next) => {
  setTimeout(() => {
    pageStore.destroy('purchase')
  }, 400)
  next()
})

onMounted(async () => {
  await initPurchaseModule(constants.PURCHASE)
})
</script>
