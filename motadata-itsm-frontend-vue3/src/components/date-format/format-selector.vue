<template>
  <div class="!flex !flex-col !flex-1">
    <MInputGroup compact class="!flex">
      <!-- Compact groups give every non-last child a right border; on this wrapper Tailwind's
           preflight paints it in currentColor, drawing a black line between the two boxes. -->
      <div class="!flex-1 !w-full !border-e-0">
        <FlotoDropdownPicker
          :model-value="timeType"
          as-input
          :allow-clear="false"
          :disabled="disabled"
          :options="displayOptions"
          @update:model-value="handleValueChange($event)"
        />
      </div>
      <div v-if="timeType === 'custom'" class="!flex-1">
        <MInput
          v-model="formValue"
          :placeholder="t('format')"
          :disabled="disabled"
          class="!h-8 !rounded"
        />
      </div>
    </MInputGroup>
    <span v-if="datePreview" class="font-thin font-italic mx-1 my-1 date-format-preview">
      <b>{{ t('preview') }}:</b>
      {{ datePreview }}
    </span>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { dateTimeFormatOptions, dateFormatOptions, timeFormatOptions } from './option-map'

defineOptions({
  name: 'FormatSelector',
})

// Props
const props = defineProps({
  format: { type: String, required: true },
  modelValue: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()

// Reactive data
const timeType = ref('')
const formValue = ref(props.modelValue || '')

// Computed
const displayOptions = computed(() => [
  ...(props.format === 'dateTime' ? dateTimeFormatOptions() : []),
  ...(props.format === 'date' ? dateFormatOptions() : []),
  ...(props.format === 'time' ? timeFormatOptions() : []),
  { text: t('custom'), key: 'custom', value: 'custom' },
])

const datePreview = computed(() => {
  let preview
  if (timeType.value && timeType.value !== 'custom') {
    try {
      preview = Moment().format(timeType.value)
    } catch (error) {
      console.warn('Invalid date format:', timeType.value)
    }
  }
  if (timeType.value === 'custom' && formValue.value) {
    try {
      preview = Moment().format(formValue.value)
    } catch (error) {
      console.warn('Invalid custom date format:', formValue.value)
    }
  }
  return preview
})

// Watchers
watch(formValue, (newValue) => {
  emit('update:modelValue', newValue)
})

watch(timeType, (newValue, prevValue) => {
  if (prevValue && newValue !== prevValue && newValue === 'custom') {
    formValue.value = ''
  }
})

// Methods
const handleValueChange = (event) => {
  timeType.value = event
  if (timeType.value !== 'custom') {
    const value = timeType.value
    formValue.value = value
    emit('update:modelValue', value)
  } else {
    const value = formValue.value || undefined
    emit('update:modelValue', value)
  }
}

// Lifecycle
onMounted(() => {
  if (props.modelValue) {
    const foundOption = displayOptions.value.find(
      (o) => o.key === props.modelValue || o.value === props.modelValue
    )
    const detectedTimeType = foundOption ? props.modelValue : 'custom'

    if (detectedTimeType === 'custom') {
      formValue.value = props.modelValue
    }
    timeType.value = detectedTimeType
  }
})
</script>
