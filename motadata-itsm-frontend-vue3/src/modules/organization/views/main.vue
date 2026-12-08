<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useDepartmentMethods } from '@/state/department/helpers'
import { useLocationMethods } from '@/state/location/helpers'
import { usePriorityMethods } from '@/state/priority/helpers'
import { useImpactMethods } from '@/state/impact/helpers'
import { useUrgencyMethods } from '@/state/urgency/helpers'
import { useSourceMethods } from '@/state/source/helpers'
import { useTaskMethods } from '@/state/task/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useCurrencyMethods } from '@/state/currency/helpers'

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()
const { fetchDepartments } = useDepartmentMethods()
const { fetchLocation } = useLocationMethods()
const { fetchPriorities } = usePriorityMethods()
const { fetchImpact } = useImpactMethods()
const { fetchUrgencies } = useUrgencyMethods()
const { fetchSource } = useSourceMethods()
const { fetchTaskType } = useTaskMethods()
const { fetchTechnicians } = useTechnicianMethods()
const { fetchCurrency } = useCurrencyMethods()

modulesStore.setCurrentModule('organization')

const hasPermission = ref(false)

// Permission check (equivalent to beforeRouteEnter)
if (
  route.name === 'admin.organization.account' &&
  myAllowedModules.value.indexOf('admin.organization.account') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.branding' &&
  myAllowedModules.value.indexOf('admin.organization.branding') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.department' &&
  myAllowedModules.value.indexOf('admin.organization.departments') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.location' &&
  myAllowedModules.value.indexOf('admin.organization.locations') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.announcement' &&
  myAllowedModules.value.indexOf('admin.organization.announcements') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.leave-management' &&
  myAllowedModules.value.indexOf('admin.organization.leave_management') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.system-preference' &&
  myAllowedModules.value.indexOf('admin.organization.system_preference') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.security' &&
  myAllowedModules.value.indexOf('admin.organization.security') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.priority' &&
  myAllowedModules.value.indexOf('admin.organization.priority') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.impact' &&
  myAllowedModules.value.indexOf('admin.organization.impact') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.urgency' &&
  myAllowedModules.value.indexOf('admin.organization.urgency') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.task-type' &&
  myAllowedModules.value.indexOf('admin.task_management') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.proxy-server-config' &&
  myAllowedModules.value.indexOf('admin.organization.proxy_server_configuration') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.privacy-setting' &&
  myAllowedModules.value.indexOf('admin.organization.manage_privacy_setting') === -1
) {
  router.replace({ name: '404' })
} else if (
  route.name === 'admin.organization.msp' &&
  myAllowedModules.value.indexOf('admin.organization.managed_services_providers') === -1
) {
  router.replace({ name: '404' })
} else if (myAllowedModules.value.indexOf('admin') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

// Refresh data on leave so other modules get updated data
const leaveRefreshMap = {
  'admin.organization.department': fetchDepartments,
  'admin.organization.location': fetchLocation,
  'admin.organization.priority': fetchPriorities,
  'admin.organization.impact': fetchImpact,
  'admin.organization.urgency': fetchUrgencies,
  'admin.organization.source': fetchSource,
  'admin.organization.task-type': fetchTaskType,
  'admin.organization.leave-management': fetchTechnicians,
  'admin.organization.account': fetchCurrency,
}

onBeforeRouteLeave((_to, from, next) => {
  const refreshFn = leaveRefreshMap[from.name]
  if (refreshFn) {
    refreshFn()
  }
  next()
})
</script>
