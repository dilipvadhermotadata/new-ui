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
    :style="{ maxWidth: '180px', display: 'inline-flex' }"
    :variant="undefined"
    :title="
      selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder
    "
    @keydown="handleClickTagButton"
  >
    <slot name="prefix-text" :item="selectedItem" />
    <FlotoDot v-if="selectedItem && selectedItem.color" :bg="selectedItem.color" class="mr-1" />
    <span class="text-ellipsis">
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
    :style="{ color: selectedItem.color }"
    :title="selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : ''"
  >
    {{ selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : placeholder }}
  </span>
  <span v-else-if="asTag">
    <MTag :closable="false" class="cursor-default" :style="currentStatusStyle">
      {{ selectedItem.text || selectedItem.name || selectedItem.label }}
    </MTag>
  </span>

  <div
    v-else
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    @click.prevent.stop="$emit('click')"
  >
    <MInput
      ref="inputBox"
      read-only
      :disabled="disabled"
      :size="size"
      :value="
        selectedItem ? selectedItem.text || selectedItem.name || selectedItem.label : undefined
      "
      :placeholder="placeholder"
      class="dropdown-trigger-input"
      :class="[{ 'dropdown-open': isOpen }, inputClasses]"
      :aria-label="ariaLabel || placeholder || t('select')"
      @focus="handleFocus"
      @keydown="handleKeyDown"
    >
      <template v-if="selectedItem && selectedItem.color" #prefix>
        <FlotoDot :bg="selectedItem.color" class="mr-1" />
      </template>
      <template #suffix>
        <MIcon
          v-if="isActiveHover && allowClear && !disabled"
          type="fal"
          name="times"
          size="sm"
          class="cursor-pointer"
          @click.stop="$emit('reset', undefined)"
        />
        <MIcon
          v-else
          type="fal"
          name="chevron-down-custom"
          class="cursor-pointer text-neutral-light"
        />
      </template>
    </MInput>
    <slot name="bellow-input" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor } from '@utils/color'
import { keyEvents } from '@utils/keyevents'

defineOptions({ name: 'DropdownTrigger' })

const props = defineProps({
  selectedItem: { type: Object, default: undefined },
  allowClear: { type: Boolean, default: false },
  textOnly: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  toggle: { type: Function, required: true },
  asInput: { type: Boolean, default: false },
  asTag: { type: Boolean, default: false },
  coloredText: { type: Boolean, default: false },
  size: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  isOpen: { type: Boolean, default: false },
  inputClasses: { type: [String, Object, Array], default: undefined },
  focusEventBrodcast: { type: Boolean, default: false },
  ariaLabel: { type: String, default: undefined },
})

defineEmits(['click', 'reset'])

const { t } = useI18n()
const { theme } = usePreferenceComputed()

const tagTriggerRef = ref(null)
const inputBox = ref(null)
const isActiveHover = ref(false)
const isHovering = ref(false)

const color = computed(() => {
  if (props.selectedItem) {
    return props.selectedItem.color
  }
  return undefined
})

const currentStatusStyle = computed(() => {
  return getTagStyleFromColor(color.value, theme.value) || {}
})

watch(
  () => props.selectedItem,
  () => {
    if (props.selectedItem) {
      updateColor()
    }
  },
  { immediate: true }
)

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (inputBox.value) {
        inputBox.value.$el.click()
      }
    }
  }
}

function handleClickTagButton($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (tagTriggerRef.value) {
        tagTriggerRef.value.$el.click()
      }
    }
  }
}

function updateColor() {
  setTimeout(() => {
    getTagStyleFromColor(props.selectedItem.color, theme.value)
  }, 0)
}

function handleMouseEnter() {
  isHovering.value = true
  if (props.selectedItem) {
    isActiveHover.value = true
  }
}

function handleMouseLeave() {
  isActiveHover.value = false
  isHovering.value = false
}

function handleFocus(e) {
  if (props.focusEventBrodcast && !isHovering.value) {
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
