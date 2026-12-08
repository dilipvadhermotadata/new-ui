<template>
  <MDropdown
    ref="dropdownMenu"
    v-bind="attrs"
    :class="dropdownClasses"
    :open="dropdownOpen"
    @openChange="handleDropdownVisibleChange"
  >
    <template #trigger>
      <a :class="triggerClasses">
        {{ t('take_action') }}
        <MIcon name="chevron-down" size="lg" :class="iconClasses" />
      </a>
    </template>
    <template #menu>
      <MMenu
        :selected-keys="selectedKey ? [selectedKey] : undefined"
        :class="menuClasses"
        class="p-2"
      >
        <MMenuItem
          v-for="actionName in actions"
          :key="actionName"
          :class="[menuItemClasses, disabled ? menuItemDisabledClass : '']"
        >
          <slot :hide="hide" :name="actionName" />
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { computed, ref, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'BulkActionMenu',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  actions: { type: Array, required: true },
  selectedKey: { type: String, default: undefined },
  // When true, the trigger appears disabled and the dropdown cannot be opened.
  // This matches the Vue 2 behaviour where \"Take Action\" is not clickable.
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits([])

// Composables
const { t } = useI18n()
const attrs = useAttrs()

// Template refs
const dropdownMenu = ref(null)
const dropdownOpen = ref(false)

// CSS classes for MMenu components
const dropdownClasses = 'relative inline-block'
const triggerClasses = computed(() =>
  [
    'flex items-center mr-1 transition-colors duration-200',
    props.disabled
      ? 'cursor-not-allowed text-neutral-regular opacity-60 pointer-events-none'
      : 'cursor-pointer text-blue-600 hover:text-blue-800',
  ].join(' ')
)
const iconClasses = 'mx-1 transition-transform duration-200'
const menuClasses = 'ant-dropdown-menu'
const menuItemClasses = 'ant-dropdown-menu-item'
const menuItemDisabledClass = 'ant-dropdown-menu-item-disabled'
const menuItemSelectedClass = 'ant-dropdown-menu-item-selected'

// Methods
const hide = () => {
  dropdownOpen.value = false
}

const handleDropdownVisibleChange = (visible) => {
  // When disabled we do not allow the dropdown to open/close via user interaction.
  if (props.disabled) {
    dropdownOpen.value = false
    return
  }
  dropdownOpen.value = visible
}

// Expose methods for external access
defineExpose({
  hide,
})
</script>
