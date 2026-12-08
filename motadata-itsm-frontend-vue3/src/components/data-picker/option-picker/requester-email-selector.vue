<template>
  <MPopover
    ref="dropdownPopoverRef"
    :placement="popoverPlacement"
    v-bind="$attrs"
    :disabled="disabled"
    :open="isDropdownOpen"
    transition-name="slide-up"
    overlay-class-name="picker-overlay reqeuster-email-overlay"
    :overlay-style="{
      opacity: options.length ? 1 : 0,
    }"
    :get-popup-container="getPopupContainer"
    @update:open="handleVisibilityChange"
  >
    <template v-slot:trigger>
      <slot name="trigger" :hide="handleHide" :show="handleShow" :toggle="toggleDropdown">
        <MInput
          ref="inputRef"
          :model-value="searchText"
          :disabled="disabled"
          :auto-focus="autoFocus"
          :placeholder="placeholder"
          @keydown="handleKeyUp"
          @focus="handleInputFocus"
          @blur="handleInputBlur"
          @update:model-value="handleChange"
        />
      </slot>
    </template>
    <template #content>
      <div class="flex flex-col h-full min-h-0">
        <div ref="scrollContainer" class="flex flex-1 min-h-0 flex-col max-w-[324px] overflow-auto">
          <slot name="before-menu"></slot>
          <DynamicScroller
            v-if="isLargDataSet"
            :items="optionsToDisplay"
            :min-item-size="54"
            :key-field="'key'"
            :emit-update="false"
            class="scroller"
          >
            <template v-slot="{ item, index, active }">
              <DynamicScrollerItem
                :item="item"
                :active="active"
                :size-dependencies="[item.text || item.name || item.label]"
                :data-index="index"
                :data-active="active"
                :class="[
                  'scroll-dropdown-menu-item',
                  menuItemClass,
                  {
                    [menuItemSelectedClass]: index === currentIndex || active === index,
                    [menuItemDisabledClass]: item.disabled,
                    'font-bold': Array.isArray(modelValue)
                      ? modelValue.indexOf(item.key) >= 0
                      : modelValue === item.key,
                  },
                ]"
                :style="{
                  color: (
                    Array.isArray(modelValue)
                      ? modelValue.indexOf(item.key) >= 0
                      : modelValue === item.key
                  )
                    ? 'var(--dropdown-selected-text)'
                    : 'var(--dropdown-text)',
                  background: (
                    Array.isArray(modelValue)
                      ? modelValue.indexOf(item.key) >= 0
                      : modelValue === item.key
                  )
                    ? 'var(--dropdown-hover-bg)'
                    : 'transparent',
                }"
              >
                <slot name="menu-item" :item="item" :select-item="selectItem">
                  <div
                    class="dropdown-item flex items-center cursor-pointer"
                    :class="{ 'font-semibold': searchQuery }"
                    @click.stop="selectItem(item)"
                  >
                    <FlotoDot v-if="item.color" :bg="item.color" />
                    <span class="mx-1 truncate block">
                      {{ item.text || item.name || item.label }}
                    </span>
                  </div>
                </slot>
              </DynamicScrollerItem>
            </template>
          </DynamicScroller>
          <FlotoScrollView v-else>
            <MMenu v-if="options.length" ref="menuContainer" :class="menuClass">
              <MMenuItem
                v-for="(item, index) in optionsToDisplay"
                :key="String(item.id || item.value || item.key || index)"
                :class="[
                  'scroll-dropdown-menu-item',
                  menuItemClass,
                  {
                    [menuItemSelectedClass]: index === currentIndex,
                    [menuItemDisabledClass]: item.disabled,
                    'font-bold': Array.isArray(modelValue)
                      ? modelValue.indexOf(item.key) >= 0
                      : modelValue === item.key,
                  },
                ]"
                :style="{
                  color: (
                    Array.isArray(modelValue)
                      ? modelValue.indexOf(item.key) >= 0
                      : modelValue === item.key
                  )
                    ? 'var(--dropdown-selected-text)'
                    : 'inherit',
                  background: (
                    Array.isArray(modelValue)
                      ? modelValue.indexOf(item.key) >= 0
                      : modelValue === item.key
                  )
                    ? 'var(--dropdown-hover-bg)'
                    : 'transparent',
                }"
              >
                <slot name="menu-item" :item="item" :select-item="selectItem">
                  <div class="truncate" @click.stop="selectItem(item)">
                    {{ item.text || item.label || item.name }}
                  </div>
                </slot>
              </MMenuItem>
            </MMenu>
            <FlotoNoData v-if="showNoData && optionsToDisplay.length <= 0" size="small" />
          </FlotoScrollView>
          <slot name="after-menu"></slot>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import FindIndex from 'lodash/findIndex'
