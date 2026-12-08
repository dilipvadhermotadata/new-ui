<template>
  <div class="relation-panel-root flex h-full min-w-0 flex-1 flex-col">
    <CustomTabs
      :model-value="currentTab"
      :tabs="
        leftSideTabOptions.map((tab) => ({
          key: tab.moduleName,
          label: `${tab.title} `,
          count: relationCount[tab.moduleName] || 0,
          icon: getIcon(tab.moduleName),
        }))
      "
      show-count
      @update:model-value="currentTab = $event"
    >
      <template #buttons>
        <div class="relation-header-buttons flex shrink-0 items-center gap-2">
          <MTooltip>
            <template #trigger>
              <FlotoDropdownPicker
                id="createAndRelateDropdown"
                ref="createAndRelateDropdown"
                :class="{
                  invisible: !(createRelationOptions.length && !disabled),
                }"
                :options="createRelationOptions"
                @selected="createAndRelateNew"
              >
                <template #trigger="{ toggle }">
                  <MButton id="create-and-relate-btn" variant="outline" @click="toggle">
                    <MIcon name="pencil" size="sm" />
                    <span>{{ t('create_and_relate') }}</span>
                  </MButton>
                </template>
              </FlotoDropdownPicker>
            </template>
            {{ t('create_and_relate') }}
          </MTooltip>

          <MTooltip>
            <template #trigger>
              <FlotoDropdownPicker
                id="addDropdown"
                ref="addDropdown"
                :class="{ invisible: !(addRelationTypes.length && !disabled) }"
                :options="addRelationOptions"
                @selected="addNewRelation"
              >
                <template #trigger="{ toggle }">
                  <MButton id="add-relation-btn" variant="outline" @click="toggle">
                    <MIcon name="lucide-plus" size="sm" />
                    <span>{{ tc('add_relation', 2) }}</span>
                  </MButton>
                </template>
              </FlotoDropdownPicker>
            </template>
            {{ tc('add_relation', 2) }}
          </MTooltip>
        </div>
      </template>

      <template v-for="tab in leftSideTabOptions" :key="tab.moduleName">
        <RelationContent
          v-if="tab.moduleName === currentTab"
          :key="`${tab.moduleName}-${renderCount}`"
          :disabled="disabled"
          :source-module-name="subModuleName || moduleName"
          :relation-type="tab.moduleName === 'merged' ? 'child' : 'related'"
          :destination-module-name="
            tab.moduleName === 'merged' ? constants.REQUEST : tab.moduleName
          "
          :source-id="resourceId"
          :title="tab.title"
          :is-approval="isApproval"
          @related-ids-received="alreadyRelatedIds = $event"
          @related-items-received="alreadyRelatedItemsReceived"
          @relation-removed="relationRemoved"
        />
      </template>
    </CustomTabs>
    <FlotoDrawer :open="showDrawer" width="65%" @hide="hideDrawer">
      <template #title>
        {{ tc('add_relation', 2) }}
      </template>
      <component
        :is="selectionComponent"
        selectable
        :module-name="selectedRelationType"
        :source-module-name="subModuleName || moduleName"
        :searchable="true"
        :fetch-fn="fetchEligableRelations"
        :is-consumable-asset-supported="consumableAssetLinkableFromModule"
        :skip-init="selectedRelationType === (subModuleName || moduleName)"
        @selection-change="setSelectedItems"
        @asset-sub-module-change="handleAssetSubModuleChange"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-relation-btn"
          :disabled="selectedItems.length === 0"
          class="!mx-1"
          :loading="processing"
          variant="primary"
          @click="handleAddRelations"
        >
          {{ tc('add_relation', 2) }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
    <FlotoDrawerForm
      :open="showCreateDrawer"
      :width="selectedRelationType === constants.SERVICE_CATALOG ? '90%' : '65%'"
      @cancel="hideDrawer"
      @submit="handleDrawerSubmit"
    >
      <template #header>
        {{ t('create') }}
        {{
          selectedRelationType
            ? tc(selectedRelationType === constants.CMDB ? 'ci' : selectedRelationType)
            : ''
        }}
      </template>
      <MRow v-if="allowCopyParentData">
        <MCol :size="12" class="mx-2 mb-4">
          <MCheckbox :checked="copyDataFromParent" @change="changeCopyDataFromParent">
            {{ tc('copy_data_from_parent_request') }}
          </MCheckbox>
        </MCol>
      </MRow>
      <component
        :is="selectedRelationType !== constants.SERVICE_CATALOG ? FormRulesProvider : 'div'"
        :key="selectedRelationType"
        :class="
          selectedRelationType === constants.SERVICE_CATALOG
            ? 'relation-sc-form-fill flex min-h-0 min-w-0 flex-1'
            : ''
        "
        :module-name="selectedRelationType"
      >
        <component
          :is="formComponent"
          v-if="selectedRelationType"
          :key="renderCreateFormCount"
          ref="innerFormRef"
          :value="creatingResource"
          :model-value="creatingResource"
          :module-name="selectedRelationType"
          :processing="processing"
          :use-template="!copyDataFromParent"
          :avoid-default-value="copyDataFromParent"
          :with-submit="false"
          :default-selected-assets="copyDataFromParent ? parentRequestSelectedAssets : []"
          :disabled="selectedRelationType === 'service_catalog'"
          :available-asset-type="availableAssetTypeComputed"
          @reset-form="handleResetForm"
          @templateSelected="handleTemplateSelected"
          @update:value="handleChangeCreatingResource"
          @change="handleChangeCreatingResource"
          @submit="handleCreateAndRelate"
        />
      </component>
      <template #actions="{ hide, submit }">
        <MButton
          id="create-and-relate-btn"
          :disabled="
            selectedRelationType === constants.SERVICE_CATALOG && !creatingResource.serviceId
          "
          class="!mx-1"
          variant="primary"
          :loading="processing"
          @click="submit"
        >
          {{ t('create_and_relate') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, inject } from 'vue'
import omit from 'lodash/omit'
import invert from 'lodash/invert'
import TicketSelectionList from '@/components/item-selection-list/ticket-list.vue'
import KnowledgeSelectionList from '@/components/item-selection-list/knowledge-list.vue'
import TicketForm from '@/modules/ticket/components/ticket-form.vue'
import ServiceCatalogForm from '@/modules/service-catalog/views/service-catalog-form.vue'
import AssetForm from '@/modules/asset/components/asset-form.vue'
import PurchaseForm from '@/modules/purchase/components/purchase-form.vue'
import KnowledgeForm from '@/modules/knowledge/components/knowledge-form.vue'
import ContractSelectionList from '@/components/item-selection-list/contract-list.vue'
import PurchaseSelectionList from '@/components/item-selection-list/purchase-list.vue'
import ProjectSelectionList from '@/components/item-selection-list/project-list.vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import AssetSelectionContainer from './asset-selection-container.vue'
import RelationContent from './relation-content.vue'
import { transformTicketForList } from '@/data/ticket'
import { transformAssetForList } from '@/data/asset'
import { transformKnowledge } from '@/data/knowledge'
import { transformContract } from '@/data/contract'
import { transformPurchaseForList } from '@data/purchase'
import { transformProjectForList } from '@data/project'
import {
  getAssetTypeRestFromModule,
  getAssetTypeSystemName,
} from '@/modules/asset/helpers/asset-type'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import {
  getRelationsApi,
  bulkAddRelationApi,
  createAndRelateApi,
  getEligableRelationApi,
  getRelationCountApi,
} from './relation-api'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { getIcon } from '@/utils/get-icon'
import { useLicenseComputed } from '@/state/license'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({ name: 'RelationContainer' })

const { t, tc } = useI18n()

const props = defineProps({
  allowedModules: { type: Array, default: () => [] },
  excludedModules: { type: Array, default: () => [] },
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
  moduleName: { type: String, required: true },
  subModuleName: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  defaultActive: { type: String, default: undefined },
  stickySearch: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
  isApproval: { type: Boolean, default: false },
  // Optional: when the parent already fetches /relation/getcount (e.g. asset
  // detail uses the same payload for the linked-events tab badge), it can
  // pass the result here so this component does not duplicate the call.
  // Leaving it undefined preserves the original self-fetching behavior for
  // callers that don't manage the count themselves.
  relationCountByModule: { type: Object, default: undefined },
})

const emit = defineEmits(['refresh', 'relation-added', 'relation-removed'])

const renderCount = ref(1)
const renderCreateFormCount = ref(1)
const showDrawer = ref(false)
const showCreateDrawer = ref(false)
const selectedRelationType = ref(null)
const selectedItems = ref([])
const processing = ref(false)
const currentTab = ref(props.defaultActive)
const alreadyRelatedIds = ref([])
const creatingResource = ref({})
const searchAffixed = ref(false)
const selectedAssetSubModuleName = ref(null)
const copyDataFromParent = ref(false)
const parentRequestSelectedAssets = ref([])
const internalRelationCount = ref({})
const relationCount = computed(() => props.relationCountByModule ?? internalRelationCount.value)

// V2 ticket detail (detail-v2.vue provides this). Used to only surface relation
// tabs that actually have relations, matching the prototype.
const isV2 = inject('ticketDetailV2', false)
const createAndRelateDropdown = ref(null)
const addDropdown = ref(null)
const innerFormRef = ref(null)

const assetSubmoduleNameMap = invert(getAssetTypeRestFromModule)

const allAvailableTabs = [
  {
    moduleName: constants.REQUEST,
    title: tc('incident'),
    isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.REQUEST),
  },
  {
    moduleName: constants.SERVICE_CATALOG,
    title: `${t('request_service')}`,
    isModuleAvailable: (allAvailableModule) =>
      allAvailableModule.includes(constants.SERVICE_CATALOG),
  },
  {
    moduleName: constants.PROBLEM,
    title: tc('problem'),
    isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.PROBLEM),
  },
  {
    moduleName: constants.CHANGE,
    title: tc('change'),
    isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.CHANGE),
  },
  ...(props.moduleName !== constants.PROJECT
    ? [
        {
          moduleName: constants.RELEASE,
          title: tc('release'),
          isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.RELEASE),
        },
      ]
    : []),
  ...(props.moduleName !== constants.ASSET
    ? [
        {
          moduleName: constants.ASSET,
          title: tc('asset'),
          isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.ASSET),
        },
      ]
    : [
        {
          moduleName: constants.CONTRACT,
          title: tc('contract'),
          isModuleAvailable: (allAvailableModule) =>
            allAvailableModule.includes(constants.CONTRACT),
        },
      ]),
  ...(props.moduleName !== constants.CMDB
    ? [
        {
          moduleName: constants.CMDB,
          title: tc('ci'),
          isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.CMDB),
        },
      ]
    : []),
  ...(props.moduleName === constants.REQUEST || props.moduleName === constants.PURCHASE
    ? [
        {
          moduleName: constants.CONTRACT,
          title: tc('contract'),
          isModuleAvailable: (allAvailableModule) =>
            allAvailableModule.includes(constants.CONTRACT),
        },
      ]
    : []),
  {
    moduleName: constants.KNOWLEDGE,
    title: tc('knowledge'),
  },
  ...(props.moduleName === constants.REQUEST
    ? [
        {
          moduleName: 'merged',
          title: `${t('merged_request')}`,
        },
      ]
    : []),
  ...(props.moduleName === constants.REQUEST ||
  props.subModuleName === constants.ASSET_HARDWARE ||
  props.subModuleName === constants.ASSET_SOFTWARE ||
  props.subModuleName === constants.ASSET_NON_IT ||
  props.moduleName === constants.PROJECT ||
  props.moduleName === constants.CONTRACT
    ? [
        {
          moduleName: constants.PURCHASE,
          title: tc('purchase'),
          isModuleAvailable: (allAvailableModule) =>
            allAvailableModule.includes(constants.PURCHASE),
        },
      ]
    : []),
  ...(props.moduleName !== constants.RELEASE &&
  props.moduleName !== constants.CONTRACT &&
  props.moduleName !== constants.PROJECT
    ? [
        {
          moduleName: constants.PROJECT,
          title: tc('project'),
          isModuleAvailable: (allAvailableModule) => allAvailableModule.includes(constants.PROJECT),
        },
      ]
    : []),
]

