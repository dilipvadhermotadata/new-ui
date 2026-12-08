<template>
  <slot />
</template>
<script setup>
import { ref, provide, onMounted } from 'vue'
import { getRelationshipTypesApi } from '@/modules/asset-management/api/asset-relationship-type-api'

defineOptions({ name: 'RelationshipProvider' })

const relationshipTypes = ref([])

const AssetRelationshipContext = {}
Object.defineProperty(AssetRelationshipContext, 'relationshipTypes', {
  enumerable: true,
  get: () => relationshipTypes.value,
})
provide('AssetRelationshipContext', AssetRelationshipContext)

const getAssetRelationshipTypes = () => {
  return getRelationshipTypesApi().then(({ items }) => {
    relationshipTypes.value = items.map((d) => ({
      id: d.id,
      directName: d.directName,
      inverseName: d.inverseName,
    }))
  })
}

onMounted(() => {
  getAssetRelationshipTypes()
})
</script>
