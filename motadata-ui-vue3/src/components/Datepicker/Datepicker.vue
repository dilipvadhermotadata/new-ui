<template>
  <DatePicker
    ref="datePickerRef"
    :value="internalValue"
    :clearable="props.allowClear"
    :get-popup-container="getContainer"
    :disabled="props.disabled"
    :placeholder="props.placeholder"
    :format="currentFormat"
    :disabled-date="getDisabledDate"
    :disabled-time="getDisabledTime"
    :editable="props.editable"
    :formatter="props.editable ? formatter : undefined"
    :class="{ 'mx-datepicker--invalid': hasInputError }"
    :show-time-panel="showTimePanel"
    :show-minute="true"
    :show-hour="true"
    type="datetime"
    :default-value="props.defaultValue ?? now()"
    :open="isOpen"
    :use12h="is12HourFormat"
    :confirm="false"
    :title-format="props.titleFormat"
    :time-title-format="props.titleFormat"
    @calendar-change="handleCalendarChange"
    @update:value="onValueUpdate"
    @open="handleOpenChange(true)"
    @close="handleOpenChange(false)"
    style="width: 100%"
    v-bind="attrs"
    :popup-class="popupClass"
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

    <!-- custom icon -->
    <template #icon-calendar>
      <MIcon :name="calendarIcon" />
    </template>

    <!-- date cell render -->
    <template v-if="$slots.dateRender" #cell="{ date, today }">
      <slot name="dateRender" :current="date" :today="today" />
    </template>

    <template #footer>
      <div class="flex items-center justify-between">
        <button type="button" class="mx-btn mx-btn-now" :disabled="isNowDisabled" @click="handleNowClick">
          Now
        </button>
        <div>
          <button
            v-if="props.showTime"
            type="button"
            class="mx-btn mx-btn-select"
            @click="toggleTimePanel"
          >
            {{ showTimePanel ? "Select Date" : "Select Time" }}
          </button>
          <button
            type="button"
            class="mx-btn mx-btn-primary"
            :disabled="isOkDisabled"
            @click.stop="handleOkClick"
          >
            OK
          </button>
        </div>
      </div>
    </template>
  </DatePicker>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  defineProps,
  defineEmits,
  useAttrs,
  nextTick,
  onMounted,
  onUnmounted,
  useId,
} from "vue";
import DatePicker from "vue-datepicker-next";
import "vue-datepicker-next/index.css";
import moment from "moment";
import { throttle } from "lodash-es";
import { useVisibility } from "../../composables/toggle";
import { withOverlayClass } from "../../composables/overlayClass";
import { useTypedPickerInput } from "../../composables/typedPickerInput";
import BaseProps from "./BaseMixin";
import MIcon from "../Icon";
import { parseTypedDate } from "./parse-typed-date";
import { useDatepickerA11y } from "./a11y";

defineOptions({ name: "MDatePicker", inheritAttrs: false });
const attrs = useAttrs();
const popupId = `m-datepicker-${useId()}`;

// vue-datepicker-next appends its panel to <body>; tag it with the stable
// overlay marker so host-app code can find it without depending on the
// library's internal `.mx-datepicker-*` classes.
const popupClass = computed(() =>
  withOverlayClass(
    [attrs.popupClass || attrs["popup-class"], popupId].filter(Boolean).join(" ")
  )
);

// ---------- Props ----------
const props = defineProps({
  ...BaseProps,
  modelValue: [String, Number, Object],
  defaultValue: [String, Number, Object],
  defaultPickerValue: [String, Number, Object],
  disabledTime: Function,
  format: String,
  showTime: {
    type: [Boolean, Object],
    default: () => ({ use12Hours: false, format: "HH:mm" }),
  },
  placeholder: { type: String, default: "Select..." },
  minDate: [String, Number, Object],
  maxDate: [String, Number, Object],
  getPopupContainer: Function,
  dateFormat: String,
  // Date-only format for the day tooltips, time-panel header and screen-reader labels.
  titleFormat: { type: String, default: "YYYY-MM-DD" },
  timeFormat: [Object, String],
  allowClear: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  // Off by default so existing consumers keep the picker-only input.
  editable: { type: Boolean, default: false },
});

// ---------- Emits ----------
const emit = defineEmits([
  "update:modelValue",
  "change",
  "handleCalendarChange",
  "visibleChange",
  "show",
  "hide",
  "input-error",
  "input-reset",
]);

