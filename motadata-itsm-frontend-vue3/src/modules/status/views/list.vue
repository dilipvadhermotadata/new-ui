<template>
  <AdminPage :remove-scroll="true">
    <div class="tabs flex flex-1 flex-col min-h-0 w-full">
      <FlotoModuleTabs
        class="mx-4"
        :available-modules="availableModules"
        :model-value="moduleName"
        :excluded-modules="[]"
        @change="handleModuleChange"
      />
      <div class="flex flex-1 flex-col min-h-0 overflow-y-auto">
        <template v-if="moduleName === Constants.CHANGE || moduleName === Constants.RELEASE">
          <ChangeStatuses :module-name="moduleName" />
        </template>
        <template v-else-if="[Constants.ASSET, Constants.CMDB].indexOf(moduleName) >= 0">
          <AssetStatuses :module-name="moduleName" />
        </template>
        <template v-else>
          <Statuses :module-name="moduleName" />
        </template>
      </div>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useModules } from '@/composables/useModules'
import Statuses from '../components/statuses.vue'
import ChangeStatuses from '../components/change-statuses.vue'
import AssetStatuses from '../components/asset-statuses.vue'

defineOptions({
  name: 'StatusList',
})

const route = useRoute()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { getModuleRoute } = useModules()

const STATUS_MODULE_TYPES = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.ASSET,
  Constants.CMDB,
  Constants.RELEASE,
  Constants.TASK,
]

const moduleName = ref(
  STATUS_MODULE_TYPES.indexOf(route.query.type) >= 0 ? route.query.type : undefined
)

// The status route stays mounted across sidebar switches (only ?type changes), so setup
// doesn't re-run. Without this watcher the tab bar and child list keep showing the
// previously opened module when navigating e.g. Problem Status → Request Status.
watch(
  () => route.query.type,
  (type) => {
    if (STATUS_MODULE_TYPES.indexOf(type) >= 0 && type !== moduleName.value) {
      moduleName.value = type
    }
  }
)

// Permission checks
if (!moduleName.value) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.REQUEST &&
  myAllowedModules.value.indexOf('admin.request_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.PROBLEM &&
  myAllowedModules.value.indexOf('admin.problem_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.CHANGE &&
  myAllowedModules.value.indexOf('admin.change_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.ASSET &&
  myAllowedModules.value.indexOf('admin.asset_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.RELEASE &&
  myAllowedModules.value.indexOf('admin.release_management') === -1
) {
  router.replace({ name: '404' })
}

// Build available modules list
const availableModules = ref([])
const modules = []
if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
  modules.push(Constants.REQUEST)
}
if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
  modules.push(Constants.PROBLEM)
}
if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
  modules.push(Constants.CHANGE)
}
if (myAllowedModules.value.indexOf('admin.asset_management') >= 0) {
  modules.push(Constants.ASSET)
}
if (myAllowedModules.value.indexOf('admin.cmdb_management') >= 0) {
  modules.push(Constants.CMDB)
}
if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
  modules.push(Constants.RELEASE)
}
if (myAllowedModules.value.indexOf('admin.task_management') >= 0) {
  modules.push(Constants.TASK)
}
availableModules.value = modules

function handleModuleChange(m) {
  if (m === moduleName.value) return
  moduleName.value = m
  router.replace({ query: { type: m } })
}
</script>
