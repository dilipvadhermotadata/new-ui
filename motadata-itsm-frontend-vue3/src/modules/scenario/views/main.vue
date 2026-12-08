<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'ScenarioModule' })

const route = useRoute()
const router = useRouter()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const modulesStore = useModulesStore()

const hasPermission = ref(false)

onMounted(() => {
  modulesStore.setCurrentModule('scenario')
})

// license check (from Vue 2 beforeRouteEnter)
if (availableModules.value.indexOf(constants.REQUEST) === -1 && !route.query.parentId) {
  router.replace({ name: 'upgrade-plan' })
}

// permission check (from Vue 2 created)
if (myAllowedModules.value.indexOf('admin.automation') === -1 && !route.query.parentId) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin.service_catalog') === -1 && route.query.parentId) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
