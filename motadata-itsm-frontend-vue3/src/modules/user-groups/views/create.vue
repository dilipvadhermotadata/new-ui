<template>
  <UserGroupForm
    :default-value="defaultGroup"
    :processing="processing"
    :type="route.params.groupType"
    @submit="handleSubmit"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { useAuthMethods } from '@/state/auth/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { createGroupApi } from '../user-groups-api'
import UserGroupForm from '../components/user-group-form.vue'

defineOptions({ name: 'CreateGroup' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { refreshUser } = useAuthMethods()
const { fetchRequesterGroups, fetchTechnicianGroups } = useUserGroupMethods()

const processing = ref(false)
const defaultGroup = {
  ...(route.params.groupType === 'technician' ? { accessScopes: [] } : {}),
  ...(route.params.groupType === 'requester'
    ? {
        qualifications: {
          operators: [],
          groups: [],
        },
      }
    : {}),
}

function handleSubmit(group) {
  processing.value = true
  createGroupApi(route.params.groupType, group)
    .then(() => {
      if (route.params.groupType === 'requester') {
        fetchRequesterGroups({ force: true })
      } else if (route.params.groupType === 'technician') {
        fetchTechnicianGroups({ force: true })
      }
      router.push(
        getModuleRoute('user-groups', '', {
          params: { groupType: route.params.groupType },
        })
      )
      refreshUser()
    })
    .finally(() => (processing.value = false))
}
</script>
