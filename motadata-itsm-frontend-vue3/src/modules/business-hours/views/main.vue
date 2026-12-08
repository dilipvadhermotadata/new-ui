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
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'BusinessHoursModule' })

const router = useRouter()
const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()

modulesStore.setCurrentModule('business-hours')

const hasPermission = ref(false)

// created() equivalent — permission check before first render
if (myAllowedModules.value.indexOf('admin.organization') === -1) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin.organization.business_hours') === -1) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
