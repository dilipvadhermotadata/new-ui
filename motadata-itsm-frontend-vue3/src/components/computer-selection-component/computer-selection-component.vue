<template>
  <div class="flex flex-1 flex-col">
    <slot name="trigger">
      <MRow :gutter="0">
        <MCol class="text-right relative">
          <FlotoAnchorLink
            :aria-label="addLabel"
            class="flex items-center"
            :style="
              isRtl
                ? { position: 'absolute', top: '-26px', left: '2px' }
                : { position: 'absolute', top: '-26px', right: '2px' }
            "
            @click="isAddDrawerOpen = true"
          >
            <MIcon name="plus-circle" class="mx-1" /> {{ addLabel }}
          </FlotoAnchorLink>
        </MCol>
      </MRow>
    </slot>
    <FlotoComputerList
      ref="selectedListRef"
      :key="renderCount"
      :module-name="moduleName"
      :ids="modelValue"
      :scrollable="scrollable"
      :hidden-columns="['loggedOnUser', 'patchEnabled', 'healthType']"
      has-actions
      :allow-bulk-action="allowBulkAction"
      :selectable="selectable"
      :allow-manual-patch-action="allowBulkAction"
      :fetch-fn="fetchSelectedItemFn"
      :show-no-data="showNoData"
      :item-label="itemLabel"
      :delete-fn="handleDelete"
      :show-agent-id="showAgentId"
      :disable-route="disableRoute"
      @delete="handleBulkDelete"
    />
    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="hide">
      <template #title>
        {{ addLabel }}
      </template>
      <template #trigger>
        <span />
      </template>
      <FlotoComputerList
        searchable
        selectable
        scrollable
        :module-name="moduleName"
        :excluded-ids="modelValue"
        :include-platform-qual="includePlatformQual"
        :platform="platform"
        :fetch-fn="fetchFn"
        :show-agent-id="showAgentId"
        :disable-route="disableRoute"
        :hidden-columns="['loggedOnUser', 'patchEnabled', 'healthType']"
        :import-filter-type="importFilterType"
        @selection-change="selectionChange"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="
            !(selectedItems || []).filter((s) => (modelValue || []).indexOf(s) === -1).length
          "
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
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import Constants from '@constants'

defineOptions({ name: 'ComputerSelectionComponent' })

const props = defineProps({
  moduleName: { type: String, default: () => Constants.PATCH_COMPUTERS },
  modelValue: { type: Array, default: () => [] },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  includePlatformQual: { type: Boolean, default: false },
  platform: { type: String, default: undefined },
  fetchFn: { type: Function, default: undefined },
  fetchSelectedItemFn: { type: Function, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  disableRoute: { type: Boolean, default: false },
  itemLabel: {
    type: String,
    default: 'computer',
  },
  showAgentId: { type: Boolean, default: false },
  importFilterType: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])
const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

// "Add <plural label>" — guard the label so an empty/undefined itemLabel
// can't reach i18n (tc(undefined) throws SyntaxError: Invalid arguments).
const addLabel = computed(() => t('add_value', { value: tc(props.itemLabel || 'computer', 2) }))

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

function hide() {
  isAddDrawerOpen.value = false
  selectedItems.value = []
}

function refresh() {
  selectedListRef.value && selectedListRef.value.refresh && selectedListRef.value.refresh()
}

function handleBulkDelete(itemIds) {
  const ids = props.modelValue.filter((i) => itemIds.indexOf(i) === -1)
  emit('update:modelValue', ids)
  refresh()
  return Promise.resolve({})
}

function handleDelete({ id }) {
  const ids = props.modelValue.filter((i) => i !== id)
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

function handleAddSelectedItems() {
  emit('update:modelValue', [...props.modelValue, ...selectedItems.value])
  handleDrawerHide()
}

defineExpose({ refresh })
</script>
