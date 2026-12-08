<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="user-name-input"
        v-model="formValue.key"
        :placeholder="tc('key')"
        rules="required"
        :label="t('key')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="user-name-input"
        v-model="formValue.value"
        :placeholder="tc('value')"
        rules="required"
        :label="t('value')"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ApiKeyForm' })

const { t, tc } = useI18n()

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
