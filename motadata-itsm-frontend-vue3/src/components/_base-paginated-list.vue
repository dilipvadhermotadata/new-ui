<template>
  <slot
    :items="items"
    :sortedColumn="sort"
    :selectedItemIds="selectedItemIds"
    :selectedItemFullDetails="selectedItemFullDetails"
    :currentPageSelectedItemIds="
      (selectedItemIds || []).filter((s) => items.map(({ id }) => id).indexOf(s) >= 0)
    "
    :pageInfo="{
      current: currentPage,
      pageSize: activePageSize,
      total: total,
    }"
    :loading="loading"
    :loadingMore="loadingMore"
    :loadingMoreItems="loadingMoreItems"
    :navigateToPage="navigateToPage"
    :changePageSize="pageSizeChange"
    :nextPage="() => hasMoreItem && navigateToPage(currentPage + 1)"
    :previousPage="() => currentPage !== 1 && navigateToPage(currentPage - 1)"
    :reset="refresh"
    :refreshCurrentPage="refreshCurrentPage"
    :replaceItem="replace"
    :appendItem="append"
    :prependItem="prepend"
    :removeItem="remove"
    :loadMoreItems="loadMoreItems"
    :shouldRenderPagination="
      props.paging ? hasMoreItem || currentPage !== 1 || total > activePageSize : hasMoreItem
    "
    :paginationMode="props.paging ? 'paging' : 'loadmore'"
    :error="error"
    :replaceAllItems="replaceAllItems"
    :toggleSelectItem="toggleSelectItem"
    :toggleSelectAll="toggleSelectAll"
    :applySort="applySort"
    :currentCursorPosition="currentCursorPosition"
    :currentOffset="offset"
  />
</template>
<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
  defineProps,
  defineEmits,
} from 'vue'
import Bus from '@/utils/emitter'
import UniqBy from 'lodash/uniqBy'
import FindIndex from 'lodash/findIndex'
import PickBy from 'lodash/pickBy'

defineOptions({
  name: 'FlotoPaginatedList',
})

// props
const props = defineProps({
  allowKeyboardNavigation: { type: Boolean, default: false },
  // eslint-disable-next-line
  immediate: { type: Boolean, default: true },
  fetchFn: { type: Function, required: true },
  defaultSort: { type: String, default: undefined },
  pageSize: { type: Number, default: 10 },
  page: { type: Number, default: 1 },
  // Whether a programmatic refresh-list call is expected during page setup —
  // true for any list with a FlotoSearchSelector, whose mount-time `change`
  // emit re-fetches. See refresh().
  restoreThroughRefresh: { type: Boolean, default: true },
  // eslint-disable-next-line
  paging: { type: Boolean, default: true },
  maxAllowedSelection: { type: Number, default: 0 },
  defaultSelectedItemIds: {
    type: Array,
    default() {
      return []
    },
  },
  // Identity key for de-duplicating/diffing items across fetches. Default 'id'
  // matches every existing caller; override when one entity can legitimately
  // produce multiple rows sharing the same id (e.g. one asset, many allocations).
  itemKeyProp: { type: String, default: 'id' },
})

// refs
const items = ref([])
const total = ref(0)
const currentCursorPosition = props.allowKeyboardNavigation ? ref(0) : undefined
const activePageSize = ref(props.pageSize)
const sort = ref(props.defaultSort)
const currentPage = ref(props.page || 1)
const loading = ref(true)
const loadingMore = ref(false)
const loadingMoreItems = ref(false)
const error = ref(null)
const selectedItemIds = ref([])
const selectedItemFullDetails = ref([])

// Only the newest navigateToPage may apply its response. A sequence, not a page key:
// the search filter isn't in fetchFn's args, so same-page requests look identical.
let lastRequestSeq = 0
// See refresh() — the `page` prop is a one-shot restore target.
const restoreConsumed = ref(false)

// emits
const emit = defineEmits([
  'selection-change',
  'pageChange',
  'itemsReceived',
  'items-received',
  'select-item',
])

// computed
const offset = computed(() => {
  return getOffset(currentPage.value)
})

const hasMoreItem = computed(() => {
  return currentPage.value < Math.ceil(total.value / activePageSize.value)
})

