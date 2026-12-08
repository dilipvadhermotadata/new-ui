<template>
  <MModal
    :open="open"
    :width="480"
    centered
    closable
    :mask-closable="false"
    @cancel="handleCancel"
    @hide="handleCancel"
  >
    <template #title>{{ t('expiry_alerts') }}</template>

    <FlotoForm ref="formRef" layout="vertical" :show-notification="false" @submit="handleSave">
      <FlotoFormItem
        v-model="formData.alertEmails"
        :label="tc('email_plural', 2)"
        :validation-label="tc('email_plural', 2)"
        rules="required"
      >
        <FlotoTagsInput
          v-model="formData.alertEmails"
          type="email"
          :title="tc('email_plural', 1)"
        />
      </FlotoFormItem>

      <FlotoFormItem
        v-model="formData.enabledThresholdDays"
        :label="t('notify_me_at')"
        :validation-label="t('notify_me_at')"
        rules="required|array_min_length:1"
      >
        <div class="flex flex-col gap-1">
          <MCheckbox
            v-for="threshold in thresholds"
            :key="threshold.days"
            :checked="formData.enabledThresholdDays.includes(threshold.days)"
            @change="(checked) => toggleThreshold(threshold.days, checked)"
          >
            {{ threshold.label }}
          </MCheckbox>
        </div>
      </FlotoFormItem>

      <template #submit><span /></template>
    </FlotoForm>

    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <MButton variant="default" @click="handleCancel">{{ t('cancel') }}</MButton>
        <MButton variant="primary" :loading="processing" @click="submit">
          {{ t('save') }}
        </MButton>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { updateSslCertificateAlertsApi } from '../../ssl-certificate-api'

defineOptions({ name: 'SslExpiryAlertsModal' })

const props = defineProps({
  open: { type: Boolean, default: false },
  certificate: { type: Object, required: true },
})

const emit = defineEmits(['update:open', 'updated'])

const { t, tc } = useI18n()

const formRef = ref(null)
const processing = ref(false)
const formData = ref(defaultFormData())

const thresholds = computed(() => [
  { days: 90, label: t('days_before_expiry', { days: 90 }) },
  { days: 30, label: t('days_before_expiry', { days: 30 }) },
  { days: 7, label: t('days_before_expiry', { days: 7 }) },
  { days: 0, label: t('on_expiry') },
])

function defaultFormData() {
  return {
    alertEmails: CloneDeep(props.certificate.alertEmails || []),
    enabledThresholdDays: CloneDeep(props.certificate.enabledThresholdDays || []),
  }
}

function toggleThreshold(days, checked) {
  const selected = new Set(formData.value.enabledThresholdDays)
  if (checked) {
    selected.add(days)
  } else {
    selected.delete(days)
  }
  formData.value.enabledThresholdDays = [...selected]
}

function submit() {
  formRef.value?.submit()
}

// Reached only after validation passes — `array_min_length:1` guarantees at least one
// notification point, otherwise alert emails would be configured but nothing ever sent.
function handleSave() {
  processing.value = true
  updateSslCertificateAlertsApi(props.certificate.id, formData.value)
    .then((updated) => {
      emit('updated', updated)
      emit('update:open', false)
    })
    .finally(() => {
      processing.value = false
    })
}

function handleCancel() {
  emit('update:open', false)
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      formData.value = defaultFormData()
    }
  }
)
</script>
