<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'SlaModule' })

const route = useRoute()
const router = useRouter()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

const hasPermission = ref(false)

// License check (equivalent of beforeRouteEnter)
if (availableModulesInLicense.value.indexOf(Constants.REQUEST) === -1 && !route.query.parentId) {
  router.replace({ name: 'upgrade-plan' })
}

// Permission checks (equivalent of created())
if (myAllowedModules.value.indexOf('admin.automation') === -1 && !route.query.parentId) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin.service_catalog') === -1 && route.query.parentId) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