const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

// Every module whose Relations tab offers "Asset" as a relation type (see allTabs below)
// also allows linking - and creating-and-relating - a Consumable Asset.
const MODULES_SUPPORTING_CONSUMABLE_ASSET_LINK = [
  constants.CONTRACT,
  constants.REQUEST,
  constants.PROBLEM,
  constants.CHANGE,
  constants.RELEASE,
  constants.PROJECT,
  constants.PURCHASE,
]

const consumableAssetLinkableFromModule = computed(() =>
  MODULES_SUPPORTING_CONSUMABLE_ASSET_LINK.includes(props.moduleName)
)

// An explicit list replaces the picker's own permission filter, so it must already be
// narrowed to the sub-types the technician may access (same rule as Add Relation).
const availableAssetTypeComputed = computed(() => {
  const allowed = myAllowedModules.value || []
  return [
    ...(allowed.includes('asset.hardware_software_asset')
      ? [
          getAssetTypeSystemName[constants.ASSET_HARDWARE],
          getAssetTypeSystemName[constants.ASSET_SOFTWARE],
        ]
      : []),
    ...(allowed.includes('asset.non_it_asset')
      ? [getAssetTypeSystemName[constants.ASSET_NON_IT]]
      : []),
    ...(consumableAssetLinkableFromModule.value && allowed.includes('asset.consumable_asset')
      ? [getAssetTypeSystemName[constants.ASSET_CONSUMABLE]]
      : []),
  ]
})

