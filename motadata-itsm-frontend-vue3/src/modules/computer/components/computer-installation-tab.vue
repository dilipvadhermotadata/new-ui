<template>
  <div class="flex flex-col flex-1">
    <CustomTabs v-model="currentTab" :tabs="tabs" bare class="mb-3" />
    <InstallationCommandList
      v-if="currentTab"
      :key="currentTab"
      searchable
      card-view
      view-mode-storage-key="computer-deployment-tab-view-mode"
      type="computer"
      :resource-id="resourceId"
      :config-type="currentTab"
      :fetch-fn="getInstallationList"
      :hidden-columns="hiddenColumns"
      empty-icon="lucide-download"
      :empty-title="t('no_deployments_found')"
      :empty-subtitle="emptySubtitle"
    >
      <template #action="{ item }">
        <ResourceListTitle
          v-if="item.refId"
          :name="`${t('view_configuration')}`"
          open-in-new-tab
          :link="
            modulesStore.getModuleRoute('remote-deployment', 'view', {
              params: {
                id: item.refId,
                configType: configTypeMap[currentTab],
              },
            })
          "
        />
      </template>
    </InstallationCommandList>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import InstallationCommandList from '@components/item-selection-list/command-list.vue'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { searchInstallationCommnadApi } from '@modules/patch/patch-api'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({ name: 'ComputerInstallationTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const { availableModules } = useLicenseComputed()
const currentTab = ref(null)
const tabCounts = ref({})

const hiddenColumns = ['result']

const hasPatchModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(Constants.PATCH) >= 0
})
const hasDeploymentModule = computed(() => {
  const modules = availableModules.value || []
  return modules.indexOf(Constants.DEPLOYMENT) >= 0
})

const configTypeMap = {
  [Constants.PATCH]: Constants.PATCH_REMOTE_DEPLOYMENT,
  [Constants.PACKAGES]: Constants.PACKAGES_REMOTE_DEPLOYMENT,
  [Constants.REGISTRY]: Constants.REGISTRY_REMOTE_DEPLOYMENT,
}

// Worded per type — the patch module's own subtitle talks about "this patch".
const EMPTY_SUBTITLE_KEY = {
  [Constants.PATCH]: 'no_endpoint_patch_deployments_subtitle',
  [Constants.PACKAGES]: 'no_endpoint_package_deployments_subtitle',
  [Constants.REGISTRY]: 'no_endpoint_registry_deployments_subtitle',
}
const emptySubtitle = computed(() => t(EMPTY_SUBTITLE_KEY[currentTab.value]))

const configTypes = computed(() => [
  ...(hasPatchModule.value ? [Constants.PATCH] : []),
  ...(hasDeploymentModule.value ? [Constants.PACKAGES, Constants.REGISTRY] : []),
])

const tabs = computed(() =>
  // 0 until that type's list has been loaded once, as the patch module's own
  // pill tabs do — the count comes from the list fetch, not a separate request.
  configTypes.value.map((key) => ({ key, label: tc(key), count: tabCounts.value[key] || 0 }))
)

function getInstallationList(limit, offset, criterias) {
  const configType = currentTab.value
  return searchInstallationCommnadApi(props.resourceId, 'computer', criterias, limit, offset, {
    configType,
  }).then((data) => {
    // Only count an un-narrowed list — a filtered total would shrink the badge
    // to the filter instead of the type's real count.
    if (!((criterias || {}).quals || []).length) {
      tabCounts.value = { ...tabCounts.value, [configType]: data.total || 0 }
    }
    return data
  })
}

watch(
  configTypes,
  (newValue) => {
    currentTab.value = (newValue || [])[0]
  },
  { immediate: true }
)
</script>
