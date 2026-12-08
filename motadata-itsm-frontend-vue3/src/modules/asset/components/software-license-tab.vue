<template>
  <!-- <div class="flex flex-col flex-1"> -->
  <SoftwareLicenseSelectionList
    ref="list"
    disabled
    :software-asset-id="resourceId"
    :searchable="false"
    :show-no-data="true"
    :has-actions="false"
  />
  <!-- </div> -->
</template>

<script setup>
import SoftwareLicenseSelectionList from '@/components/item-selection-list/software-license-list.vue'

defineProps({
  resourceId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
})
</script>
