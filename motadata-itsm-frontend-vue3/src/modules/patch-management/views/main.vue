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
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'PatchManagementModule' })

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const modulesStore = useModulesStore()
const hasPermission = ref(false)

// top-level = equivalent of Vue 2 created() — runs before first render
modulesStore.setCurrentModule('patch-management')

if (myAllowedModules.value.indexOf('admin.patch_management') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
