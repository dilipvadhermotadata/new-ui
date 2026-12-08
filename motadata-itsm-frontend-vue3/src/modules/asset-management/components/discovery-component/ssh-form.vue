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
      <FlotoFormItem id="authentication-type" :label="tc('authentication_type')">
        <MRadioGroup
          v-model="formValue.authType"
          as-button
          :options="[
            { text: tc('password'), value: 'password' },
            {
              text: tc('ssh_key'),
              value: 'sshkey',
            },
          ]"
        />
      </FlotoFormItem>
    </MCol>

    <MCol v-if="formValue.authType === 'password'" :size="6">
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

    <template v-if="formValue.authType === 'sshkey'">
      <MCol :size="12">
        <FlotoFormItem
          id="sshKey-input"
          v-model="formValue.sshKey"
          :label="tc('ssh_key')"
          type="textarea"
          :placeholder="tc('ssh_key')"
          rules="required"
        />
      </MCol>
      <MCol :size="6">
        <PasswordInput
          id="sshPassphrase-input"
          autocomplete="new-password"
          v-model="formValue.sshPassphrase"
          :label="t('ssh_passphrase')"
          :placeholder="t('ssh_passphrase')"
        />
      </MCol>
    </template>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'SshForm' })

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