const hasAssetModule = computed(() => {
  const modules = availableModules.value || []
  return modules.includes(constants.ASSET)
})

const allowCopyParentData = computed(
  () => selectedRelationType.value === constants.REQUEST && props.moduleName === constants.REQUEST
)

const allTabs = computed(() => {
  let tabs = allAvailableTabs
  if (props.moduleName === constants.CONTRACT) {
    tabs = tabs.filter((tab) =>
      [constants.REQUEST, constants.ASSET, constants.PURCHASE].includes(tab.moduleName)
    )
  }
  if (props.moduleName === constants.PURCHASE) {
    tabs = tabs.filter((tab) =>
      [constants.REQUEST, constants.ASSET, constants.CONTRACT, constants.PROJECT].includes(
        tab.moduleName
      )
    )
  }
  if (props.moduleName === constants.ASSET && props.subModuleName === constants.ASSET_CONSUMABLE) {
    tabs = tabs.filter((tab) => tab.moduleName === constants.CONTRACT)
  }
  return tabs.filter((t) =>
    t.isModuleAvailable ? t.isModuleAvailable(availableModules.value || []) : true
  )
})

const selectionComponent = computed(() => {
  if (
    [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE].includes(
      selectedRelationType.value
    )
  ) {
    return TicketSelectionList
  }
  if (selectedRelationType.value === constants.KNOWLEDGE) {
    return KnowledgeSelectionList
  }
  if (selectedRelationType.value === constants.ASSET) {
    return AssetSelectionContainer
  }
  if (selectedRelationType.value === constants.CMDB) {
    return AssetSelectionList
  }
  if (selectedRelationType.value === constants.CONTRACT) {
    return ContractSelectionList
  }
  if (selectedRelationType.value === constants.PURCHASE) {
    return PurchaseSelectionList
  }
  if (selectedRelationType.value === constants.PROJECT) {
    return ProjectSelectionList
  }
  return 'template'
})

