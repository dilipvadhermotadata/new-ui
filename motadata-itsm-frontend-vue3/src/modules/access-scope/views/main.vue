<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { getLicensedScopeModules } from '../helper/access-scope-available-modules'

defineOptions({ name: 'AccessScopeModule' })

const router = useRouter()
const route = useRoute()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const hasPermission = ref(false)

if (
  myAllowedModules.value.indexOf('admin.user.access_scope') === -1 ||
  myAllowedModules.value.indexOf('admin.users') === -1 ||
  getLicensedScopeModules(availableModulesInLicense.value).length === 0
) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
