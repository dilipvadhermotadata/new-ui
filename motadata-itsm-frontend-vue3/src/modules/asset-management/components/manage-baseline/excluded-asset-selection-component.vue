<template>
  <div class="flex flex-1 flex-col">
    <slot name="triger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <a
            class="flex items-center"
            style="position: absolute; top: -26px; right: 2px"
            :disabled="disabled || undefined"
            @click="handleDrawerShow"
          >
            <MIcon name="plus-circle" class="mr-1" /> {{ tc('add_asset', 2) }}
          </a>
        </MCol>
      </MRow>
    </slot>
    <AssetSelectionList
      ref="selectedListRef"
      :key="renderCount"
      class="-mx-4"
      :disabled="disabled"
      :module-name="constants.ASSET_HARDWARE"
      :scrollable="scrollable"
      :ids="modelValue"
      has-actions
      :show-no-data="showNoData"
      :delete-fn="handleDelete"
    />
    <FlotoDrawer width="65%" :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template #title> {{ tc('add_asset', 2) }} </template>
      <template #trigger>
        <span />
      </template>
      <AssetSelectionList
        searchable
        selectable
        scrollable
        :module-name="constants.ASSET_HARDWARE"
        :exclude-items-by-id="modelValue"
        :fetch-fn="searchExcludedAssetsForAutomation"
        :search-bar-props="{
          availableAssetType: getAssetTypeSystemName.computer,
        }"
        @selection-change="selectionChange"
      >
        <template #search-selector>
          <MRow class="items-center">
            <MCol>
              <h2 class="font-normal inline-block mb-0">
                {{ tc('computer_asset', 2) }}
              </h2>
            </MCol>
          </MRow>
        </template>
      </AssetSelectionList>
      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click="handelAddSelectedItems"
        >
          {{ tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import { transformQualificationForServer } from '@/data/qualification'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { searchExcludedAssetsForAutomationApi } from '../../api/manage-baseline-api'

defineOptions({ name: 'ExcludedAssetSelectionComponent' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  assetTypeId: { type: Number, required: true },
  qualifications: {
    type: Object,
    default: () => ({ groups: [], operators: [] }),
  },
  validateForm: { type: Function, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const selectedItems = ref([])
const renderCount = ref(1)
const isAddDrawerOpen = ref(false)
const selectedListRef = ref(null)

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue
  },
  { immediate: true }
)

const handleDrawerShow = () => {
  if (props.validateForm) {
    props.validateForm().then(() => {
      isAddDrawerOpen.value = true
    })
  }
}

const searchExcludedAssetsForAutomation = (moduleName, searchCriterias, limit, offset) => {
  const assetTypeId = props.assetTypeId
  const excludedSearchCriterias = transformQualificationForServer(props.qualifications)
  return searchExcludedAssetsForAutomationApi(
    {},
    searchCriterias,
    assetTypeId,
    excludedSearchCriterias,
    limit,
    offset
  )
}

const refresh = () => {
  selectedListRef.value?.refresh()
}

const handleDelete = ({ id }) => {
  const ids = selectedItems.value.filter((i) => i !== id)
  emit('update:modelValue', ids)
  return Promise.resolve({})
}

const selectionChange = (items) => {
  selectedItems.value = items.map((i) => i.id)
}

const handleDrawerHide = () => {
  isAddDrawerOpen.value = false
  renderCount.value++
}

const handelAddSelectedItems = () => {
  emit('update:modelValue', [...props.modelValue, ...selectedItems.value])
  handleDrawerHide()
}

defineExpose({ refresh })
</script>
