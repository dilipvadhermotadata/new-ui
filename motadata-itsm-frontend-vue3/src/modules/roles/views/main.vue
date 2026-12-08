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
import constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'

defineOptions({ name: 'RolesModule' })

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
const { fetchTechnicians } = useTechnicianMethods()

const hasPermission = ref(false)

// created() equivalent — permission checks
if (route.query.moduleName === constants.PROJECT && !hasProjectRequesterLicense.value) {
  router.replace({ name: '404' })
} else if (
  route.query.moduleName !== constants.PROJECT &&
  myAllowedModules.value.indexOf('admin.user.users_roles') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.query &&
  route.query.moduleName &&
  [constants.PROJECT].indexOf(route.query.moduleName) < 0
) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

fetchTechnicians()
</script>
