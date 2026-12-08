<template>
  <div class="flex flex-1 flex-col">
    <MRow :gutter="0">
      <MCol class="text-right relative">
        <FlotoAnchorLink
          style="position: absolute; top: -26px; right: 2px"
          @click="isAddDrawerOpen = true"
        >
          {{ tc('add_package', 2) }}
        </FlotoAnchorLink>
      </MCol>
    </MRow>
    <div class="flex flex-col flex-1">
      <SelectedPackagesList
        :key="renderCount"
        :items="modelValue"
        :packages="packages"
        :scrollable="scrollable"
        selectable
        mode="deployment"
        :bulk-archive-fn="handleBulkDelete"
        @change="handleItemChange"
        @remove="handleDelete"
      />
    </div>
    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="handleDrawerHide">
      <template #title>
        {{ tc('add_package', 2) }}
      </template>
      <template #trigger>
        <span />
      </template>
      <PackagesSelectionList
        selectable
        scrollable
        :excluded-ids="(modelValue || []).map((i) => i.configId)"
        :hidden-columns="['configName']"
        @selection-change="selectionChange"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click.prevent.stop="handelAddSelectedItems"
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
import UniqBy from 'lodash/uniqBy'
import PackagesSelectionList from '@/components/item-selection-list/packages-list.vue'
import SelectedPackagesList from './selected-packages-list.vue'
import { packagesSearchByApi } from '@/modules/packages/packages-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PackagesSelectionComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  // Forwarded to the selected-packages table to enable horizontal scroll. Opted into by
  // the workflow deploy-package usage only; remote-deployment keeps the default off.
  scrollable: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])
const { t, tc } = useI18n()

const selectedItems = ref([])
const packages = ref([])
const renderCount = ref(1)
const isAddDrawerOpen = ref(false)

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue
    getSelectedItems(newValue)
  },
  { immediate: true }
)

function getSelectedItems(newValue) {
  if (newValue && newValue.length) {
    const ids = newValue.map((i) => i.configId)
    packagesSearchByApi({ ids }).then(({ items }) => {
      packages.value = items
    })
  }
}

function handleItemChange(change) {
  const index = selectedItems.value.map((i) => i.configId).indexOf(change.configId)
  const patchApplicationAndSeverityInfo = [
    ...selectedItems.value.slice(0, index),
    change,
    ...selectedItems.value.slice(index + 1),
  ]
  emit('update:modelValue', patchApplicationAndSeverityInfo)
}

function handleDelete({ configId }) {
  const patchApplicationAndSeverityInfo = selectedItems.value.filter((i) => i.configId !== configId)
  emit('update:modelValue', patchApplicationAndSeverityInfo)
  return Promise.resolve({})
}

function handleBulkDelete(itemIds) {
  const patchApplicationAndSeverityInfo = selectedItems.value.filter(
    (i) => itemIds.indexOf(i.configId) === -1
  )
  emit('update:modelValue', patchApplicationAndSeverityInfo)
  renderCount.value++
  return Promise.resolve({})
}

function selectionChange(items) {
  selectedItems.value = items.map((i) => ({
    configId: i.id,
    userType: 'system_user',
  }))
}

function handleDrawerHide() {
  isAddDrawerOpen.value = false
  selectedItems.value = props.modelValue
}

function handelAddSelectedItems() {
  return new Promise((resolve) => {
    emit('update:modelValue', UniqBy([...props.modelValue, ...selectedItems.value], 'configId'))
    resolve()
  }).then(() => {
    handleDrawerHide()
  })
}
</script>
