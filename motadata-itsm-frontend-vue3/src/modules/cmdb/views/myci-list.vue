<template><AssetListPage is-ci /></template>

<script setup>
import AssetListPage from '@src/modules/support-portal/views/my-assets-list.vue'

defineOptions({
  name: 'CiList',
})
</script>

<style lang="less">
.cmdb-list-page {
  .cmdb-ci-selection {
    .selected-item {
      color: var(--primary);
    }
  }

  .right-part {
    border-left: 1px solid var(--border-color);
  }
}
</style>
