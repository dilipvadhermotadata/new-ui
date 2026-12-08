<template>
  <AdminPage :hide-breadcrumb="isServiceCatalogModule" :remove-scroll="true">
    <MRow :gutter="0" class="h-full">
      <FlotoCrudContainer
        ref="templateListRef"
        as-table
        :fetch-fn="getPrintTemplates"
        :delete-fn="deletePrintTemplate"
        :update-fn="updatePrintTemplate"
        :columns="tableColumns"
        :use-padding="false"
        scrollable
      >
        <template v-slot:add-controls="{ create, refreshList }">
          <MRow class="mb-4 mx-2" :gutter="0">
            <MCol :size="8">
              <FlotoSearchBar
                :key="moduleName"
                ref="searchBar"
                :allow-save-search="false"
                :allow-keywords="false"
                :persist-criteria="true"
                :persist-key="searchKey"
                :available-asset-type="
                  currentTab === Constants.ASSET_MOVEMENT
                    ? [
                        getAssetTypeSystemName[Constants.ASSET_HARDWARE],
                        getAssetTypeSystemName[Constants.ASSET_NON_IT],
                      ]
                    : availableAssetType
                "
                :sub-module-name="currentTab"
                :module-name="Constants.PRINT_TEMPLATE"
                :exclude-search-params="excludedSearchParams"
                @change="applyCriteria($event, refreshList)"
              />
            </MCol>
            <MCol :size="4" class="m-align-button">
              <FlotoLink
                id="create-template-btn"
                as-button
                :to="
                  isServiceCatalogModule
                    ? { ...addRoute, state: { moduleName: currentPortalTab } }
                    : getModuleRoute('print-template', 'create', {
                        query:
                          currentTab === Constants.ASSET_MOVEMENT
                            ? { type: getCurrentAssetTab }
                            : { type: getCurrentModuleName },
                        state: {
                          moduleName:
                            currentTab === Constants.REQUEST
                              ? currentPortalTab
                              : getCurrentModuleName,
                        },
                      })
                "
              >
                {{ t('create_print_template') }}
              </FlotoLink>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <MTab
                v-if="
                  !isServiceCatalogModule &&
                  (currentTab === Constants.ASSET || currentTab === Constants.ASSET_MOVEMENT)
                "
                v-model:activeKey="currentAssetTab"
                class="-mt-2 email-server-tabs"
                @change="($event) => handleAssetTypeChange($event, refreshList)"
              >
                <MTabPane v-for="tab in availableHorizontalTabs" :key="tab.value" :tab="tab.name" />
              </MTab>
              <MTab
                v-if="isServiceCatalogModule || currentTab === Constants.REQUEST"
                v-model:activeKey="currentPortalTab"
                class="-mt-2 email-server-tabs"
                @change="($event) => handlePortalTabChange($event, refreshList)"
              >
                <MTabPane v-for="tab in availableHorizontalTabs" :key="tab.value" :tab="tab.name" />
              </MTab>
            </MCol>
          </MRow>
        </template>

        <template v-slot:form>
          <span />
        </template>
        <template v-slot:assetTypeId="{ item }">
          <td class="text-ellipsis">
            <div class="flex">
              <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
              <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled />
            </div>
          </td>
        </template>
        <template v-slot:ciTypeId="{ item }">
          <td class="text-ellipsis">
            <div class="flex">
              <AssetTypeIcon :ci-type-id="item.ciTypeId" size="md" class="mr-2" />
              <FlotoCITypePicker :model-value="item.ciTypeId" disabled />
            </div>
          </td>
        </template>
        <template v-slot:name="{ item, edit }">
          <td class="resource-link">
            <FlotoLink
              v-if="item.canEdit"
              :to="
                getModuleRoute('print-template', 'edit', {
                  params: {
                    id: item.id,
                    moduleName:
                      currentTab === Constants.ASSET_MOVEMENT
                        ? getCurrentAssetTab
                        : getCurrentModuleName,
                  },
                  query: {
                    type:
                      currentTab === Constants.ASSET_MOVEMENT
                        ? getCurrentAssetTab
                        : getCurrentModuleName,
                  },
                  state: {
                    moduleName:
                      currentTab === Constants.REQUEST ? currentPortalTab : getCurrentModuleName,
                  },
                })
              "
            >
              {{ item.name }}
            </FlotoLink>
            <span v-else>{{ item.name }}</span>
          </td>
        </template>
        <template v-slot:description="{ item }">
          <td class="text-ellipsis">
            {{ item.description || '---' }}
          </td>
        </template>
        <template v-slot:enabled="{ item, update }">
          <td>
            <MSwitch
              :checked="item.enabled"
              size="small"
              class="mr-2"
              @change="
                update({
                  id: item.id,
                  enabled: $event,
                  ...($event === false && item.primary ? { isDefault: false } : {}),
                })
              "
            />
          </td>
        </template>
        <template v-slot:primary="{ item, update }">
          <td>
            <MSwitch
              :disabled="!item.enabled || item.primary"
              :checked="item.primary"
              size="small"
              class="mr-2"
              @change="update({ id: item.id, isDefault: $event })"
            />
          </td>
        </template>
        <template v-slot:actions="{ item, remove, edit }">
          <td>
            <div class="flex flex-1 justify-start">
              <FlotoLink
                :to="
                  getModuleRoute('print-template', 'create', {
                    query: {
                      type:
                        currentTab === Constants.ASSET_MOVEMENT
                          ? getCurrentAssetTab
                          : getCurrentModuleName || route.query.type,
                      parentResourceId: parentResourceId,
                    },
                    state: {
                      cloningId: item.id,
                      moduleName:
                        currentTab === Constants.ASSET_MOVEMENT
                          ? getCurrentAssetTab
                          : item.moduleName || getCurrentModuleName,
                    },
                  })
                "
              >
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton variant="transparent" :shadow="false" class="small-icon-button">
                      <MIcon name="copy" size="lg" />
                    </MButton>
                  </template>
                  {{ t('duplicate') }}
                </MTooltip>
              </FlotoLink>
              <FlotoLink
                :class="{ invisible: !item.canEdit }"
                :to="
                  getModuleRoute('print-template', 'edit', {
                    params: {
                      id: item.id,
                      moduleName:
                        currentTab === Constants.ASSET_MOVEMENT
                          ? getCurrentAssetTab
                          : getCurrentModuleName,
                    },
                    query: {
                      type:
                        currentTab === Constants.ASSET_MOVEMENT
                          ? getCurrentAssetTab
                          : getCurrentModuleName,
                    },
                    state: {
                      moduleName:
                        currentTab === Constants.REQUEST ? currentPortalTab : getCurrentModuleName,
                    },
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
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :class="{ invisible: !item.canDelete || item.primary }"
                :message="
                  tc('confirm_delete_item', {
                    item: t('print_template'),
                  })
                "
                @confirm="remove"
              />
            </div>
          </td>
        </template>
      </FlotoCrudContainer>
    </MRow>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { __mt as __adminMt } from '@/modules/admin/admin-module-map/translators'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePageMethods } from '@/state/page/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import { moduleTabsConfig } from '../helper'
import {
  getPrintTemplatesApi,
  deletePrintTemplateApi,
  toggleEnableApi,
} from '../print-template-api'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type'

defineOptions({ name: 'PrintTemplateList' })

const props = defineProps({
  isServiceCatalogModule: { type: Boolean, default: false },
  addRoute: { type: Object, default: undefined },
  parentResourceId: { type: Number, default: undefined },
})

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()
const { destroyPage } = usePageMethods()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()

const historyState = window.history.state || {}

const templateListRef = ref(null)
const moduleName = ref(route.query.type || historyState.moduleName)
const currentTab = ref(route.query.type || 'request')
const currentAssetTab = ref('')
const currentPortalTab = ref('')
const availableHorizontalTabs = ref([])
// Tabs share one route (?type=), so each tab keeps its own search.
const searchKey = `${Constants.PRINT_TEMPLATE}_${route.query.type || 'request'}`
const searchCriterias = ref(usePersistedSearch(Constants.PRINT_TEMPLATE, { key: searchKey }))

// All print-template tabs share one route name (differing only by ?type=), so the
// admin shell can't resolve the right title/description/doc-link by route alone — it
// always lands on the first match (Request). Drive the shell header from the active
// type instead. The doc link's module segment varies per module.
const setAdminPageHeader = inject('setAdminPageHeader', null)
const DOC_MODULE_BY_TYPE = {
  request: 'request-management',
  change: 'change-management',
  problem: 'problem-management',
  release: 'release-management',
  contract: 'contract-management',
  cmdb: 'cmdb',
  purchase: 'purchase-management',
  asset: 'asset-management',
  asset_movement: 'asset-management',
}
const DESCRIPTION_KEY_BY_TYPE = {
  request: 'admin_hub_submodule_print_template_request',
  change: 'admin_hub_submodule_print_template_change',
  problem: 'admin_hub_submodule_print_template_problem',
  release: 'admin_hub_submodule_print_template_release',
  contract: 'admin_hub_submodule_print_template_contract',
  cmdb: 'admin_hub_submodule_print_template_cmdb',
  purchase: 'admin_hub_submodule_print_template_purchase',
  asset: 'admin_hub_submodule_print_template_asset',
  asset_movement: 'admin_hub_submodule_print_template_asset_movement',
}
watch(
  currentTab,
  (type) => {
    if (props.isServiceCatalogModule || !setAdminPageHeader) return
    const docModule = DOC_MODULE_BY_TYPE[type] || DOC_MODULE_BY_TYPE.request
    setAdminPageHeader({
      title: tc('print_template'),
      description: DESCRIPTION_KEY_BY_TYPE[type]
        ? __adminMt(DESCRIPTION_KEY_BY_TYPE[type])
        : t('print_template_description'),
      guideLink: `https://docs.motadata.com/serviceops-docs/admin-section/${docModule}/print-template/`,
    })
  },
  { immediate: true }
)

// The type columns and pickers read names from the stores, and tabs switch in place
// without remounting. `fetch` no-ops once loaded, so this is safe to re-run.
watch(
  currentTab,
  (type) => {
    if (type === Constants.CMDB) {
      fetchCiTypes()
    } else if (type === Constants.ASSET || type === Constants.ASSET_MOVEMENT) {
      fetchAssetTypes()
    }
  },
  { immediate: true }
)

const availableModulesList = computed(() => {
  return (
    Object.entries(moduleTabsConfig())
      .filter(
        ([_, config]) =>
          config.isModuleEnabledForUser(myAllowedModules.value) &&
          config.isModuleAvailable(availableModulesInLicense.value)
      )
      .map(([key, config]) => ({
        value: key,
        name: tc(config.name),
        tabs: config.tabs || [],
        hasModel: config.hasModel,
      })) || []
  )
})

const getCurrentAssetTab = computed(() => {
  if (props.isServiceCatalogModule) return null

  const module = getModuleBasedOnValue(currentTab.value)

  if (!module || !module.tabs || !module.tabs.length) {
    return currentAssetTab.value || null
  }

  return currentAssetTab.value || module.tabs[0].value || null
})

const availableAssetTabs = computed(() => {
  return getModuleBasedOnValue('asset')?.tabs || []
})

const availableAssetMovementTabs = computed(() => {
  return getModuleBasedOnValue('asset_movement')?.tabs || []
})

const tableColumns = computed(() => {
  return [
    {
      name: tc('name'),
      key: 'name',
    },
    {
      name: tc('description'),
      key: 'description',
    },
    ...(currentTab.value === Constants.ASSET || currentTab.value === Constants.ASSET_MOVEMENT
      ? [
          {
            name: tc('asset_type'),
            key: 'assetTypeId',
            minWidth: '160px',
          },
        ]
      : []),
    ...(currentTab.value === Constants.CMDB
      ? [
          {
            name: tc('ci_type'),
            key: 'ciTypeId',
            minWidth: '160px',
          },
        ]
      : []),
    {
      name: tc('enabled'),
      key: 'enabled',
      width: '100px',
    },
    ...(!(props.isServiceCatalogModule || currentTab.value === 'asset_movement')
      ? [
          {
            name: tc('default'),
            key: 'primary',
            width: '100px',
          },
        ]
      : []),
    {
      name: tc('action', 2),
      key: 'actions',
      width: '120px',
    },
  ]
})

// Asset type and CI type are each meaningful on exactly one set of tabs, so hide
// whichever one the active tab doesn't scope templates by.
const excludedSearchParams = computed(() => {
  const excluded = []
  if (
    !availableAssetType.value &&
    !availableAssetMovementTabs.value.some((tab) => tab.value === getCurrentAssetTab.value)
  ) {
    excluded.push('assetTypeId')
  }
  if (currentTab.value !== Constants.CMDB) {
    excluded.push('ciTypeId')
  }
  return excluded
})

const getCurrentModuleName = computed(() => {
  if (props.isServiceCatalogModule) {
    return 'service_catalog'
  }
  return moduleName.value === Constants.ASSET ? Constants.ASSET_HARDWARE : moduleName.value
})

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[getCurrentModuleName.value]
})

