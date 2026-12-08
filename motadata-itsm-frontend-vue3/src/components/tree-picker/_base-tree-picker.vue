<template>
  <MPopover
    ref="popoverRef"
    :placement="popoverPlacment"
    :get-popup-container="popupContainer"
    v-bind="$attrs"
    trigger="click"
    :open="isDropdownOpen"
    :transition-name="'slide-up'"
    :overlay-class-name="'picker-overlay tree-picker-overlay'"
    :auto-adjust-overflow="true"
    :destroy-tooltip-on-hide="true"
    @update:open="handleVisibilityChange"
  >
    <template #trigger>
      <slot
        name="trigger"
        :show="handleShow"
        :hide="handleHide"
        :toggle="toggleDropdown"
        :current-item="selectedItem"
        :is-open="isDropdownOpen"
      >
        <DropdownTrigger
          v-if="!multiple"
          :toggle="toggleDropdown"
          :selected-item="selectedItem"
          :allow-clear="allowClear"
          :focus-event-brodcast="focusEventBrodcast"
          :is-open="isDropdownOpen"
          :text-only="textOnly"
          :disabled="disabled"
          :as-input="asInput"
          :size="size"
          v-bind="$attrs"
          :input-classes="inputClasses"
          :placeholder="placeholder"
          @reset="handleChange(undefined)"
        >
          <template #prefix-text="{ item }">
            <slot name="trigger-prefix-text" :item="item"></slot>
          </template>
          <template
            v-if="fullPath && !multiple && modelValue !== undefined && displayFullPath"
            #bellow-input
          >
            <div class="text-neutral-light md-text-xs pl-1.5 break-all">
              {{ displayFullPath }}
            </div>
          </template>
        </DropdownTrigger>
        <MultipleTrigger
          v-else
          :allow-clear="allowClear"
          :focus-event-brodcast="focusEventBrodcast"
          :is-open="isDropdownOpen"
          :selected-items="selectedItem"
          :disabled="disabled"
          :as-input="asInput"
          v-bind="$attrs"
          :placeholder="placeholder"
          :options="flattenRecursive(displayOptions)"
          :toggle="toggleDropdown"
          @change="handleChange"
        />
      </slot>
    </template>
    <template #content>
      <div
        class="flex flex-col h-full min-h-0"
        @keydown="handleDropdownKeyDown"
        tabindex="0"
        ref="dropdownContent"
      >
        <div ref="scrollContainer" class="flex h-full min-h-0 flex-col gap-0.5">
          <div v-if="searchable" class="my-2 px-2">
            <div class="relative">
              <MInput
                ref="searchBox"
                v-model="searchTerm"
                placeholder="Search"
                class="w-full px-3 py-2 pr-10 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                @keydown="handleSearchKeyDown"
              >
                <template v-slot:suffix>
                  <MIcon name="search" size="lg" />
                </template>
              </MInput>

              <div v-if="isSearching" class="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
              </div>
            </div>
          </div>
          <div
            v-if="multiple && selectedItem?.length"
            class="mb-2 px-2"
            :class="{
              'overflow-y-auto max-h-[120px]': selectedItem?.length > 4,
            }"
          >
            <div class="text-primary mb-1">Selected Items</div>
            <MultipleTrigger
              :allow-clear="false"
              :selected-items="selectedItem"
              disabled
              as-tag
              can-remove-selected-items-pill
              display-all-selected-items-pill
              :options="flattenedOptions"
              :as-input="false"
              v-bind="$attrs"
              :input-classes="inputClasses"
              :toggle="toggleDropdown"
              @change="handleChange"
            />
            <MDivider class="mb-0 mt-1" />
          </div>
          <slot name="before-menu"></slot>
          <InfiniteTreeElementPlus
            v-if="isLargDataSet && hasBeenOpened && lazyOptions.length"
            ref="infiniteTreeRef"
            class="py-1 px-1 tree-list-div"
            :data="lazyOptions"
            :search-term="searchTerm"
            :with-bg="false"
            :row-height="35"
            :node-fields="['name']"
            :value="selectedItem"
            :multiple="multiple"
            :only-leaf-node-selectable="onlyLeafNodeSelectable"
            :hidden-options-keys="hiddenOptionsKeys"
            :visible-options-keys="visibleOptionsKeys"
            :expanded-keys="expandedKeys"
            @update:model-value="handleChange"
            @escape="handleEscape"
            @update:expanded-keys="handleExpandedKeysUpdate"
          >
            <template #expand-icon="slotProps">
              <slot name="expand-icon" v-bind="slotProps" />
            </template>
            <template #default="{ item }">
              <slot
                name="item"
                :item="item"
                :disabled="onlyLeafNodeSelectable"
                :is-expanded="expandedKeys.includes(item?.id)"
              >
                <div class="flex items-center">
                  <FlotoDot v-if="item.color" class="mr-2" :bg="item.color" />
                  <span class="min-w-0 text-ellipsis">{{ item.name }}</span>
                </div>
              </slot>
            </template>
          </InfiniteTreeElementPlus>
          <FlotoScrollView v-if="!isLargDataSet && hasBeenOpened && lazyCurrentOptions.length">
            <div class="px-2 py-1 ml-5 tree-list-view">
              <TreeList
                :options="lazyCurrentOptions"
                :value="value"
                :highlight-term="searchTerm"
                :multiple="multiple"
                :show-no-data="showNoData"
                :level-margin="levelMargin"
                :only-leaf-node-selectable="onlyLeafNodeSelectable"
                @change="handleChange"
              >
                <template #item="{ item, select }">
                  <slot
                    name="item"
                    :item="item"
                    :select="select"
                    :disabled="onlyLeafNodeSelectable && (item.children || []).length > 0"
                  >
                  </slot>
                </template>
              </TreeList>
            </div>
          </FlotoScrollView>
          <slot name="after-menu"></slot>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, nextTick, useAttrs, inject, onMounted, onUnmounted } from 'vue'
