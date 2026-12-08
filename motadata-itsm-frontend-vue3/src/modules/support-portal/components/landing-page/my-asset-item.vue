<template>
  <MCol
    :key="item.id"
    :style="{ width: cardWidth }"
    class="flex"
    style="padding-right: 6px !important; padding-left: 6px !important"
  >
    <div class="asset-item flex-1 min-w-0">
      <div class="ml-1 flex items-center">
        <span class="flex items-center bg-neutral-lightest rounded p-3 me-2">
          <AssetTypeIcon
            v-if="moduleName === Constants.CMDB"
            :ci-type-id="item.ciTypeId"
            size="lg"
            style="color: var(--primary-alt)"
          />
          <AssetTypeIcon
            v-else
            :asset-type-id="item.assetTypeId"
            size="lg"
            style="color: var(--primary-alt)"
          />
        </span>
        <span>
          <ResourceListTitle :name="moduleName === Constants.CMDB ? item.ciName : item.name" />
          <span class="text-light">{{ itemType.systemName }}</span>
        </span>
      </div>
      <div class="w-full mt-2">
        <MTooltip>
          <template v-slot:trigger>
            <div class="text-ellipsis text-left px-2">
              {{ moduleName === Constants.CMDB ? item.ciDisplayName : item.displayName }}
            </div>
          </template>
          {{ moduleName === Constants.CMDB ? item.ciName : item.displayName }}
        </MTooltip>
      </div>
      <div class="border-placehoder"></div>
    </div>
  </MCol>
</template>

<script setup>
import { computed } from 'vue'
import AssetTypeIcon from '@components/custom-icon/asset-type-icon.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import Constants from '@constants'
import { findValueObject } from '@data/recursive'

defineOptions({
  name: 'MyAssetItem',
})

// Props
const props = defineProps({
  item: { type: Object, required: true },
  cardWidth: { type: String, default: '33%' },
  moduleName: {
    type: String,
    default: 'asset',
  },
})

// Composables
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()

// Computed properties
const itemType = computed(() => {
  if (props.item.ciTypeId && props.moduleName === Constants.CMDB) {
    return findValueObject(ciTypes.value, props.item.ciTypeId) || {}
  }
  if (props.item.assetTypeId && props.moduleName === Constants.ASSET) {
    return findValueObject(assetTypes.value, props.item.assetTypeId) || {}
  }
  return {}
})
</script>

<style lang="less" scoped>
.asset-item {
  border-radius: 0.25rem;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;

  position: relative;
  // min-height: 6.221rem;
  font-size: 0.769rem;
  background: var(--gradient-bg);
  border: 1px solid var(--border-color-light);
}
</style>
