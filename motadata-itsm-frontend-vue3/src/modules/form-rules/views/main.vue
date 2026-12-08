<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'FormRulesModule' })

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

const hasPermission = ref(false)
modulesStore.setCurrentModule('form-rules')
// created() logic — top-level
if (route.name && route.name.indexOf('custom-script') >= 0) {
  hasPermission.value = true
} else {
  let allowedForms = [
    Constants.REQUEST,
    Constants.PROBLEM,
    Constants.CHANGE,
    Constants.TASK,
    Constants.ASSET,
  ]
  if (
    myAllowedModules.value.indexOf('admin.request_management') === -1 ||
    availableModules.value.indexOf(Constants.REQUEST) === -1
  ) {
    allowedForms = allowedForms.filter((i) => i !== Constants.REQUEST)
  }
  if (
    myAllowedModules.value.indexOf('admin.change_management') === -1 ||
    availableModules.value.indexOf(Constants.CHANGE) === -1
  ) {
    allowedForms = allowedForms.filter((i) => i !== Constants.CHANGE)
  }
  if (
    myAllowedModules.value.indexOf('admin.problem_management') === -1 ||
    availableModules.value.indexOf(Constants.PROBLEM) === -1
  ) {
    allowedForms = allowedForms.filter((i) => i !== Constants.PROBLEM)
  }
  if (
    myAllowedModules.value.indexOf('admin.asset_management') === -1 ||
    availableModules.value.indexOf(Constants.ASSET) === -1
  ) {
    allowedForms = allowedForms.filter((i) => i !== Constants.ASSET)
  }
  if (allowedForms.indexOf(route.params.moduleName) === -1) {
    router.replace({ name: '404' })
  } else {
    hasPermission.value = true
  }
}
</script>
