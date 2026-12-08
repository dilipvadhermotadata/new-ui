<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="user-name-input"
        autocomplete="off"
        v-model="formValue.userName"
        :placeholder="t('username')"
        rules="required|short_text"
        :label="t('username')"
      />
    </MCol>
    <MCol :size="6">
      <PasswordInput
        id="password-input"
        autocomplete="new-password"
        v-model="formValue.password"
        :label="t('password')"
        vid="password"
        rules="required|short_text"
        :wrapper-col="{ xs: 5 }"
        :placeholder="t('password')"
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
    <MCol :size="6">
      <FlotoFormItem
        id="timeout-input"
        :model-value="formValue.timeout"
        :label="__t('connection_timeout')"
        rules="min_value:60|max_value:120"
      >
        <MInput
          v-model="formValue.timeout"
          :min="60"
          :max="120"
          type="number"
          :precision="0"
          :placeholder="__t('connection_timeout')"
        >
          <template v-slot:suffix>{{ tc('seconds', 2) }}</template>
        </MInput>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'VmWareForm' })

const { t, tc, __t } = useI18n()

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
