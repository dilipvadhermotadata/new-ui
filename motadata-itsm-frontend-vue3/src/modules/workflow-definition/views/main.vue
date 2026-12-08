<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'WorkflowModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const hasPermission = ref(false)
const modulesStore = useModulesStore()
modulesStore.setCurrentModule('workflow-definition')

// if user doesn't have permission to handle admin automation section
if (
  myAllowedModules.value.indexOf('admin.asset_discovery') === -1 &&
  myAllowedModules.value.indexOf('admin.cmdb_discovery') === -1
) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>

<style lang="less" src="@src/design/workflow.less"></style>
