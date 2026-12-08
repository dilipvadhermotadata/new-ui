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
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'EventNotificationsModule' })

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()

const hasPermission = ref(false)

// created() equivalent — permission check before first render
if (
  route.params.moduleName === Constants.SERVICE_CATALOG &&
  myAllowedModules.value.indexOf('admin.service_catalog') === -1
) {
  router.replace({ name: '404' })
} else if (
  myAllowedModules.value.indexOf('admin.automation') === -1 &&
  route.params.moduleName !== Constants.SERVICE_CATALOG
) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
