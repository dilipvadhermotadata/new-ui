<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="user-name-input"
        v-model="formValue.userName"
        :placeholder="tc('username')"
        rules="required|short_text"
        :label="t('username')"
      />
    </MCol>
    <MCol :size="6">
      <PasswordInput
        id="password-input"
        v-model="formValue.password"
        :label="t('password')"
        vid="password"
        rules="required|short_text"
        :wrapper-col="{ xs: 5 }"
        :placeholder="t('password')"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@components/password-input.vue'

defineOptions({ name: 'BasicAuthForm' })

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
