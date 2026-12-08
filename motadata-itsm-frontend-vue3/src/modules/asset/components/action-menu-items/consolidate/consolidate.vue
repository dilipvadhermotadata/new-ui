<template>
  <FlotoDrawer :open="show" width="85%" @hide="$emit('update:show', false)">
    <template v-slot:title>
      {{ tc('consolidate_asset_software', 2) }}
    </template>
    <MRow class="flex-1">
      <MCol :size="4" class="flex">
        <FlotoFixedView>
          <MRow :gutter="0" class="h-100">
            <MCol :size="12" class="hierarchy-explorer flex flex-col h-100">
              <FlotoScrollView class="h-full">
                <ul class="sortable-list">
                  <li>
                    <SoftwareAssetItem :asset="primary" :module-name="moduleName" is-primary />
                    <TransitionGroup
                      name="slideRight"
                      tag="ul"
                      style="padding-left: 50px"
                      class="sortable-list-child"
                      mode="out-in"
                    >
                      <li v-for="asset in secondary" :key="asset.id" class="my-4">
                        <SoftwareAssetItem :module-name="moduleName" :asset="asset">
                          <template v-slot:actions>
                            <MTooltip>
                              <template v-slot:trigger>
                                <MButton
                                  size="small"
                                  shape="circle"
                                  outline
                                  @click="makePrimary(asset)"
                                >
                                  P
                                </MButton>
                              </template>
                              {{ t('make_primary') }}
                            </MTooltip>
                            <MButton
                              size="small"
                              shape="circle"
                              outline
                              class="ml-2"
                              @click="removeSecondary(asset)"
                            >
                              <MIcon name="times" />
                            </MButton>
                          </template>
                        </SoftwareAssetItem>
                      </li>
                    </TransitionGroup>
                  </li>
                </ul>
              </FlotoScrollView>
            </MCol>
          </MRow>
        </FlotoFixedView>
      </MCol>
      <MCol :size="8" class="left-shadow-only overflow-hidden">
        <MRow class="flex flex-1 h-100">
          <MCol class="flex flex-1 flex-col overflow-hidden">
            <AssetSelectionList
              ref="allSoftwaresList"
              :module-name="Constants.ASSET_SOFTWARE"
              searchable
              selectable
              skip-init
              :exclude-items-by-id="selectedItemIds"
              :fetch-fn="getRemainingRequests"
              @selection-change="selectedSoftwaresToMarkAsSecondary = $event"
            >
              <template v-slot="{ selectedItemIds: softwaresToAddAsSecondary, reset }">
                <div v-if="softwaresToAddAsSecondary.length" class="text-left mt-2 mb-2">
                  <MButton outline size="small" @click="addItemsToSecondary(reset)">
                    {{ t('add_to_secondary') }}
                  </MButton>
                </div>
              </template>
            </AssetSelectionList>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide }">
      <MButton
        class="mr-2"
        :disabled="secondary.length <= 0"
        :loading="processing"
        @click="handleConsolidateAsset"
      >
        {{ t('consolidate') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import { searchAssetsApi, consolidateSoftwareApi } from '../../../asset-api'
import AssetSelectionList from '@components/item-selection-list/asset-list.vue'
import SoftwareAssetItem from './software-asset-item.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

const props = defineProps({
  selectedItems: { type: Array, required: true },
  moduleName: { type: String, required: true },
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['update:show', 'done'])

const { t, tc } = useI18n()

const processing = ref(false)
const primary = ref(null)
const secondary = ref([])
const selectedSoftwaresToMarkAsSecondary = ref([])
const allSoftwaresList = ref(null)

// Initialize primary and secondary from selectedItems
function initializeAssets() {
  if (props.selectedItems && props.selectedItems.length > 0) {
    primary.value = Object.freeze(props.selectedItems[0])
    secondary.value = Object.freeze(props.selectedItems.slice(1))
  }
}

// Watch for changes in selectedItems
watch(
  () => props.selectedItems,
  () => {
    initializeAssets()
  },
  { immediate: true, deep: true }
)

// Reset state when drawer opens
watch(
  () => props.show,
  (newShow) => {
    if (newShow) {
      initializeAssets()
      selectedSoftwaresToMarkAsSecondary.value = []
    }
  }
)

const selectedItemIds = computed(() => {
  return [primary.value.id, ...secondary.value.map(({ id }) => id)]
})

function getRemainingRequests(_, search, limit, offset) {
  return searchAssetsApi(Constants.ASSET_SOFTWARE, search, limit, offset)
}

function addItemsToSecondary(refreshList) {
  secondary.value = Object.freeze([...secondary.value, ...selectedSoftwaresToMarkAsSecondary.value])
  nextTick(() => {
    selectedSoftwaresToMarkAsSecondary.value = []
    refreshList()
  })
}

function makePrimary(item) {
  secondary.value = Object.freeze([
    primary.value,
    ...secondary.value.filter((i) => i.id !== item.id),
  ])
  primary.value = Object.freeze(item)
}

function removeSecondary(item) {
  secondary.value = Object.freeze(secondary.value.filter((i) => i.id !== item.id))
  nextTick(() => {
    allSoftwaresList.value.refresh()
  })
}

function handleConsolidateAsset() {
  processing.value = true
  consolidateSoftwareApi(
    primary.value.id,
    secondary.value.map(({ id }) => id)
  )
    .then((data) => {
      emit('update:show', false)
      emit('done')
    })
    .finally(() => (processing.value = false))
}

defineExpose({
  open: () => {
    emit('update:show', true)
  },
})
</script>

<style lang="less" scoped>
.secondary-note-comment {
  &::before {
    border-top-color: transparent !important;
  }
}
</style>
