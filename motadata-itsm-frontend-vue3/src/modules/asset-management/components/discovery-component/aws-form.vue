<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="access-key-id -input"
        v-model="formValue.accessKeyID"
        :placeholder="tc('access_key_id')"
        rules="required"
        :label="tc('access_key_id')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="secret-key-id-input"
        v-model="formValue.secretKeyID"
        :placeholder="tc('secret_key_id')"
        rules="required"
        :label="tc('secret_key_id')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="region-id-input"
        :model-value="formValue.regions"
        rules="required"
        :label="tc('region', 2)"
      >
        <CredentialSupporedPicker v-model="formValue.regions" multiple discovery-type="aws" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CredentialSupporedPicker from './credential-supported-picker.vue'

defineOptions({ name: 'AWSForm' })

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
