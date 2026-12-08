<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({
  name: 'UserSessionsModule',
})

const router = useRouter()
const { t } = useI18n()
const { availableModules } = useLicenseComputed()

onMounted(() => {
  if (availableModules.value.indexOf('customDashboard') === -1) {
    router.replace({ name: 'upgrade-plan' })
  }
})
</script>