const isValidRoute = computed(() => {
  return (
    [...availableModulesList.value.map((m) => m.value)].includes(route.query.type) ||
    props.isServiceCatalogModule
  )
})

// created logic
if (
  [
    ...availableAssetTabs.value.map((m) => m.value),
    ...availableAssetMovementTabs.value.map((m) => m.value),
  ].includes(historyState.moduleName)
) {
  moduleName.value = historyState.moduleName
  currentTab.value = currentTab.value === 'asset' ? 'asset' : 'asset_movement'
  currentAssetTab.value = historyState.moduleName
}

onMounted(() => {
  if (props.isServiceCatalogModule && !currentPortalTab.value) {
    // Restore the portal the user came back from (create/edit push it through
    // history state); otherwise fall back to the first tab (Technician).
    const portalTabValues = availableHorizontalTabs.value.map((tab) => tab.value)
    currentPortalTab.value = portalTabValues.includes(historyState.moduleName)
      ? historyState.moduleName
      : portalTabValues[0] || ''
  }

  if (currentTab.value === Constants.ASSET || currentTab.value === Constants.ASSET_MOVEMENT) {
    if (!currentAssetTab.value) {
      const module = getModuleBasedOnValue(currentTab.value)
      if (module && module.tabs && module.tabs.length > 0) {
        currentAssetTab.value = module.tabs[0].value
      }
    }
  }

  if (currentTab.value === Constants.REQUEST) {
    const module = getModuleBasedOnValue(currentTab.value)
    if (module && module.tabs && module.tabs.length > 0) {
      const portalTabValues = module.tabs.map((t) => t.value)
      if (historyState.moduleName && portalTabValues.includes(historyState.moduleName)) {
        currentPortalTab.value = historyState.moduleName
      } else if (!currentPortalTab.value) {
        currentPortalTab.value = module.tabs[0].value
      }
    }
  }
})

