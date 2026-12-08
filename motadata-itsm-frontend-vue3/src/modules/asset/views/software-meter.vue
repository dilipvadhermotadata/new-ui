<template>
  <div class="mx-4 flex flex-1 flex-col">
    <MRow class="items-center mb-2">
      <MCol>
        <FlotoPageHeader :use-padding="false">
          <template #title>
            {{ t('software_meter') }}
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <MDivider class="mt-0" />
    <AssetSelectionList
      ref="list"
      :key="rendorCount"
      :module-name="Constants.ASSET_SOFTWARE"
      :fetch-fn="fetchAssetFn"
      :searchable="false"
      show-no-data
      scrollable
      has-actions
      linkable
      sortable
    >
      <template #action="{ item, stickAction, unstickAction }">
        <div class="flex justify-left items-center">
          <FlotoDrawer
            width="65%"
            :open="currentSelectedItemId === item.id"
            class="flex"
            @hide="currentSelectedItemId = null"
          >
            <template #title> {{ t('meter') }}: {{ item.name }} </template>
            <template #trigger>
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="transparent"
                    class="cursor-pointer small-icon-button"
                    @click="currentSelectedItemId = item.id"
                  >
                    <MIcon name="tachometer-alt" size="lg" />
                  </MButton>
                </template>
                {{ t('meter') }}
              </MTooltip>
            </template>
            <SoftwareMeterTab :resource-id="item.id" disabled />
            <template #actions="{ hide }">
              <MButton variant="default" @click="hide">
                {{ t('done') }}
              </MButton>
            </template>
          </FlotoDrawer>
          <FlotoDeleteBtn
            :message="t('confirm_remove_item', { item: t('meter') })"
            @trigger="stickAction"
            @cancel="unstickAction"
            @confirm="handleRemoveMeter(item.id)"
          >
            <MTooltip>
              <template #trigger>
                <MButton variant="transparent" class="cursor-pointer small-icon-button">
                  <MIcon name="trash-alt" size="lg" class="text-secondary-red" />
                </MButton>
              </template>
              {{ t('remove') }}
            </MTooltip>
          </FlotoDeleteBtn>
        </div>
      </template>
    </AssetSelectionList>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import { agentSearchByQaul, removeSoftwareMeterApi } from '@/modules/asset/software-meter-api'
import SoftwareMeterTab from '@/modules/asset/components/software-meter-tab/software-meter-tab.vue'
import { useStatusMethods } from '@/state/status/helpers'

const { t, tc } = useI18n()

// Template refs
const list = ref(null)

// Reactive state
const currentSelectedItemId = ref(null)
const rendorCount = ref(1)
const { fetchAssetStatus } = useStatusMethods()

// Methods
const fetchAssetFn = (_, __, pageSize, offset, sortedColumn) => {
  return agentSearchByQaul({}, pageSize, offset, sortedColumn)
}

const handleRemoveMeter = (assetId) => {
  return removeSoftwareMeterApi(assetId).then(() => {
    rendorCount.value += 1
  })
}

onMounted(() => {
  // Ensure asset statuses are loaded before first render (for Status column labels)
  fetchAssetStatus()
})
</script>
