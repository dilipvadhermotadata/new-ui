<template>
  <div class="flex flex-1 flex-col">
    <slot name="triger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <a
            class="flex items-center"
            style="position: absolute; top: -26px; right: 2px"
            @click="isAddDrawerOpen = true"
          >
            <MIcon name="plus-circle" class="mx-1" /> {{ tc('add_asset', 2) }}
          </a>
        </MCol>
      </MRow>
    </slot>
    <AssetSelectionList
      ref="selectedListRef"
      :key="renderCount"
      :scrollable="false"
      :ids="selectedItems"
      has-actions
      :module-name="moduleName"
      :fetch-fn="searchAssetFn"
      :delete-fn="handleDelete"
      :max-allowed-selection="multiple ? undefined : 1"
      :show-no-data="false"
      :multiple="multiple"
    />
    <FlotoDrawer width="65%" :open="isAddDrawerOpen" class="flex" @hide="hideDrawer">
      <template #title> {{ tc('add_asset', 2) }} </template>
      <template #trigger><span /></template>
      <AssetSelectionList
        hide-search-selector
        searchable
        selectable
        :multiple="multiple"
        :max-allowed-selection="multiple ? undefined : 1"
        scrollable
        :module-name="moduleName"
        :fetch-fn="fetchFn"
        show-no-data
        :search-bar-props="searchBarProps"
        @selection-change="selectionChange"
      />

      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="
            !(selectedItems || []).filter((s) => (modelValue || []).indexOf(s) === -1).length
          "
          variant="primary"
          class="mx-1"
          @click="handelAddSelectedItems(hide)"
        >
          {{ tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide"> {{ tc('cancel') }} </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import { transformSearchCriteriaForServer } from '@/data/search'

defineOptions({ name: 'AssetSelectionComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  type: { type: String, default: undefined },
  moduleName: { type: String, default: undefined },
  showNoData: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  searchBarProps: { type: Object, default: () => ({}) },
})

// Vue 3 v-model event (kebab-case)
const emit = defineEmits(['update:model-value'])
const { tc } = useI18n()

const selectedItems = ref([])
const renderCount = ref(1)
const isAddDrawerOpen = ref(false)
const selectedListRef = ref(null)

const refresh = () => {
  selectedListRef.value && selectedListRef.value.refresh()
}

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue || []
    refresh()
  },
  { immediate: true }
)

const searchAssetFn = (moduleName, _, limit, offset) => {
  const criterias = { quals: [], type: 'FlatQualificationRest' }
  const q = transformSearchCriteriaForServer(moduleName, {
    operator: { value: 'in' },
    paramName: 'id',
    value: selectedItems.value,
    valueType: 'long',
  })
  criterias.quals.push(q)
  return searchAssetsApi(moduleName, criterias, limit, offset)
}

const hideDrawer = () => {
  isAddDrawerOpen.value = false
}
// refresh is defined above so it's available when the watcher runs

const handleDelete = async ({ id }) => {
  if (props.deleteFn) {
    await props.deleteFn({ id })
  }
  const ids = (props.modelValue || []).filter((i) => i !== id)
  emit('update:model-value', ids)
  return Promise.resolve({})
}

const selectionChange = (items) => {
  selectedItems.value = items.map((i) => i.id)
}

const handleDrawerHide = () => {
  isAddDrawerOpen.value = false
  renderCount.value++
}

const handelAddSelectedItems = (hide) => {
  const selected = Array.isArray(selectedItems.value) ? selectedItems.value : []
  const value = Array.isArray(props.modelValue) ? props.modelValue : []
  emit('update:model-value', [...(props.multiple ? value : []), ...selected])
  handleDrawerHide()
}
</script>
