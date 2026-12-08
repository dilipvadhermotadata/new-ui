<template>
  <MPopover
    ref="dropdownRef"
    :placement="popoverPlacement"
    :get-popup-container="popupContainer"
    v-bind="$attrs"
    :trigger="'click'"
    v-model:open="isDropdownOpen"
    transition-name="slide-up"
    :overlay-class-name="overlayClassName"
    :destroy-tooltip-on-hide="!advancedSearchable"
    :disabled="disabled"
    v-on="listeners"
    @hide="handleHide"
    @show="handleShow"
  >
    <template #trigger>
      <slot
        name="trigger"
        :hide="handleHide"
        :show="handleShow"
        :toggle="toggleDropdown"
        :current-item="selectedItem"
        :is-open="isDropdownOpen"
      >
        <MultipleTrigger
          v-if="multiple"
          :toggle="toggleDropdown"
          :allow-clear="allowClear"
          :focus-event-brodcast="focusEventBrodcast"
          :selected-items="selectedItemsForMultiple"
          :disabled="disabled"
          :as-tag="asTag"
          v-bind="attrs"
          :input-classes="inputClasses"
          :placeholder="placeholder || t('select')"
          :options="innerOptions"
          :max-visible-tags="maxVisibleTags"
          @change="handleChange"
        />
        <DropdownTrigger
          v-else
          :toggle="toggleDropdown"
          :focus-event-brodcast="focusEventBrodcast"
          :selected-item="selectedItem"
          :is-open="isDropdownOpen"
          :allow-clear="allowClear"
          :text-only="textOnly"
          :disabled="disabled"
          :as-input="asInput"
          :as-tag="asTag"
          :colored-text="coloredText"
          :size="size"
          :bordered="bordered"
          v-bind="attrs"
          :input-classes="inputClasses"
          :placeholder="placeholder || t('select')"
          @reset="handleChange(undefined)"
        />
      </slot>
    </template>
    <template #content>
      <div class="flex flex-col h-full min-h-0">
        <div ref="scrollContainer" class="flex h-full min-h-0 flex-col" style="gap: 0.125rem">
          <slot name="before-menu">
            <div v-if="searchable || searchFn">
              <MInput
                ref="searchBox"
                v-model="searchQuery"
                :placeholder="t('search')"
                @update="searchItems"
              >
                <template #suffix>
                  <MIcon
                    v-if="loadingOptions"
                    name="spinner-third"
                    class="fa-spin text-neutral-light"
                  />
                  <MIcon v-else name="search" size="lg" />
                  <!-- <svg
                    v-if="loadingOptions"
                    class="animate-spin h-4 w-4 text-gray-500"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      stroke-width="4"
                      fill="none"
                      opacity="0.25"
                    />
                    <path
                      fill="currentColor"
                      opacity="0.75"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <svg
                    v-else
                    class="h-4 w-4 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg> -->
                </template>
                <template v-if="advancedSearchable" #addonAfter>
                  <slot
                    name="advanced-search"
                    :select-item="selectItem"
                    :reset-search-query="() => (searchQuery = '')"
                  >
                    <MIcon name="filter" size="lg" />
                    <!-- <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path
                        d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z"
                      />
                    </svg> -->
                  </slot>
                </template>
              </MInput>
            </div>
            <div
              v-if="multiple && selectedItemsForMultiple.length && !showCheckbox"
              :class="{
                'mt-2': !(searchable || searchFn),
                'mt-0': searchable || searchFn,
                'px-2': true,
                'mb-2': true,
                'dropdown-selected-items-container': selectedItemsForMultiple.length > 4,
              }"
            >
              <div class="text-primary !mb-1">
                {{ t('selected_item', 2) }}
              </div>
              <MultipleTrigger
                :allow-clear="false"
                :selected-items="selectedItemsForMultiple"
                disabled
                as-tag
                can-remove-selected-items-pill
                display-all-selected-items-pill
                :options="innerOptions"
                :as-input="false"
                v-bind="attrs"
                :input-classes="inputClasses"
                :max-visible-tags="maxVisibleTags"
                @change="handleChange"
              />
              <MDivider class="!mb-0 !mt-1" />
              <!-- <div class="border-t border-gray-200 mb-0 mt-1" /> -->
            </div>
            <div v-if="multiple && showCheckbox && optionsToDisplay.length" class="ant-menu-item">
              <MCheckbox :checked="isAllSelected" @change="selectAll">
                <span class="font-bold">{{ t('select_all') }}</span>
              </MCheckbox>
            </div>
            <slot name="suggested-item"></slot>
          </slot>
          <slot ref="menu" name="menu">
            <DynamicScroller
              v-if="isLargeDataSet"
              ref="dynamicScroller"
              :items="dynamicScrollerOptions"
              :min-item-size="54"
              :key-field="'key'"
              :emit-update="false"
              class="scroller"
              style="min-width: 300px"
            >
              <template #default="{ item, index, active }">
                <DynamicScrollerItem
                  :item="item"
                  :active="active"
                  :size-dependencies="[item.text || item.name || item.label]"
                  :data-index="index"
                  :data-active="active"
                  :class="{
                    'scroll-dropdown-menu-item': true,
                    [menuItemClass]: true,
                    [menuItemSelectedClass]: getDropdownItemValueFn(item) === currentFocusedItemKey,
                    [menuItemDisabledClass]: item.disabled,
                    'value-active-item':
                      !showCheckbox &&
                      (Array.isArray(modelValue)
                        ? modelValue.indexOf(getDropdownItemValueFn(item)) >= 0
                        : modelValue === getDropdownItemValueFn(item)),
                  }"
                >
                  <slot name="menu-item" :item="item" :select-item="selectItem">
                    <div
                      class="dropdown-item flex items-center justify-between"
                      :class="{ 'font-semibold': searchQuery }"
                      href="javascript:;"
                      @click.stop="selectItem(item)"
                    >
                      <div class="flex items-center">
                        <MCheckbox
                          v-if="showCheckbox"
                          :checked="
                            Array.isArray(modelValue)
                              ? modelValue.indexOf(getDropdownItemValueFn(item)) >= 0
                              : modelValue === getDropdownItemValueFn(item)
                          "
                          class="!mr-2"
                          style="pointer-events: none"
                        />
                        <FlotoDot v-if="item.color" :bg="item.color" />
                        <span class="mx-1 text-ellipsis" style="display: block">
                          <MTooltip placement="topLeft">
                            <template #trigger>
                              {{ item.text || item.name || item.label }}
                            </template>
                            {{ item.text || item.name || item.label }}
                          </MTooltip>
                        </span>
                      </div>
                      <MIcon
                        v-if="
                          !showCheckbox &&
                          (Array.isArray(modelValue)
                            ? modelValue.indexOf(getDropdownItemValueFn(item)) >= 0
                            : modelValue === getDropdownItemValueFn(item))
                        "
                        name="check"
                        class="text-primary"
                      />
                    </div>
                  </slot>
                </DynamicScrollerItem>
              </template>
            </DynamicScroller>
            <FlotoScrollView v-else ref="scrollView">
              <slot>
                <MMenu v-if="optionsWithoutArchived.length" ref="menuContainer" :class="menuClass">
                  <MMenuItem
                    v-for="(item, index) in optionsToDisplay"
                    :key="String(item.id || item.value || item.key)"
                    :aria-label="String(item.text || item.name || item.label)"
                    :class="{
                      'scroll-dropdown-menu-item': true,
                      [menuItemClass]: true,
                      [menuItemSelectedClass]: index === currentIndex,
                      [menuItemDisabledClass]: item.disabled,
                      'value-active-item':
                        !showCheckbox &&
                        (Array.isArray(modelValue)
                          ? modelValue.indexOf(getDropdownItemValue(item)) >= 0
                          : modelValue === getDropdownItemValue(item)),
                    }"
                  >
                    <slot name="menu-item" :item="item" :select-item="selectItem">
                      <div
                        class="dropdown-item flex items-center justify-between"
                        :class="{ 'font-semibold': searchQuery }"
                        href="javascript:;"
                        @click.stop="selectItem(item)"
                      >
                        <div class="flex items-center">
                          <MCheckbox
                            v-if="showCheckbox"
                            :checked="
                              Array.isArray(modelValue)
                                ? modelValue.indexOf(getDropdownItemValueFn(item)) >= 0
                                : modelValue === getDropdownItemValueFn(item)
                            "
                            class="!mr-2"
                            style="pointer-events: none"
                          />
                          <FlotoDot v-if="item.color" :bg="item.color" />
                          <span class="mx-1 text-ellipsis" style="display: block">
                            <MTooltip placement="topLeft">
                              <template #trigger>
                                {{ item.text || item.name || item.label }}
                              </template>
                              {{ item.text || item.name || item.label }}
                            </MTooltip>
                          </span>
                        </div>
                        <MIcon
                          v-if="
                            !showCheckbox &&
                            (Array.isArray(modelValue)
                              ? modelValue.indexOf(getDropdownItemValue(item)) >= 0
                              : modelValue === getDropdownItemValue(item))
                          "
                          name="check"
                          class="text-primary"
                        />
                      </div>
                    </slot>
                  </MMenuItem>
                </MMenu>
                <slot v-if="showNoData && optionsToDisplay.length <= 0" name="no-data">
                  <FlotoNoData v-if="showNoData && optionsToDisplay.length <= 0" size="small" />
                </slot>
              </slot>
            </FlotoScrollView>
          </slot>
          <slot name="after-menu"></slot>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  useSlots,
  useAttrs,
  onMounted,
  onUnmounted,
  inject,
} from 'vue'
import { throttle } from 'lodash-es'
import FindIndex from 'lodash/findIndex'
import Mousetrap from 'mousetrap'
import { getDropdownItemValue, getDropdownItemKeyExist } from '../../../utils/value'
import { POPUP_CONTAINER_KEY } from '../../../utils/popup'
import { generateId } from '../../../utils/id'
import { useI18n } from '@/composables/useI18n'
import DropdownTrigger from '../../DropdownTrigger.vue'
import MultipleTrigger from '../../tree-picker/multiple-trigger.vue'
import { useAuthComputed } from '@/state/auth'
import emitter from '@/utils/emitter'