const { isOpen, visibleChange } = useVisibility(props, emit);
const internalValue = ref(getInstanceFromString(props.modelValue));
const datePickerRef = ref(null);
const showTimePanel = ref(false);
const allowClose = ref(false);
const inputRef = ref(null);

const { labelledBy, onInputKeydown, isRestoringFocus } = useDatepickerA11y({
  isOpen,
  popupId,
  inputRef,
  titleFormat: () => props.titleFormat,
  open: () => handleOpenChange(true),
  close: () => handleOpenChange(false),
  clear: () => {
    if (!props.allowClear || !internalValue.value) return;
    internalValue.value = undefined;
    handleOkClick();
  },
});

const calendarIcon = computed(() =>
  props.showTime ? "clock" : "calendar-alt",
);

// Disable OK button if no date is selected
const isOkDisabled = computed(() => {
  return !internalValue.value;
});

// Disable Now button if current date is disabled
const isNowDisabled = computed(() => {
  return props.disabled || getDisabledDate(now());
});

// ✅ Detect 12h or 24h mode
const is12HourFormat = computed(() => {
  if (typeof props.timeFormat === "string") {
    return /(A|a)/.test(props.timeFormat); // contains AM/PM
  }
  if (
    typeof props.timeFormat === "object" &&
    "use12Hours" in props.timeFormat
  ) {
    return !!props.timeFormat.use12Hours;
  }
  if (typeof props.showTime === "object" && "use12Hours" in props.showTime) {
    return !!props.showTime.use12Hours;
  }
  return false;
});

// ✅ Current format string
const currentFormat = computed(() => {
  if (props.dateFormat) {
    return props.dateFormat;
  }
  return props.format || (props.showTime ? "DD/MM/YYYY hh:mm A" : "DD/MM/YYYY");
});

// Date and time halves of currentFormat; the time half starts at the first hour token.
const formatParts = computed(() => {
  const full = currentFormat.value;
  if (!props.showTime) return { date: full, time: null };
  const match = full.match(/^(.*?)\s+([hHkK].*)$/);
  return match ? { date: match[1], time: match[2] } : { date: full, time: null };
});

const formatter = {
  stringify: (date, fmt) => (date ? moment(date).format(fmt) : ""),
  parse: (text) => {
    const { date, time } = formatParts.value;
    const parsed = parseTypedDate(text, date, time);
    return parsed ? parsed.moment.toDate() : new Date(NaN);
  },
};

watch(
  () => props.modelValue,
  (newValue) => {
    internalValue.value = getInstanceFromString(newValue);
    resetTypedInput();
  },
);

// ---------- Helpers ----------
function getInstanceFromString(date) {
  if (!date) return undefined;
  if (moment.isMoment(date)) return date.toDate();
  if (typeof date === "number") return moment(date).toDate();
  return moment(date).toDate();
}

// The library only knows the computer's clock; the caller's defaultPickerValue is "now" in the
// user's timezone (FlotoDatePicker), so a date-time pick and the Now button use the user's time.
function now() {
  return getInstanceFromString(props.defaultPickerValue) || new Date();
}

const getContainer = () => {
  return props.getPopupContainer
    ? props.getPopupContainer()
    : document.querySelector(".__panel") || document.body;
};

const getDisabledDate = (date) => {
  if (props.minDate || props.maxDate) {
    const onlyDateCurrent = moment(date).startOf("day");
    const min = props.minDate
      ? moment(props.minDate).startOf("day")
      : undefined;
    const max = props.maxDate
      ? moment(props.maxDate).startOf("day")
      : undefined;
    if (min && max) {
      return !(
        onlyDateCurrent.isSameOrAfter(min) &&
        onlyDateCurrent.isSameOrBefore(max)
      );
    }
    if (min) return !onlyDateCurrent.isSameOrAfter(min);
    if (max) return !onlyDateCurrent.isSameOrBefore(max);
  }
  return false;
};

const getDisabledTime = (date) => {
  if (props.disabledTime) {
    return props.disabledTime(date);
  }

  return undefined;
};

const handleCalendarChange = (...args) => {
  emit("handleCalendarChange", ...args);
};

const isMidnight = (date) => {
  const m = moment(date);
  return m.hours() === 0 && m.minutes() === 0 && m.seconds() === 0;
};

