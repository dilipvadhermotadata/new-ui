<template>
  <FormRulesProvider :key="$route.params.ticketType" :module-name="$route.params.ticketType">
    <FlotoModule>
      <RouterView :key="route.fullPath" />
    </FlotoModule>
  </FormRulesProvider>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'

import { usePageMethods } from '@state/page/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useInitTicketModule } from '../composables/useInitTicketModule'

// Composables
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const { destroyPage } = usePageMethods()

const route = useRoute()
const router = useRouter()

const initTicketModule = useInitTicketModule()

onBeforeRouteLeave((to, from, next) => {
  setTimeout(() => {
    const moduleName = from.params.ticketType
    if (moduleName) {
      destroyPage(moduleName)
    }
  }, 400)
  next()
})

onMounted(async () => {
  // Skip permission checks for public routes (like feedback) - matches Vue 2 beforeRouteEnter check
  if (route.name && route.name.indexOf('feedback') >= 0) {
    return
  }

  const moduleName = route.params.ticketType
  if (
    !moduleName ||
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
      moduleName
    ) === -1
  ) {
    router.replace({ name: '404' })
    return
  }
  if (availableModules.value.indexOf(moduleName) === -1) {
    router.replace({ name: 'upgrade-plan' })
    return
  }
  if (myAllowedModules.value.indexOf(moduleName) === -1) {
    router.replace({ name: '404' })
    return
  }
  await initTicketModule(moduleName)
})

// Watchers
watch(
  () => route.params.ticketType,
  async (newValue, prevValue) => {
    if (!newValue) return

    // Skip permission checks for public routes (like feedback) - matches Vue 2 watcher pattern
    if (route.name && route.name.indexOf('feedback') >= 0) {
      return
    }

    if (
      [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
        newValue
      ) === -1
    ) {
      router.replace({ name: '404' })
      return
    }
    if (availableModules.value.indexOf(newValue) === -1) {
      router.replace({ name: 'upgrade-plan' })
      return
    }
    if (myAllowedModules.value.indexOf(newValue) === -1) {
      router.replace({ name: '404' })
      return
    }
    if (prevValue) {
      destroyPage(prevValue)
    }
    await initTicketModule(newValue)
  }
)

// Set page title
const pageTitle = computed(() => {
  return route.params.ticketType ? route.params.ticketType : ''
})
</script>

<style scoped>
.ticket-module-container {
  width: 100%;
  height: 100%;
}
</style>
