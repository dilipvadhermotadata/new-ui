<template>
  <FlotoForm ref="form" class="mx-4" @submit="handleApply">
    <MRow class="bg-gradient rounded py-1 items-center border border-solid border-neutral-light">
      <MCol>
        <FlotoFormItem
          :label="`${t('from')}`"
          hide-message
          :rules="{
            required: true,
            // eslint-disable-next-line
            max_date: toDate,
          }"
          v-model="fromDate"
        >
          <FlotoDatePicker v-model="fromDate" :max-date="toDate" :allow-clear="false" />
        </FlotoFormItem>
      </MCol>
      <MCol>
        <FlotoFormItem
          hide-message
          :label="`${t('to')}`"
          :rules="{
            required: true,
            // eslint-disable-next-line
            min_date: fromDate,
          }"
          v-model="toDate"
        >
          <FlotoDatePicker v-model="toDate" :min-date="fromDate" :allow-clear="false" />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="allowUserFilter" :size="3">
        <FlotoFormItem hide-message :label="tc('user')">
          <FlotoTechnicianPicker v-model="createdById" as-input />
        </FlotoFormItem>
      </MCol>

      <MCol auto-size class="mt-2">
        <MButton @click="submitForm">{{ t('apply') }}</MButton>
      </MCol>
    </MRow>
    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DownloadsFilter',
})

// Props
const props = defineProps({
  value: {
    type: Object,
    default: () => ({
      fromDate: 0,
      toDate: 0,
      createdById: 0,
    }),
  },
  allowUserFilter: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['change'])

// i18n
const { t, tc } = useI18n()

// Template refs
const form = ref(null)

// Reactive data
const fromDate = ref(props.value.fromDate)
const toDate = ref(props.value.toDate)
const createdById = ref(props.value.createdById)

// Methods
const submitForm = () => {
  if (form.value) {
    form.value.submit()
  }
}

const handleApply = () => {
  emit('change', {
    fromDate: fromDate.value,
    toDate: toDate.value,
    createdById: createdById.value,
  })
}

// Watchers to sync with props
watch(
  () => props.value,
  (newValue) => {
    fromDate.value = newValue.fromDate
    toDate.value = newValue.toDate
    createdById.value = newValue.createdById
  },
  { deep: true }
)
</script>
