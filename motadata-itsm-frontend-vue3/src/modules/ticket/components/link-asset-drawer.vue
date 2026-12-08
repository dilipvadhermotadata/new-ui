<template>
  <div>
    <slot>
      <MButton
        id="link-asset-btn"
        type="button"
        variant="neutral"
        class="mr-2"
        :disabled="isDisabled"
        @click.prevent.stop="addNewRelation"
      >
        <MIcon name="lucide-link" />
        {{ t('link') }}
        {{ tc(moduleName === constants.CMDB ? 'ci' : 'asset', 2) }}
      </MButton>
    </slot>
    <MRow v-if="defaultSelectedAssets.length > 0" class="!mt-4" :gutter="0">
      <MCol>
        <div
          v-for="asset in defaultSelectedAssets"
          :key="`${asset.id}${asset.model}`"
          class="selected-asset mb-2"
        >
          <MTooltip>
            <template v-slot:trigger>
              <div class="flex items-center">
                <span class="md-text-base text-ellipsis flex-1">
                  {{ getAssetCiName(asset) }}
                </span>
                <FlotoAnchorLink :ar-label="t('delete')" class="mx-2" @click="removeAsset(asset)">
                  <MTooltip placement="right">
                    <template v-slot:trigger>
                      <MIcon name="lucide-trash-2" class="text-secondary-red" />
                    </template>
                    {{ t('delete') }}
                  </MTooltip>
                </FlotoAnchorLink>
              </div>
            </template>
            {{ getAssetCiName(asset) }}
          </MTooltip>
        </div>
      </MCol>
    </MRow>
    <FlotoDrawer :open="showDrawer" width="65%" @hide="hideDrawer">
      <template v-slot:title>
        {{ t('link') }}
        {{ tc(moduleName === constants.CMDB ? 'ci' : 'asset', 2) }}
      </template>
      <AssetTypeSections
        v-if="isPortalLogin && moduleName === constants.ASSET"
        selectable
        :fetch-fn-for="fetchFnFor"
        @selection-change="setSelectedItems"
      />
      <component
        :is="selectionComponent"
        v-else
        selectable
        :source-module-name="constants.CHANGE"
        :module-name="moduleName"
        :service-catalog-id="serviceCatalogId"
        :searchable="!isPortalLogin"
        :client-side-pagination="isPortalLogin"
        :fetch-fn="isPortalLogin ? fetchEligableRelations : undefined"
        :default-selected-item-ids="defaultSelectedAssets.map((a) => a.id)"
        :linkable="!isPortalLogin"
        :exclude-items-by-id="excludeItemsById"
        :hidden-columns="isPortalLogin || isTechnicianLogin ? ['assignedUserIds'] : []"
        is-consumable-asset-supported
        @selection-change="setSelectedItems"
        @asset-sub-module-change="handleAssetSubModuleChange"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          :disabled="selectedItems.length === 0"
          outline
          class="!mx-1"
          :loading="processing"
          @click="handleAddRelations"
        >
          {{ t('link') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import GroupBy from 'lodash/groupBy'
import { useAuthComputed } from '@/state/auth/helpers'
import { getAssetCiByUserIdApi } from '@/modules/asset/asset-api'
import AssetSelectionContainer from '@/components/relation/asset-selection-container.vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import AssetTypeSections from '@components/asset-type-sections.vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({
  name: 'LinkAssetDrower',
})

// Props
const props = defineProps({
  defaultSelectedAssets: {
    type: Array,
    default: () => [],
  },
  serviceCatalogId: {
    type: Number,
    default: undefined,
  },
  moduleName: {
    type: String,
    default: constants.ASSET,
  },
  requesterId: { type: Number, default: undefined },
  isDisabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { isPortalLogin, isTechnicianLogin } = useAuthComputed()
const { t, tc } = useI18n()

// Reactive data
const showDrawer = ref(false)
const processing = ref(false)
const selectedItems = ref([])
const selectedAssetSubModuleName = ref(null)
const excludeItemsById = ref([])

// Computed
const selectionComponent = computed(() => {
  if (isPortalLogin.value || props.moduleName === constants.CMDB) {
    return AssetSelectionList
  }
  return AssetSelectionContainer
})

const excludedItemGropByModuleName = computed(() => {
  if (isPortalLogin.value) {
    return {}
  }
  return GroupBy(props.defaultSelectedAssets, 'model')
})

// Fresh rows carry "id:model" while selections hold a numeric id, so compare on the canonical key.
const assetKey = (asset) => `${String(asset.id).split(':')[0]}:${asset.model}`

const excludeSelected = (items) => {
  const selectedKeys = new Set(props.defaultSelectedAssets.map(assetKey))
  return items.filter((asset) => !selectedKeys.has(assetKey(asset)))
}

// Methods
const fetchFnFor = (assetTypeModuleName) => (limit, offset) => {
  if (!(isPortalLogin.value && props.requesterId)) {
    return Promise.resolve({ items: [], total: 0 })
  }
  return getAssetCiByUserIdApi(props.moduleName, props.requesterId, {
    linkAssetCall: true,
    assetType: assetTypeModuleName,
    offset: offset || 0,
    size: limit === undefined ? 10 : limit,
    ...(props.serviceCatalogId ? { serviceCatalogId: props.serviceCatalogId } : {}),
  }).then((response) => {
    if (!props.defaultSelectedAssets.length) {
      return response
    }
    return {
      ...response,
      items: excludeSelected(response.items || []),
    }
  })
}

const fetchEligableRelations = (targetModuleName, criterias, limit, offset) => {
  if (isPortalLogin.value && props.requesterId) {
    const additionalParams = {
      ...(props.moduleName === constants.CMDB
        ? {
            linkCiCall: true,
          }
        : {
            linkAssetCall: true,
          }),
      ...(props.serviceCatalogId ? { serviceCatalogId: props.serviceCatalogId } : {}),
    }
    return getAssetCiByUserIdApi(props.moduleName, props.requesterId, additionalParams).then(
      ({ items }) => excludeSelected(items)
    )
  }
}

const handleAddRelations = () => {
  if (processing.value) {
    return
  }
  processing.value = true
  emit('change', selectedItems.value)
  processing.value = false
  hideDrawer()
}

const removeAsset = (asset) => {
  emit(
    'change',
    props.defaultSelectedAssets.filter((a) => a.guid !== asset.guid)
  )
}

const handleAssetSubModuleChange = (subModuleName) => {
  selectedAssetSubModuleName.value = subModuleName
  excludeItemsById.value = (excludedItemGropByModuleName.value[subModuleName] || []).map(
    (i) => i.id
  )
}

const hideDrawer = () => {
  selectedItems.value = []
  showDrawer.value = false
}

const setSelectedItems = (items) => {
  const byKey = new Map()
  for (const asset of [...props.defaultSelectedAssets, ...items]) {
    if (!byKey.has(assetKey(asset))) byKey.set(assetKey(asset), asset)
  }
  selectedItems.value = [...byKey.values()]
}

const addNewRelation = () => {
  if (props.isDisabled) {
    return
  }
  showDrawer.value = true
}

const getAssetCiName = (asset) => {
  if (props.moduleName === constants.CMDB) {
    return `${asset.ciName} ${asset.ciDisplayName}`
  }
  return `${asset.name} ${asset.displayName}`
}
</script>

<style lang="less" scoped>
.selected-asset {
  border-radius: 0.5rem;
  border: 1px solid;
  border-color: var(--neutral-lighter);
  display: inline-flex;
  padding: 0.25rem 0.5rem;
  margin-right: 0.5rem;
  align-items: center;

  & .md-text-base {
    max-width: 300px;
  }
}
</style>
