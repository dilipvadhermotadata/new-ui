<template>
  <div class="w-full">
    <MRow>
      <MCol :size="3">
        <FlotoFormItem id="retry-count" :label="t('retry_count')">
          <MInputNumber
            v-model="formValue.retryCount"
            :placeholder="t('retry_count')"
            :min="0"
            :max="3"
            :precision="0"
          />
        </FlotoFormItem>
        <FlotoFormItem id="ping-packet-size" :label="t('ping_packet_size')">
          <MInputNumber
            v-model="formValue.pingPackateSize"
            :min="0"
            :max="6553"
            :placeholder="t('ping_packet_size')"
            :precision="0"
          />
        </FlotoFormItem>
        <FlotoFormItem id="timeout-input" :label="t('timeout')">
          <MInput
            v-model="formValue.timeout"
            :min="0"
            :max="10"
            type="number"
            :precision="0"
            :placeholder="t('timeout')"
          >
            <template #suffix>{{ tc('seconds', 2) }}</template>
          </MInput>
        </FlotoFormItem>
        <FlotoFormItem
          id="ip-address-input"
          v-model="formValue.ipAddress"
          :placeholder="t('ip_address')"
          :label="t('ip_address')"
          rules="required|ip"
        />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

defineOptions({
  name: 'PINGForm',
})

// Props
const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Computed
const formValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})
</script>
