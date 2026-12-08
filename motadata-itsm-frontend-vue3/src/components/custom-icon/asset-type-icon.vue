<template>
  <CustomIcon :name="iconName" v-bind="$attrs" />
</template>

<script setup>
import { computed } from 'vue'
import { findValueObject } from '@data/recursive'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import CustomIcon from './custom-icon.vue'

defineOptions({
  name: 'AssetTypeIcon',
})

// Props
const props = defineProps({
  assetTypeId: { type: [Number, String], default: undefined },
  ciTypeId: { type: [Number, String], default: undefined },
})

// Composables
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()

// Computed properties
const item = computed(() => {
  if (props.ciTypeId) {
    return findValueObject(ciTypes.value, props.ciTypeId) || {}
  }
  if (props.assetTypeId) {
    return findValueObject(assetTypes.value, props.assetTypeId) || {}
  }
  return {}
})

const iconName = computed(() => {
  const itemValue = item.value
  if (itemValue.systemName) {
    const systemName = itemValue.systemName.replace(/[() -]/g, '')
    return `${(systemName || '').split(' ').join('').toLowerCase() || ''}Icon`
  }
  if (itemValue.iconSrc) {
    return itemValue.iconSrc
  }
  return 'otherIcon'
})
</script>
