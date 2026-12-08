<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { useTechnicianMethods } from '@/state/technician/helpers'
import { useInitUserGroups } from '../composables/useInitUserGroups'

defineOptions({ name: 'UserGroupsModule' })

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
const {
  fetchRequesterGroups: requesterGroups,
  fetchUserGroups: userGroups,
  fetchTechnicianGroups: technicianGroups,
} = useUserGroupMethods()
const { fetchTechnicians } = useTechnicianMethods()
const initUserGroups = useInitUserGroups()

const hasPermission = ref(false)

// created() equivalent — permission check
if (myAllowedModules.value.indexOf('admin.users') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

onMounted(() => {
  if (hasPermission.value) {
    initUserGroups()
  }
})

// beforeRouteEnter equivalent — validate groupType and module permission
if (route.params.groupType && ['requester', 'technician'].indexOf(route.params.groupType) === -1) {
  router.replace({ name: '404' })
}
if (myAllowedModules.value.indexOf('admin.user.users_groups') === -1) {
  router.replace({ name: '404' })
}

onBeforeRouteLeave((to, from, next) => {
  if (from.params.groupType === 'requester') {
    requesterGroups()
    if (hasProjectRequesterLicense.value) {
      userGroups()
    }
  }
  if (from.params.groupType === 'technician') {
    technicianGroups()
    fetchTechnicians()
    if (hasProjectRequesterLicense.value) {
      userGroups()
    }
  }
  next()
})
</script>
