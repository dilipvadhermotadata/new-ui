<template>
  <FlotoForm ref="formRef" @submit="applyChanges">
    <MRow class="bg-gradient rounded py-1 items-center border border-solid border-neutral-light">
      <MCol :size="3">
        <FlotoFormItem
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
      <MCol :size="3">
        <FlotoFormItem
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
      <MCol v-if="!allowedFields || allowedFields.indexOf('refModel') >= 0" :size="3">
        <FlotoFormItem
          hide-message
          v-model="data.refModel"
          :label="tc('module')"
          rules="required|nonzero"
        >
          <FlotoDropdownPicker
            v-model="data.refModel"
            as-input
            searchable
            :allow-clear="false"
            :options="availableModules"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('technicianIds') >= 0" :size="3">
        <FlotoFormItem hide-message :label="tc('user')">
          <FlotoRequesterPicker v-model="data.technicianIds" multiple />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('displayName') >= 0" :size="3">
        <FlotoFormItem
          v-model="data.displayName"
          hide-message
          :label="tc('event')"
          :placeholder="tc('event')"
        />
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('ipAddress') >= 0" :size="3">
        <FlotoFormItem
          v-model="data.ipAddress"
          hide-message
          :label="tc('ip_address')"
          :placeholder="tc('ip_address')"
        />
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('event') >= 0" :size="3">
        <FlotoFormItem id="audit-event" :label="tc('event')" :placeholder="tc('event')">
          <FlotoDropdownPicker
            v-model="data.event"
            :allow-clear="true"
            as-input
            :options="auditEventOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('emailServerName') >= 0" :size="3">
        <FlotoFormItem
          v-model="data.emailServerName"
          hide-message
          :label="tc('email_server')"
          :placeholder="tc('email_server')"
        />
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('emailStatus') >= 0" :size="3">
        <FlotoFormItem :label="tc('status')" :placeholder="tc('status')">
          <FlotoDropdownPicker
            v-model="data.emailStatus"
            :allow-clear="true"
            as-input
            :options="auditEventStatusOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('auditString') >= 0" :size="3">
        <FlotoFormItem
          v-model="data.auditString"
          hide-message
          :label="tc('change_summary')"
          :placeholder="tc('change_summary')"
        />
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('emailSubject') >= 0" :size="3">
        <FlotoFormItem
          v-model="data.emailSubject"
          hide-message
          :label="tc('subject')"
          :placeholder="tc('subject')"
        />
      </MCol>
      <MCol v-if="!allowedFields || allowedFields.indexOf('emails') >= 0" :size="3">
        <FlotoFormItem hide-message :label="tc('sender_recipient')">
          <FlotoTagsPicker v-model="data.emails" type="email" />
        </FlotoFormItem>
      </MCol>
      <MCol auto-size class="mt-4">
        <MButton @click="submitForm">{{ t('apply') }}</MButton>
      </MCol>
    </MRow>
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'

defineOptions({ name: 'AuditFilterPicker' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  allowedFields: { type: Array, default: undefined },
  availableModules: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue', 'change', 'close'])

const { t, tc } = useI18n()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const auditEventStatusOptions = [
  { text: tc('sent'), value: 'sent' },
  { text: tc('send_failed'), value: 'send_failed' },
  { text: tc('send_ignored'), value: 'send_ignored' },
  { text: tc('received'), value: 'received' },
  { text: tc('received_ignored'), value: 'received_ignored' },
  { text: tc('processed'), value: 'processed' },
  { text: tc('processed_failed'), value: 'processed_failed' },
]

const formRef = ref(null)
const data = reactive({ ...props.modelValue })

const hasRequestModule = computed(
  () => availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0
)

const auditEventOptions = computed(() => [
  { text: tc('outgoing_email'), value: 'outgoing_email' },
  ...(hasRequestModule.value ? [{ text: tc('incoming_email'), value: 'incoming_email' }] : []),
])

watch(
  () => props.modelValue,
  () => {
    Object.assign(data, { ...props.modelValue })
  }
)

function submitForm() {
  formRef.value?.submit()
}

function applyChanges() {
  const result = { ...data }
  emit('update:modelValue', result)
  emit('change', result)
  emit('close')
}
</script>
