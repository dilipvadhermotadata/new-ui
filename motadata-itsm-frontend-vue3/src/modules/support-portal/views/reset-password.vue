<template>
  <FlotoFixedView>
    <MRow class="h-100" :gutter="0">
      <MCol :size="12" class="flex flex-col h-100">
        <div class="px-4">
          <MCol :sm="4" :size="12">
            <FlotoPageHeader :title="t('reset_password')" use-divider />
          </MCol>
          <FlotoScrollView :sm="4" :size="12">
            <FlotoForm @submit="resetPassword">
              <MRow :gutter="0" class="px-4">
                <MCol :sm="4" :size="12">
                  <PasswordInput
                    v-model="data.password"
                    vid="password"
                    :validation-label="t('password')"
                    rules="required"
                    :placeholder="t('password')"
                  >
                    <template v-slot:prefix>
                      <MIcon name="unlock-alt" />
                    </template>
                  </PasswordInput>
                </MCol>
              </MRow>
              <MRow :gutter="0" class="px-4">
                <MCol :sm="4" :size="12">
                  <PasswordInput
                    v-model="data.confirmPassword"
                    :placeholder="t('confirm_password')"
                    :validation-label="t('confirm_password')"
                    rules="required|confirmed:@password"
                  >
                    <template v-slot:prefix>
                      <MIcon name="unlock-alt" />
                    </template>
                  </PasswordInput>
                </MCol>
              </MRow>
              <template v-slot:submit>
                <MRow :gutter="0" class="px-4 !mt-2 text-right">
                  <MCol :sm="4" :size="12">
                    <MButton class="mr-2" type="submit" :loading="inProgress" outline>
                      {{ t('submit') }}
                    </MButton>
                    <FlotoLink
                      class="mr-1"
                      as-button
                      outline
                      :to="modulesStore.getRoute('self-service')"
                    >
                      {{ t('cancel') }}
                    </FlotoLink>
                  </MCol>
                </MRow>
              </template>
            </FlotoForm>
          </FlotoScrollView>
        </div>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { resetPasswordApi } from '../support-portal-api'
import PasswordInput from '@components/password-input.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ResetPassword',
})

// Composables
const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()
const { t } = useI18n()

// Reactive data
const data = ref({
  password: '',
  confirmPassword: '',
})
const inProgress = ref(false)

// Methods
const resetPassword = () => {
  inProgress.value = true
  resetPasswordApi({
    email: window.history.state.email,
    verificationToken: window.history.state.verificationToken,
    password: data.value.password,
  })
    .then(() => {
      router.push(modulesStore.getModuleRoute('auth', 'login'))
    })
    .finally(() => (inProgress.value = false))
}
</script>
