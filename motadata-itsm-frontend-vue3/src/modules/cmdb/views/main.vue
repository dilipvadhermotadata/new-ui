<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { watch, onMounted } from 'vue'
import { useRoute, onBeforeRouteLeave } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { usePageMethods } from '@state/page/helpers'
import { useInitCmdbModule } from '../composables/useInitCmdbModule'

defineOptions({
  name: 'CmdbModule',
})

// Composables
const route = useRoute()
const { t } = useI18n()
const pageMethods = usePageMethods()

// Module initialization
const initCmdbModule = useInitCmdbModule()
onMounted(async () => {
  await initCmdbModule()
})

onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  setTimeout(() => {
    if (pageMethods[`${Constants.CMDB}PageReset`]) {
      pageMethods[`${Constants.CMDB}PageReset`]()
    }
  }, 400)
  next()
})

// Watchers
watch(
  () => route.params.ciType,
  (newValue, prevValue) => {
    if (pageMethods[`${prevValue}PageReset`]) {
      pageMethods[`${prevValue}PageReset`]()
    }
  }
)
</script>
