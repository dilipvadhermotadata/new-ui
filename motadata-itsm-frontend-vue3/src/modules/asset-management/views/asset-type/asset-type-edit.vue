<template>
  <FlotoContentLoader :loading="loading">
    <div ref="mainContainer" class="flex-1 flex flex-col">
      <AssetTypeForm
        v-if="defaultValue.id"
        :disabled="Boolean(defaultValue.systemName)"
        :default-value="defaultValue"
        :processing="processing"
        @submit="handleUpdateAssetType"
      >
        <MAffix :style="isDragging ? { pointerEvents: 'none' } : {}">
          <MTab :value="currentTab" @change="currentTab = $event" class="affixed-tab">
            <MTabPane
              key="asset_form"
              :tab="`${tc(type === 'citype' ? 'ci_form' : 'asset_form')}`"
              class="flex"
            />
            <MTabPane
              v-if="
                (moduleName === Constants.ASSET
                  ? assetConfigInfo.model === Constants.ASSET_HARDWARE
                  : true) &&
                isCIAndAssetLicenceAvailable &&
                !shouldSyncRuleHidden
              "
              key="sync_rule"
              :tab="tc('sync_rule', 2)"
              class="flex"
            />
            <MTabPane
              v-if="moduleName === Constants.ASSET ? false : false"
              key="asset_ci_unique_identification"
              :tab="tc('asset_ci_unique_identification', 2)"
              class="flex"
            />
            <MTabPane
              v-if="moduleName === Constants.CMDB"
              key="suggested_relationship"
              :tab="t('suggested_relationship')"
              class="flex"
            />
          </MTab>
        </MAffix>
        <div style="min-height: 300px" class="flex flex-col flex-1 my-4">
          <AssetFormTab
            v-if="currentTab === 'asset_form'"
            :asset-config-info="assetConfigInfo"
            :resource-id="defaultValue.id"
          />
          <SyncRuleList
            v-if="currentTab === 'sync_rule'"
            :resource-id="defaultValue.id"
            :module-name="moduleName"
            :type="type"
          />
          <AssetCiUniqueIdentifire
            v-if="currentTab === 'asset_ci_unique_identification'"
            :resource-id="defaultValue.id"
            :module-name="moduleName"
            :type="type"
          />
          <SuggestedRelationship
            v-if="currentTab === 'suggested_relationship'"
            :ci-id="Number(resourceId)"
            :source="defaultValue"
            :relationship-types="relationshipTypes"
          />
        </div>
      </AssetTypeForm>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { useCiTypeComputed, useCiTypeMethods } from '@/state/ci-type/helpers'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { findValuePath } from '@/data/recursive'
import { getAssetTypeConfigInfoApi } from '@/modules/asset-management/api/asset-type-api'
import { getRelationshipTypesApi } from '@/modules/asset-management/api/asset-relationship-type-api'
import { getAssetTypeApi, updateAssetTypeApi } from '../../api/asset-type-api.js'
import AssetTypeForm from '../../components/asset-type/asset-type-form.vue'
import AssetFormTab from '../../components/asset-type/asset-form-tab.vue'
import SyncRuleList from './sync-rule-list.vue'
import SuggestedRelationship from '../../components/asset-type/suggested-relationship.vue'
import AssetCiUniqueIdentifire from '../../components/asset-type/asset-ci-unique-identifier-tab.vue'

defineOptions({ name: 'EditAssetType' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const modules = useModules()
const { availableModules } = useLicenseComputed()
const { ciTypes } = useCiTypeComputed()
const { fetchCiTypes } = useCiTypeMethods()
const { fetchAssetTypes } = useAssetTypeMethods()

const moduleName = route.query.moduleName
const type = route.query.type
const resourceId = route.params.id

const defaultValue = ref({ canEdit: true })
const currentTab = ref(route.query.tabName || 'asset_form')
const processing = ref(false)
const loading = ref(true)
const isDragging = ref(false)
const renderCount = ref(1)
const relationshipTypes = ref([])
const assetConfigInfo = ref({})

const isCIAndAssetLicenceAvailable = computed(() => {
  return (
    availableModules.value.indexOf(Constants.ASSET) >= 0 &&
    availableModules.value.indexOf(Constants.CMDB) >= 0
  )
})

const shouldSyncRuleHidden = computed(() => {
  // sync rule will be hidden, if ci type is 'application' or its childs
  const ciTypeFullPath = findValuePath(
    ciTypes.value,
    defaultValue.value.systemName,
    'children',
    'systemName'
  )
  return ciTypeFullPath.indexOf('Application') >= 0
})

const getAssetTypeConfigInfo = (id) => {
  if (!id || id === 'all') {
    return
  }
  getAssetTypeConfigInfoApi(moduleName, type, id)
    .then((data) => {
      assetConfigInfo.value = data
    })
    .finally(() => {
      loading.value = false
    })
}

const fetchRelationshipTypes = () => {
  return getRelationshipTypesApi().then((data) => {
    relationshipTypes.value = data.items.map((d) => ({
      id: d.id,
      directName: d.directName,
      inverseName: d.inverseName,
    }))
  })
}

const handleUpdateAssetType = (data, redirectToList = true) => {
  processing.value = true
  updateAssetTypeApi(moduleName, type, data)
    .then((data) => {
      processing.value = false
      defaultValue.value = data
      // No socket invalidation for asset/ci types; force-refresh cached pickers
      const refreshFn = moduleName === Constants.CMDB ? fetchCiTypes : fetchAssetTypes
      refreshFn({ force: true })
      if (redirectToList) {
        router.push(
          modules.getModuleRoute('asset-management', type, {
            query: {
              ...route.query,
            },
          })
        )
      }
    })
    .finally(() => (processing.value = false))
}

// Silently strip tabName from URL so refresh goes to default tab (no re-render)
if (route.query.tabName) {
  const url = new URL(window.location.href)
  url.searchParams.delete('tabName')
  window.history.replaceState(history.state, '', url)
}

// created lifecycle
getAssetTypeConfigInfo(resourceId)
if (moduleName === Constants.CMDB) {
  fetchRelationshipTypes()
}
getAssetTypeApi(moduleName, type, resourceId).then(
  (data) => {
    getAssetTypeConfigInfo(resourceId)
    defaultValue.value = data
  },
  () => router.replace({ name: '404' })
)
</script>
