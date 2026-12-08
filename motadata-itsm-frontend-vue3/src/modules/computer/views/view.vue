<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="moduleName"
        :resource-id="route.params.id"
        :config-type="route.params.configType"
        @delete="handleDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import DetailView from '../components/detail.vue'

defineOptions({ name: 'ComputerView' })

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const moduleName = route.params.configType || Constants.PATCH_COMPUTERS

// Prev/next navigation and its keyboard shortcut belong to the shared
// detail-header-v2.vue the detail page now renders — a second listener here
// would double-fire it.
function handleDeleted() {
  router.push(modulesStore.getModuleRoute('computer', '', { params: { configType: moduleName } }))
}
</script>
