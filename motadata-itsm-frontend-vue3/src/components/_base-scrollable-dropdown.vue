<template>
  <MPopover
    ref="popoverRef"
    :placement="popoverPlacment"
    :get-popup-container="getPopupContainer"
    v-bind="$attrs"
    :disabled="disabled"
    :trigger="trigger"
    transition-name="slide-up"
    :overlay-class-name="overlayClassName"
    :open="isDropdownOpen"
    @openChange="handleOpenChange"
    @hide="handleHide"
    @show="handleShow"
  >
    <template #trigger>
      <slot name="trigger" :hide="handleHide" :show="handleShow" :toggle="toggleDropdown" />
    </template>
    <template #content>
      <div class="flex flex-col h-100 min-h-0">
        <div ref="scrollContainer" class="flex h-100 min-h-0 flex-col">
          <slot name="before-menu"></slot>
          <FlotoScrollView class="overflow-hidden">
            <slot>
              <MMenu v-if="options.length" ref="menuContainer" :class="menuClass">
                <MMenuItem
                  v-for="(item, index) in optionsToDisplay"
                  :key="String(item.id || item.value || item.key || index)"
                  :class="{
                    'scroll-dropdown-menu-item': true,
                    [menuItemClass]: true,
                    [menuItemSelectedClass]: index === currentIndex,
                    [menuItemDisabledClass]: item.disabled,
                    'value-active-item': Array.isArray(currentValue)
                      ? currentValue.indexOf(item.key) >= 0
                      : currentValue === item.key,
                  }"
                >
                  <slot name="menu-item" :item="item" :select-item="selectItem">
                    <div class="text-ellipsis" @click.stop="selectItem(item)">
                      {{ item.text || item.label || item.name }}
                    </div>
                  </slot>
                </MMenuItem>
              </MMenu>
              <slot v-if="showNoData && optionsToDisplay.length <= 0" name="no-data">
                <FlotoNoData v-if="showNoData && optionsToDisplay.length <= 0" size="small" />
              </slot>
            </slot>
          </FlotoScrollView>
          <slot name="after-menu"></slot>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue'
import FindIndex from 'lodash/findIndex'
import Mousetrap from 'mousetrap'
import Bus from '@utils/emitter'
import { useAuthComputed } from '@state/auth/helpers'
import { generateId } from '@utils/id'

defineOptions({
  name: 'FlotoScrollDropdown',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: { type: [String, Number, Array, Object, Boolean], default: undefined },
  multiple: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  avoidKeyboardNavigation: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: true },
  options: { type: Array, default: () => [] },
  filteredOptions: { type: Array, default: undefined },
  getPopupContainer: { type: Function, default: undefined },
  overlayClassName: { type: String, default: 'picker-overlay' },
  trigger: { type: [String, Array], default: 'click' }, // Configurable trigger behavior
})

// Emits
const emit = defineEmits(['update:model-value', 'hide', 'show', 'active-item-index-change'])

// Injected contexts
const searchBarContext = inject('searchBarContext', { pickerdata: [] })
const popupContext = inject('popupContext', { popupManagerData: () => [] })

// Auth store for RTL detection
const { isRtl } = useAuthComputed()

// Refs
const popoverRef = ref(null)
const scrollContainer = ref(null)
const menuContainer = ref(null)

// Current value from modelValue prop
const currentValue = computed(() => props.modelValue)

// Local state
const guid = generateId()
const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'
const initialIndex = props.avoidKeyboardNavigation
  ? undefined
  : FindIndex(props.options, { key: currentValue.value })
const currentIndex = ref(initialIndex === undefined ? -1 : initialIndex === -1 ? 0 : initialIndex)
const isDropdownOpen = ref(false)
const initialFocusedElement = ref(null)

// Computed
const popoverPlacment = computed(() => (isRtl.value ? 'bottomRight' : 'bottomLeft'))

const optionsToDisplay = computed(() => {
  let list = props.filteredOptions ? props.filteredOptions : props.options
  const value = props.multiple ? currentValue.value || [] : currentValue.value
  if (Array.isArray(value) && value.length) {
    list = list.filter((o) => value.indexOf(o.key || o.id || o.value) === -1)
  }
  return list
})

// Watchers
watch(
  () => props.options,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      window.dispatchEvent(new Event('resize'))
      // Reset scroll to top when options change (e.g., during search/filter)
      // Target the PerfectScrollbar element which has class 'ps'
      if (scrollContainer.value) {
        const psElement = scrollContainer.value.querySelector('.ps')
        if (psElement) {
          psElement.scrollTop = 0
        }
      }
    }
  }
)

// Methods
const bindEvents = () => {
  if (props.avoidKeyboardNavigation) return
  Mousetrap.unbind(['up', 'down', 'enter'])
  document.addEventListener('keyup', keyupHandler)
}

