<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import config from '@/modules/advanced-workflow/config'

defineOptions({ name: 'WorkflowModule' })

const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()

const hasPermission = ref(false)

onMounted(() => {
  modulesStore.setCurrentModule('advanced-workflow')
})

// Permission check (mirrors Vue 2 created())
if (myAllowedModules.value.indexOf('admin.automation') === -1 && !route.query.parentId) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin.service_catalog') === -1 && route.query.parentId) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
