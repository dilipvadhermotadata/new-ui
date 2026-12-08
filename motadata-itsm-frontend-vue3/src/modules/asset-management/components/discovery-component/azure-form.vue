<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="subscription-id -input"
        v-model="formValue.subscriptionId"
        :placeholder="tc('subscription_id')"
        rules="required"
        :label="tc('subscription_id')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="client-id-input"
        v-model="formValue.clientId"
        :placeholder="tc('client_id')"
        rules="required"
        :label="tc('client_id')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="client-secret-id-input"
        v-model="formValue.clientSecret"
        :placeholder="tc('client_secret')"
        rules="required"
        :label="tc('client_secret')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="tenant-id-input"
        v-model="formValue.tenantId"
        :placeholder="tc('tenant_id')"
        rules="required"
        :label="tc('tenant_id')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="region-id-input"
        :model-value="formValue.regions"
        rules="required"
        :label="tc('region', 2)"
      >
        <CredentialSupporedPicker v-model="formValue.regions" multiple discovery-type="azure" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CredentialSupporedPicker from './credential-supported-picker.vue'

defineOptions({ name: 'AZUREForm' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const formValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})
</script>
