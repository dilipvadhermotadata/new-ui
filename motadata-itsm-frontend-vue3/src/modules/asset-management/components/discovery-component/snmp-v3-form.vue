<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="security-level-input"
        :model-value="formValue.securityLevel"
        rules="required"
        :label="__t('security_level')"
      >
        <FlotoDropdownPicker
          v-model="formValue.securityLevel"
          :allow-clear="false"
          as-input
          :options="securityLevelOptions"
        />
      </FlotoFormItem>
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
        id="authentication-protocol-input"
        :model-value="formValue.authenticationProtocol"
        rules="required"
        :label="__t('authentication_protocol')"
      >
        <FlotoDropdownPicker
          v-model="formValue.authenticationProtocol"
          :allow-clear="false"
          searchable
          as-input
          :options="authenticationProtocolOptions"
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="user-name-input"
        autocomplete="off"
        v-model="formValue.userName"
        :placeholder="__t('username')"
        rules="required|short_text"
        :label="__t('username')"
      />
    </MCol>
    <MCol :size="6">
      <PasswordInput
        v-if="formValue.securityLevel !== 'no_private_no_authentication'"
        id="auth-passphrase-input"
        autocomplete="new-password"
        vid="authPassphrase"
        v-model="formValue.authPassphrase"
        :label="__t('auth_passphrase')"
        rules="required"
        :wrapper-col="{ xs: 5 }"
        :placeholder="__t('auth_passphrase')"
      />
    </MCol>
    <MCol :size="6">
      <PasswordInput
        v-if="formValue.securityLevel === 'private_authentication'"
        id="privacy-passphrase-input"
        autocomplete="new-password"
        vid="privacyPassphrase"
        v-model="formValue.privacyPassphrase"
        :label="__t('privacy_passphrase')"
        rules="required"
        :wrapper-col="{ xs: 5 }"
        :placeholder="__t('privacy_passphrase')"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'SNMPV3Form' })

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

const securityLevelOptions = [
  { text: __t('private_authentication'), key: 'private_authentication' },
  { text: __t('no_private_authentication'), key: 'no_private_authentication' },
  {
    text: __t('no_private_no_authentication'),
    key: 'no_private_no_authentication',
  },
]

const authenticationProtocolOptions = [
  { text: __t('md5'), key: 'md5' },
  { text: __t('md5des'), key: 'md5des' },
  { text: __t('md53des'), key: 'md53des' },
  { text: __t('md5aes128'), key: 'md5aes128' },
  { text: __t('md5aes192'), key: 'md5aes192' },
  { text: __t('md5aes256'), key: 'md5aes256' },
  { text: __t('sha'), key: 'sha' },
  { text: __t('shades'), key: 'shades' },
  { text: __t('sha3des'), key: 'sha3des' },
  { text: __t('shaaes128'), key: 'shaaes128' },
  { text: __t('shaaes192'), key: 'shaaes192' },
  { text: __t('shaaes256'), key: 'shaaes256' },
  { text: __t('md5aes256c'), key: 'md5aes256c' },
  { text: __t('shaaes256c'), key: 'shaaes256c' },
  { text: __t('md5aes192c'), key: 'md5aes192c' },
  { text: __t('shaaes192c'), key: 'shaaes192c' },
  { text: __t('sha224'), key: 'sha224' },
  { text: __t('sha224des'), key: 'sha224des' },
  { text: __t('sha2243des'), key: 'sha2243des' },
  { text: __t('sha224aes128'), key: 'sha224aes128' },
  { text: __t('sha224aes192'), key: 'sha224aes192' },
  { text: __t('sha224aes256'), key: 'sha224aes256' },
  { text: __t('sha224aes256c'), key: 'sha224aes256c' },
  { text: __t('sha224aes192c'), key: 'sha224aes192c' },
  { text: __t('sha256'), key: 'sha256' },
  { text: __t('sha256des'), key: 'sha256des' },
  { text: __t('sha2563des'), key: 'sha2563des' },
  { text: __t('sha256aes128'), key: 'sha256aes128' },
  { text: __t('sha256aes192'), key: 'sha256aes192' },
  { text: __t('sha256aes256'), key: 'sha256aes256' },
  { text: __t('sha256aes256c'), key: 'sha256aes256c' },
  { text: __t('sha256aes192c'), key: 'sha256aes192c' },
  { text: __t('sha384'), key: 'sha384' },
  { text: __t('sha384des'), key: 'sha384des' },
  { text: __t('sha3843des'), key: 'sha3843des' },
  { text: __t('sha384aes128'), key: 'sha384aes128' },
  { text: __t('sha384aes192'), key: 'sha384aes192' },
  { text: __t('sha384aes256'), key: 'sha384aes256' },
  { text: __t('sha384aes256c'), key: 'sha384aes256c' },
  { text: __t('sha384aes192c'), key: 'sha384aes192c' },
  { text: __t('sha512'), key: 'sha512' },
  { text: __t('sha512des'), key: 'sha512des' },
  { text: __t('sha5123des'), key: 'sha5123des' },
  { text: __t('sha512aes128'), key: 'sha512aes128' },
  { text: __t('sha512aes192'), key: 'sha512aes192' },
  { text: __t('sha512aes256'), key: 'sha512aes256' },
  { text: __t('sha512aes256c'), key: 'sha512aes256c' },
  { text: __t('sha512aes192c'), key: 'sha512aes192c' },
]
</script>
