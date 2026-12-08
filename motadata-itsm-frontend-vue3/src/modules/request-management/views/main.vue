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
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'RequestManagementModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()

const modulesStore = useModulesStore()
modulesStore.setCurrentModule('request-management')
const hasPermission = ref(false)

if (myAllowedModules.value.indexOf('admin.request_management') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
