<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useBusinessServiceMethods } from '@/state/business-service/helpers'

defineOptions({ name: 'BusinessServiceModule' })

const router = useRouter()
// const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()
const { fetchBusinessServices } = useBusinessServiceMethods()

const hasPermission = ref(false)

// created() equivalent — permission check before first render
if (myAllowedModules.value.indexOf('admin.organization') === -1) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin.organization.business_service') === -1) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

// Set module for __t() translation prefix
// modulesStore.setCurrentModule('business-service')

onBeforeRouteLeave((to, from, next) => {
  if (from.name && from.name.indexOf('business-service') >= 0) {
    fetchBusinessServices()
  }
  next()
})
</script>
