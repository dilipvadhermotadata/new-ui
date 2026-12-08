<template>
  <div class="space-y-4">
    <MRow
      class="bg-gradient rounded py-4 px-4 items-center border border-solid border-neutral-light"
    >
      <MCol :size="4">
        <FlotoFormItem :label="`${t('start_date')}`" hide-message>
          <FlotoDatePicker
            v-model="data.startDate"
            :allow-clear="true"
            :max-date="data.endDate || Moment().valueOf()"
            @update:modelValue="onStartDateChange"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="4">
        <FlotoFormItem hide-message :label="`${t('end_date')}`">
          <FlotoDatePicker
            v-model="data.endDate"
            :allow-clear="true"
            :min-date="data.startDate"
            :max-date="Moment().valueOf()"
            @update:modelValue="onEndDateChange"
          />
        </FlotoFormItem>
      </MCol>
      <MCol>
        <MButton @click="updateDates">{{ t('apply') }}</MButton>
      </MCol>
    </MRow>

    <!-- Date Output Display -->
    <!-- <div v-if="data.startDate || data.endDate" class="bg-blue-50 p-4 rounded-lg border border-blue-200">
      <h4 class="text-sm font-medium text-blue-900 mb-2">{{ t('selected_date_range') }}:</h4>
      <div class="space-y-1 text-sm text-blue-800">
        <div v-if="data.startDate">
          <strong>{{ t('start_date') }}:</strong> {{ formatDate(data.startDate) }}
        </div>
        <div v-if="data.endDate">
          <strong>{{ t('end_date') }}:</strong> {{ formatDate(data.endDate) }}
        </div>
        <div v-if="data.startDate && data.endDate">
          <strong>{{ t('duration') }}:</strong> {{ calculateDuration() }}
        </div>
      </div>
    </div> -->
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'LogDownloadFilter',
})

// Composables
const { t } = useI18n()

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'close'])

// Reactive data
const data = ref({ ...props.modelValue })

// Watch for prop changes
watch(
  () => props.modelValue,
  (newValue) => {
    data.value = { ...newValue }
  },
  { deep: true }
)

// Methods
const updateDates = () => {
  emit('update:modelValue', { ...data.value })
  emit('change', { ...data.value })
  emit('close')
}

const onStartDateChange = (value) => {
  data.value.startDate = value
}

const onEndDateChange = (value) => {
  data.value.endDate = value
}

const formatDate = (timestamp) => {
  if (!timestamp) return ''
  return Moment(timestamp).format('MMMM DD, YYYY HH:mm:ss')
}

const calculateDuration = () => {
  if (!data.value.startDate || !data.value.endDate) return ''
  const start = Moment(data.value.startDate)
  const end = Moment(data.value.endDate)
  const duration = Moment.duration(end.diff(start))

  const days = Math.floor(duration.asDays())
  const hours = duration.hours()
  const minutes = duration.minutes()

  if (days > 0) {
    return `${days} day(s), ${hours} hour(s), ${minutes} minute(s)`
  } else if (hours > 0) {
    return `${hours} hour(s), ${minutes} minute(s)`
  } else {
    return `${minutes} minute(s)`
  }
}

// Expose Moment for template usage
defineExpose({
  Moment,
})
</script>
