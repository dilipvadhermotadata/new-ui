<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <UserGroupForm
      v-if="defaultGroup.id"
      :type="route.params.groupType"
      :default-value="defaultGroup"
      :processing="processing"
      @submit="handleSubmit"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { updateGroupApi, getGroupApi } from '../user-groups-api'
import UserGroupForm from '../components/user-group-form.vue'

defineOptions({ name: 'EditGroup' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { fetchRequesterGroups, fetchTechnicianGroups } = useUserGroupMethods()

const loading = ref(true)
const processing = ref(false)
const defaultGroup = ref({})

// created() equivalent
loading.value = true
getGroupApi(route.params.groupType, route.params.id).then(
  (data) => {
    defaultGroup.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)

function handleSubmit(group) {
  processing.value = true
  updateGroupApi(route.params.groupType, group)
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
    })
    .finally(() => (processing.value = false))
}
</script>
