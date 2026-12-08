<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { usePageMethods } from '@/state/page/helpers'
import { useInitUserModule } from '../composables/useInitUserModule.js'

defineOptions({ name: 'UsersModule' })

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { fetchTechnicians } = useTechnicianMethods()
const pageMethods = usePageMethods()
const initUserModule = useInitUserModule()

const hasPermission = ref(false)

// created() equivalent — permission check
if (myAllowedModules.value.indexOf('admin.users') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

onMounted(() => {
  const userType = route.params.userType
  if (userType) {
    initUserModule(userType)
  }
})

// Watch for userType changes to reset page state (replicates Vue 2 $route.params.userType watcher)
watch(
  () => route.params.userType,
  (newValue, prevValue) => {
    const resetFn = pageMethods[`${prevValue}PageReset`]
    if (resetFn) {
      resetFn()
    }
  }
)

onBeforeRouteLeave((to, from, next) => {
  fetchTechnicians()
  setTimeout(() => {
    const userType = from.params.userType
    const resetFn = pageMethods[`${userType}PageReset`]
    if (resetFn) {
      resetFn()
    }
  }, 400)
  next()
})
</script>
