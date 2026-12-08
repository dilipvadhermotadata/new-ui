<template>
  <DatePicker
    type="time"
    :value="internalValue"
    :clearable="props.allowClear"
    :disabled="props.disabled"
    :placeholder="props.placeholder"
    :format="props.format"
    :default-value="props.defaultValue"
    :open="isOpen"
    :use12h="props.use12Hours"
    :get-popup-container="getContainer"
    :disabled-time="getDisabledTime"
    :input-attr="inputAttr"
    :editable="props.editable"
    :formatter="props.editable ? formatter : undefined"
    :class="{ 'mx-datepicker--invalid': hasInputError }"
    :confirm="false"
    :popup-class="popupId"
    append-to-body
    @update:value="handleChange"
    @open="!isRestoringFocus() && visibleChange(true)"
    @close="visibleChange(false)"
    style="width: 100%"
  >
    <!-- typed entry: we own the text so the library never parses or reverts it.
         v-bind stays first: its keydown (typed entry) runs before onInputKeydown. -->
    <template #input="inputProps">
      <input
        v-bind="props.editable ? typedInputProps(inputProps) : inputProps"
        ref="inputRef"
        role="combobox"
        aria-haspopup="dialog"
        :aria-expanded="String(isOpen)"
        :aria-controls="isOpen ? popupId : undefined"
        :aria-labelledby="labelledBy"
        :aria-invalid="hasInputError || undefined"
        @keydown="onInputKeydown"
      />
    </template>
    <template #icon-calendar>
      <MIcon name="clock" />
    </template>
  </DatePicker>
</template>

<script setup>
import { computed, defineProps, defineEmits, ref, useId } from 'vue'
import DatePicker from 'vue-datepicker-next'
import 'vue-datepicker-next/index.css'
import Moment from 'moment'
import { useVisibility } from '../../composables/toggle'
import { useTypedPickerInput } from '../../composables/typedPickerInput'
import BaseProps from './BaseMixin'
import MIcon from '../Icon'
import { parseTypedTime } from './parse-typed-date'
import { useDatepickerA11y } from './a11y'

defineOptions({ name: 'MTimePicker' })

const props = defineProps({
  ...BaseProps,
  allowClear: { type: Boolean, default: true },
  // Off by default so existing consumers keep the picker-only input.
  editable: { type: Boolean, default: false },
  autoFocus: Boolean,
  value: [String, Number, Object, Date],
  defaultValue: [Object, Date],
  disabled: Boolean,
  format: { type: String, default: 'hh:mm A' },
  use12Hours: { type: Boolean, default: true },
  size: String,
  placeholder: { type: String, default: 'Select...' },
  disabledHours: Function,
  disabledMinutes: Function,
})

const emit = defineEmits([
  'change',
  'update',
  'openChange',
  'visibleChange',
  'show',
  'hide',
  'input-error',
  'input-reset',
])
const { isOpen, visibleChange } = useVisibility(props, emit)
const popupId = `m-timepicker-${useId()}`
const inputRef = ref(null)

const { labelledBy, onInputKeydown, isRestoringFocus } = useDatepickerA11y({
  isOpen,
  popupId,
  inputRef,
  open: () => visibleChange(true),
  close: () => visibleChange(false),
  clear: () => {
    if (!props.allowClear || !internalValue.value) return
    handleChange(null)
    visibleChange(false)
  },
})

const internalValue = computed(() => {
  if (props.value === undefined || props.value === null || props.value === '') {
    return undefined
  }
  if (typeof props.value === 'string') {
    return Moment(props.value, props.format).toDate()
  }
  if (typeof props.value === 'number') {
    return Moment.unix(props.value / 1000).toDate()
  }
  if (Moment.isMoment(props.value)) {
    return props.value.toDate()
  }
  if (props.value instanceof Date) {
    return props.value
  }
  return undefined
})

const inputAttr = computed(() => {
  const attr = {}
  if (props.autoFocus) attr.autofocus = true
  return attr
})

const getContainer = () => {
  if (props.getPopupContainer) return props.getPopupContainer()
  return document.querySelector('.__panel') || document.body
}

const getDisabledTime = (date) => {
  if (!date) return false
  const m = Moment(date)
  if (typeof props.disabledHours === 'function') {
    const hours = props.disabledHours() || []
    if (hours.includes(m.hour())) return true
  }
  if (typeof props.disabledMinutes === 'function') {
    const minutes = props.disabledMinutes(m.hour()) || []
    if (minutes.includes(m.minute())) return true
  }
  return false
}

const handleChange = (newValue) => {
  resetTypedInput()
  if (!newValue) {
    emit('change', undefined, undefined)
    return
  }
  const m = Moment(newValue)
  emit('change', m.format(props.format), m)
}

// ---------- Typed entry ----------
const formatter = {
  stringify: (date, fmt) => (date ? Moment(date).format(fmt) : ''),
  parse: (text) => {
    const parsed = parseTypedTime(text, props.format)
    return parsed ? parsed.toDate() : new Date(NaN)
  },
}

const parseTyped = (text) => {
  const parsed = parseTypedTime(text, props.format)
  if (!parsed) return null
  const value = parsed.toDate()
  return getDisabledTime(value) ? null : value
}

const {
  hasInputError,
  reset: resetTypedInput,
  inputAttrs,
  displayValue,
  onInput: onTypedInput,
  onKeydown: onTypedKeydown,
  onBlur: onTypedBlur,
  onFocus: onTypedFocus,
  onClick: onTypedClick,
  onPaste: onTypedPaste,
} = useTypedPickerInput({
  parse: parseTyped,
  format: () => props.format,
  currentValue: () => internalValue.value,
  onCommit: (value) => {
    const m = Moment(value)
    emit('change', m.format(props.format), m)
    visibleChange(false)
  },
  onClear: () => {
    emit('change', undefined, undefined)
    visibleChange(false)
  },
  onCancel: () => visibleChange(false),
  onInvalid: (text) => emit('input-error', text),
  onReset: () => emit('input-reset'),
})

// One #input slot serves both modes, so the a11y attributes also reach the editable input.
// The library opens the popup on focus; the typed field then shows its mask.
const typedInputProps = (inputProps) => ({
  ...inputAttrs(inputProps),
  value: displayValue(inputProps),
  onFocus: (event) => {
    inputProps.onFocus?.(event)
    onTypedFocus(event)
  },
  onClick: onTypedClick,
  onPaste: onTypedPaste,
  onInput: onTypedInput,
  onKeydown: onTypedKeydown,
  onBlur: onTypedBlur,
})
</script>