import { cloneDeep, debounce } from 'lodash-es'
import {
  flattenRecursive,
  findValueObject,
  searchRecursive,
  collapseAll,
  expandeSelected,
  findValuePathWithItems,
} from '../../data/recursive'
import { generateId } from '../../utils/id'
import emitter from '../../utils/emitter'
import DropdownTrigger from '../DropdownTrigger.vue'
import MultipleTrigger from './multiple-trigger.vue'
import BaseDot from '../_base-dot.vue'
import TreeList from './TreeList.vue'
import InfiniteTreeElementPlus from './InfiniteTreeElementPlus.vue'
import BaseScrollView from '../_base-scroll-view.vue'
import { useAuthComputed } from '@/state/auth'
import { POPUP_CONTAINER_KEY } from '../../utils/popup'

defineOptions({
  name: 'FlotoTreePicker',
})

const props = defineProps({
  multiple: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: 'Select' },
  inputClasses: { type: [Array, Object, String], default: undefined },
  textOnly: { type: Boolean, default: false },
  allowClear: { type: Boolean, default: true },
  size: { type: String, default: undefined },
  asInput: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  options: { type: Array, default: () => [] },
  value: { type: [Array, Number, Object, String], default: undefined },
  modelValue: { type: [Array, Number, Object, String], default: undefined },
  unassignedValue: { type: [String, Number], default: 0 },
  showNoData: { type: Boolean, default: true },
  isLargDataSet: { type: Boolean, default: true },
  levelMargin: { type: Number, default: 20 },
  onlyLeafNodeSelectable: { type: Boolean, default: false },
  fullPath: { type: Boolean, default: false },
  hiddenOptionsKeys: { type: Array, default: () => [] },
  visibleOptionsKeys: { type: Array, default: () => [] },
  focusEventBrodcast: { type: Boolean, default: false },
  validateArchivedValue: { type: Boolean, default: false },
  maxVisibleTags: { type: Number, default: 1 },
})

const emit = defineEmits([
  'selected',
  'blur',
  'hide',
  'show',
  'update:value',
  'update:modelValue',
  'update:open',
])

const attrs = useAttrs()

// Injected dependencies
const popupContext = inject('popupContext', () => ({}))
const providedPopupContainer = inject(POPUP_CONTAINER_KEY, null)