// watchers
watch(
  isValidRoute,
  () => {
    if (!isValidRoute.value) {
      return router.replace({ name: '404' })
    }
  },
  { immediate: true }
)

watch(
  availableModulesList,
  () => {
    generateAvailableHorizontalTabs()
  },
  { immediate: true, deep: true }
)

function getModuleBasedOnValue(value) {
  return (availableModulesList.value || []).find((m) => m.value === value) || {}
}

function generateAvailableHorizontalTabs() {
  if (props.isServiceCatalogModule) {
    // Reuse the exact Request portal tabs (Technician / Support) so the
    // Service Catalog print-template section renders identical labels/order.
    availableHorizontalTabs.value = moduleTabsConfig().request.tabs
    return
  }

  const m = availableModulesList.value.find((x) => x.value === currentTab.value)

  availableHorizontalTabs.value = m && m.tabs ? m.tabs : []
}

function handleAssetTypeChange(m, refreshFn) {
  moduleName.value = m
  // A new asset type starts blank: drop the kept search so the remounted bar matches.
  destroyPage(searchKey)
  searchCriterias.value = {
    quals: [],
    type: 'FlatQualificationRest',
  }
  refreshFn()
}

function handlePortalTabChange(portal, refreshFn) {
  currentPortalTab.value = portal
  refreshFn()
}