const unbindEvents = () => {
  if (props.avoidKeyboardNavigation) return
  document.removeEventListener('keyup', keyupHandler)
  Mousetrap.bind(['up', 'down', 'enter'], (...args) => {
    const command =
      args[0].key === 'ArrowUp' ? 'move_up' : args[0].key === 'ArrowDown' ? 'move_down' : 'enter'
    Bus.emit(command, ...[...args, command])
  })
}

const keyupHandler = (e) => {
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

const resetCurrentIndex = () => {
  if (props.avoidKeyboardNavigation) return
  const idx = FindIndex(optionsToDisplay.value, { key: currentValue.value })
  currentIndex.value = idx === -1 ? 0 : idx
  emit('active-item-index-change', currentIndex.value)
}

const scrollActiveItemToView = () => {
  const menuEl = menuContainer.value
  const scrollEl = scrollContainer.value
  if (!menuEl || !scrollEl) return
  if (menuEl && menuEl.offsetHeight > scrollEl.offsetHeight) {
    const activeMenuItemDom = menuEl.childNodes[currentIndex.value]
    if (activeMenuItemDom) {
      activeMenuItemDom.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }
}

const focusOut = () => {
  const elementToFocus = initialFocusedElement.value
  if (elementToFocus) {
    // Postpone focus to ensure it happens after popover close logic/DOM updates
    requestAnimationFrame(() => {
      elementToFocus.focus()
    })
    initialFocusedElement.value = null
  }
}

const handleOpenChange = (open) => {
  isDropdownOpen.value = open
  if (!open) {
    handleHide()
  } else {
    // Dropdown opened
    initialFocusedElement.value = document.activeElement
    if (!props.avoidKeyboardNavigation) {
      resetCurrentIndex()
      bindEvents()
    }
    emit('show')
  }
}

const handleHide = ($event) => {
  emit('hide', $event)
  focusOut()
  unbindEvents()
  isDropdownOpen.value = false
  const dropdownRefKey = `scrollable-dropdown-${guid}`
  const mgr = popupContext && popupContext.popupManagerData
  if (mgr && Array.isArray(mgr) && mgr.length) {
    const index = mgr.findIndex((item) => Object.keys(item)[0] === dropdownRefKey)
    if (index !== -1) {
      mgr.splice(index, 1)
    }
  }
}

const handleShow = ($event) => {
  initialFocusedElement.value = document.activeElement
  if (props.disabled) return
  resetCurrentIndex()
  bindEvents()
  isDropdownOpen.value = true
  const keyExists = () => {
    const popupManagerData = popupContext?.popupManagerData || []
    return popupManagerData.some((item) =>
      Object.prototype.hasOwnProperty.call(item, `scrollable-dropdown-${guid}`)
    )
  }
  if (searchBarContext && popupContext?.popupManagerData && !keyExists()) {
    popupContext.popupManagerData.push({
      [`scrollable-dropdown-${guid}`]: handleHide,
    })
  }
  emit('show', $event)
}

const toggleDropdown = () => {
  if (isDropdownOpen.value) {
    isDropdownOpen.value = false
  } else {
    isDropdownOpen.value = true
  }
}

const upHandler = (e) => {
  e.stopImmediatePropagation()
  e.preventDefault()
  e.stopPropagation()
  requestAnimationFrame(() => {
    currentIndex.value =
      (currentIndex.value + optionsToDisplay.value.length - 1) % optionsToDisplay.value.length
    emit('active-item-index-change', currentIndex.value)
    scrollActiveItemToView()
  })
}

const downHandler = (e) => {
  e.stopImmediatePropagation()
  e.preventDefault()
  e.stopPropagation()
  requestAnimationFrame(() => {
    currentIndex.value = (currentIndex.value + 1) % optionsToDisplay.value.length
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
    requestAnimationFrame(() => {
      selectItem(optionsToDisplay.value[currentIndex.value])
    })
  }
}

const selectItem = (item) => {
  const value = props.multiple ? currentValue.value || [] : currentValue.value
  if (Array.isArray(value)) {
    const newValue =
      value.indexOf(item.key) === -1
        ? [...value, item.value || item.id || item.key]
        : value.filter((i) => i !== (item.value || item.id || item.key))

    emit('update:model-value', newValue)
  } else {
    // Single selection: emit item.key
    const selectedValue = item.key
    emit('update:model-value', selectedValue)
    handleHide()
  }
}

const show = () => handleShow()
const hide = () => handleHide()

// Expose methods
defineExpose({
  show,
  hide,
  toggle: toggleDropdown,
})

// Lifecycle
onMounted(() => {
  if (!props.avoidKeyboardNavigation) {
    // Unbind when component is destroyed
    onBeforeUnmount(() => {
      unbindEvents()
    })
  }
})

onBeforeUnmount(() => {
  // Cleanup
  unbindEvents()
})
</script>

<style lang="less" scoped>
.scroll-dropdown-menu-item {
  color: var(--dropdown-text);
  &.value-active-item {
    font-weight: bold;
    color: var(--dropdown-selected-text);
    background: var(--dropdown-hover-bg);
  }
}
</style>

<style lang="less">
.scroll-dropdown-menu-item {
  a {
    color: inherit;
  }
}
</style>
