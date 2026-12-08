<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useCustomRulesMethods } from '@/state/custom-rules/helpers'

defineOptions({ name: 'CustomRulesModule' })

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { fetchCustomRules } = useCustomRulesMethods()

// Set current module so __t() uses 'custom-rules-module' translation key
onMounted(() => {
  modulesStore.setCurrentModule('custom-rules')
})

// beforeRouteEnter logic (runs before first render)
const allowedForms = [
  Constants.REQUEST,
  Constants.SERVICE_CATALOG,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.ASSET,
  Constants.KNOWLEDGE,
  Constants.PURCHASE,
  Constants.PROJECT,
]
const computedAvailableModules = [
  ...availableModulesInLicense.value,
  Constants.KNOWLEDGE,
  ...(availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0 ? [Constants.ASSET] : []),
]
if (
  !(
    route.query.type &&
    allowedForms.indexOf(route.query.type) !== -1 &&
    computedAvailableModules.indexOf(route.query.type) !== -1
  )
) {
  router.replace({ name: '404' })
}

onBeforeRouteLeave((to, from, next) => {
  if (from.query.type && fetchCustomRules) {
    fetchCustomRules(from.query.type)
  }
  next()
})
</script>
