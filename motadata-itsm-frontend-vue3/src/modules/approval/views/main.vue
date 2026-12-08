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
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
defineOptions({ name: 'ApprovalModule' })

const route = useRoute()
const modulesStore = useModulesStore()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

const hasPermission = ref(false)

modulesStore.setCurrentModule('approval')
// beforeRouteEnter equivalent — license check
if (
  availableModules.value.indexOf(Constants.REQUEST) === -1 &&
  availableModules.value.indexOf(Constants.ASSET) === -1 &&
  availableModules.value.indexOf(Constants.CMDB) === -1 &&
  !route.query.parentId
) {
  router.replace({ name: 'upgrade-plan' })
} else if (
  // created() equivalent — permission checks
  myAllowedModules.value.indexOf('admin.automation') === -1 &&
  !route.query.parentId
) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin.service_catalog') === -1 && route.query.parentId) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