const formComponent = computed(() => {
  if (
    [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE].includes(
      selectedRelationType.value
    )
  ) {
    return TicketForm
  }
  if (selectedRelationType.value === constants.SERVICE_CATALOG) {
    return ServiceCatalogForm
  }
  if (selectedRelationType.value === constants.KNOWLEDGE) {
    return KnowledgeForm
  }
  if (selectedRelationType.value === constants.ASSET) {
    return AssetForm
  }
  if (selectedRelationType.value === constants.CMDB) {
    return AssetForm
  }
  if (selectedRelationType.value === constants.PURCHASE) {
    return PurchaseForm
  }
  return 'template'
})

const addRelationOptions = computed(() =>
  addRelationTypes.value
    .filter((o) => o.moduleName !== constants.SERVICE_CATALOG)
    .map((o) => ({
      text: o.moduleName === constants.REQUEST ? tc('request') : o.title,
      value: o.moduleName,
      key: o.moduleName,
    }))
)

const createRelationOptions = computed(() => {
  if (props.moduleName === constants.PURCHASE) return []
  return addRelationTypes.value
    .filter(
      (t) => ![constants.KNOWLEDGE, constants.CONTRACT, constants.PROJECT].includes(t.moduleName)
    )
    .map((o) => ({
      text: o.title,
      value: o.moduleName,
      key: o.moduleName,
    }))
})

const tabs = computed(() => {
  let tabs = allTabs.value
  if (props.allowedModules.length) {
    tabs = tabs.filter((t) => props.allowedModules.includes(t.moduleName))
  }
  if (props.excludedModules.length) {
    tabs = tabs.filter((t) => !props.excludedModules.includes(t.moduleName))
  }
  return tabs
})