// watch
watch(
  props.defaultSelectedItemIds,
  (newValue) => {
    nextTick(() => {
      selectedItemIds.value = newValue
    })
  },
  { immediate: true }
)
// mounted
onMounted(() => {
  if (props.immediate) {
    navigateToPage(props.page || 1)
    // No setup-time refresh is coming, so this fetch is the whole restore.
    if (!props.restoreThroughRefresh) {
      restoreConsumed.value = true
    }
  }

  if (props.allowKeyboardNavigation) {
    const enterHandler = (e) => {
      if (e.target.nodeName === 'INPUT') {
        return
      }
    }
    const nextPageHandler = (e) => {
      if (e.target.nodeName === 'INPUT') {
        return
      }
      if (hasMoreItem.value) {
        navigateToPage(currentPage.value + 1)
      }
    }
    const previousPageHandler = (e) => {
      if (e.target.nodeName === 'INPUT') {
        return
      }
      if (currentPage.value !== 1) {
        navigateToPage(currentPage.value - 1)
      }
    }
    Bus.on('enter', enterHandler)
    Bus.on('next-page', nextPageHandler)
    Bus.on('previous-page', previousPageHandler)
    onBeforeUnmount(() => {
      Bus.off('enter', enterHandler)
      Bus.off('next-page', nextPageHandler)
      Bus.off('previous-page', previousPageHandler)
    })
  }
})

// before unmount
onBeforeUnmount(() => {
  items.value = []
  selectedItemIds.value = []
})

// methods
const applySort = (column) => {
  if ((sort.value || '').replace('-', '') === column) {
    if (/^-/.test(sort.value)) {
      sort.value = column
    } else {
      sort.value = `-${column}`
    }
  } else {
    sort.value = column
  }
  navigateToPage(1, false)
}

const toggleSelectAll = (selectValue, allClear = false) => {
  if (selectValue) {
    selectedItemFullDetails.value = [
      ...(selectedItemFullDetails.value || []),
      ...(items.value || []),
    ]
    selectedItemIds.value = [
      ...(selectedItemIds.value || []),
      ...(items.value || []).map(({ id }) => id),
    ]
  } else {
    selectedItemIds.value = allClear
      ? []
      : (selectedItemIds.value || []).filter(
          (s) => (items.value || []).map(({ id }) => id).indexOf(s) === -1
        )
    selectedItemFullDetails.value = allClear
      ? []
      : (selectedItemFullDetails.value || []).filter(
          (s) => (items.value || []).map(({ id }) => id).indexOf(s.id) === -1
        )
  }
  nextTick(() => {
    emit(
      'selection-change',
      selectedItemIds.value.map((id) => selectedItemFullDetails.value.find((i) => i.id === id)),
      selectedItemFullDetails.value
    )
  })
}

const toggleSelectItem = (item) => {
  const itemId = item.id
  const index = selectedItemIds.value.indexOf(itemId)
  const fullItmeIndex = selectedItemFullDetails.value.map((s) => s.id).indexOf(itemId)
  if (index !== -1) {
    selectedItemIds.value = selectedItemIds.value.filter((x) => x !== itemId)
  } else {
    if (
      props.maxAllowedSelection > 0 &&
      selectedItemIds.value.length >= props.maxAllowedSelection
    ) {
      selectedItemIds.value = [
        ...selectedItemIds.value.slice(
          selectedItemIds.value.length - (props.maxAllowedSelection - 1)
        ),
        itemId,
      ]
    } else {
      selectedItemIds.value = [...selectedItemIds.value, itemId]
    }
  }
  if (fullItmeIndex !== -1) {
    selectedItemFullDetails.value = selectedItemFullDetails.value.filter((x) => x.id !== itemId)
  } else {
    if (
      props.maxAllowedSelection > 0 &&
      selectedItemFullDetails.value.length >= props.maxAllowedSelection
    ) {
      selectedItemFullDetails.value = [
        ...selectedItemFullDetails.value.slice(
          selectedItemFullDetails.value.length - (props.maxAllowedSelection - 1)
        ),
        item,
      ]
    } else {
      selectedItemFullDetails.value = [...selectedItemFullDetails.value, item]
    }
  }
  nextTick(() => {
    emit(
      'selection-change',
      selectedItemIds.value.map((id) => selectedItemFullDetails.value.find((i) => i.id === id)),
      selectedItemFullDetails.value
    )
  })
}

const replace = (item) => {
  const index = FindIndex(items.value, { id: item.id })
  if (index !== -1) {
    items.value = Array.isArray(items.value)
      ? [...items.value.slice(0, index), item, ...items.value.slice(index + 1)]
      : [item]
  }
}

const prepend = (item) => {
  items.value = Array.isArray(items.value) ? [item, ...items.value] : [item]
  total.value += 1
}

const append = (item) => {
  if (!hasMoreItem.value) {
    if (total.value !== activePageSize.value) {
      items.value = Array.isArray(items.value) ? [...items.value, item] : [item]
    }
    total.value += 1
  }
}

