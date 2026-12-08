<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="community-string-input"
        v-model="formValue.communityString"
        :placeholder="__t('community_string')"
        rules="required|short_text"
        :label="__t('community_string')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="port-input"
        v-model="formValue.port"
        :placeholder="__t('port')"
        rules="required|numeric|min_value:1"
        :label="__t('port')"
        type="number"
        :precision="0"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'SnmpForm' })

const { __t } = useI18n()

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
