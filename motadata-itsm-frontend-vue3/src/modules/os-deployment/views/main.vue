<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useConstants } from '@composables/useConstants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({ name: 'OsDeploymentMain' })

const router = useRouter()
const route = useRoute()
const constants = useConstants()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

const hasPermission = ref(false)

if (myAllowedModules.value.indexOf('os_deployment.view') === -1) {
  router.replace({ name: '404' })
} else if (
  availableModules.value.indexOf(constants.OS_DEPLOYMENT) === -1
) {
  router.replace({ name: 'upgrade-plan' })
} else {
  hasPermission.value = true
}
</script>
