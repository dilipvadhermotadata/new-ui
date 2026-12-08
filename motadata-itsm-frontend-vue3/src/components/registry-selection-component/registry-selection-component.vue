<template>
  <div class="flex flex-1 flex-col">
    <slot name="trigger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <FlotoAnchorLink
            class="flex items-center"
            style="position: absolute; top: -26px; right: 2px"
            @click="isAddDrawerOpen = true"
          >
            <MIcon name="plus-circle" class="mr-1" /> {{ tc('add_template', 2) }}
          </FlotoAnchorLink>
        </MCol>
      </MRow>
    </slot>
    <RegistrySelectionList
      ref="selectedListRef"
      :key="renderCount"
      class="-mx-4"
      :scrollable="scrollable"
      :ids="modelValue"
      has-actions
      :show-no-data="showNoData"
      :delete-fn="handleDelete"
      allow-bulk-action
      selectable
      mode="deployment"
      :bulk-archive-fn="handleBulkDelete"
    />
    <FlotoDrawer width="65%" :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template #title>
        {{ tc('add_template', 2) }}
      </template>
      <template #trigger>
        <span />
      </template>
      <RegistrySelectionList
        searchable
        selectable
        scrollable
        :excluded-ids="modelValue"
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
        <MButton id="cancel-btn" variant="default" @click="hide">{{ t('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import RegistrySelectionList from '@components/item-selection-list/registry-list.vue'

defineOptions({ name: 'RegistrySelectionComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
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

function handleDelete({ id }) {
  const ids = selectedItems.value.filter((i) => i !== id)
  emit('update:modelValue', ids)
  return Promise.resolve({})
}

function handleBulkDelete(itemIds) {
  const ids = selectedItems.value.filter((i) => itemIds.indexOf(i) === -1)
  emit('update:modelValue', ids)
  refresh()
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
