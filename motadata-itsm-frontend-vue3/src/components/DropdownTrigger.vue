<template>
  <MTag
    v-if="!asInput && !textOnly && !coloredText && !asTag"
    ref="tagTriggerRef"
    role="button"
    :tabindex="disabled ? '-1' : '0'"
    :closable="false"
    class="items-center dropdown-pill-trigger"
    :class="{
      disabled: disabled,
      'cursor-pointer': !disabled,
      'text-ellipsis': true,
    }"
    :style="{ maxWidth: maxWidth, display: 'inline-flex' }"
    :variant="undefined"
    :title="
      selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder
    "
    @click.prevent.stop="!disabled && toggle()"
    @keydown="handleClickTagButton"
  >
    <slot name="prefix-text" :item="selectedItem" />
    <FlotoDot v-if="selectedItem && selectedItem.color" :bg="selectedItem.color" class="mr-1" />
    <span class="text-ellipsis text-neutral">
      {{
        selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder
      }}
    </span>
    <slot name="suffix-text" />
    <MIcon name="chevron-down-custom" class="action-icon" size="sm" />
  </MTag>
  <span
    v-else-if="textOnly"
    class="truncate-text"
    :title="selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : ''"
  >
    {{ selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder }}
  </span>
  <span
    v-else-if="coloredText"
    class="truncate-text"
    :style="{ color: selectedItem?.color }"
    :title="selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : ''"
  >
    {{ selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder }}
  </span>
  <span v-else-if="asTag">
    <MTag
      :closable="false"
      class="cursor-default !inline-flex items-center"
      :style="currentStatusStyle"
    >
      <!-- Same colour the tag paints its text in, so the dot reads as part of
           the label rather than a second signal. -->
      <FlotoDot v-if="showDot && color" :bg="color" :size="6" class="mr-1" />
      {{ selectedItem?.text || selectedItem?.name || selectedItem?.label }}
    </MTag>
  </span>

  <div
    v-else
    :class="{ 'pointer-events-none': disabled }"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @click.prevent.stop="!disabled && $emit('click')"
  >
    <MInput
      ref="inputBox"
      readonly
      :disabled="disabled"
      :size="size"
      :value="
        selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : undefined
      "
      :title="
        selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder
      "
      :placeholder="placeholder"
      class="dropdown-trigger-input"
      :class="[{ 'dropdown-open': isOpen }, inputClasses]"
      :aria-label="ariaLabel || placeholder || 'Select'"
      @focus="handleFocus"
      @keydown="handleKeyDown"
    >
      <template v-if="selectedItem && selectedItem.color" #prefix>
        <FlotoDot :bg="selectedItem.color" class="mr-1" />
      </template>

      <template v-if="selectedItem && isActiveHover && allowClear && !disabled" #suffix>
        <MIcon
          type="fas"
          name="times-circle"
          size="sm"
          class="cursor-pointer"
          @click.stop="$emit('reset', undefined)"
        />
      </template>

      <template v-else #suffix>
        <MIcon
          type="fal"
          name="chevron-down"
          size="sm"
          :class="disabled ? 'text-neutral-light' : 'cursor-pointer text-neutral-light'"
        />
      </template>
    </MInput>
    <slot name="bellow-input" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getTagStyleFromColor } from '@utils/color'
import { keyEvents } from '@utils/keyevents'
import { usePreferenceComputed } from '@/state/preference'

defineOptions({
  name: 'DropdownTrigger',
  inheritAttrs: false,
})

const props = defineProps({
  selectedItem: { type: Object, default: undefined },
  allowClear: { type: Boolean, default: false },
  textOnly: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  toggle: { type: Function, required: true },
  asInput: { type: Boolean, default: false },
  asTag: { type: Boolean, default: false },
  // as-tag only: render a leading status dot inside the tag.
  showDot: { type: Boolean, default: false },
  coloredText: { type: Boolean, default: false },
  size: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  isOpen: { type: Boolean, default: false },
  inputClasses: { type: [String, Object, Array], default: undefined },
  focusEventBrodcast: { type: Boolean, default: false },
  ariaLabel: { type: String, default: undefined },
  maxWidth: { type: String, default: '180px' },
})

const emit = defineEmits(['click', 'reset'])

const { theme } = usePreferenceComputed()

const isActiveHover = ref(false)
const isHovering = ref(false)
const currentStyle = ref({})

const color = computed(() => {
  if (props.selectedItem) {
    return props.selectedItem.color
  }
  return undefined
})

const currentStatusStyle = computed(() => {
  // Use light theme by default for status tag colors
  return getTagStyleFromColor(color.value, theme) || {}
})

const tagTriggerRef = ref(null)
const inputBox = ref(null)

const handleKeyDown = (event) => {
  const inputBoxElement = inputBox.value
  // Check if it's a KeyboardEvent and handle spacebar and backspace
  if (event instanceof KeyboardEvent) {
    // Prevent spacebar behavior if search box is empty
    if (event.key === keyEvents.SPACE) {
      event.preventDefault()
      // Open the dropdown
      if (inputBoxElement) {
        inputBoxElement.$el.click()
      }
    }
  }
}

const handleClickTagButton = (event) => {
  const buttonRef = tagTriggerRef.value
  if (event instanceof KeyboardEvent) {
    if (event.key === keyEvents.SPACE) {
      event.preventDefault()
      if (buttonRef) {
        buttonRef.$el.click()
      }
    }
  }
}

const updateColor = () => {
  setTimeout(() => {
    currentStyle.value = getTagStyleFromColor(color.value, theme) || {}
  }, 0)
}

const handleMouseEnter = () => {
  isHovering.value = true
  if (props.selectedItem) {
    isActiveHover.value = true
  }
}

const handleMouseLeave = () => {
  isActiveHover.value = false
  isHovering.value = false
}

const handleFocus = (e) => {
  if (props.focusEventBrodcast && !isHovering.value) {
    e.preventDefault()
    e.target.click()
  }
}
</script>

<style lang="less" scoped>
.truncate-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
