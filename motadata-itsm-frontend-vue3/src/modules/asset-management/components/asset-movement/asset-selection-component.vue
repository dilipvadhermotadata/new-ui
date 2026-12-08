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
    <AssetsList
      ref="selectedListRef"
      :key="renderCount"
      :scrollable="false"
      :ids="modelValue"
      has-actions
      :resource="movement"
      :fetch-fn="fetchSelectedAssetsFn"
      :delete-fn="handleDelete"
      :show-no-data="true"
      :hidden-columns="hiddenColumnsForList"
      :per-page="1000"
    />
    <FlotoDrawer
      :disabled="
        movement.id &&
        (movement.approvalStatus === 'approved' || movement.approvalStatus === 'pre_approved')
      "
      width="65%"
      :open="isAddDrawerOpen"
      class="flex"
      @hide="hideDrawer"
    >
      <template #title> {{ tc('add_asset', 2) }} </template>
      <template #trigger> <span /> </template>
      <AssetsList
        searchable
        selectable
        scrollable
        :excluded-ids="modelValue"
        :resource="movement"
        :module-name="assetType"
        :fetch-fn="fetchAssets"
        :hidden-columns="hiddenColumnsForDrawer"
        show-no-data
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
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AssetsList from './asset-list.vue'
import { getAssetMovementInDetailsApi } from '@/modules/asset-management/api/asset-movement-api.js'

defineOptions({
  name: 'AssetSelectionComponent',
})

const props = defineProps({
  hiddenColumns: {
    type: Array,
    default() {
      return []
    },
  },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, default: undefined },
  assetType: { type: String, default: undefined },
  showNoData: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  movement: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

// Composables
const { tc } = useI18n()

// Reactive state
const selectedItems = ref([])
const renderCount = ref(1)
const isAddDrawerOpen = ref(false)
const unTouchedSelectedItems = ref([])
const selectedListRef = ref(null)

// Computed properties
const hiddenColumnsForDrawer = computed(() => {
  const columns = []
  if (props.movement) {
    const mt = props.movement.movementType
    const hc = props.hiddenColumns
    if (mt === 'send_to_repair') {
      ;['assetTypeId', 'inWarranty', 'referenceNumber', 'expectedDate', 'remarks'].forEach(
        (col) => {
          if (hc.indexOf(col) >= 0) columns.push(col)
        }
      )
    }
    if (mt === 'return_from_repair') {
      ;[
        'assetTypeId',
        'assetCondition',
        'remarks',
        'statusId',
        'barCode',
        'repairType',
        'warrantyCovered',
        'replaced',
        'replaceBy',
      ].forEach((col) => {
        if (hc.indexOf(col) >= 0) columns.push(col)
      })
    }
  }
  return columns
})

const hiddenColumnsForList = computed(() => {
  const columns = []
  if (props.movement) {
    const mt = props.movement.movementType
    const hc = props.hiddenColumns
    if (mt === 'send_to_repair') {
      ;[
        'statusId',
        'referenceNumber',
        'expectedDate',
        'assetCondition',
        'inWarranty',
        'remarks',
      ].forEach((col) => {
        if (hc.indexOf(col) >= 0) columns.push(col)
      })
    }
    if (mt === 'return_from_repair') {
      ;[
        'inWarranty',
        'assetCondition',
        'remarks',
        'statusId',
        'replaced',
        'replaceBy',
        'repairType',
      ].forEach((col) => {
        if (hc.indexOf(col) >= 0) columns.push(col)
      })
    }
  }
  return columns
})

// Watchers
watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = newValue
  },
  { immediate: true }
)

// Initialize
onMounted(() => {
  if (props.modelValue) {
    unTouchedSelectedItems.value = props.modelValue
  }
})

// Methods
const hideDrawer = () => {
  isAddDrawerOpen.value = false
  selectedItems.value = []
}

const fetchSelectedAssetsFn = (filters, criterias, limit, offset) => {
  return getAssetMovementInDetailsApi(filters, criterias, limit, offset, props.assetType)
}

const fetchAssets = (filters, criterias, limit, offset) => {
  let deletedIds = null
  if (props.movement && props.movement.movementType === 'send_to_repair') {
    filters.assetCondition = ['faulty']
    filters.fromLocation = (props.movement || {}).fromLocation
      ? [(props.movement || {}).fromLocation]
      : []
    filters.movementStatus = ['none']
  }
  if (props.movement && props.movement.movementType === 'return_from_repair') {
    filters.movementStatus = ['in_repair']
    filters.assetVendor = (props.movement || {}).vendorId ? [(props.movement || {}).vendorId] : []
  }
  if (props.movement && props.movement.movementType === 'asset_transfer') {
    filters.assetConditionExcluded = ['faulty']
    filters.fromLocation = (props.movement || {}).fromLocation
      ? [(props.movement || {}).fromLocation]
      : []
    filters.fromDepartment = (props.movement || {}).fromDepartment
      ? [(props.movement || {}).fromDepartment]
      : []
    filters.movementStatus = ['none']
  }
  if (props.movement.id) {
    const untouched = unTouchedSelectedItems.value.filter(
      (i) => selectedItems.value.indexOf(i) === -1
    )
    deletedIds = untouched
  }
  return getAssetMovementInDetailsApi(
    filters,
    criterias,
    limit,
    offset,
    props.assetType,
    deletedIds
  )
}

const refresh = () => {
  selectedListRef.value?.refresh()
}

const handleDelete = ({ id }) => {
  const ids = props.modelValue.filter((i) => i !== id)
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

// Expose methods for parent component access
defineExpose({
  refresh,
})
</script>
