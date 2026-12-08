<template>
  <div class="w-full">
    <MRow>
      <MCol :size="3">
        <FlotoFormItem
          id="host-name"
          v-model="formValue.hostName"
          :placeholder="t('host_name')"
          :label="t('host_name')"
          rules="ip_or_host|required"
        />
        <FlotoFormItem
          id="port-input"
          v-model="formValue.port"
          :placeholder="t('port')"
          rules="required|nonzero|numeric|min_value:1|port"
          :label="t('port')"
          type="number"
          :precision="0"
        />
        <FlotoFormItem
          id="timeout-input"
          :model-value="formValue.timeout"
          :label="t('timeout')"
          rules="required|nonzero"
        >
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
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

defineOptions({
  name: 'TELNETForm',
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