// Calendar picks and date-only typed text carry no time: keep the time already chosen, or the
// current time on a first selection.
const withCarriedTime = (date) => {
  const previous = internalValue.value ? moment(internalValue.value) : moment();
  return moment(date)
    .hours(previous.hours())
    .minutes(previous.minutes())
    .seconds(previous.seconds())
    .toDate();
};

const onValueUpdate = (newValue) => {
  resetTypedInput();
  if (newValue && props.showTime && !showTimePanel.value && isMidnight(newValue)) {
    newValue = withCarriedTime(newValue);
  }
  internalValue.value = newValue;

  if (!newValue) {
    handleOkClick();
  }
};

const handleOkClick = () => {
  resetTypedInput();
  if (internalValue.value) {
    const dateToEmit = moment(internalValue.value);
    if (!props.showTime) {
      dateToEmit.startOf("day");
    }
    emit("update:modelValue", +dateToEmit);
    emit("change", +dateToEmit, dateToEmit.toDate());
  } else {
    emit("update:modelValue", undefined);
    emit("change", undefined, undefined);
  }
  allowClose.value = true;
  visibleChange(false);
};

const handleOpenChange = (status) => {
  if (status && isRestoringFocus()) return;
  if (status) {
    // Opening - reset flags
    allowClose.value = false;
    // Potentially reset time panel to date panel on every open
    showTimePanel.value = false;
  } else if (!allowClose.value) {
    // Closing without confirming - revert internal state
    nextTick(() => {
      internalValue.value = getInstanceFromString(props.modelValue);
      showTimePanel.value = false;
    });
  }
  visibleChange(status);
};

const handleNowClick = () => {
  internalValue.value = now();
  handleOkClick();
};

const toggleTimePanel = () => {
  showTimePanel.value = !showTimePanel.value;
};

// ---------- Typed entry ----------
const parseTyped = (text) => {
  const { date, time } = formatParts.value;
  const parsed = parseTypedDate(text, date, time);
  if (!parsed) return null;
  let value = parsed.moment.toDate();
  if (parsed.dateOnly && props.showTime) value = withCarriedTime(value);
  if (getDisabledDate(value) || getDisabledTime(value)) return null;
  return value;
};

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
  format: () => currentFormat.value,
  currentValue: () => internalValue.value,
  onCommit: (value) => {
    internalValue.value = value;
    handleOkClick();
  },
  onClear: () => {
    internalValue.value = undefined;
    handleOkClick();
  },
  onCancel: () => handleOpenChange(false),
  onInvalid: (text) => emit("input-error", text),
  onReset: () => emit("input-reset"),
});

// One #input slot serves both modes, so the a11y attributes also reach the editable input.
// The library opens the popup on focus; the typed field then shows its mask.
const typedInputProps = (inputProps) => ({
  ...inputAttrs(inputProps),
  value: displayValue(inputProps),
  onFocus: (event) => {
    inputProps.onFocus?.(event);
    onTypedFocus(event);
  },
  onClick: onTypedClick,
  onPaste: onTypedPaste,
  onInput: onTypedInput,
  onKeydown: onTypedKeydown,
  onBlur: onTypedBlur,
});

// Close datepicker on scroll to avoid misalignment when appended to body
const handleGlobalScroll = throttle((e) => {
  if (isOpen.value && datePickerRef.value) {
    const popup = document.querySelector(".mx-datepicker-popup");
    if (!popup || popup.contains(e.target)) return;

    // Close the datepicker
    isOpen.value = false;
  }
}, 16);

onMounted(() => {
  window.addEventListener("scroll", handleGlobalScroll, true);
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleGlobalScroll, true);
});
</script>

<style>
.mx-datepicker-btn-confirm {
  display: none !important;
}

/* --color-primary is ui's static #111c2c; the theme only writes --primary-button-*. */
.mx-btn-primary {
  background-color: var(--primary-button-bg);
  border-color: var(--primary-button-bg);
  color: var(--primary-button-text);
}
.mx-btn-primary:hover {
  background-color: var(--primary-button-hover-bg);
  border-color: var(--primary-button-hover-bg);
  color: var(--primary-button-hover-text);
}
.mx-btn-primary:disabled {
  background-color: var(--button-disabled-bg);
  opacity: 0.5;
  color: var(--button-disabled-text);
  cursor: not-allowed;
  pointer-events: none;
}

.mx-btn-now:disabled {
  cursor: not-allowed;
  pointer-events: none;
  opacity: 0.5;
}
</style>
