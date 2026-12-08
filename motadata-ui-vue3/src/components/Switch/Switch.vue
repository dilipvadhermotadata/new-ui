<template>
  <a-switch
    :checked="isChecked"
    :autoFocus="props.autoFocus"
    :disabled="props.disabled"
    :loading="props.loading"
    :size="props.size"
    :class="{
      'switch-indeterminate': props.indeterminate,
      'switch-preview-on': props.indeterminate && previewValue === true,
      'switch-preview-off': props.indeterminate && previewValue === false,
    }"
    @change="handleChange"
    v-on="previewListeners"
    v-bind="$attrs"
  >
    <!-- Ant Design Vue v4 slot names -->
    <template #checkedChildren v-if="$slots.checked">
      <slot name="checked" />
    </template>
    <template #unCheckedChildren v-if="$slots.unchecked">
      <slot name="unchecked" />
    </template>
  </a-switch>
</template>

<script setup>
import { Switch as ASwitch } from 'ant-design-vue'
import { computed, ref, watch } from 'vue'

defineOptions({
  name: 'MSwitch',
})

const emit = defineEmits(['change', 'update:checked', 'update:modelValue'])

const props = defineProps({
  autoFocus: {
    type: Boolean,
    default: false,
  },
  // v-model support (Vue 3 default)
  modelValue: {
    type: Boolean,
    default: undefined,
  },
  checked: {
    type: Boolean,
    default: false,
  },
  // Third "no value" state (e.g. bulk edit, where untouched means "leave as is"). A click on
  // the left half emits false, the right half true. The parent owns it: clear it on change.
  indeterminate: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  size: {
    type: String,
    default: 'default',
  },
})

// Prefer modelValue when provided; fallback to checked for compatibility.
const isChecked = computed(() => {
  if (props.indeterminate) {
    return false
  }
  return typeof props.modelValue === 'boolean' ? props.modelValue : props.checked
})

// The value a click at the pointer would set: left half off, right half on (mirrored in RTL).
const valueAtPointer = (event) => {
  const { left, width } = event.currentTarget.getBoundingClientRect()
  const onLeftHalf = event.clientX < left + width / 2
  const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl'
  return onLeftHalf === isRtl
}

const previewValue = ref(null)
// The hover listeners detach once a value is set, so the pointer never "leaves" and the last
// preview would reappear on Reset. Start every indeterminate phase without one.
watch(
  () => props.indeterminate,
  () => {
    previewValue.value = null
  },
)
const previewListeners = computed(() =>
  props.indeterminate
    ? {
        mousemove: (event) => {
          previewValue.value = valueAtPointer(event)
        },
        mouseleave: () => {
          previewValue.value = null
        },
      }
    : {},
)

// Ant always proposes "on" from indeterminate, so a pointer click picks the side itself.
// Keyboard input (arrow keys, or Enter/Space which fire a click with detail 0) keeps ant's value.
const resolveValue = (value, event) => {
  if (!props.indeterminate || !(event instanceof MouseEvent) || event.detail === 0) {
    return value
  }
  return valueAtPointer(event)
}

const handleChange = (antValue, event) => {
  const value = resolveValue(antValue, event)
  emit('change', value)
  emit('update:checked', value)
  emit('update:modelValue', value)
}
</script>
