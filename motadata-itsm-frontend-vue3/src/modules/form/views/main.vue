<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import Constants from '@constants'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useFormMethods } from '@state/form/helpers'
import { methods as formStateMethods } from '../state'

defineOptions({
  name: 'FormModule',
})

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const formMethods = useFormMethods()

const hasPermission = ref(false)

const checkPermissions = () => {
  const allowedForms = [
    Constants.REQUEST,
    Constants.PROBLEM,
    Constants.CHANGE,
    Constants.RELEASE,
    Constants.ASSET,
    Constants.ASSET_MOVEMENT,
    Constants.USER,
    Constants.FEEDBACK,
    Constants.PRODUCT,
    Constants.VENDOR,
    Constants.CONTRACT,
    Constants.PURCHASE,
    Constants.PROJECT,
    Constants.TASK,
    Constants.SOFTWARE_LICENSE,
  ]
  if (allowedForms.indexOf(route.params.moduleName) === -1) {
    return router.replace({ name: '404' })
  }
  if (
    route.params.moduleName === Constants.USER &&
    myAllowedModules.value.indexOf('admin.user.custom_field') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    [Constants.REQUEST, Constants.FEEDBACK].indexOf(route.params.moduleName) >= 0 &&
    myAllowedModules.value.indexOf('admin.request_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    route.params.moduleName === Constants.PROBLEM &&
    myAllowedModules.value.indexOf('admin.problem_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    route.params.moduleName === Constants.CHANGE &&
    myAllowedModules.value.indexOf('admin.change_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    route.params.moduleName === Constants.RELEASE &&
    myAllowedModules.value.indexOf('admin.release_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    [Constants.ASSET, Constants.ASSET_MOVEMENT, Constants.SOFTWARE_LICENSE].indexOf(
      route.params.moduleName
    ) >= 0 &&
    myAllowedModules.value.indexOf('admin.asset_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    [Constants.PRODUCT, Constants.VENDOR].indexOf(route.params.moduleName) >= 0 &&
    myAllowedModules.value.indexOf('admin.asset_catalogs') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    [Constants.CONTRACT].indexOf(route.params.moduleName) >= 0 &&
    myAllowedModules.value.indexOf('admin.contract_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    [Constants.PURCHASE].indexOf(route.params.moduleName) >= 0 &&
    myAllowedModules.value.indexOf('admin.purchase_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  if (
    [Constants.PROJECT].indexOf(route.params.moduleName) >= 0 &&
    myAllowedModules.value.indexOf('admin.project_management') === -1
  ) {
    return router.replace({ name: '404' })
  }
  hasPermission.value = true
}

// Leaving the form module: the form definition may have been edited here, so
// force-refresh the cached Pinia form for this module (this route only serves
// the cached form modules — service catalog / user survey refresh elsewhere).
// Then reset the form builder's local state.
onBeforeRouteLeave((to, from, next) => {
  const moduleName = from.params.moduleName
  if (moduleName) {
    formMethods.fetchForm(moduleName, { force: true })
  }
  formStateMethods.reset()
  next()
})

onMounted(() => {
  checkPermissions()
})
</script>
