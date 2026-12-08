<template>
  <MRow align="center" justify="center" class="h-100">
    <Background />
    <MCol :xxl="6" :xl="8" auto-size>
      <MCard class="rounded-lg shadow" :bordered="false">
        <MRow :gutter="0">
          <MCol :size="7">
            <div class="flex flex-1" style="max-height: 450px">
              <!-- <LoginImage class="flex-1" /> -->
              <img loading="lazy" src="/images/login-signup.svg" style="max-height: 90%" />
            </div>
          </MCol>
          <MCol :size="5" class="flex flex-col justify-center">
            <FlotoContentLoader :loading="loading" class="justify-center">
              <div class="text-center my-2">
                <img loading="lazy" src="/images/motadata_full.png" height="50" />
              </div>
              <h2
                v-if="!(error || linkError)"
                class="text-primary m-0 text-center font-normal mb-1"
              >
                {{ __t('set_password') }}
              </h2>
              <MAlert
                v-if="error || linkError"
                :closable="false"
                type="error"
                :banner="!linkError"
                class="mb-4"
              >
                <div>{{ error || linkError }}</div>
                <template #message>
                  <h4 class="mb-0">{{ t('error') }}</h4>
                </template>
                <template #description>
                  <div>{{ error || linkError }}</div>
                </template>
              </MAlert>
              <FlotoForm v-if="!linkError" layout="vertical" @submit="activateTenant">
                <PasswordInput
                  v-model="data.password"
                  vid="password"
                  :validation-label="t('password')"
                  rules="required|min:8"
                  :placeholder="t('password')"
                >
                  <template #prefix>
                    <MIcon name="unlock-alt" />
                  </template>
                </PasswordInput>
                <PasswordInput
                  v-model="data.confirmPassword"
                  :placeholder="t('confirm_password')"
                  :validation-label="t('confirm_password')"
                  rules="required|confirmed:password"
                >
                  <template #prefix>
                    <MIcon name="unlock-alt" />
                  </template>
                </PasswordInput>
                <template #submit>
                  <MRow>
                    <MCol>
                      <MButton :loading="inProgress" type="submit">
                        {{ __t(inProgress ? 'preparing_tenant' : 'submit') }}
                      </MButton>
                    </MCol>
                  </MRow>
                </template>
              </FlotoForm>
            </FlotoContentLoader>
          </MCol>
        </MRow>
      </MCard>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PasswordInput from '@components/password-input.vue'
import Background from '@modules/auth/components/bg.vue'
import { activateTenantApi, validateActivationTokenApi } from '../tenant-registration-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({
  name: 'ActivateTenant',
})

const route = useRoute()
const router = useRouter()
const { __t, t } = useI18n()
const { successNotification } = useNotifications()

const inProgress = ref(false)
const loading = ref(true)
const error = ref(null)
const linkError = ref(null)
const successMessage = ref(null)
const data = ref({
  password: '',
  confirmPassword: '',
})

onMounted(() => {
  const uarToken = route.query.token
  if (!uarToken) {
    router.replace({ name: '404' })
    return
  }

  validateActivationTokenApi(uarToken)
    .then((responseData) => {
      const tokenInfo = atob(uarToken)
      const identifier = tokenInfo.split('-')[0]
      successNotification({
        message: __t('verification_successfully'),
        description: __t('activated_successfully', {
          email: responseData.email,
          domain: identifier,
        }),
        duration: 0,
      })
      loading.value = false
    })
    .catch((e) => {
      if (e.response?.status !== 404) {
        loading.value = false
        linkError.value = e.response?.data?.userMessage
      } else {
        router.replace({ name: '404' })
      }
    })
})

const activateTenant = () => {
  inProgress.value = true
  const uarToken = route.query.token
  activateTenantApi(data.value.password, uarToken)
    .then((responseData) => {
      window.location.href = `${responseData.portalUrl}/login`
    })
    .catch((e) => {
      error.value = e.response?.data?.userMessage
    })
    .finally(() => {
      inProgress.value = false
    })
}
</script>