const leftSideTabOptions = computed(() => {
  const opts = tabs.value
    .filter((tab) => tab.moduleName !== constants.SERVICE_CATALOG)
    .map((tab) => ({
      ...tab,
      title: tab.moduleName === constants.REQUEST ? tc('request') : tab.title,
    }))
  // V2/prototype: only surface relation tabs that actually have relations.
  if (isV2) return opts.filter((tab) => (relationCount.value[tab.moduleName] || 0) > 0)
  return opts
})

// Keep the active tab valid when V2 filtering hides the current one (e.g. counts
// arrive after mount, or the last relation in a tab is removed).
watch(
  () => leftSideTabOptions.value.map((t) => t.moduleName).join(','),
  () => {
    if (!isV2) return
    const visible = leftSideTabOptions.value
    if (visible.length && !visible.some((t) => t.moduleName === currentTab.value)) {
      currentTab.value = visible[0].moduleName
    }
  },
  { immediate: true }
)

const addRelationTypes = computed(() =>
  currentTab.value === 'merged'
    ? []
    : tabs.value.filter(({ moduleName }) => moduleName !== 'merged')
)

watch(
  tabs,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      currentTab.value = currentTab.value || tabs.value[0]?.moduleName || constants.REQUEST
    }
  },
  { immediate: true }
)

const handleResetForm = (reRenderForm = true) => {
  creatingResource.value = {}
  if (reRenderForm) renderCreateFormCount.value++
}

const getRelationModuleCount = async () => {
  // When the parent owns the count (passes relationCountByModule), the
  // parent will refetch on the relation-added / relation-removed events
  // we already emit, so we must not fire a duplicate call here.
  if (props.relationCountByModule !== undefined) return
  const moduleName = props.subModuleName || props.moduleName
  internalRelationCount.value = await getRelationCountApi(moduleName, props.resourceId)
}

const alreadyRelatedItemsReceived = (items) => {
  if (currentTab.value === constants.ASSET && props.moduleName === constants.REQUEST) {
    parentRequestSelectedAssets.value = items.map((i) =>
      transformAssetForList({ ...i, relationId: null })
    )
  }
}

const getParentRequesteLinkAssets = async () => {
  if (hasAssetModule.value && props.moduleName === constants.REQUEST) {
    const data = await getRelationsApi(
      constants.REQUEST,
      props.resourceId,
      constants.ASSET,
      'related',
      undefined,
      undefined,
      props.isApproval ? { isApproval: true } : {}
    )
    parentRequestSelectedAssets.value = data.items.map((i) =>
      transformAssetForList({ ...i, relationId: null })
    )
  }
}

const changeCopyDataFromParent = (checked) => {
  copyDataFromParent.value = checked
  if (checked) {
    const resource = omit(props.resource, ['id', 'serviceCatalogId', 'serviceId', 'requestType'])
    delete resource.sourceId
    creatingResource.value = {
      ...resource,
      linkAssetIds: parentRequestSelectedAssets.value.map((a) => `${a.id}:${a.model}`),
    }
    renderCreateFormCount.value++
  } else {
    creatingResource.value = {}
    renderCreateFormCount.value++
  }
}

const handleTemplateSelected = (template) => {
  if (!Object.keys(template).length) creatingResource.value = {}
}

const handleChangeCreatingResource = (data) => {
  creatingResource.value = { ...creatingResource.value, ...data }
}

const transformFn = (moduleName) => {
  if ([constants.REQUEST, constants.PROBLEM].includes(moduleName)) return transformTicketForList
  if (moduleName === constants.KNOWLEDGE) return transformKnowledge
  if (moduleName === constants.ASSET) return transformAssetForList
  if (moduleName === constants.CMDB) return transformAssetForList
  if (moduleName === constants.CONTRACT) return transformContract
  if (moduleName === constants.PURCHASE) return transformPurchaseForList
  if (moduleName === constants.PROJECT) return transformProjectForList
  return (e) => e
}

const fetchEligableRelations = async (targetModuleName, criterias, limit, offset) => {
  const data = await getEligableRelationApi(
    {
      moduleName: props.subModuleName || props.moduleName,
      id: props.resourceId,
    },
    targetModuleName,
    criterias,
    limit,
    offset
  )
  return { ...data, items: data.items.map(transformFn(targetModuleName)) }
}

