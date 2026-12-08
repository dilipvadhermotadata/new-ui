<template>
  <AuthPageShell :max-width="480">
    <!-- Header -->
    <div class="auth-header">
      <h1 class="auth-title">{{ __t('register') }}</h1>
    </div>

    <MAlert v-if="registerError" :closable="false" type="error" :show-icon="false" banner class="!mb-4">
      <div class="mx-3">{{ __t('failed_registration') }}</div>
    </MAlert>

    <FlotoForm layout="vertical" @submit="handleRegister">
      <FlotoFormItem
        v-model="data.firstName"
        auto-focus
        :validation-label="t('first_name')"
        rules="required"
        :placeholder="t('first_name')"
        class="material-input input-item"
      >
        <template v-slot:prefix>
          <MIcon name="user" />
        </template>
      </FlotoFormItem>
      <FlotoFormItem
        v-model="data.lastName"
        :validation-label="t('last_name')"
        rules="required"
        :placeholder="t('last_name')"
        class="material-input input-item"
      >
        <template v-slot:prefix>
          <MIcon name="user" />
        </template>
      </FlotoFormItem>
      <FlotoFormItem
        v-model="data.email"
        :validation-label="tc('email')"
        rules="required|email"
        :placeholder="tc('email')"
        class="material-input input-item"
      >
        <template v-slot:prefix>
          <MIcon name="envelope" />
        </template>
      </FlotoFormItem>
      <FlotoFormItem
        v-model="data.companyName"
        :validation-label="t('company_name')"
        rules="required"
        :placeholder="t('company_name')"
        class="material-input input-item"
      >
        <template v-slot:prefix>
          <MIcon name="building" />
        </template>
      </FlotoFormItem>
      <PasswordInput
        v-model="data.password"
        vid="password"
        :validation-label="t('password')"
        rules="required"
        :placeholder="t('password')"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>
      <PasswordInput
        v-model="data.confirmPassword"
        :validation-label="t('confirm_password')"
        rules="required|confirmed:@password"
        :placeholder="t('confirm_password')"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>
      <FlotoFormItem
        v-model="data.subDomain"
        :validation-label="__t('personlize_url')"
        rules="required"
        :placeholder="__t('personlize_url')"
        class="material-input input-item"
      >
        <template v-slot:addonAfter>
          <b class="text-neutral">.itsm.com</b>
        </template>
      </FlotoFormItem>
      <template #submit>
        <div class="auth-submit-row">
          <MButton
            :loading="isProcessing"
            block
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('register') }}
          </MButton>
          <FlotoLink :to="'/login'" class="auth-secondary-link !self-center">
            <small>{{ t('back_to_login') }}</small>
          </FlotoLink>
        </div>
      </template>
    </FlotoForm>
  </AuthPageShell>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import moment from 'moment-timezone'
import PasswordInput from '@components/password-input.vue'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { registerTenantApi } from '../auth-api'
import { useModulesStore } from '@state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import configs from '../config'

defineOptions({
  name: 'AuthRegisterTenant',
})

// Router
const router = useRouter()

// Stores
const modulesStore = useModulesStore()
const { t, __t, tc } = useI18n()

// Current module (not used in Vue 3 setup)
// const $currentModule = modulesStore.currentModule

// Reactive data
const registerError = ref(false)
const isProcessing = ref(false)
const data = reactive({
  firstName: '',
  lastName: '',
  email: '',
  companyName: '',
  password: '',
  confirmPassword: '',
  subDomain: '',
  timezone: moment.tz.guess(),
})

// Methods
const handleRegister = async () => {
  isProcessing.value = true
  registerError.value = false
  try {
    const reqParams = { ...data }
    reqParams.subDomain = (reqParams.subDomain || '').trim()
    await registerTenantApi(reqParams)
    useNotifications().successNotification({
      message: t('success'),
      description: __t('registered_successfully', {
        email: data.email,
      }),
    })
    router.push(modulesStore.getModuleRoute('auth', 'login'))
  } catch (e) {
    useNotifications().errorNotification({
      message: t('error'),
      description: e.response.data.userMessage,
    })
    registerError.value = true
  }
  isProcessing.value = false
}

onMounted(() => {
  document.title = __t('register')
})
</script>
