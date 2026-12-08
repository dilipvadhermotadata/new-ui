<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        v-model="schedule.startAt"
        id="start-at-picker"
        :rules="validationRules"
        :label="t('start_at', { type: '' })"
      >
        <FlotoDatePicker
          v-if="!disabled"
          v-model="schedule.startAt"
          :min-date="Moment().valueOf()"
          :disabled-time="disabledTime"
          @change="handleDateChange"
        />
        <template v-else>
          <span v-if="schedule.startAt">
            {{ formatDatetime(schedule.startAt) }}
          </span>
          <span v-else>---</span>
        </template>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, watch, ref, onMounted } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getRootTranslator } from '@/utils/get-module-translator'

defineOptions({
  name: 'OnceInput',
})

// Props
const props = defineProps({
  modelValue: { type: Object, default: undefined },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()

const originalDateTime = ref(null)
const hasValueChanged = ref(false)
const isEditMode = ref(false)
const isUserInteracted = ref(false)

// Initialize original datetime - handles both sync and async data loading
function initializeOriginalDateTime() {
  if (props.modelValue?.startAt && originalDateTime.value === null) {
    originalDateTime.value = Moment(props.modelValue.startAt).valueOf()
    isEditMode.value = true
  }
}

const __rootT = getRootTranslator()

// Initialize on mount
onMounted(() => {
  initializeOriginalDateTime()
})

watch(
  () => props.modelValue?.startAt,
  (newValue) => {
    if (newValue && originalDateTime.value === null && !isUserInteracted.value) {
      initializeOriginalDateTime()
    }

    if (!isEditMode.value || !newValue) {
      hasValueChanged.value = false
      return
    }
    const currentValue = Moment(newValue).valueOf()
    hasValueChanged.value = currentValue !== originalDateTime.value
  },
  { immediate: true }
)

// Computed for v-model
const schedule = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})

function handleDateChange(timestamp) {
  const now = new Date()
  const selected = new Date(timestamp)

  const isSameDate =
    selected.getFullYear() === now.getFullYear() &&
    selected.getMonth() === now.getMonth() &&
    selected.getDate() === now.getDate()

  if (isSameDate) {
    const isPickerDefaultTime =
      selected.getHours() === 0 &&
      selected.getMinutes() === 0 &&
      selected.getSeconds() === 0 &&
      selected.getMilliseconds() === 0

    if (isPickerDefaultTime) {
      schedule.value.startAt = now.valueOf()
      isUserInteracted.value = true
      emit('update:modelValue', schedule.value)
      return
    }
  }

  schedule.value.startAt = new Date(timestamp).valueOf()
  isUserInteracted.value = true
  emit('update:modelValue', schedule.value)
}

const validationRules = computed(() => {
  return {
    required: true,
    future_date: originalDateTime.value,
  }
})

const formatDatetime = (value) => {
  return datetime(value)
}

const disabledTime = computed(() => {
  return (date) => {
    const now = new Date()
    return date < now
  }
})
</script>