const createAndRelateNew = (item) => {
  if (!item) return
  const type = item.value || item.key
  selectedRelationType.value = type
  createAndRelateDropdown.value?.hide?.()
  nextTick(() => {
    showCreateDrawer.value = true
    if (type === constants.REQUEST && props.moduleName === constants.REQUEST) {
      changeCopyDataFromParent(true)
    }
  })
}

const addNewRelation = (item) => {
  if (!item) return
  const type = item.value || item.key
  selectedRelationType.value = type
  nextTick(() => {
    showDrawer.value = true
  })
  addDropdown.value?.hide?.()
}
const handleAddRelations = async () => {
  if (processing.value) return
  processing.value = true
  const selectedRelationTypeFinal =
    selectedRelationType.value === constants.ASSET
      ? selectedAssetSubModuleName.value
      : selectedRelationType.value
  const moduleName = props.subModuleName || props.moduleName
  try {
    await bulkAddRelationApi(
      moduleName,
      props.resourceId,
      selectedRelationTypeFinal,
      selectedItems.value.map(({ id }) => id)
    )
    if (
      props.moduleName === constants.REQUEST &&
      [constants.PROBLEM, constants.PURCHASE].includes(selectedRelationType.value)
    ) {
      emit('refresh')
    }
    if (selectedRelationType.value === props.moduleName) emit('refresh')
    if (selectedRelationType.value === currentTab.value) renderCount.value++
    currentTab.value = selectedRelationType.value
    emit('relation-added', selectedRelationType.value)
    hideDrawer()
    await getRelationModuleCount()
  } finally {
    setTimeout(() => {
      processing.value = false
    }, 250)
  }
}

const hideDrawer = () => {
  selectedRelationType.value = null
  selectedAssetSubModuleName.value = null
  selectedItems.value = []
  showDrawer.value = false
  showCreateDrawer.value = false
  copyDataFromParent.value = false
  creatingResource.value = {}
}

const setSelectedItems = (items) => {
  selectedItems.value = items
}

const handleAssetSubModuleChange = (subModuleName) => {
  selectedAssetSubModuleName.value = subModuleName
}

const handleDrawerSubmit = () => {
  const formsWithOwnFlotoForm = [AssetForm, PurchaseForm]
  if (
    selectedRelationType.value !== constants.SERVICE_CATALOG &&
    formsWithOwnFlotoForm.includes(formComponent.value) &&
    innerFormRef.value?.submit
  ) {
    innerFormRef.value.submit()
    return
  }
  handleCreateAndRelate()
}

const handleCreateAndRelate = async () => {
  if (processing.value) return
  const moduleName =
    selectedRelationType.value === constants.ASSET
      ? assetSubmoduleNameMap[creatingResource.value.type]
      : selectedRelationType.value
  const sourceModuleName = props.subModuleName || props.moduleName
  processing.value = true
  try {
    await createAndRelateApi(
      sourceModuleName,
      props.resourceId,
      {
        ...creatingResource.value,
        ...(moduleName === constants.SERVICE_CATALOG ? { serviceId: undefined } : {}),
        moduleName,
      },
      moduleName === constants.SERVICE_CATALOG ? creatingResource.value.serviceId : undefined
    )
    if (
      props.moduleName === constants.REQUEST &&
      [constants.PROBLEM, constants.PURCHASE].includes(selectedRelationType.value)
    ) {
      emit('refresh')
    }
    if (selectedRelationType.value === props.moduleName) emit('refresh')
    if (selectedRelationType.value === currentTab.value) renderCount.value++
    if (
      selectedRelationType.value === constants.SERVICE_CATALOG &&
      currentTab.value === constants.REQUEST
    ) {
      renderCount.value++
    }
    currentTab.value =
      selectedRelationType.value === constants.SERVICE_CATALOG
        ? constants.REQUEST
        : selectedRelationType.value
    hideDrawer()
    creatingResource.value = {}
    await getRelationModuleCount()
    emit('relation-added')
  } finally {
    setTimeout(() => {
      processing.value = false
    }, 300)
  }
}

const relationRemoved = (event) => {
  if (
    event.sourceModuleName === constants.REQUEST &&
    [constants.PROBLEM, constants.PURCHASE].includes(event.destinationModuleName)
  ) {
    emit('refresh')
  }
  getRelationModuleCount()
  emit('relation-removed')
}

onMounted(() => {
  getParentRequesteLinkAssets()
  getRelationModuleCount()
})
</script>

<style lang="less">
.relation-header {
  background-color: var(--page-background-color);
}
</style>