import Mousetrap from 'mousetrap'
import Bus from '@/utils/emitter'
import { keyEvents } from '@utils/keyevents'
import { useAuthStore } from '@/state/auth/authStore'
import { useCompanyComputed, useCompanyMethods } from '@/state/company/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'

defineOptions({
  name: 'RequesterEmailSelector',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [String, Number, Array, Object, Boolean],
    default: undefined,
  },
  searchText: {
    type: [String, Number],
    default: undefined,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  multiple: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  avoidKeyboardNavigation: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: false },
  autoFocus: { type: Boolean, default: false },
  options: {
    type: Array,
    default: () => [],
  },
  // Term the server searched to produce `options`. When it equals searchText the
  // options are already server-matched (incl. company name) and must not be re-filtered.
  optionsSearchTerm: { type: [String, Number], default: undefined },
  isLargDataSet: { type: Boolean, default: false },
  searchField: { type: String, required: true },
  searchQuery: { type: String, default: '' },
  getPopupContainer: { type: Function, default: undefined },
})

const emit = defineEmits([
  'update:modelValue',
  'change',
  'select',
  'blur',
  'focus',
  'hide',
  'show',
  'active-item-index-change',
])

const authStore = useAuthStore()

// Template refs
const dropdownPopoverRef = ref(null)
const scrollContainer = ref(null)
const menuContainer = ref(null)
const inputRef = ref(null)

// Data
const menuClass = 'ant-dropdown-menu'
const menuItemClass = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

const initialIndex = props.avoidKeyboardNavigation
  ? undefined
  : FindIndex(props.options, { key: props.modelValue })

const currentIndex = ref(initialIndex === -1 ? 0 : initialIndex)
const isDropdownOpen = ref(false)
// Tracks whether the input has user focus. The auto-open watchers below gate on
// this so the dropdown opens only from real interaction (typing) — not from a
// programmatic search-text/options change on initial load, which would otherwise
// pop the list open by itself.
const isFocused = ref(false)

// Computed
const loggedIn = computed(() => authStore.loggedIn)
const isRtl = computed(() => authStore.isRtl)
const popoverPlacement = computed(() => 'bottomLeft')
const { companiesOptions, isCompaniesLoaded } = useCompanyComputed()
const { initCompany } = useCompanyMethods()
const { enableMsp } = useMspConfigComputed()
const companyNameById = computed(
  () => new Map((companiesOptions.value || []).map((c) => [c.id, (c.name || '').toLowerCase()]))
)
const optionsToDisplay = computed(() => {
  if (!props.searchText || props.searchText.length < 2) {
    return props.options
  }
  // The company store may be unavailable (e.g. Support Portal), so a client-side
  // company-name match can't be relied on for results the server already matched.
  if (
    props.optionsSearchTerm !== undefined &&
    `${props.optionsSearchTerm}` === `${props.searchText}`
  ) {
    return props.options
  }

  const searchTextLower = props.searchText.toLowerCase()
  return props.options.filter((option) => {
    const searchFieldValue = option[props.searchField] || ''
    const emailValue = option.email || ''
    const nameValue = option.name || ''

    // Search in the specified search field, email, and name
    return (
      searchFieldValue.toLowerCase().includes(searchTextLower) ||
      emailValue.toLowerCase().includes(searchTextLower) ||
      nameValue.toLowerCase().includes(searchTextLower) ||
      (option.companyIds || []).some((id) =>
        (companyNameById.value.get(id) || '').includes(searchTextLower)
      )
    )
  })
})

// Methods
const handleChange = (searchText) => {
  emit('change', searchText)
  emit('update:modelValue', searchText)
  if (searchText && searchText.length > 0 && props.options && props.options.length > 0) {
    isDropdownOpen.value = true
  }
}

const handleInputFocus = ($event) => {
  isFocused.value = true
  emit('focus', $event)
}

const handleInputBlur = () => {
  isFocused.value = false
  emit('blur', props.searchText)
}

const bindEvents = () => {
  if (props.avoidKeyboardNavigation) {
    return
  }
  Mousetrap.unbind(['up', 'down', 'enter'])
}

const handleKeyUp = (e) => {
  if (props.avoidKeyboardNavigation) return

  switch (e.key) {
    case keyEvents.ARROW_UP:
      upHandler(e)
      break
    case keyEvents.ARROW_DOWN:
      downHandler(e)
      break
    case keyEvents.ENTER:
      enterHandler(e)
      break
    default:
      Bus.emit('keyup', e) // Forward other keys if needed or rely on bubbling
      break
  }
}

