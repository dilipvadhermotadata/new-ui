<template>
  <AdminPage>
    <FlotoContentLoader :loading="loading" skeleton="list">
      <div class="flex justify-end text-right">
        <FlotoLink
          id="import-csv-batch-btn"
          class="mr-1 flex items-center"
          variant="default"
          :to="
            modules.getModuleRoute('asset-management', 'custom-fileds', {
              query: { ...route.query },
            })
          "
        >
          <MIcon name="plus-circle" class="mx-1" />
          <span>
            {{ t('value_custom_fields', { value: tc(moduleName) }) }}
          </span>
        </FlotoLink>
        <a class="flex items-center ml-2 mr-2">|</a>
        <AssetConfigDrawer :module-name="moduleName" />
      </div>
      <MRow :gutter="0" class="px-4">
        <MCol :size="6">
          <HierarchyExplorer
            :sortable="sortable"
            :default-value="data"
            :add-fn="addFn"
            :remove-fn="removeFn"
            :bulk-update-fn="bulkUpdateFn"
            :update-fn="updateFn"
            :max-level="5"
          >
            <template
              v-slot="{ item, canAdd, toggle, update, addChildren, replaceChildren, remove }"
            >
              <AssetTypeItem
                :item="item"
                :can-add="canAdd"
                :toggle-expand="toggle"
                :disabled="!sortable"
                :module-name="moduleName"
                @update="update"
                @add-children="addChildren"
                @remove="remove(item)"
                @current-editing="sortable = !$event"
              >
                <template v-slot:edit-action="{ stickAction, unstickAction }">
                  <FlotoLink
                    class="text-neutral-light"
                    :to="
                      modules.getModuleRoute('asset-management', 'edit-asset-type', {
                        params: { id: item.id },
                        query: { moduleName, type },
                      })
                    "
                  >
                    <MTooltip>
                      <template v-slot:trigger>
                        <MButton variant="transparent" :shadow="false" class="small-icon-button">
                          <MIcon name="pencil" size="lg" />
                        </MButton>
                      </template>
                      {{ t('edit') }}
                    </MTooltip>
                  </FlotoLink>
                </template>
                <template
                  v-if="
                    moduleName !== Constants.CMDB &&
                    tenantData &&
                    tenantData.barcodeGenerationStrategy === 'asset_type_wise'
                  "
                  v-slot:prefix-action="{ stickAction, unstickAction }"
                >
                  <AssetTypeForm
                    barcodeprefix
                    placement="rightTop"
                    :module-name="moduleName"
                    :default-value="item"
                    @hide="unstickAction"
                    @update="(item) => (item.id ? update(item) : '')"
                  >
                    <template v-slot:heading>
                      {{ __t('barcode_prefix') }}
                    </template>
                    <template v-slot:trigger>
                      <a class="text-neutral-light">
                        <MTooltip>
                          <template v-slot:trigger>
                            <MIcon
                              name="barcode"
                              size="lg"
                              class="mr-2 cursor-pointer text-neutral-light"
                            />
                          </template>
                          {{ t('barcode_prefix_for_item', { item: item.name }) }}
                        </MTooltip>
                      </a>
                    </template>
                  </AssetTypeForm>
                </template>
              </AssetTypeItem>
            </template>
            <template v-slot:item-add-action="{ canAdd, addChildren, item }">
              <FlotoLink
                v-if="item.systemName !== 'Base CI'"
                :class="{ invisible: !canAdd }"
                class="text-neutral-light"
                :to="
                  modules.getModuleRoute('asset-management', 'create-asset-type', {
                    query: { moduleName, type, parentId: item.id },
                  })
                "
              >
                <MTooltip>
                  <template v-slot:trigger>
                    <MIcon name="plus-circle" size="lg" class="mr-1"></MIcon>
                  </template>
                  {{
                    __t('add_item_for_name', {
                      item:
                        moduleName === Constants.CMDB
                          ? __tc('sub_ci_type')
                          : __tc('sub_asset_type'),
                      name: item.name,
                    })
                  }}
                </MTooltip>
              </FlotoLink>
            </template>
          </HierarchyExplorer>
        </MCol>
      </MRow>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { searchRecursive, collapseAll } from '@/data/recursive'
import { getAssetsApi } from '@/state/asset-type/api'
import { getCITypeApi } from '@/state/ci-type/api'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type/helpers'
import { getTenantPrefrencesApi } from '@/modules/organization/tenant-prefrences-api'
import {
  removeAssetTypeApi,
  updateAssetTypesApi,
  createAssetTypesApi,
} from '../api/asset-type-api.js'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'
import AssetTypeItem from '../components/asset-type-item.vue'
import AssetTypeForm from '../components/asset-type-form.vue'
import AssetConfigDrawer from '../components/asset-config-drawer.vue'

defineOptions({ name: 'AssetTypeList' })

const route = useRoute()
const router = useRouter()
const { t, tc, __t, __tc } = useI18n()
const modules = useModules()
const { myAllowedModules } = usePreferenceComputed()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()

// No socket invalidation for asset/ci types; force-refresh cached pickers
// after mutations so they don't go stale until a hard refresh.
function refreshTypeCache() {
  const refreshFn = moduleName.value === Constants.CMDB ? fetchCiTypes : fetchAssetTypes
  return refreshFn({ force: true })
}

const sortable = ref(true)
const loading = ref(true)
const data = ref([])
const availableModules = ref([])
const tenantData = ref({})
const moduleName = ref(route.query.moduleName || Constants.ASSET)
const type = ref(route.query.type || 'assettype')
const searchTerm = ref('')
const filteredData = ref([])

// Watch searchTerm
watch(
  searchTerm,
  (newValue) => {
    if (newValue) {
      filteredData.value = searchRecursive(newValue, data.value)
    } else {
      filteredData.value = collapseAll(data.value)
    }
  },
  { immediate: true }
)

// Methods
function getTenantPreferenceData() {
  getTenantPrefrencesApi().then((result) => {
    tenantData.value = result
  })
}

function getAssetTypes() {
  loading.value = true
  const apiCall = moduleName.value === Constants.ASSET ? getAssetsApi : getCITypeApi
  apiCall().then((result) => {
    data.value = result
    loading.value = false
  })
}

function addFn(item, parent) {
  return Promise.resolve([item])
}

function createFn(item) {
  return createAssetTypesApi(moduleName.value, type.value, item)
}

function bulkUpdateFn(children) {
  return updateAssetTypesApi(moduleName.value, type.value, children).then((res) => {
    refreshTypeCache()
    return res
  })
}

function updateFn(location) {
  return Promise.resolve(location)
}

function removeFn(assetType) {
  return removeAssetTypeApi(moduleName.value, type.value, assetType).then((res) => {
    refreshTypeCache()
    return res
  })
}

// Created lifecycle equivalent (runs synchronously before mount)
getAssetTypes()
getTenantPreferenceData()

if (['assettype', 'citype'].indexOf(type.value) === -1) {
  router.replace({ name: '404' })
}
if ([Constants.ASSET, Constants.CMDB].indexOf(moduleName.value) === -1) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.ASSET &&
  myAllowedModules.value.indexOf('admin.asset_management') === -1
) {
  router.replace({ name: '404' })
}
if (
  moduleName.value === Constants.CMDB &&
  myAllowedModules.value.indexOf('admin.cmdb_management') === -1
) {
  router.replace({ name: '404' })
}
</script>