defineOptions({
  name: 'FlotoDropdownPicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  allowClear: { type: Boolean, default: true },
  mandatorySelection: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  advancedSearchable: { type: Boolean, default: false },
  searchFn: { type: Function, default: undefined },
  transformOptionsFn: { type: Function, default: undefined },
  textOnly: { type: Boolean, default: false },
  coloredText: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  useMselect: { type: Boolean, default: false },
  defaultOpen: { type: Boolean, default: false },
  asInput: { type: Boolean, default: false },
  size: { type: String, default: undefined },
  modelValue: {
    type: [Number, String, Object, Array, Boolean],
    default: undefined,
  },
  disabled: { type: Boolean, default: false },
  asTag: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  inputClasses: { type: [String, Object, Array], default: undefined },
  immediateSearch: { type: Boolean, default: false },
  keepUnassigned: { type: Boolean, default: false },
  // on create form if value is archived then set default value
  validateArchivedValue: { type: Boolean, default: false },
  hiddenOptionsKeys: {
    type: Array,
    default: () => [],
  },
  visibleOptionsKeys: {
    type: Array,
    default: () => [],
  },
  filterData: {
    type: [Object, Array],
    default: () => ({}),
  },
  avoidKeyboardNavigation: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: true },
  focusEventBrodcast: { type: Boolean, default: false },
  isLargeDataSet: { type: Boolean, default: false },
  searchTermMinLength: { type: Number, default: 0 },
  overlayClassName: { type: String, default: 'picker-overlay' },
  isActionMenu: { type: Boolean, default: false },
  options: { type: Array, default: () => [] },
  // Additional props from Vue 2 version
  unassignedValue: { type: [String, Number], default: undefined },
  maxVisibleTags: { type: Number, default: 1 },
  popoverPlacement: { type: String, default: undefined },
  bordered: { type: Boolean, default: true }, // Add bordered prop with default true
  showCheckbox: { type: Boolean, default: false },
})