const unbindEvents = () => {
  if (props.avoidKeyboardNavigation) {
    return
  }
  Mousetrap.bind(['up', 'down', 'enter'], (...args) => {
    const command =
      args[0].key === 'ArrowUp' ? 'move_up' : args[0].key === 'ArrowDown' ? 'move_down' : 'enter'
    Bus.emit(command, ...[...args, command])
  })
}

const resetCurrentIndex = () => {
  if (props.avoidKeyboardNavigation) {
    return
  }
  const index = FindIndex(optionsToDisplay.value, { key: props.modelValue })
  currentIndex.value = index === -1 ? 0 : index
  emit('active-item-index-change', currentIndex.value)
}

const scrollActiveItemToView = () => {
  if (
    menuContainer.value &&
    menuContainer.value.$el.offsetHeight > scrollContainer.value.offsetHeight
  ) {
    const activeMenuItemDom = menuContainer.value.$el.childNodes[currentIndex.value]
    if (activeMenuItemDom) {
      activeMenuItemDom.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }
}

const handleVisibilityChange = (open) => {
  if (open) {
    handleShow()
  } else {
    handleHide()
  }
}

const handleHide = ($event) => {
  emit('hide', $event)
  unbindEvents()
  isDropdownOpen.value = false
}

const handleShow = ($event) => {
  if (props.disabled) {
    return
  }
  resetCurrentIndex()
  bindEvents()
  emit('show', $event)
  isDropdownOpen.value = true
  // Ensure input receives focus when dropdown is revealed
  nextTick(() => {
    const inputEl = inputRef.value?.focus
      ? inputRef.value
      : inputRef.value?.$el?.querySelector?.('input, textarea')
    if (inputEl && typeof inputEl.focus === 'function') {
      inputEl.focus()
    }
  })
}

const toggleDropdown = () => {
  if (isDropdownOpen.value) {
    handleHide()
  } else {
    handleShow()
  }
}

const upHandler = (e) => {
  if (!isDropdownOpen.value) {
    handleShow()
    return
  }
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
  if (!isDropdownOpen.value) {
    handleShow()
    return
  }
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
  if (hasOptionsOpen()) {
    e.stopImmediatePropagation()
    e.stopPropagation()
    e.preventDefault()
    selectCurrentItem()
  } else {
    // If dropdown not open or no options, let it bubble to parent (add tag)
  }
}
const selectCurrentItem = () => {
  if (optionsToDisplay.value.length) {
    selectItem(optionsToDisplay.value[currentIndex.value])
  }
}

const selectItem = (item) => {
  emit('select', item)
  emit('blur', item[props.searchField])
  hide()
}

const show = () => {
  handleShow()
}

const hide = () => {
  handleHide()
}

const hasOptionsOpen = () => {
  return isDropdownOpen.value && optionsToDisplay.value.length > 0
}

// Watch for options changes to open dropdown when options are available.
// Gated on isFocused so async search results only auto-open while the user is
// interacting — not when options are populated by a programmatic load search.
watch(
  () => props.options,
  (newOptions) => {
    if (
      isFocused.value &&
      newOptions &&
      newOptions.length > 0 &&
      props.searchText &&
      props.searchText.length > 0
    ) {
      if (!isDropdownOpen.value) {
        handleShow()
      }
    }
  },
  { deep: true, immediate: true }
)

// Not every screen loads the company store; without it company matches returned
// by the server would be filtered out of optionsToDisplay.
let companyLoadRequested = false
watch(
  () => props.searchText,
  (text) => {
    if (companyLoadRequested || isCompaniesLoaded.value || !enableMsp.value) return
    if (!text || text.length < 2) return
    companyLoadRequested = true
    initCompany()
  }
)

// Watch searchText prop changes to open dropdown (only while focused — a
// programmatic search-text set on load must not pop the dropdown open).
watch(
  () => props.searchText,
  (newSearchText) => {
    if (
      isFocused.value &&
      newSearchText &&
      newSearchText.length > 0 &&
      props.options &&
      props.options.length > 0
    ) {
      if (!isDropdownOpen.value) {
        handleShow()
      }
    }
  },
  { immediate: true }
)

// Expose methods for parent component
defineExpose({
  show,
  hide,
})

// Lifecycle
onMounted(() => {
  // Focus on mount if requested
  if (props.autoFocus) {
    nextTick(() => {
      const inputEl = inputRef.value?.focus
        ? inputRef.value
        : inputRef.value?.$el?.querySelector?.('input, textarea')
      if (inputEl && typeof inputEl.focus === 'function') {
        inputEl.focus()
      }
    })
  }
})
</script>
