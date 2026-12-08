<template>
  <MDatePicker
    id="date-picker"
    ref="datePickerRef"
    :append-to-body="appendToBody"
    :get-popup-container="getPopupContainer"
    :model-value="convertedValue"
    :show-time="showTime"
    :min-date="convertedMinValue"
    :max-date="convertedMaxValue"
    :disabled-time="disabledTime"
    :default-picker-value="todayWithTimezone"
    :placeholder="placeholder || t('select')"
    v-bind="attrs"
    :date-format="dateFormat"
    :title-format="user?.dateFormat || organization?.dateFormat || 'YYYY-MM-DD'"
    :time-format="showTimeFormat"
    :editable="editable"
    v-on="listeners"
    @change="handleDateChange"
    @input-error="handleInputError"
    @input-reset="handleInputReset"
    @show="openedAt = Date.now()"
  />
</template>

<script setup>
import { ref, computed, onMounted, useAttrs, inject } from 'vue'
import Moment from 'moment-timezone'
import { useAuthComputed } from '@/state/auth/helpers'
import { useOrganizationComputed } from '@/state/organization'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoDatePicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  showTime: { type: Boolean, default: true },
  // Typing is on product-wide; a screen opts out with input-read-only.
  inputReadOnly: { type: Boolean, default: false },
  modelValue: { type: [Number, Object, String], default: undefined },
  placeholder: { type: String, default: undefined },
  minDate: { type: [String, Number], default: undefined },
  maxDate: { type: [String, Number], default: undefined },
  disabledTime: { type: Function, default: undefined },
  // Set false inside a popover/dropdown: the calendar then renders within this
  // component's own wrapper instead of <body>, so picking a date is not an
  // outside click that dismisses the parent overlay.
  appendToBody: { type: Boolean, default: true },
  endOfDay: { type: Boolean, default: false },
  focusEventBrodcast: { type: Boolean, default: false },
  // A function attr would be routed to v-on by the attrs/listeners split below, so this
  // has to be a declared prop to reach the picker at all.
  getPopupContainer: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'blur', 'input-error', 'input-reset'])

// Inject form helper
const formHelper = inject('formHelper', null)
// Enclosing FlotoFormItem, when there is one, shows the invalid-input message and blocks submit.
const formItemHelper = inject('formItemHelper', null)

// i18n
const { t } = useI18n()

// Non-prop attributes & listeners
// Vue 2 had separate $attrs (non-functions) and $attrs (functions)
// Vue 3 merges them into useAttrs(), so we split them back
const rawAttrs = useAttrs()
const attrs = computed(() => {
  const result = {}
  for (const key in rawAttrs) {
    if (typeof rawAttrs[key] !== 'function') {
      result[key] = rawAttrs[key]
    }
  }
  return result
})
const listeners = computed(() => {
  const result = {}
  for (const key in rawAttrs) {
    if (typeof rawAttrs[key] === 'function' && key !== 'onChange') {
      result[key] = rawAttrs[key]
    }
  }
  return result
})

// Refs
const datePickerRef = ref(null)

// Store data from Pinia composables
const { user } = useAuthComputed()
const { organization } = useOrganizationComputed()

// Computed properties
const timezone = computed(() => {
  if (user.value?.timezone) {
    return user.value.timezone
  }
  return Moment.tz.guess()
})

// Refreshed on every open, so a form left open doesn't fill in a stale time.
const openedAt = ref(Date.now())
const todayWithTimezone = computed(() =>
  Moment(openedAt.value).tz(timezone.value).tz(Moment.tz.guess(), true)
)

const convertedValue = computed(() => {
  if (props.modelValue) {
    // Convert to user's timezone, then re-express in machine-local timezone keeping the same
    // clock reading, so the picker (which displays in machine-local) shows the user's local time.
    // This is the inverse of the keepLocalTime conversion in handleDateChange.
    return Moment.tz(props.modelValue, timezone.value).tz(Moment.tz.guess(), true)
  }
  return props.modelValue
})

