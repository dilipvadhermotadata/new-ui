<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useTechnicianMethods } from '@/state/technician'

defineOptions({ name: 'AutoAssignmentModule' })

const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()
const { myAllowedModules } = usePreferenceComputed()
const { fetchTechnicians } = useTechnicianMethods()
const hasPermission = ref(false)

// if user doesn't have permission to handle admin automation section
if (myAllowedModules.value.indexOf('admin.automation') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

onMounted(() => {
  // Set current module when auto-assignment module is accessed
  modulesStore.setCurrentModule('auto-assignment')
  fetchTechnicians()
})
</script>