// Reactive state
const guid = generateId()
const initialFocusedElement = ref(undefined)
const currentOptions = ref([])
const searchTerm = ref('')
const debouncedSearchTerm = ref('')
const isDropdownOpen = ref(false)
const isSearching = ref(false)
const searchBox = ref(null)
const infiniteTreeRef = ref(null)
const scrollContainer = ref(null)
const dropdownContent = ref(null)
const expandedKeys = ref([]) // Preserve expanded state between dropdown open/close

const { isRtl } = useAuthComputed()

// Scroll lock mechanism
const scrollLockActive = ref(false)
const originalScrollPosition = ref({ top: 0, left: 0 })

// Cache flattened options to avoid expensive recalculation on every render
const flattenedOptions = computed(() => {
  return flattenRecursive(props.options)
})

// Debounced search for performance with large datasets
const debouncedSearch = debounce((term) => {
  isSearching.value = true
  // Use nextTick to ensure loading state is shown
  nextTick(() => {
    debouncedSearchTerm.value = term
    // Reset loading state after search completes
    nextTick(() => {
      isSearching.value = false
    })
  })
}, 300) // 300ms delay for large datasets

// Watch search term and debounce it (only after open for large data path)
watch(searchTerm, (newTerm) => {
  if (!props.isLargDataSet && !hasBeenOpened.value) return
  if (newTerm) {
    isSearching.value = true
  }
  debouncedSearch(newTerm)
})

// Computed properties
const popoverPlacment = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

const modelValue = computed(() => {
  return props.modelValue !== undefined ? props.modelValue : props.value
})

const selectedItem = computed(() => {
  if (props.multiple) {
    // For multiple selection, props.value is an array of IDs
    // We need to convert it to an array of objects for InfiniteTreeElementPlus
    const val = modelValue.value
    if (Array.isArray(val) && val.length > 0) {
      const flattenedOptions = flattenRecursive(props.options)
      return val.map((id) => flattenedOptions.find((option) => option.id === id)).filter(Boolean)
    }
    return []
  } else {
    const val = modelValue.value
    if (val || val === 0) {
      return findValueObject(displayOptions.value, val)
    }
  }

  return undefined
})

const displayFullPath = computed(() => {
  if (props.fullPath && modelValue.value && !props.multiple) {
    const path = findValuePathWithItems(props.options, modelValue.value)
    return path.map((p) => p.name).join(' > ')
  }
  return null
})

const listeners = computed(() => {
  const { change, hide, show, click, ...otherListeners } = attrs
  return otherListeners
})

// Lazy gating similar to Vue 2 implementation
const hasBeenOpened = ref(false)
const lazyOptions = computed(() => {
  return hasBeenOpened.value ? props.options : []
})

const lazyCurrentOptions = computed(() => {
  return hasBeenOpened.value ? currentOptions.value : []
})

const displayOptions = computed(() => {
  return props.options
})

// Scroll lock functions
const lockScroll = () => {
  if (scrollLockActive.value) return

  // Store current scroll position
  originalScrollPosition.value = {
    top: window.pageYOffset || document.documentElement.scrollTop,
    left: window.pageXOffset || document.documentElement.scrollLeft,
  }

  scrollLockActive.value = true

  // Add scroll event listener to prevent scrolling
  const preventScroll = (e) => {
    if (scrollLockActive.value) {
      e.preventDefault()
      e.stopPropagation()
      window.scrollTo(originalScrollPosition.value.left, originalScrollPosition.value.top)
      return false
    }
  }

  // Store the listener so we can remove it later
  window.addEventListener('scroll', preventScroll, { passive: false })
  window.addEventListener('wheel', preventScroll, { passive: false })
  window.addEventListener('touchmove', preventScroll, { passive: false })

  // Store listeners for cleanup
  window._treePickerScrollListeners = [
    { event: 'scroll', handler: preventScroll },
    { event: 'wheel', handler: preventScroll },
    { event: 'touchmove', handler: preventScroll },
  ]
}

