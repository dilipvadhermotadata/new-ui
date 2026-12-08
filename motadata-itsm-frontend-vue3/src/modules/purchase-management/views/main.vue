<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { useRouter } from 'vue-router'
import Constants from '@constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({ name: 'PurchaseManagementModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

if (myAllowedModules.value.indexOf('admin.purchase_management') === -1) {
  router.replace({ name: '404' })
}
if (availableModules.value.indexOf(Constants.PURCHASE) === -1) {
  router.replace({ name: 'upgrade-plan' })
}
</script>
