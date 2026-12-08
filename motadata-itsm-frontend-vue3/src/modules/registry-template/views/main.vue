<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Constants from '@constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({ name: 'RegistryTemplateModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

const hasPermission = ref(false)

onMounted(() => {
  const modules = availableModules.value || []
  if (modules.indexOf(Constants.PATCH) === -1 && modules.indexOf(Constants.DEPLOYMENT) === -1) {
    return router.replace({ name: 'upgrade-plan' })
  }
  if (myAllowedModules.value.indexOf('admin.patch_management') === -1) {
    return router.replace({ name: '404' })
  }
  hasPermission.value = true
})
</script>
