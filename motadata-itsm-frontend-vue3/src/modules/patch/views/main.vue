<template>
  <FlotoModule>
    <RouterView :key="route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useInitPatchModule } from '../composables/useInitPatchModule'
import { usePageMethods } from '@state/page/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PatchModule' })

const { t } = useI18n()

const pageTitle = computed(() => {
  return t('patch')
})
// Store instances
const pageMethods = usePageMethods()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

const route = useRoute()
const router = useRouter()
const initPatchModule = useInitPatchModule()

onBeforeRouteLeave((to, from, next) => {
  // add any module level clean up logic here
  setTimeout(() => {
    // PageReset lives on usePageMethods, not on the raw store — the old guard against
    // pageStore.patchPageReset made this a permanent no-op.
    pageMethods[`${Constants.PATCH}PageReset`]?.()
  }, 400)
  next()
})

onMounted(async () => {
  const modules = availableModules.value || []
  if (modules.indexOf(Constants.PATCH) === -1) {
    return router.replace({ name: 'upgrade-plan' })
  }
  if (myAllowedModules.value.indexOf(Constants.PATCH) === -1) {
    return router.replace({ name: '404' })
  }
  await initPatchModule(Constants.PATCH)
})
</script>