const convertedMinValue = computed(() => {
  if (props.minDate) {
    return Moment.tz(props.minDate, timezone.value).tz(Moment.tz.guess(), true)
  }
  return props.minDate
})

const convertedMaxValue = computed(() => {
  if (props.maxDate) {
    return Moment.tz(props.maxDate, timezone.value).tz(Moment.tz.guess(), true)
  }
  return props.maxDate
})

const timeFormat = computed(() => {
  let tFormat = 'HH:mm:ss' // Default time format
  if (organization.value?.timeFormat) {
    tFormat = organization.value.timeFormat
  }
  if (user.value?.timeFormat) {
    tFormat = user.value.timeFormat
  }
  return tFormat
})

const dateFormat = computed(() => {
  let dFormat = 'YYYY-MM-DD' // Default date format
  if (organization.value?.dateFormat) {
    dFormat = organization.value.dateFormat
  }
  if (user.value?.dateFormat) {
    dFormat = user.value.dateFormat
  }
  if (props.showTime) {
    // The time carries its own AM/PM; a custom date format's "A" ("YYYY=DD=MM A") would show it twice.
    return `${dFormat.replace(/\s*\b[Aa]\b/g, '')} ${timeFormat.value}`
  }
  return dFormat
})

const showTimeFormat = computed(() => {
  if (props.showTime) {
    return {
      use12Hours: (timeFormat.value || '').includes('A'),
      format: timeFormat.value,
    }
  }
  return undefined
})

// Touch devices keep the picker-only flow so tapping the field does not raise the on-screen keyboard.
const isCoarsePointer =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches
    : false
const editable = computed(() => !props.inputReadOnly && !isCoarsePointer)

const invalidInputMessage = computed(() => t('invalid_date_input', { format: dateFormat.value }))

// Methods
const handleInputError = (text) => {
  formItemHelper?.setExternalError(invalidInputMessage.value)
  emit('input-error', text, invalidInputMessage.value)
}

// Typed text was discarded (Escape, calendar pick), so the field shows a committed value again.
const handleInputReset = () => {
  formItemHelper?.clearExternalError()
  emit('input-reset')
}

const handleDateChange = (unix, dateValue, ...args) => {
  formItemHelper?.clearExternalError()
  if (unix != null) {
    // keepLocalTime=true keeps the displayed date/time as-is but in user's timezone,
    // so "May 25 00:00 machine-local" → "May 25 00:00 user-TZ" (not "May 24 19:00")
    const m = Moment(unix).tz(timezone.value, true)

    let normalizedMoment
    if (props.showTime) {
      // Standard: For date-time selection, we reset seconds/ms to 0 for a clean minute timestamp
      normalizedMoment = m.second(0).millisecond(0)
    } else if (props.endOfDay) {
      // Functional Standard: For deadline/expiry dates, set to 23:59:59.999
      normalizedMoment = m.endOf('day')
    } else {
      // Logic Standard: For general dates, set to 00:00:00.000 (Start of Day)
      normalizedMoment = m.startOf('day')
    }

    const timezonedValue = normalizedMoment.valueOf()

    emit('update:modelValue', timezonedValue, normalizedMoment, ...args)
    emit('change', timezonedValue, normalizedMoment, ...args)
    emit('blur')
  } else {
    emit('update:modelValue', 0)
    emit('change', 0)
    emit('blur')
  }
}

// Lifecycle
onMounted(() => {
  if (props.focusEventBrodcast) {
    const openPopover = (id) => {
      if (id === rawAttrs.id) {
        datePickerRef.value?.show()
      } else {
        datePickerRef.value?.hide()
      }
    }
    const closePopover = (id) => {
      if (id === rawAttrs.id) {
        datePickerRef.value?.hide()
      }
    }
  }
})
</script>