const remove = (item) => {
  items.value = Array.isArray(items.value) ? items.value.filter(({ id }) => id !== item.id) : []
  total.value -= 1
  if (total.value && currentPage.value !== 1 && (items.value || []).length === 0) {
    return nextTick(() => {
      navigateToPage(currentPage.value - 1)
    })
  }
}

// `page` is a one-shot restore target. refresh() honours it only while the
// restore is still pending, then permanently falls back to page 1 — otherwise
// `page` (frozen at the value restored during setup) would pin the list there
// and the refresh button / search / filter could never get back to page 1.
//
// When `restoreThroughRefresh` is set, the restore is pending until the first
// refresh(): that call is FlotoSearchSelector's mount-time `change` emit, which
// re-fetches during setup, and for an `immediate: false` list is the only fetch
// it ever gets. Without a selector there is no such call, so the mount fetch
// completes the restore and the first refresh() is already a real user gesture.
const refresh = () => {
  const refreshPage = restoreConsumed.value ? 1 : props.page || 1
  restoreConsumed.value = true
  toggleSelectAll(false, true)
  return navigateToPage(refreshPage, false)
}

// keepSelection is for background refreshes (auto-refresh timers): the user did
// not ask for anything, so silently dropping the rows they had ticked — while
// leaving other pages' selections in place — would be worse than doing nothing.
//
// Without keepSelection the WHOLE selection (all pages) is cleared, not just the
// current page's ids: this runs after a user action (bulk delete/update), so ids
// ticked on other pages point at records that may no longer exist — keeping them
// leaves the bulk-action bar up with stale ids a second bulk action would act on.
const refreshCurrentPage = (keepSelection = false) => {
  if (!keepSelection) {
    toggleSelectAll(false, true)
  }
  return navigateToPage(currentPage.value, false)
}

const startLoading = () => {
  loading.value = true
}

const stopLoading = () => {
  loading.value = false
  loadingMore.value = false
}

const loadMoreItems = () => {
  if (hasMoreItem.value) {
    loadingMore.value = true
    navigateToPage(currentPage.value + 1, true, true)
  }
}

const navigateToPage = (pageNo, append = true, skipLoading = false) => {
  // if paging enabled then clear items
  error.value = null
  if (props.paging || append === false) {
    items.value = []
    if (props.allowKeyboardNavigation) {
      currentCursorPosition.value = 0
    }
  }
  emit('pageChange', pageNo)
  if (skipLoading === false) {
    startLoading()
  }
  const requestSeq = ++lastRequestSeq
  nextTick(() => {
    return props
      .fetchFn(activePageSize.value, getOffset(pageNo), sort.value)
      .then(({ items: newItems, total: newTotal }) => {
        // Ignore stale responses (out-of-order)
        if (requestSeq !== lastRequestSeq) {
          return
        }
        // Ensure we are working with plain arrays to avoid issues with external libs
        const plainNewItems = Array.isArray(newItems) ? [...newItems] : []
        const plainOldItems = Array.isArray(items.value) ? [...items.value] : []

        const allItems = UniqBy(
          [...plainOldItems, ...plainNewItems],
          (item) => item[props.itemKeyProp] ?? item.id
        )

        /* handle current page with proper total items and offset -- for example
      if page size 10, total item 11, got to 11th item details page and archive it.
      After archive 11th item in list page will getting blank with current page 2
      so following code halde its current page like 1 */
        if (newTotal && (allItems || []).length === 0 && pageNo !== 1) {
          // Step back one page after a delete, but jump straight to the last
          // real page when the saved page is far past the end — restoring page
          // 410 onto 3 pages of data would otherwise walk back one round-trip
          // at a time.
          const lastPage = Math.max(1, Math.ceil(newTotal / activePageSize.value))
          return nextTick(() => {
            navigateToPage(pageNo > lastPage ? lastPage : pageNo - 1)
          })
        }
        items.value = allItems.map((i) =>
          Object.freeze(PickBy(i, (v) => v !== undefined && v !== null))
        )
        emit('itemsReceived', allItems)
        total.value = newTotal
        currentPage.value = pageNo
        stopLoading()
      })
      .catch((e) => {
        if (requestSeq !== lastRequestSeq) {
          return
        }
        error.value = e
        stopLoading()
      })
  })
}

const getOffset = (pageNo) => {
  return activePageSize.value * (pageNo - 1)
}

const replaceAllItems = (newItems) => {
  items.value = Array.isArray(newItems) ? newItems : []
}

const pageSizeChange = (size) => {
  nextTick(() => {
    activePageSize.value = size
    navigateToPage(1)
  })
}

defineExpose({
  refresh,
  startLoading,
  refreshCurrentPage,
})
</script>
