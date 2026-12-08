<template>
  <RoleForm :default-value="defaultRole" :processing="processing" @submit="handleSave" />
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import RoleForm from '../components/role-form.vue'
import { createRoleApi } from '../roles-api'

defineOptions({ name: 'CreateRole' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

// Duplicate action hands the source role through router history state (set in
// list.vue). When present, prefill the Create form; otherwise blank create.
const cloningRole = window.history.state && window.history.state.cloningRole
const defaultRole = cloningRole
  ? {
      ...cloningRole,
      id: undefined,
      name: `${t('copy_of_name', { name: cloningRole.name })}`,
      isDefault: false,
      // RoleForm opens on the permissions tab, whose model-value is a required
      // Array — a row without permissions must not reach it as undefined.
      permissions: cloningRole.permissions || [],
      // A copy starts unassigned; only the permissions carry over.
      users: [],
    }
  : { permissions: [] }

const processing = ref(false)

function handleSave(role) {
  processing.value = true
  createRoleApi(role)
    .then(() => {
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
