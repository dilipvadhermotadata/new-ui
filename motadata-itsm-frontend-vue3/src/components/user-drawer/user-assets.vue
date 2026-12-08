<template>
  <div v-if="moduleName !== constants.ASSET" class="flex flex-col ci-list">
    <AssetSelectionList
      ref="list"
      :module-name="moduleName"
      :fetch-fn="fetchAssetFn"
      :searchable="false"
      :scrollable="true"
      show-no-data
      :has-actions="false"
      :no-height="false"
      skip-init
    />
  </div>
  <!-- No own scroll view: the drawer's FlotoScrollView already scrolls this content. -->
  <AssetTypeSections v-else :key="user.id" :fetch-fn-for="fetchFnFor" />
</template>

<script setup>
import { myAssetsUserByIdApi } from '@/modules/asset/asset-api'
import constants from '@/constants'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import AssetTypeSections from '@components/asset-type-sections.vue'

defineOptions({ name: 'UserAssets' })

const props = defineProps({
  user: { type: Object, required: true },
  moduleName: {
    type: String,
    default: () => constants.ASSET,
  },
})

const fetchAssetFn = (moduleName, criterias, limit, offset, sortedColumn) => {
  // The API call expects moduleName and userId, ignoring pagination for user assets
  return myAssetsUserByIdApi(props.moduleName, props.user.id).then((response) => {
    return response
  })
}

const fetchFnFor = (sectionModuleName) => (limit, offset, sortedColumn) => {
  return myAssetsUserByIdApi(
    constants.ASSET,
    props.user.id,
    sectionModuleName,
    limit,
    offset,
    sortedColumn
  )
}
</script>

<style lang="less" scoped>
.ci-list {
  height: calc(100vh - 220px);
}
</style>