const unlockScroll = () => {
  if (!scrollLockActive.value) return

  scrollLockActive.value = false

  // Remove scroll event listeners
  if (window._treePickerScrollListeners) {
    window._treePickerScrollListeners.forEach(({ event, handler }) => {
      window.removeEventListener(event, handler)
    })
    delete window._treePickerScrollListeners
  }

  // Restore original scroll position
  window.scrollTo(originalScrollPosition.value.left, originalScrollPosition.value.top)
}

const popoverRef = ref(null)
const popupContainer = (triggerNode) => {
  // MPopover wrapper drops the triggerNode arg, so fall back to the MPopover
  // root element ($el of <a-popover>, which is the trigger DOM itself).
  const node = triggerNode || popoverRef.value?.$el
  if (attrs['get-popup-container']) {
    return attrs['get-popup-container'](node)
  }
  if (providedPopupContainer) return providedPopupContainer(node)
  // Anchor to the nearest scroll viewport (.ps) so the popover scrolls with the
  // field but escapes clipping by intermediate overflow containers (collapse
  // panels, form rows). Matches FlotoDropdownPicker's popupContainer.
  return node?.parentElement?.closest('.ps') || document.body
}

// Methods
const handleHide = (skipBroadcast = false) => {
  // Unlock scroll when hiding
  unlockScroll()

  // Simple focus management for Vue 3
  if (initialFocusedElement.value) {
    setTimeout(() => {
      initialFocusedElement.value.focus({ preventScroll: true })
    }, 200)
  }

  emit('hide')
  isDropdownOpen.value = false

  if (props.focusEventBrodcast && attrs.id && !skipBroadcast) {
    emitter.emit('app:single:dropdown:close', attrs.id)
  }
}

const handleShow = (skipBroadcast = false) => {
  if (props.disabled) {
    return
  }

  // Lock scroll immediately to prevent any movement
  lockScroll()

  // Store the initial focused element
  initialFocusedElement.value = document.activeElement

  emit('show')
  isDropdownOpen.value = true

  // Set flag on first open for lazy loading
  if (!hasBeenOpened.value) {
    hasBeenOpened.value = true
    // Initialize currentOptions on first open with proper expansion
    if (!currentOptions.value.length && props.options.length) {
      if (modelValue.value) {
        currentOptions.value = expandeSelected(modelValue.value, props.options)
      } else {
        currentOptions.value = collapseAll(props.options)
      }
    }
  }
  if (props.focusEventBrodcast && attrs.id && !skipBroadcast) {
    emitter.emit('app:single:dropdown:open', attrs.id)
  }

  // Focus management after dropdown opens
  searchTerm.value = ''
  nextTick(() => {
    if (props.searchable) {
      setTimeout(() => {
        searchBox.value.focus({ preventScroll: true })
        // Unlock scroll after focus is set
        setTimeout(() => unlockScroll(), 100)
      }, 10)
      // Focus search box if searchable (native input element)
    } else {
      // Focus the tree component for keyboard navigation
      if (infiniteTreeRef.value && infiniteTreeRef.value.focus) {
        infiniteTreeRef.value.focus()
      } else {
        // Fallback: Focus first tree item if no tree ref
        const firstTreeItem = document.querySelector('[role="treeitem"]:not([tabindex="-1"])')
        if (firstTreeItem) {
          firstTreeItem.focus({ preventScroll: true })
        }
      }
      // Unlock scroll after focus is set
      setTimeout(() => unlockScroll(), 100)
    }
  })
}
const handleVisibilityChange = (open) => {
  if (open && !isDropdownOpen.value) {
    handleShow()
  } else if (!open && isDropdownOpen.value) {
    handleHide()
  }
}

// Removed AntD open-controlled visibility in favor of Vue 2 style @show/@hide

const handleToggle = () => {
  if (isDropdownOpen.value) {
    handleHide()
  } else {
    handleShow()
  }
}

const toggleDropdown = () => {
  handleToggle()
}

