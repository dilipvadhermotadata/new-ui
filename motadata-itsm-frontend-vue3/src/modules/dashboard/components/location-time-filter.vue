<template>
  <FlotoForm ref="formRef" @submit="applyChanges">
    <MRow
      class="bg-neutral-lightest py-1 items-center border border-solid border-neutral-lighter"
      :gutter="32"
    >
      <MCol :size="2">
        <FlotoFormItem id="time-filter-picker" :label="t('time_filter')">
          <FlotoDropdownPicker
            v-model="data.timeType"
            as-input
            :options="dateTimeOptions"
            :allow-clear="false"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="2">
        <FlotoFormItem id="auto-refresh-interval-picker" :label="t('auto_refresh_interval')">
          <FlotoDropdownPicker
            v-model="data.autorefreshMin"
            as-input
            :options="refreshOptions"
            :allow-clear="false"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="data.timeType === 'custom'" auto-size>
        <FlotoFormItem
          id="start-date-picker"
          v-model="data.startDate"
          :label="t('start_date')"
          hide-message
          :rules="{
            required: true,
            max_date: data.endDate,
          }"
        >
          <FlotoDatePicker v-model="data.startDate" :allow-clear="false" :max-date="data.endDate" />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="data.timeType === 'custom'" auto-size>
        <FlotoFormItem
          id="end-date-picker"
          v-model="data.endDate"
          hide-message
          :label="t('end_date')"
          :rules="{
            required: true,
            min_date: data.startDate,
          }"
        >
          <FlotoDatePicker v-model="data.endDate" :allow-clear="false" :min-date="data.startDate" />
        </FlotoFormItem>
      </MCol>
      <MCol auto-size class="mt-5 ml-1">
        <MButton id="apply-btn" @click="submitForm">{{ t('apply') }}</MButton>
      </MCol>
    </MRow>
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getDateRangeFromOption,
  getTimeRangeOptions,
  getAutoRefreshOptions,
} from '../helpers/data-filters'

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'change', 'close'])

const { t } = useI18n()
const formRef = ref(null)

const dateTimeOptions = getTimeRangeOptions(t)
const refreshOptions = getAutoRefreshOptions(t)

const data = ref({
  ...props.modelValue,
})

const submitForm = () => {
  formRef.value.submit()
}

const applyChanges = () => {
  let updatedData = {
    ...data.value,
  }
  if (updatedData.timeType !== 'custom') {
    const timeRange = getDateRangeFromOption(updatedData.timeType)
    updatedData = {
      ...updatedData,
      ...(timeRange || {}),
    }
  }
  emit('update:modelValue', updatedData)
  emit('change', updatedData)
  emit('close')
}

watch(
  () => props.modelValue,
  (newVal) => {
    data.value = { ...newVal }
  },
  { deep: true }
)
</script>
