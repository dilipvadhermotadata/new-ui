<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted, computed } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import constants from '@constants'
import { usePreferenceComputed } from '@state/preference'
import { useI18n } from '@/composables/useI18n'
import { useInitReportsModule } from '@/modules/reports/composables/useInitReportsModule'

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const initReportsModule = useInitReportsModule()

// Set current module synchronously (before first render) so __t() keys resolve immediately on refresh
initReportsModule()

const page = computed(() => {
  return {
    title: tc('report', 2),
  }
})

onMounted(async () => {
  if (myAllowedModules.value.indexOf(constants.REPORT) === -1) {
    router.replace({ name: '404' })
    return
  }
})

onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  next()
})
</script>
