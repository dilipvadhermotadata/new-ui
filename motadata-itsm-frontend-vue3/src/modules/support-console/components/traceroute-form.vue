<template>
  <div class="w-full">
    <MRow>
      <MCol :size="3">
        <FlotoFormItem
          id="host-name"
          v-model="formValue.hostName"
          :placeholder="t('host_name')"
          :label="t('host_name')"
          rules="required|ip_or_host"
        />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

defineOptions({
  name: 'TRACEROUTEForm',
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
