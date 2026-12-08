<template>
  <MRow :gutter="0">
    <MCol>
      <input style="position: absolute; opacity: 0" />
    </MCol>
    <MCol :size="12" class="px-2">
      <MRow>
        <MCol :size="12" :sm="6">
          <PasswordInput
            id="current-password-input"
            v-model="data.currentPassword"
            :placeholder="t('current_password')"
            :label="t('current_password')"
            :validation-label="t('current_password')"
            rules="required"
            class="p-2"
            size="small"
          >
            <template #prefix>
              <MIcon name="unlock-alt" />
            </template>
          </PasswordInput>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12" class="px-2">
      <MRow>
        <MCol :size="12" :sm="6">
          <PasswordInput
            id="new-password-input"
            v-model="data.password"
            :placeholder="t('new_password')"
            :label="t('new_password')"
            :validation-label="t('new_password')"
            vid="password"
            rules="required"
            class="p-2"
            size="small"
          >
            <template #prefix>
              <MIcon name="unlock-alt" />
            </template>
          </PasswordInput>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12" class="px-2">
      <MRow>
        <MCol :size="12" :sm="6">
          <PasswordInput
            id="confirm-password-input"
            v-model="data.confirmPassword"
            :placeholder="t('confirm_password')"
            :label="t('confirm_password')"
            :validation-label="t('confirm_password')"
            rules="required|confirmed:@password"
            class="p-2"
            size="small"
          >
            <template #prefix>
              <MIcon name="unlock-alt" />
            </template>
          </PasswordInput>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import PasswordInput from '@components/password-input.vue'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()
defineOptions({
  name: 'ChangePasswordForm',
})

const props = defineProps({
  modelValue: { type: Object, required: false, default: undefined },
})

const emit = defineEmits(['change', 'update:modelValue'])

const data = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

watch(
  data,
  (v) => {
    emit('change', v)
  },
  { deep: true }
)
</script>

change password
