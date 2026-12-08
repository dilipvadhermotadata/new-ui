<template>
  <FlotoCrudContainer
    ref="crudContainer"
    :fetch-fn="baseFetchFn"
    :immediate="immediate"
    :columns="columns"
    :prepend-new-item="prependNewItem"
    v-bind="$attrs"
    @toggle-select-all="handleToggleSelectAll"
    @prepend-item="handleAddNewItem"
    @append-item="handleAddNewItem"
    @remove-item="handleRemoveItem"
    @update-item="handleUpdateItem"
    @selection-change="emit('selection-change', $event)"
    @items-received="emit('items-received', $event)"
    @select-item="emit('select-item', $event)"
    @form-hide="emit('form-hide', $event)"
    @submitted="emit('submitted', $event)"
    @drag-start="emit('drag-start', $event)"
    @drag-end="emit('drag-end', $event)"
  >
    <template v-slot:add-controls="slotData">
      <slot
        name="add-controls"
        v-bind="slotData"
        :filter="filterResults"
        :search-term="searchTerm"
        :reset-filter="resetFilter"
      />
    </template>
    <template v-slot:error="errorSlotData">
      <slot v-bind="errorSlotData" :reset="fetchData">
        <ErrorShower :error="error" @remove-error="refresh" />
      </slot>
    </template>
    <template v-for="(_, slotName) in slots" v-slot:[slotName]="slotScopeData">
      <slot :name="slotName" v-bind="slotScopeData" />
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, useSlots } from 'vue'
import FindIndex from 'lodash/findIndex'
import Omit from 'lodash/omit'
import OrderBy from 'lodash/orderBy'
import Throttle from 'lodash/throttle'
import { searchList } from '@utils/arr'

defineOptions({
  name: 'PaginatedCrud',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  fetchFn: { type: Function, required: true },
  searchThresold: { type: Number, default: 0.2 },
  immediate: { type: Boolean, default: false },
  columns: { type: Array, default: undefined },
  defaultSearchTerm: { type: String, default: undefined },
  prependNewItem: { type: Boolean, default: false },
  sortFns: {
    type: Object,
    default() {
      return {}
    },
  },
})

// Emits - Define all events that FlotoCrudContainer can emit
const emit = defineEmits([
  'selection-change',
  'items-received',
  'select-item',
  'form-hide',
  'submitted',
  'drag-start',
  'drag-end',
])

// Reactive state
const error = ref(null)
const items = ref([])
const searchTerm = ref(props.defaultSearchTerm)

// Template refs
const crudContainer = ref(null)

// Slots
const $slots = useSlots()
const slots = computed(() => {
  return Omit($slots, ['add-controls', 'error'])
})

// Methods
const showCreateForm = (defaultValue) => {
  crudContainer.value.showCreateForm(defaultValue)
}

const handleToggleSelectAll = (isSelected) => {}

const fetchData = (refreshCurrentPage = false) => {
  error.value = null

  // Start loading if crudContainer is available
  if (crudContainer.value && typeof crudContainer.value.startLoading === 'function') {
    try {
      crudContainer.value.startLoading()
    } catch (err) {}
  }

  return props
    .fetchFn()
    .then((response) => {
      items.value = Object.freeze(response)

      // Refresh FlotoCrudContainer if available and methods exist
      if (crudContainer.value) {
        if (refreshCurrentPage && typeof crudContainer.value.refreshCurrentPage === 'function') {
          return crudContainer.value.refreshCurrentPage()
        } else if (typeof crudContainer.value.refresh === 'function') {
          return crudContainer.value.refresh()
        }
      }

      return Promise.resolve()
    })
    .catch((err) => {
      error.value = err
      throw err
    })
}

const refresh = () => {
  fetchData()
}

// Create throttled version of refresh
const throttledRefresh = Throttle(refresh, 750)

const filterResults = (searchTermValue) => {
  searchTerm.value = searchTermValue
  throttledRefresh()
}

onMounted(() => {
  // Always fetch data to populate items array, regardless of immediate prop
  // The immediate prop only controls FlotoCrudContainer's behavior
  nextTick(() => {
    fetchData()
  })
})

const refreshCurrentPage = () => {
  fetchData(true)
}

const resetFilter = () => {
  searchTerm.value = undefined
  crudContainer.value.refresh()
}

const baseFetchFn = (pageSize, offset, sort) => {
  if (error.value) {
    return Promise.reject(error.value)
  }
  let itemsList = items.value

  // apply filter to items
  if (searchTerm.value && props.columns && props.columns.length) {
    const keysToUse = props.columns.filter((column) => column.searchable).map((c) => c.key)
    if (keysToUse.length) {
      itemsList = searchList(itemsList, searchTerm.value, keysToUse, props.searchThresold)
    }
  }

  // apply sorting to items
  if (sort) {
    const sortOrder = sort.indexOf('-') >= 0 ? 'asc' : 'desc'
    if (props.sortFns[sort]) {
      itemsList = props.sortFns[sort](itemsList, sortOrder)
    } else {
      // default sorting functionality
      const sortColumn = sort.replace('-', '')
      itemsList = OrderBy(
        itemsList,
        // provide case insenstive sorting
        [(item) => (item[sortColumn] || '').toLowerCase()],
        [sortOrder]
      )
    }
  }

  const result = {
    items: itemsList.slice(offset, offset + pageSize),
    total: itemsList.length,
  }
  return Promise.resolve(result)
}

const handleAddNewItem = (item) => {
  if (props.prependNewItem) {
    items.value = Object.freeze([item, ...items.value])
  } else {
    items.value = Object.freeze([...items.value, item])
  }
}

const handleUpdateItem = (item) => {
  const i = FindIndex(items.value, { id: item.id })
  if (i !== -1) {
    items.value = Object.freeze([...items.value.slice(0, i), item, ...items.value.slice(i + 1)])
  }
}

const handleRemoveItem = (item) => {
  items.value = Object.freeze(items.value.filter((i) => i.id !== item.id))
}

// Expose methods for template refs
defineExpose({
  showCreateForm,
  fetchData,
  refresh,
  refreshCurrentPage,
  resetFilter,
})
</script>