function getPrintTemplates(limit, offset, sort) {
  let modulePath = ''
  let visibilityFilter = {}

  if (props.isServiceCatalogModule) {
    modulePath = Constants.SERVICE_CATALOG
    if (currentPortalTab.value) {
      visibilityFilter = { visibility: currentPortalTab.value }
    }
  } else if (getModuleBasedOnValue(currentTab.value).hasModel) {
    modulePath = getCurrentModuleName.value
    if (currentTab.value === Constants.REQUEST && currentPortalTab.value) {
      visibilityFilter = { visibility: currentPortalTab.value }
    }
  } else {
    const assetTab = getCurrentAssetTab.value
    modulePath = assetTab ? `${currentTab.value}/${assetTab}` : currentTab.value
  }

  return getPrintTemplatesApi(
    modulePath,
    visibilityFilter,
    searchCriterias.value,
    limit,
    offset,
    sort,
    props.isServiceCatalogModule && props.parentResourceId
      ? { serviceCatalogId: props.parentResourceId }
      : {}
  )
}

function deletePrintTemplate({ id }) {
  return deletePrintTemplateApi(id)
}

function updatePrintTemplate(item) {
  return toggleEnableApi(item).then((data) => {
    if ('isDefault' in item) {
      refresh()
    }
    return data
  })
}

function refresh() {
  templateListRef.value.refresh()
}

function applyCriteria(searchCriteriasVal, refreshList) {
  searchCriterias.value = searchCriteriasVal
  refreshList()
}
</script>
