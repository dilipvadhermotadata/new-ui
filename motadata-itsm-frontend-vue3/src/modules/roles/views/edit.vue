<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <RoleForm
      v-if="defaultRole.id"
      :default-value="defaultRole"
      :processing="processing"
      :disabled="!defaultRole.canEdit"
      @submit="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import RoleForm from '../components/role-form.vue'
import { getRoleApi, updateRoleApi } from '../roles-api'

defineOptions({ name: 'EditRole' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { fetchPreferences } = usePreferenceMethods()

const loading = ref(true)
const defaultRole = ref({})
const processing = ref(false)

// created() equivalent
getRoleApi(route.params.id).then(
  (data) => {
    defaultRole.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)

function handleSave(role) {
  processing.value = true
  updateRoleApi(role)
    .then(() => {
      // if the role is updated refetch the user's available modules
      fetchPreferences()
      router.push(
        getModuleRoute(
          'roles',
          '',
          route.query.moduleName ? { query: { moduleName: route.query.moduleName } } : {}
        )
      )
    })
    .finally(() => (processing.value = false))
    .catch(() => {})
}
</script>