const handleDropdownKeyDown = (event) => {
  // Only handle keys that are not handled by search box
  const isSearchFocused =
    props.searchable &&
    searchBox.value &&
    (document.activeElement === searchBox.value.$el?.querySelector('input') ||
      document.activeElement === searchBox.value.$el)

  // Handle Escape key to close dropdown - always handle this
  if (event.key === 'Escape') {
    handleHide()
    event.preventDefault()
    event.stopPropagation()
    return
  }

  // If search box is focused, don't interfere with typing or search-specific navigation
  if (isSearchFocused) {
    return // Let search box and handleSearchKeyDown handle everything
  }

  // Handle Tab key for focus trapping within dropdown
  if (event.key === 'Tab') {
    const focusableElements = event.currentTarget.querySelectorAll(
      'input, button, [tabindex]:not([tabindex="-1"])'
    )

    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (event.shiftKey) {
      // Shift+Tab - move to previous element
      if (document.activeElement === firstElement) {
        lastElement.focus()
        event.preventDefault()
        event.stopPropagation()
      }
    } else {
      // Tab - move to next element
      if (document.activeElement === lastElement) {
        firstElement.focus()
        event.preventDefault()
        event.stopPropagation()
      }
    }
  }
}

const handleSearchKeyDown = (event) => {
  // Handle navigation keys from search box WITHOUT losing focus
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    event.stopPropagation()
    // Navigate tree while keeping focus on search input
    if (infiniteTreeRef.value && infiniteTreeRef.value.moveFocus) {
      infiniteTreeRef.value.moveFocus('down')
    }
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    event.stopPropagation()
    // Navigate tree while keeping focus on search input
    if (infiniteTreeRef.value && infiniteTreeRef.value.moveFocus) {
      infiniteTreeRef.value.moveFocus('up')
    }
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault()
    event.stopPropagation()
    // Toggle expand/collapse using the same method as clicking the expand icon
    if (infiniteTreeRef.value && infiniteTreeRef.value.toggleFocusedItem) {
      infiniteTreeRef.value.toggleFocusedItem()
    }
  } else if (event.key === 'Enter') {
    event.preventDefault()
    event.stopPropagation()
    // Select currently focused item using the same method as clicking
    if (infiniteTreeRef.value && infiniteTreeRef.value.selectFocusedItem) {
      infiniteTreeRef.value.selectFocusedItem()
      return
    }

    // If there's only one visible result, select it
    const currentItems = props.isLargDataSet
      ? infiniteTreeRef.value?.getFilteredItems?.() || []
      : currentOptions.value

    if (currentItems.length === 1) {
      changeHandler(currentItems[0])
    }
    // Keep focus on search input - do NOT transfer to tree
  } else if (event.key === 'Escape') {
    // Clear search first, then close if already empty
    if (searchTerm.value) {
      searchTerm.value = ''
      event.preventDefault()
      event.stopPropagation()
    } else {
      handleHide()
      event.preventDefault()
      event.stopPropagation()
    }
  }
}

const changeHandler = (item) => {
  const startTime = performance.now()

  // Handle deselection (null item)
  if (item === null) {
    /* removed legacy emits */
    emit('blur')
    return
  }

  // If InfiniteTreeElementPlus sent an array while in single-select mode, use the first item
  if (!props.multiple && Array.isArray(item)) {
    const first = item[0]
    if (!first) return
    const singleValueFromArray = first.id || props.unassignedValue
    /* removed legacy emits */
    emit('update:modelValue', singleValueFromArray)
    emit('blur')
    if (!props.multiple) {
      handleHide()
    }
    return
  }

  // Handle multiple selection array from InfiniteTreeElementPlus
  if (props.multiple && Array.isArray(item)) {
    const emitStartTime = performance.now()
    const valueArray = item.map((obj) => obj.id)
    /* removed legacy emits */
    emit('update:modelValue', valueArray)
    emit('blur')
    return
  }

  // check leaf node only selection
  if (isDisabled(item) || isSelected(item)) {
    return
  }

  const emitStartTime = performance.now()
  if (props.multiple) {
    const flattenedOpts = flattenedOptions.value
    const valueArray = [...(modelValue.value || []), item.id]
    /* removed legacy emits */
    emit('update:modelValue', valueArray)
    emit('blur')
  } else {
    const singleValue = item.id || props.unassignedValue
    /* removed legacy emits */
    emit('update:modelValue', singleValue)
    emit('blur')
  }

  if (!props.multiple) {
    handleHide()
  }
}

