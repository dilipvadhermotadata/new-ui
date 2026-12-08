<template>
  <div class="flex flex-1 flex-col">
    <slot name="trigger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <a
            class="flex items-center"
            :style="
              isRtl
                ? { position: 'absolute', top: '-26px', left: '2px' }
                : { position: 'absolute', top: '-26px', right: '2px' }
            "
            @click="isAddDrawerOpen = true"
          >
            <MIcon name="plus-circle" class="mx-1" /> {{ tc('add_computer', 2) }}
          </a>
        </MCol>
      </MRow>
    </slot>
    <WolAssetList
      ref="selectedListRef"
      :key="renderCount"
      class="-mx-4"
      :module-name="moduleName"
      :ids="modelValue"
      :scrollable="scrollable"
      has-actions
      :allow-bulk-action="allowBulkAction"
      :selectable="selectable"
      :fetch-fn="fetchSelectedItemFn"
      :show-no-data="showNoData"
      :delete-fn="handleDeleteItem"
      @delete="handleBulkDelete"
    />
    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template #title>
        {{ tc('add_computer', 2) }}
      </template>
      <template #trigger>
        <span />
      </template>
      <WolAssetList
        searchable
        selectable
        scrollable
        :module-name="moduleName"
        :excluded-ids="modelValue"
        :fetch-fn="fetchFn"
        :asset-type-ids="assetTypeIds"
        @selection-change="selectionChange"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click="handleAddSelectedItems"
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
import { ref, watch, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import WolAssetList from './wol-asset-list.vue'

defineOptions({ name: 'WolAssetSelectionComponent' })

const { tc } = useI18n()
const { isRtl } = useAuthComputed()

const props = defineProps({
  moduleName: {
    type: String,
    default: 'asset_hardware',
  },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
  fetchSelectedItemFn: { type: Function, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  assetTypeIds: { type: Array, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const selectedListRef = ref(null)
const selectedItems = ref([])
const renderCount = ref(1)
const isAddDrawerOpen = ref(false)

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue
  },
  { immediate: true }
)

const refresh = () => {
  selectedListRef.value.refresh()
}

const handleBulkDelete = (itemIds) => {
  const ids = selectedItems.value.filter((i) => itemIds.indexOf(i) === -1)
  emit('update:modelValue', ids)
  refresh()
  return Promise.resolve({})
}

const handleDeleteItem = ({ id }) => {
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

const handleAddSelectedItems = () => {
  emit('update:modelValue', [...props.modelValue, ...selectedItems.value])
  handleDrawerHide()
}

defineExpose({ refresh })
</script>
