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

defineOptions({ name: 'SupportConsoleModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const hasPermission = ref(false)
const modulesStore = useModulesStore()

modulesStore.setCurrentModule('support-console')

if (myAllowedModules.value.indexOf('admin.organization') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
