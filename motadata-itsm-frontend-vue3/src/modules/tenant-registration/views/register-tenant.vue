<template>
  <AuthPageShell :max-width="480">
    <div class="register-tenant-page">
      <!-- Header -->
      <div v-if="!successMessage" class="auth-header">
        <h1 class="auth-title">Register</h1>
        <p class="auth-subtitle">Create your account to get started</p>
      </div>

      <MAlert
        v-if="registerError"
        :closable="false"
        type="error"
        :show-icon="false"
        banner
        class="!mb-4"
      >
        <div class="mx-3">{{ registerError }}</div>
      </MAlert>

      <FlotoForm v-if="!successMessage" layout="vertical" @submit="handleRegister">
        <FlotoFormItem
          id="name"
          v-model="data.name"
          auto-focus
          :validation-label="t('name')"
          rules="required"
          :placeholder="t('name')"
          class="material-input"
        >
          <template v-slot:prefix>
            <MIcon name="user" />
          </template>
        </FlotoFormItem>
        <FlotoFormItem
          id="email"
          v-model="data.email"
          :validation-label="t('email')"
          rules="required|email"
          :placeholder="t('email')"
          class="material-input"
        >
          <template v-slot:prefix>
            <MIcon name="envelope" />
          </template>
        </FlotoFormItem>
        <PasswordInput
          id="password"
          v-model="data.password"
          vid="password"
          :validation-label="t('password')"
          rules="required|min:8"
          :placeholder="t('password')"
          class="material-input"
        >
          <template v-slot:prefix>
            <MIcon name="unlock-alt" />
          </template>
        </PasswordInput>
        <PasswordInput
          id="confirm-password"
          v-model="data.confirmPassword"
          :placeholder="t('confirm_password')"
          :validation-label="t('confirm_password')"
          rules="required|confirmed:@password"
          class="material-input"
        >
          <template v-slot:prefix>
            <MIcon name="unlock-alt" />
          </template>
        </PasswordInput>
        <FlotoFormItem
          id="contact-no"
          v-model="data.contactNo"
          :validation-label="t('contact_no')"
          rules="required|new_contact_number|max:50"
          :placeholder="t('contact_no')"
          class="material-input ltr-field"
        >
          <template v-slot:prefix>
            <MIcon name="mobile-android" />
          </template>
        </FlotoFormItem>
        <FlotoFormItem
          id="company-name"
          v-model="data.companyName"
          :validation-label="t('company_name')"
          rules="required"
          :placeholder="t('company_name')"
          class="material-input"
        >
          <template v-slot:prefix>
            <MIcon name="building" />
          </template>
        </FlotoFormItem>
        <FlotoFormItem
          id="time-zone-picker"
          :validation-label="t('timezone')"
          rules="required"
          v-model="data.timezone"
          :placeholder="t('timezone')"
        >
          <div class="material-input register-tz-picker">
            <FlotoTimeZonePicker
              v-model="data.timezone"
              class="w-full"
              validate-archived-value
              :placeholder="t('timezone')"
              :bordered="false"
            />
          </div>
        </FlotoFormItem>
        <template #submit>
          <div class="auth-submit-row">
            <MButton
              id="register-btn"
              block
              :loading="isProcessing"
              html-type="submit"
              class="rounded auth-submit-btn font-semibold md-text-base"
            >
              Register
            </MButton>
          </div>
        </template>
      </FlotoForm>

      <div v-else class="register-success">
        Registration Completed Successfully. Click
        <a class="px-1" :href="hrefLink">Here</a>
        to start using application.
      </div>
    </div>
  </AuthPageShell>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import moment from 'moment-timezone'
import PasswordInput from '@components/password-input.vue'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { useI18n } from '@/composables/useI18n'
import { registerTenantApi } from '../tenant-registration-api'
import { useTimezoneStore } from '@/state/timezone/timezoneStore'

defineOptions({
  name: 'RegisterTenant',
})

// Router
const router = useRouter()

// I18n
const { t } = useI18n()

// Stores
const timezoneStore = useTimezoneStore()

// Reactive data
const registerError = ref(false)
const isProcessing = ref(false)
const successMessage = ref(null)
const data = reactive({
  name: '',
  email: '',
  companyName: '',
  contactNo: '',
  subDomain: 'apolo',
  timezone: 'UTC', // Initialize with UTC, will be set in onMounted
  password: '',
  confirmPassword: '',
})

// Computed
const hrefLink = computed(() => {
  return router.resolve('/login').href
})

// Methods
const handleRegister = async () => {
  isProcessing.value = true
  registerError.value = false

  try {
    const response = await registerTenantApi(data)

    isProcessing.value = false
    successMessage.value = true
  } catch (error) {
    console.error('❌ Tenant registration failed:', error)
    registerError.value = error.response?.data?.userMessage || error.message
    isProcessing.value = false
  }
}

// Lifecycle
onMounted(async () => {
  // Fetch timezone options and set default timezone
  try {
    await timezoneStore.fetch()
    const timezoneOptions = timezoneStore.timezoneOptions
    const guessedTimezone = moment.tz.guess()

    // Set timezone to guessed timezone if it exists in options, otherwise use UTC
    data.timezone = timezoneOptions.find((t) => t.key === guessedTimezone) ? guessedTimezone : 'UTC'
  } catch (error) {
    console.error('❌ Failed to fetch timezone options:', error)
    // Fallback to guessed timezone
    data.timezone = moment.tz.guess()
  }
})
</script>
