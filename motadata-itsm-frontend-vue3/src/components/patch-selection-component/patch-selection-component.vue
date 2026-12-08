<template>
  <div class="flex flex-1 flex-col">
    <slot name="trigger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <FlotoAnchorLink
            :aria-label="`${tc('add_patch', 2)}`"
            class="flex items-center"
            style="position: absolute; top: -26px; right: 2px"
            @click="isAddDrawerOpen = true"
          >
            <MIcon name="plus-circle" class="mx-1" /> {{ tc('add_patch', 2) }}
          </FlotoAnchorLink>
        </MCol>
      </MRow>
    </slot>
    <PatchSelectionList
      ref="selectedListRef"
      :key="renderCount"
      :scrollable="scrollable"
      :ids="modelValue"
      has-actions
      :show-no-data="showNoData"
      :delete-fn="handleDelete"
      selectable
      allow-bulk-action
      mode="deployment"
      :bulk-archive-fn="handleBulkDelete"
    />
    <FlotoDrawer width="65%" :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template #title> {{ tc('add_patch', 2) }} </template>
      <template #trigger>
        <span />
      </template>
      <PatchSelectionList
        searchable
        selectable
        scrollable
        :patch-action-type="patchActionType"
        :excluded-ids="modelValue"
        :import-filter-type="importFilterType"
        @selection-change="selectionChange"
      />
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
import PatchSelectionList from '@components/item-selection-list/patch-list.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PatchSelectionComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  patchActionType: { type: String, default: undefined },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  importFilterType: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])
const { t, tc } = useI18n()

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

function refresh() {
  selectedListRef.value && selectedListRef.value.refresh && selectedListRef.value.refresh()
}

function handleBulkDelete(itemIds) {
  const ids = (props.modelValue || []).filter((i) => itemIds.indexOf(i) === -1)
  emit('update:modelValue', ids)
  refresh()
  return Promise.resolve({})
}

function handleDelete({ id }) {
  const ids = (props.modelValue || []).filter((i) => i !== id)
  emit('update:modelValue', ids)
  return Promise.resolve({})
}

function selectionChange(items) {
  selectedItems.value = items.map((i) => i.id)
}

function handleDrawerHide() {
  isAddDrawerOpen.value = false
  renderCount.value++
}

function handelAddSelectedItems() {
  emit('update:modelValue', [...props.modelValue, ...selectedItems.value])
  handleDrawerHide()
}

defineExpose({ refresh })
</script>
