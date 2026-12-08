<template>
  <AdminPage show-divider :remove-scroll="true">
    <!-- <template v-slot:header-content>
    </template> -->
    <div class="flex flex-1 flex-col">
      <!-- <MRow>
        <MCol :size="12">
          <FlotoModuleTabs
            :available-modules="availableModules"
            :model-value="moduleName"
            @change="handleModuleChange"
          />
        </MCol>
      </MRow> -->
      <FlotoFixedView class="h-full">
        <MRow :key="moduleName" :gutter="0" class="px-4 h-full">
          <MCol :span="24" class="h-full">
            <SuggestionsDetails :module-name="moduleName" />
          </MCol>
        </MRow>
      </FlotoFixedView>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import SuggestionsDetails from '../components/suggestions-details.vue'

defineOptions({ name: 'SmartSuggestion' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

const moduleName = ref(
  [
    constants.REQUEST,
    constants.PROBLEM,
    constants.CHANGE,
    constants.RELEASE,
    constants.ASSET,
    constants.KNOWLEDGE,
    constants.PURCHASE,
    constants.PROJECT,
  ].indexOf(route.query.type) >= 0
    ? route.query.type
    : undefined
)
const availableModules = ref([])

// created() logic — runs at top level
if (!moduleName.value) {
  router.replace({ name: '404' })
} else {
  if (
    moduleName.value === constants.REQUEST &&
    availableModulesInLicense.value.indexOf(constants.REQUEST) === -1
  ) {
    router.replace({ name: 'upgrade-plan' })
  }
  const modules = []
  if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
    modules.push(constants.REQUEST)
  }
  if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
    modules.push(constants.PROBLEM)
  }
  if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
    modules.push(constants.CHANGE)
  }
  if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
    modules.push(constants.RELEASE)
  }
  if (myAllowedModules.value.indexOf('admin.asset_management') >= 0) {
    modules.push(constants.ASSET)
  }
  if (myAllowedModules.value.indexOf('admin.knowledge_management') >= 0) {
    modules.push(constants.KNOWLEDGE)
  }
  if (myAllowedModules.value.indexOf('admin.purchase_management') >= 0) {
    modules.push(constants.PURCHASE)
  }
  if (myAllowedModules.value.indexOf('admin.project_management') >= 0) {
    modules.push(constants.PROJECT)
  }
  availableModules.value = modules
}

function handleModuleChange(module) {
  router.replace(
    getModuleRoute('smart-suggestions', '', {
      query: { type: module },
    })
  )
}
</script>