const handleEscape = () => {
  // Handle escape key from tree component
  handleHide()
}

const handleExpandedKeysUpdate = (newExpandedKeys) => {
  expandedKeys.value = newExpandedKeys
}

const isSelected = (option) => {
  if (!option) return false
  const value = modelValue.value
  if (!value) {
    return false
  }
  return Array.isArray(value) ? value.indexOf(option.id) >= 0 : value === option.id
}

const isDisabled = (option) => {
  if (!option) return false
  return (option.children || []).length && props.onlyLeafNodeSelectable
}

const handleChange = (value) => {
  const flattenedOpts = flattenedOptions.value
  if (props.multiple) {
    emit(
      'selected',
      value.map((id) => flattenedOpts.find((o) => o.id === id))
    )
    emit('change', value)
    emit('update:value', value)
    emit('update:modelValue', value)
    emit('blur')
  } else {
    const singleValue = value || props.unassignedValue
    emit(
      'selected',
      flattenedOpts.find((o) => o.id === value)
    )
    emit('change', singleValue)
    emit('update:value', singleValue)
    emit('update:modelValue', singleValue)
    emit('blur')
  }

  if (!props.multiple) {
    handleHide()
  }
}

// Watchers
watch(
  () => searchTerm.value,
  (newValue) => {
    if (!props.isLargDataSet) {
      if (newValue) {
        currentOptions.value = searchRecursive(newValue, props.options)
      } else {
        if (modelValue.value) {
          currentOptions.value = expandeSelected(modelValue.value, props.options)
        } else {
          currentOptions.value = collapseAll(props.options)
        }
      }
    }
  }
)

watch(
  () => currentOptions.value,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      nextTick(() => {
        window.dispatchEvent(new Event('resize'))
      })
    }
  }
)

watch(
  modelValue,
  (newValue) => {
    if (newValue) {
      currentOptions.value = expandeSelected(newValue, props.options)
    } else {
      currentOptions.value = collapseAll(props.options)
    }
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  if (props.focusEventBrodcast) {
    const openPopover = (id) => {
      if (id === attrs.id) {
        handleShow(true)
      } else {
        handleHide(true)
      }
    }
    const closePopover = (id) => {
      if (id === attrs.id) {
        handleHide(true)
      }
    }
    emitter.on('app:popover:broadcast:open', openPopover)
    emitter.on('app:popover:broadcast:close', closePopover)

    onUnmounted(() => {
      emitter.off('app:popover:broadcast:open', openPopover)
      emitter.off('app:popover:broadcast:close', closePopover)
    })
  }
})

// Cleanup scroll lock on unmount
onUnmounted(() => {
  unlockScroll()

  if (props.value && props.validateArchivedValue) {
    const flattenedOptions = flattenRecursive(props.options)
    if (props.multiple) {
      const optionsIds = flattenedOptions.map((o) => o.id)
      const selected = props.value.filter((v) => optionsIds.indexOf(v) >= 0)
      if (props.value.length !== selected.length) {
        emit('change', selected)
        emit('update:value', selected)
        emit('update:modelValue', selected)
      }
    } else {
      const selected = flattenedOptions.find((f) => f.id === props.value)
      if (!selected) {
        emit('change', 0)
        emit('update:value', 0)
        emit('update:modelValue', 0)
      }
    }
  }
})
</script>

<style scoped>
.tree-list-div .hierarchy-item:hover,
.tree-list-div .hierarchy-item.active {
  color: var(--dropdown-selected-text);
  background: var(--dropdown-hover-bg);
}

.tree-list-div .hierarchy-item.disabled {
  background: unset;
  opacity: 0.5;
}
</style>

<style>
/* Global styles for tree picker overlay */
.tree-picker-overlay {
  min-width: 320px !important;
  max-width: 480px !important;
  width: auto !important;
}

.tree-picker-overlay .ant-popover-content {
  padding: 0 !important;
}

.tree-picker-overlay .ant-popover-inner {
  padding: 8px !important;
  border-radius: 4px !important;
}

.tree-picker-overlay .ant-popover-inner-content {
  padding: 0 !important;
}
</style>
