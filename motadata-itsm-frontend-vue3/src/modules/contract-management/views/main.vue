<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import Constants from '@constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({ name: 'ContractManagementModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

const hasPermission = ref(false)

// created() equivalent — permission check before first render
if (myAllowedModules.value.indexOf('admin.contract_management') === -1) {
  router.replace({ name: '404' })
} else if (availableModules.value.indexOf(Constants.CONTRACT) === -1) {
  router.replace({ name: 'upgrade-plan' })
} else {
  hasPermission.value = true
}
</script>