const attrs = useAttrs()
const $slots = useSlots()

// Emits
const emit = defineEmits([
  'update:modelValue',
  'selected',
  'blur',
  'focus',
  'show',
  'hide',
  'search-term',
  'active-item-index-change',
])

// Composables
const { t } = useI18n()
const { isRtl } = useAuthComputed()
// Injected contexts to mirror Vue 2 behavior
const searchBarContext = inject('searchBarContext', { pickerdata: [] })
const popupContext = inject('popupContext', { popupManagerData: [] })
const providedPopupContainer = inject(POPUP_CONTAINER_KEY, null)

// Refs and reactive data
const guid = generateId()
const dropdownRef = ref(null)
const getDropdownItemValueFn = getDropdownItemValue
const getDropdownItemKeyExistFn = getDropdownItemKeyExist

// CSS classes for menu items
const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

const initialFocusedElement = ref(null)
const currentIndex = ref(0)
const isDropdownOpen = ref(false)
const loadingOptions = ref(false)
const searchQuery = ref('')
const searchedOptions = ref(null)
const scrollContainer = ref(null)
const searchBox = ref(null)
const menuContainer = ref(null)
const dynamicScroller = ref(null)
const scrollView = ref(null)

// Computed properties
const popoverPlacement = computed(() => {
  if (props.popoverPlacement) {
    return props.popoverPlacement
  }
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

const dynamicScrollerOptions = computed(() => {
  return optionsToDisplay.value.filter((o) => !o.disabled)
})

const optionsToDisplay = computed(() => {
  let options = optionsWithoutArchived.value
  const value = props.multiple ? props.modelValue || [] : props.modelValue
  if (filteredOptions.value) {
    options = filteredOptions.value
  }
  if (Array.isArray(value) && value.length && !props.showCheckbox) {
    options = options.filter((o) => value.indexOf(o.key || o.id || o.value) === -1)
  }
  return options
})

const optionsWithoutArchived = computed(() => {
  return innerOptions.value.filter((o) => o.archived !== true)
})

const matchesSearchQuery = (o) =>
  (o.text || o.name || o.label).toLowerCase().indexOf(searchQuery.value.toLowerCase()) >= 0

const filteredOptions = computed(() => {
  if (searchQuery.value) {
    if (props.searchFn) {
      // The server already matched its results; local options (e.g. Unassigned) still need the term.
      const localKeys = (attrs.options || props.options || []).map(getDropdownItemValueFn)
      return optionsWithoutArchived.value.filter(
        (o) => localKeys.indexOf(getDropdownItemValueFn(o)) === -1 || matchesSearchQuery(o)
      )
    }
    return optionsWithoutArchived.value.filter(matchesSearchQuery)
  }
  return undefined
})

const innerOptions = computed(() => {
  let options = []
  if (searchedOptions.value) {
    options = searchedOptions.value
    if (props.hiddenOptionsKeys.length) {
      options = options.filter(
        (o) => props.hiddenOptionsKeys.indexOf(getDropdownItemValueFn(o)) === -1
      )
    }
    if (props.visibleOptionsKeys.length) {
      options = options.filter(
        (o) => props.visibleOptionsKeys.indexOf(getDropdownItemValueFn(o)) >= 0
      )
    }
  } else {
    options = attrs.options || props.options || []
    if (props.multiple && props.keepUnassigned === false) {
      options = options.filter((o) => getDropdownItemValueFn(o))
    }
    if (attrs['additional-options']) {
      options = (attrs['additional-options'] || []).concat(options)
    }
    if (props.mandatorySelection) {
      options = options.filter((o) => getDropdownItemValueFn(o) !== 0)
    }
    if (props.hiddenOptionsKeys.length) {
      options = options.filter(
        (o) => props.hiddenOptionsKeys.indexOf(getDropdownItemValueFn(o)) === -1
      )
    }
    if (props.visibleOptionsKeys.length) {
      options = options.filter(
        (o) => props.visibleOptionsKeys.indexOf(getDropdownItemValueFn(o)) >= 0
      )
    }
  }
  // make archived options disabled
  if (props.multiple) {
    options = options.map((o) => ({
      ...o,
      disabled: o.archived || o.disabled,
    }))
  }
  if (
    Object.keys(props.filterData || {}).length &&
    props.filterData.key &&
    props.filterData.value
  ) {
    options = options.filter((o) => o[props.filterData.key] === props.filterData.value)
  }
  return options
})

const selectedItem = computed(() => {
  if (innerOptions.value.length) {
    if (props.multiple) {
      return (props.modelValue || []).map((id) =>
        innerOptions.value.find((o) => {
          const optionKey = getDropdownItemValueFn(o)
          return optionKey === id
        })
      )
    }
    return (innerOptions.value || []).find((p) => {
      const optionKey = p.id || p.value || p.key
      return optionKey === props.modelValue || optionKey === parseInt(props.modelValue)
    })
  }
  return undefined
})

const selectedItemsForMultiple = computed(() => {
  if (props.multiple && (selectedItem.value || []).length) {
    return selectedItem.value.filter((e) => e).map((i) => getDropdownItemValueFn(i))
  }
  return []
})

// Track the currently focused item key for proper highlighting in DynamicScroller
const currentFocusedItemKey = computed(() => {
  if (optionsToDisplay.value.length && currentIndex.value >= 0) {
    const item = optionsToDisplay.value[currentIndex.value]
    return item ? getDropdownItemValueFn(item) : null
  }
  return null
})

const listeners = computed(() => {
  const { change, hide, show, click, ...listeners } = attrs
  return listeners
})

const isAllSelected = computed(() => {
  if (!props.multiple || !optionsToDisplay.value.length) return false
  const value = props.modelValue || []
  return optionsToDisplay.value.every((o) => value.includes(getDropdownItemValueFn(o)))
})

const isSomeSelected = computed(() => {
  if (!props.multiple || !props.modelValue || !props.modelValue.length) return false
  return !isAllSelected.value
})

// Methods
const setAdvancedFilterValue = () => {
  searchItems()
}

const bindEvents = () => {
  if (props.avoidKeyboardNavigation) {
    return
  }
  // match Vue 2 behaviour – release any existing bindings before attaching
  Mousetrap.unbind(['up', 'down', 'enter'])
  document.addEventListener('keydown', keydownHandler) // Use capture phase
}

const keydownHandler = (e) => {
  switch (e.key) {
    case 'ArrowUp':
      upHandler(e)
      break
    case 'ArrowDown':
      downHandler(e)
      break
    case 'Enter':
      enterHandler(e)
      break
    default:
      break
  }
}

const unbindEvents = () => {
  if (props.avoidKeyboardNavigation) {
    return
  }
  document.removeEventListener('keydown', keydownHandler)
  Mousetrap.bind(['up', 'down', 'enter'], (...args) => {
    const command =
      args[0].key === 'ArrowUp' ? 'move_up' : args[0].key === 'ArrowDown' ? 'move_down' : 'enter'
    emitter.emit(command, ...[...args, command])
  })
}

const resetCurrentIndex = () => {
  if (props.avoidKeyboardNavigation) {
    return
  }
  if (optionsToDisplay.value.length) {
    const optionKey = getDropdownItemKeyExistFn(optionsToDisplay.value[0])
    const initialIndex = FindIndex(optionsToDisplay.value, {
      [optionKey]: props.modelValue,
    })

    if (props.showCheckbox) {
      currentIndex.value = initialIndex
    } else {
      currentIndex.value = initialIndex === -1 ? 0 : initialIndex
    }
    emit('active-item-index-change', currentIndex.value)
  }
}

const scrollActiveItemToView = () => {
  if (
    menuContainer.value &&
    menuContainer.value.offsetHeight > scrollContainer.value.offsetHeight
  ) {
    const activeMenuItemDom = menuContainer.value.childNodes[currentIndex.value]
    if (activeMenuItemDom) {
      activeMenuItemDom.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }
}

const focusOut = () => {
  if (initialFocusedElement.value && !props.focusEventBrodcast) {
    initialFocusedElement.value.focus()
    initialFocusedElement.value = null // Clear to prevent double focus
  }
}

let isHiding = false
const handleHide = (skipBroadcast = false) => {
  if (isHiding) return
  isHiding = true

  emit('hide')
  focusOut()
  unbindEvents()

  // remove from popup manager
  const refKey = `dropdown-${guid}`
  if (popupContext && Array.isArray(popupContext.popupManagerData)) {
    const index = popupContext.popupManagerData.findIndex(
      (item) => Object.keys(item || {})[0] === refKey
    )
    if (index !== -1) {
      popupContext.popupManagerData.splice(index, 1)
    }
  }

  isDropdownOpen.value = false

  if (props.focusEventBrodcast && attrs.id && !skipBroadcast) {
    // Emit single dropdown close event
    emitter.emit('app:single:dropdown:close', attrs.id)
  }

  isHiding = false
}

const handleShow = (skipBroadcast = false) => {
  initialFocusedElement.value = document.activeElement
  if (props.disabled) {
    return
  }
  resetCurrentIndex()
  bindEvents()

  // register in popup manager
  const keyExists = () => {
    const popupManagerData = popupContext?.popupManagerData || []
    return popupManagerData.some((item) => Object.hasOwn(item, `dropdown-${guid}`))
  }
  setTimeout(() => {
    if (
      searchBarContext &&
      popupContext &&
      Array.isArray(popupContext.popupManagerData) &&
      !keyExists()
    ) {
      const dynamicKey = `dropdown-${guid}`

      const callableObject = function () {
        handleHide()
      }
      popupContext.popupManagerData.push({ [dynamicKey]: callableObject })
    }
  }, 200)

  emit('show')
  isDropdownOpen.value = true
  if (props.focusEventBrodcast && attrs.id && !skipBroadcast) {
    emitter.emit('app:single:dropdown:open', attrs.id)
  }
  // Focus logic is handled by the isDropdownOpen watcher
}

const toggleDropdown = () => {
  if (isDropdownOpen.value) {
    handleHide()
  } else {
    handleShow()
  }
}

const upHandler = (e) => {
  e.stopImmediatePropagation()
  e.preventDefault()
  e.stopPropagation()
  requestAnimationFrame(() => {
    const newIndex =
      (currentIndex.value + optionsToDisplay.value.length - 1) % optionsToDisplay.value.length
    currentIndex.value = newIndex
    emit('active-item-index-change', currentIndex.value)
    scrollActiveItemToView()
  })
}

const downHandler = (e) => {
  e.stopImmediatePropagation()
  e.preventDefault()
  e.stopPropagation()
  requestAnimationFrame(() => {
    const newIndex = (currentIndex.value + 1) % optionsToDisplay.value.length
    currentIndex.value = newIndex
    emit('active-item-index-change', currentIndex.value)
    scrollActiveItemToView()
  })
  return true
}

const enterHandler = (e) => {
  e.stopImmediatePropagation()
  e.stopPropagation()
  e.preventDefault()
  if (optionsToDisplay.value.length) {
    if (
      optionsToDisplay.value[currentIndex.value] &&
      optionsToDisplay.value[currentIndex.value].disabled
    ) {
      return
    }
    // here the item is selected
    requestAnimationFrame(() => {
      selectItem(optionsToDisplay.value[currentIndex.value])
    })
  }
}

const popupContainer = (triggerNode) => {
  const node = triggerNode || dropdownRef.value?.$el
  if (attrs['get-popup-container']) {
    return attrs['get-popup-container'](node)
  }
  // A bounded shell (modal body) cannot let the popup escape its nearest .ps.
  if (providedPopupContainer) return providedPopupContainer(node)
  return node?.parentElement?.closest('.ps') || document.body
}

const dummyChange = () => {
  emit('update:modelValue', '')
}

const searchItems = throttle((emitSelectedEvent = false) => {
  const isQueryAvailable = searchQuery.value
    ? (searchQuery.value || '').length >= props.searchTermMinLength
    : true
  if (props.searchFn && isQueryAvailable) {
    loadingOptions.value = true
    let selectedItems = []
    if (selectedItem.value) {
      if (props.multiple) {
        selectedItems = selectedItem.value.filter(Boolean)
      } else {
        selectedItems = [selectedItem.value]
      }
    }
    props
      .searchFn(searchQuery.value, selectedItems)
      .then((data) => {
        let additionalOptions = []
        if (attrs['additional-options']) {
          additionalOptions = attrs['additional-options'] || []
        }
        if (data) {
          searchedOptions.value = additionalOptions.concat(
            props.transformOptionsFn ? props.transformOptionsFn(data) : data
          )
        }
        if (emitSelectedEvent === true) {
          handleEmitSelectedEvent(props.modelValue)
        }
      })
      .finally(() => (loadingOptions.value = false))
  }
}, 750)

const handleEmitSelectedEvent = (value) => {
  if (props.multiple) {
    emit(
      'selected',
      value.map((id) =>
        innerOptions.value.find((o) => o.key === id || o.id === id || o.value === id)
      )
    )
  } else {
    emit(
      'selected',
      innerOptions.value.find((o) => o.key === value || o.id === value || o.value === value)
    )
  }
}

// for form validation dummy change event call through refs
const handleChange = (value) => {
  handleEmitSelectedEvent(value)
  if (props.multiple) {
    emit('update:modelValue', value)
    emit('blur')
  } else {
    const finalValue = value || (value === 0 || value === '' ? value : props.unassignedValue)
    emit('update:modelValue', finalValue)
    emit('blur')
    searchQuery.value = ''
  }
}

const selectAll = () => {
  if (isAllSelected.value) {
    handleChange([])
  } else {
    const allKeys = optionsToDisplay.value.map((o) => getDropdownItemValueFn(o))
    handleChange(allKeys)
  }
}

const selectItem = (item) => {
  const value = props.multiple ? props.modelValue || [] : props.modelValue
  const itemKey = getDropdownItemValueFn(item)

  if (Array.isArray(value)) {
    if (value.indexOf(itemKey) === -1) {
      const newValue = [...value, itemKey]
      handleChange(newValue)
    } else {
      const newValue = value.filter((i) => i !== itemKey)
      handleChange(newValue)
    }
  } else {
    const newValue = itemKey
    handleChange(newValue)
    hide()
  }
}

const show = () => {
  handleShow()
}

const hide = () => {
  handleHide()
}

const handleVisibilityChange = (visible) => {
  if (visible && !isDropdownOpen.value) {
    handleShow()
  } else if (!visible && isDropdownOpen.value) {
    handleHide()
  }
}

const hasResolvableValue = (val) => {
  if (val === null || val === undefined || val === '') return false
  if (Array.isArray(val)) return val.length > 0
  return true
}

// Watchers
watch(
  () => props.modelValue,
  (newValue, prevValue) => {
    if (newValue !== prevValue && hasResolvableValue(newValue)) {
      searchItems()
    }
  }
)

watch(
  () => props.options,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      window.dispatchEvent(new Event('resize'))
    }
  }
)

watch(searchQuery, (newValue) => {
  emit('search-term', newValue)
  // Reset the scroll position to the top whenever the search query changes.
  nextTick(() => {
    if (typeof scrollView.value?.scrollToTop === 'function') {
      scrollView.value.scrollToTop()
    }
    const scrollEl = dynamicScroller.value?.$el
    if (scrollEl) {
      scrollEl.scrollTop = 0
    }
  })
  // Trigger search when query changes and searchFn is provided
  if (props.searchFn) {
    searchItems()
  }
})

// Watch for dropdown open state to auto-focus search box and bind keyboard events
watch(isDropdownOpen, (isOpen, wasOpen) => {
  if (isOpen && !wasOpen) {
    // Dropdown just opened - capture initial focus and bind keyboard events (fallback if @show didn't fire)
    if (!initialFocusedElement.value) {
      initialFocusedElement.value = document.activeElement
    }
    if (!props.avoidKeyboardNavigation) {
      resetCurrentIndex()
      bindEvents()
    }
    // Auto-focus search box when dropdown opens
    if (props.searchable || props.searchFn) {
      nextTick(() => {
        setTimeout(() => {
          if (searchBox.value && typeof searchBox.value.focus === 'function') {
            try {
              searchBox.value.focus()
            } catch (e) {
              console.warn('Failed to focus search box:', e)
            }
          }
        }, 200)
      })
    }
  } else if (!isOpen && wasOpen) {
    // Dropdown just closed - restore focus and unbind keyboard events (fallback if @hide didn't fire)
    focusOut()
    if (!props.avoidKeyboardNavigation) {
      unbindEvents()
    }
  }
})

// Lifecycle
onMounted(() => {
  if (props.immediateSearch) {
    searchItems()
  }
  if (hasResolvableValue(props.modelValue)) {
    searchItems(true)
  }
  if (props.validateArchivedValue && !props.multiple && !props.immediateSearch) {
    // Archived-value auto-correction watcher.
    //
    // Purpose
    //   When a record loads with a stored value that points to a deleted
    //   (archived) option, auto-select the default so the user isn't shown
    //   a broken state.
    //
    // Watch source: modelValue ONLY
    //   Matches Vue 2's watcher on `value`. Do NOT add `hiddenOptionsKeys`
    //   or `visibleOptionsKeys` to the watch source — form rules mutate
    //   those props, and this watcher emits `blur` which triggers
    //   field-blur → executeFormRules → rules mutate the props again →
    //   infinite loop. Vue 2 never hit this loop because batched reactivity
    //   absorbed it; Vue 3's synchronous effect flushing does not.
    //
    // Archived-vs-hidden check: RAW options, not `innerOptions`
    //   `innerOptions` is pre-filtered by form-rule keys, so a value hidden
    //   by a rule looks identical to an archived value (both missing).
    //   Checking the raw list (`searchedOptions` → `attrs.options` →
    //   `props.options`) tells the two cases apart:
    //     • missing from raw  → truly archived → auto-correct to default
    //     • present in raw    → hidden by a rule → preserve the value.
    //   Form rules filter display only; explicit value corrections go
    //   through the separate `set_value` / `clear_value` path in
    //   `useFormField.js`, not through this watcher.
    watch(
      () => props.modelValue,
      (newValue) => {
        if (!newValue) return

        const rawOptions = searchedOptions.value || attrs.options || props.options || []
        const foundInRaw = rawOptions.find((o) => getDropdownItemValueFn(o) === newValue)
        const isTrulyArchived = !foundInRaw || (foundInRaw && foundInRaw.archived === true)

        if (isTrulyArchived) {
          nextTick(() => {
            let defaultValue = innerOptions.value.find((v) => v.default)
            if (!defaultValue) {
              defaultValue = { key: props.unassignedValue }
            }
            if (defaultValue) {
              emit('update:modelValue', defaultValue.key)
              emit('blur')
            }
          })
        }
      },
      { immediate: true }
    )
  }
  if (props.focusEventBrodcast) {
    const openPopover = (id) => {
      if (id === attrs.id) {
        handleShow()
      } else {
        handleHide()
      }
    }
    const closePopover = (id) => {
      if (id === attrs.id) {
        handleHide()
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

onUnmounted(() => {
  unbindEvents()
})

// Expose methods for compatibility with Vue 2
defineExpose({
  show: handleShow,
  hide: handleHide,
  dummyChange: () => emit('change', ''),
  forceSync: () => {
    // Force sync for compatibility
  },
})
</script>

<style scoped>
.scroll-dropdown-menu-item a {
  color: inherit;
}

.dropdown-with-colors .dropdown-item {
  display: flex;
  align-items: center;
  cursor: pointer;
}
</style>
